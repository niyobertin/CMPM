import "./setup";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { describe, test } from "node:test";
import { normalizeRwandaPhone, toMinor } from "@cmp/shared/donations/config";
import { fundingStatus } from "@cmp/shared/sponsorship";
import { slugify } from "@cmp/shared/validation";
import { mapPaypackStatus, verifyPaypackSignature } from "../src/modules/donations/providers/paypack";
import { signReference, verifyReference } from "../src/modules/donations/tokens";
import { unsubscribeToken, verifyUnsubscribe } from "../src/modules/email/newsletter";
import { parseStatement } from "../src/modules/settlements/statement";

describe("small rules", () => {
  test("Rwandan phone numbers are normalised; others rejected", () => {
    assert.equal(normalizeRwandaPhone("078 123 4567"), "250781234567");
    assert.equal(normalizeRwandaPhone("+250 72 111 2233"), "250721112233");
    assert.equal(normalizeRwandaPhone("12345"), null);
    assert.equal(normalizeRwandaPhone("0612345678"), null);
  });

  test("amounts use the smallest currency unit", () => {
    assert.equal(toMinor(10000, "RWF"), 10000);
    assert.equal(toMinor(25.5, "USD"), 2550);
  });

  test("funding status", () => {
    assert.equal(fundingStatus(0, 100), "needs_sponsor");
    assert.equal(fundingStatus(40, 100), "partial");
    assert.equal(fundingStatus(100, 100), "funded");
  });

  test("slugs", () => {
    assert.equal(slugify("Récupérer l'eau, ensemble!"), "recuperer-l-eau-ensemble");
  });

  test("Paypack webhook signatures: only the right secret and untouched body pass", () => {
    const body = Buffer.from('{"data":{"ref":"x","status":"successful"}}');
    const signature = createHmac("sha256", "s3cret").update(body).digest("base64");
    assert.equal(verifyPaypackSignature(body, signature, "s3cret"), true);
    assert.equal(verifyPaypackSignature(Buffer.from(body.toString().replace("successful", "failed")), signature, "s3cret"), false);
    assert.equal(verifyPaypackSignature(body, signature, "other"), false);
    assert.equal(verifyPaypackSignature(body, undefined, "s3cret"), false);
    assert.equal(mapPaypackStatus("success"), "succeeded");
    assert.equal(mapPaypackStatus("successful"), "succeeded");
    assert.equal(mapPaypackStatus("pending"), "pending");
  });

  test("signed links: donation receipts and newsletter unsubscribe", () => {
    assert.equal(verifyReference("CMP-1", signReference("CMP-1")), true);
    assert.equal(verifyReference("CMP-2", signReference("CMP-1")), false);
    assert.equal(verifyUnsubscribe("a@b.c", unsubscribeToken("a@b.c")), true);
    assert.equal(verifyUnsubscribe("x@b.c", unsubscribeToken("a@b.c")), false);
  });

  test("statement CSV parsing skips headers and blank lines", () => {
    assert.deepEqual(parseStatement('reference,amount,fee\n"CMP-1",10000,100\n\nREF-2,"5,000",\n'), [
      { reference: "CMP-1", amount: 10000, fee: 100 },
      { reference: "REF-2", amount: 5000, fee: 0 },
    ]);
  });
});
