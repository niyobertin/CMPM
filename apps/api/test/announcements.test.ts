import "./setup";
import assert from "node:assert/strict";
import { after, before, describe, test } from "node:test";
import { config } from "../src/config";
import { dataSource } from "../src/data-source";
import { NewsletterCampaign } from "../src/entities";
import { announcementEmail, isCurrent } from "../src/modules/email/announcement-email";
import { call, INTERNAL, staff, startApi, stopApi } from "./helpers";

const event = {
  status: "published",
  data: {
    title: { en: "Community open day", rw: "Umunsi w'abaturage" },
    summary: { en: "Meet the families and see the new homes." },
    body: { en: "<p>Join us.</p>" },
    startsAt: "2099-03-14",
    time: "10:00",
    location: { en: "Kigali" },
    image: { src: "/images/ministry/home_build_6.jpg", alt: { en: "A new house" } },
  },
};

const history = () => dataSource.getRepository(NewsletterCampaign).find({ order: { createdAt: "ASC" } });

async function waitForSent(count: number): Promise<NewsletterCampaign[]> {
  for (let attempt = 0; attempt < 50; attempt += 1) {
    const rows = await history();
    if (rows.length >= count && rows.every((row) => row.status === "sent")) return rows;
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  return history();
}

describe("announcement email", () => {
  test("links to the entry on the configured site, in the subscriber's language", () => {
    const email = announcementEmail({ type: "events", slug: "open-day", data: event.data }, { email: "a@test.local", locale: "rw" });
    assert.equal(email.subject, "Igikorwa gishya: Umunsi w'abaturage");
    assert.ok(email.html.includes(`href="${config.siteUrl}/rw/events/open-day"`));
    assert.ok(email.text.includes(`${config.siteUrl}/rw/events/open-day`));
    assert.ok(email.html.includes(`${config.siteUrl}/images/ministry/home_build_6.jpg`));
    assert.ok(email.headers?.["List-Unsubscribe"]?.includes("/rw/newsletter/unsubscribe"));
  });

  test("campaigns link to the donate page with the campaign chosen", () => {
    const email = announcementEmail({ type: "campaigns", slug: "roofs & rain", data: { title: { en: "Roofs" }, summary: { en: "Before the rains." } } }, { email: "a@test.local", locale: "fr" });
    assert.ok(email.text.includes(`${config.siteUrl}/fr/donate?purpose=campaign&campaign=roofs%20%26%20rain`));
  });

  test("past events and ended campaigns are not announced", () => {
    assert.equal(isCurrent({ type: "events", data: { startsAt: "2020-01-01" } }), false);
    assert.equal(isCurrent({ type: "campaigns", data: { endsOn: "2020-01-01" } }), false);
    assert.equal(isCurrent({ type: "campaigns", data: {} }), true);
  });
});

describe("announcing new events and campaigns", () => {
  let editor = "";
  before(async () => {
    await startApi();
    editor = await staff("editor");
    for (const [email, locale] of [["one@test.local", "en"], ["two@test.local", "rw"]]) {
      await call("/newsletter", { method: "POST", headers: INTERNAL, body: { email, locale } });
    }
  });
  after(stopApi);

  test("publishing emails every subscriber once; later edits do not resend", async () => {
    const created = await call("/admin/content/events", { method: "POST", token: editor, body: event });
    assert.equal(created.status, 201, JSON.stringify(created.body));
    const [sent] = await waitForSent(1);
    assert.equal(sent.recipients, 2);
    assert.equal(sent.delivered, 2);
    assert.equal(sent.subject, "New event: Community open day");

    await call(`/admin/content/events/${created.body.id}`, { method: "PUT", token: editor, body: { ...event, slug: created.body.slug } });
    await call(`/admin/content/events/${created.body.id}/status`, { method: "PATCH", token: editor, body: { status: "draft" } });
    await call(`/admin/content/events/${created.body.id}/status`, { method: "PATCH", token: editor, body: { status: "published" } });
    await new Promise((resolve) => setTimeout(resolve, 300));
    assert.equal((await history()).length, 1);
  });

  test("a draft is announced when it is first published", async () => {
    const draft = { ...event, status: "draft", data: { ...event.data, title: { en: "Harvest service" } } };
    const created = await call("/admin/content/events", { method: "POST", token: editor, body: draft });
    await new Promise((resolve) => setTimeout(resolve, 200));
    assert.equal((await history()).length, 1);
    await call(`/admin/content/events/${created.body.id}/status`, { method: "PATCH", token: editor, body: { status: "published" } });
    const rows = await waitForSent(2);
    assert.equal(rows.at(-1)?.subject, "New event: Harvest service");
  });

  test("an ended campaign is published without an email", async () => {
    const before = (await history()).length;
    await call("/admin/content/campaigns", { method: "POST", token: editor, body: { status: "published", data: { title: { en: "Old drive" }, summary: { en: "Done." }, currency: "RWF", endsOn: "2020-01-01" } } });
    await new Promise((resolve) => setTimeout(resolve, 200));
    assert.equal((await history()).length, before);
  });
});
