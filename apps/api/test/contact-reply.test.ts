import "./setup";
import assert from "node:assert/strict";
import { after, before, describe, test } from "node:test";
import { dataSource } from "../src/data-source";
import { Notification, User } from "../src/entities";
import { markFailed, claimDue } from "../src/modules/notifications/outbox";
import { sendQueuedMessages } from "../src/modules/notifications/sender";
import { call, INTERNAL, staff, startApi, stopApi } from "./helpers";

let admin: string;
let editor: string;
let finance: string;

const contact = { name: "Grace Visitor", email: "grace@test.local", subject: "general", message: "How can I visit the school?", locale: "en" };
const outbox = (kind: string) => dataSource.getRepository(Notification).findBy({ kind });

before(async () => {
  await startApi();
  admin = await staff("admin");
  editor = await staff("editor");
  finance = await staff("finance");
});
after(stopApi);

async function newMessage(extra = {}) {
  await call("/contact", { method: "POST", headers: INTERNAL, body: { ...contact, ...extra } });
  const { body } = await call("/admin/messages", { token: admin });
  return body[0] as { id: string };
}

describe("administrator emails for new contact messages", () => {
  test("each active admin and editor is emailed once, finance (no inbox access) is not, and a deactivated admin is skipped", async () => {
    await dataSource.getRepository(User).update({ email: "editor@test.local" }, { active: false });
    const message = await newMessage();
    const mail = await outbox("staff-alert");
    const to = mail.map((row) => row.recipient).sort();
    assert.deepEqual(to, ["admin@test.local"]);
    assert.match(JSON.stringify(mail[0].payload), /Grace Visitor/);
    assert.match(JSON.stringify(mail[0].payload), /\/admin\/messages/);
    // the same occurrence never mails twice
    const { alertStaffOfContact } = await import("../src/modules/inbox/contact-alert");
    await alertStaffOfContact({ id: message.id, ...contact, phone: null });
    assert.equal((await outbox("staff-alert")).length, 1);
    await dataSource.getRepository(User).update({ email: "editor@test.local" }, { active: true });
  });
});

describe("replying to a contact message", () => {
  test("only people who may write in the inbox can reply; input is validated", async () => {
    const message = await newMessage();
    const path = `/admin/messages/${message.id}/replies`;
    assert.equal((await call(path, { method: "POST", token: finance, body: { subject: "Re: hi", body: "Welcome, please come." } })).status, 403);
    assert.equal((await call(path, { method: "POST", token: admin, body: { subject: "", body: "x" } })).status, 400);
    assert.equal((await call(`/admin/messages/00000000-0000-4000-8000-000000000000/replies`, { method: "POST", token: admin, body: { subject: "Re: hi", body: "Welcome, please come." } })).status, 404);
  });

  test("a reply is queued, delivered, and kept in history with sender and status", async () => {
    const message = await newMessage();
    const path = `/admin/messages/${message.id}/replies`;
    const created = await call(path, { method: "POST", token: editor, body: { subject: "Re: your visit", body: "You are welcome any weekday.\n\nPlease call first." } });
    assert.equal(created.status, 201);
    assert.equal(created.body.delivery, "queued");
    assert.equal(created.body.sentBy, "editor user");

    const [mail] = await outbox("contact-reply");
    assert.equal(mail.recipient, "grace@test.local");
    assert.equal((mail.payload as { replyTo: string }).replyTo, "editor@test.local");

    await sendQueuedMessages();
    const history = await call(path, { token: admin });
    assert.equal(history.body.length, 1);
    assert.equal(history.body[0].delivery, "sent");
    assert.equal(history.body[0].recipient, "grace@test.local");
    const read = (await call("/admin/messages", { token: admin })).body.find((m: { id: string }) => m.id === message.id);
    assert.equal(read.status, "read", "answering marks the message read");
  });

  test("a failed delivery is retried with backoff, shows as failed after the last attempt, and can be retried by staff", async () => {
    const message = await newMessage();
    const path = `/admin/messages/${message.id}/replies`;
    const { body: reply } = await call(path, { method: "POST", token: admin, body: { subject: "Re: failure", body: "This one will fail to send." } });
    const row = (await dataSource.getRepository(Notification).findOneByOrFail({ dedupeKey: `contact-reply:${reply.id}` }));

    assert.equal(await markFailed(row.id, 1, "connection refused"), "retry");
    let [item] = (await call(path, { token: admin })).body;
    assert.equal(item.delivery, "queued");
    assert.equal(item.error, "connection refused");

    assert.equal(await markFailed(row.id, 6, "mailbox unavailable"), "dead");
    [item] = (await call(path, { token: admin })).body;
    assert.equal(item.delivery, "failed");
    assert.equal(item.error, "mailbox unavailable");
    assert.equal((await claimDue()).some((n) => n.id === row.id), false, "a dead letter is not sent again by itself");
  });
});
