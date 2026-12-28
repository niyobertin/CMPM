import "./setup";
import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { after, before, test } from "node:test";
import { dataSource } from "../src/data-source";
import { Donation } from "../src/entities";
import { changeDonationStatus } from "../src/modules/donations/lifecycle";
import { sendQueuedMessages } from "../src/modules/notifications/sender";
import { call, INTERNAL, startApi, stopApi, validDonation } from "./helpers";

before(startApi);
after(stopApi);

/** The newest email saved for `to` (tests run without SMTP, so mail is written to disk). */
async function newestEmail(to: string): Promise<string> {
  const dir = path.resolve(process.cwd(), process.env.MAIL_PREVIEW_DIR!);
  const name = (await readdir(dir)).filter((file) => file.endsWith(`-${to}.eml`)).sort().at(-1);
  assert.ok(name, `no email to ${to}`);
  return readFile(path.join(dir, name), "utf8");
}

test("the confirmation email carries the receipt as a PNG image", async () => {
  const email = "receipt@test.local";
  const created = await call("/donations", { method: "POST", body: { ...validDonation, email }, headers: INTERNAL });
  assert.equal(created.status, 201, JSON.stringify(created.body));
  const donation = await dataSource.getRepository(Donation).findOneByOrFail({ reference: created.body.reference });
  await changeDonationStatus(donation.id, { status: "succeeded", source: "provider" });
  await sendQueuedMessages();
  const message = await newestEmail(email);
  assert.match(message, new RegExp(`filename=receipt-${donation.reference}\\.png`));
  assert.match(message, /Content-Type: image\/png/);
});
