import "./setup";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { describe, test } from "node:test";
import { normalizeRwandaPhone, toMinor } from "@cmp/shared/donations/config";
import { fundingStatus } from "@cmp/shared/sponsorship";
import { pick, primaryText } from "@cmp/shared/localized";
import { matchesAll, searchTerms } from "@cmp/shared/search";
import { slugify } from "@cmp/shared/validation";
import { validateData } from "../src/modules/content/content.service";
import { mapPaypackStatus, statusFromEvents, verifyPaypackSignature } from "../src/modules/donations/providers/paypack";
import { signReference, verifyReference } from "../src/modules/donations/tokens";
import { newsletterEmail, unsubscribeToken, verifyUnsubscribe } from "../src/modules/email/newsletter";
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
    const created = { event_kind: "transaction:created", created_at: "2026-01-01T10:00:00Z", data: { status: "pending" } };
    const processed = (status: string) => ({ event_kind: "transaction:processed", created_at: "2026-01-01T10:01:00Z", data: { status } });
    assert.equal(statusFromEvents([processed("failed"), created]), "failed");
    assert.equal(statusFromEvents([processed("successful"), created]), "succeeded");
    assert.equal(statusFromEvents([created]), "pending");
    assert.equal(statusFromEvents(undefined), "pending");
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

  test("articles can be written in any one language; editor HTML is cleaned", () => {
    const article = {
      title: { en: "", rw: "Amazi meza" },
      excerpt: { en: "", rw: "Incamake" },
      body: { en: "<p></p>", rw: '<h2>Umutwe</h2><p onclick="x()">Inkuru <script>alert(1)</script><a href="javascript:x()">link</a></p>' },
      focus: "water",
      image: { src: "/images/a.jpg", alt: { en: "" } },
      featured: false,
    };
    const data = validateData("news", article) as { body: { en: string; rw: string }; title: { en: string; rw: string } };
    assert.equal(data.body.en, "");
    assert.equal(data.body.rw, "<h2>Umutwe</h2><p>Inkuru <a target=\"_blank\" rel=\"noopener noreferrer\">link</a></p>");
    assert.equal(primaryText(data.title), "Amazi meza");
    assert.equal(pick(data.title, "fr"), "Amazi meza");
    assert.throws(() => validateData("news", { ...article, title: { en: " " } }));
  });

  test("event times come from the pickers as a start and optional end", () => {
    const event = { title: { en: "E" }, summary: { en: "S" }, body: { en: "<p>B</p>" }, startsAt: "2026-12-20", location: { en: "L" }, image: { src: "/a.jpg", alt: { en: "" } } };
    for (const time of ["09:00 – 14:00", "09:00", ""]) assert.equal((validateData("events", { ...event, time }) as { time: string }).time, time);
    for (const time of ["14:00 – 09:00", "9am", "25:00"]) assert.throws(() => validateData("events", { ...event, time }));
  });

  test("team contacts: optional, but a real email and phone number when given", () => {
    const member = { name: { en: "N" }, role: { en: "R" }, photo: null };
    const ok = validateData("team", { ...member, email: "grace@cmp.org", phone: "+250 788 123 456" }) as { email: string; phone: string };
    assert.deepEqual([ok.email, ok.phone], ["grace@cmp.org", "+250 788 123 456"]);
    assert.doesNotThrow(() => validateData("team", { ...member, email: "", phone: "" }));
    assert.throws(() => validateData("team", { ...member, email: "grace@", phone: "" }));
    assert.throws(() => validateData("team", { ...member, email: "", phone: "call me" }));
    assert.throws(() => validateData("team", { ...member, email: "", phone: "12" }));
  });

  test("formatted newsletters become safe, styled emails with a readable text copy", () => {
    const body = '<h2>Christmas news</h2><p>We gave <strong>300</strong> families food.<script>alert(1)</script></p><ul><li><p>Flour</p></li><li><p>Rice</p></li></ul><p><a href="https://cmp.example/news">Read more</a></p>';
    const email = newsletterEmail({ subject: "S", body }, { email: "r@test.local", locale: "en" });
    assert.ok(email.html.includes('<h2 style="font-size:22px'));
    assert.ok(email.html.includes("<strong>300</strong>"));
    assert.ok(!email.html.includes("<script"));
    assert.ok(email.text.includes("Christmas news\n"));
    assert.ok(email.text.includes("• Flour"));
    assert.ok(email.text.includes("Read more (https://cmp.example/news)"));
    const plain = newsletterEmail({ subject: "S", body: "Hello\n\nSee https://cmp.example" }, { email: "r@test.local", locale: "en" });
    assert.ok(plain.html.includes("<p>Hello</p>") && plain.text.startsWith("Hello"));
  });
});

describe("countedDonations", () => {
  test("counts every confirmed gift, test-mode or not, with an optional table alias", async () => {
    const { countedDonations } = await import("../src/modules/sponsorship/funding");
    assert.equal(countedDonations(), "status = 'succeeded'");
    assert.equal(countedDonations("d"), "d.status = 'succeeded'");
  });
});

describe("site search", () => {
  test("terms ignore case, accents and one-letter words; every word must match", () => {
    assert.deepEqual(searchTerms("  Écoles  A clean-Water "), ["ecoles", "clean", "water"]);
    assert.deepEqual(searchTerms("a"), []);
    assert.equal(matchesAll("Clean water for Nyange school", searchTerms("water nyange")), true);
    assert.equal(matchesAll("Clean water for Nyange school", searchTerms("water kigali")), false);
    assert.equal(matchesAll("École de Nyange", searchTerms("ecole")), true);
    assert.equal(matchesAll("anything", []), false);
  });
});
