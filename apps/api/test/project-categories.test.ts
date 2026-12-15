import "./setup";
import assert from "node:assert/strict";
import { after, before, describe, test } from "node:test";
import { dataSource } from "../src/data-source";
import { Donation } from "../src/entities";
import { call, INTERNAL, staff, startApi, stopApi, validDonation } from "./helpers";

const project = (category: string, audience = "both", title = "Widow Support") => ({
  status: "published",
  data: {
    title: { en: title },
    summary: { en: "Helping widows." },
    body: { en: "Details." },
    category,
    audience,
    focus: "shelter",
    location: { en: "Kigali" },
    status: "ongoing",
    image: { src: "/images/ministry/home_build_6.jpg", alt: { en: "A house" } },
    gallery: [],
  },
});

describe("project categories", () => {
  let editor = "";
  let viewer = "";
  before(async () => {
    await startApi();
    editor = await staff("editor");
    viewer = await staff("viewer");
  });
  after(stopApi);

  test("the six starting categories are public, in menu order", async () => {
    const { body } = await call("/project-categories");
    assert.deepEqual(body.map((c: { slug: string }) => c.slug), ["sponsorship", "widows", "empowerment", "evangelism", "shelter", "food-distribution"]);
  });

  test("a project needs a category from the list", async () => {
    const missing = await call("/admin/content/programmes", { method: "POST", token: editor, body: project("") });
    assert.equal(missing.status, 400);
    assert.ok(missing.body.fields.category);
    const unknown = await call("/admin/content/programmes", { method: "POST", token: editor, body: project("made-up") });
    assert.equal(unknown.status, 400);
    assert.ok(unknown.body.fields.category);
    assert.equal((await call("/admin/content/programmes", { method: "POST", token: editor, body: project("widows") })).status, 201);
  });

  test("a project must say who sees it", async () => {
    const bad = await call("/admin/content/programmes", { method: "POST", token: editor, body: project("shelter", "mars", "House Building") });
    assert.equal(bad.status, 400);
    assert.ok(bad.body.fields.audience);
    const ok = await call("/admin/content/programmes", { method: "POST", token: editor, body: project("shelter", "rwanda", "House Building") });
    assert.equal(ok.status, 201);
    const listed = (await call("/content/programmes")).body.find((p: { slug: string }) => p.slug === "house-building");
    assert.equal(listed.data.audience, "rwanda");
    assert.equal(listed.data.category, "shelter");
  });

  test("staff add, rename, reorder and switch categories; the public list follows", async () => {
    const created = await call("/admin/project-categories", { method: "POST", token: editor, body: { name: { en: "Health Care" } } });
    assert.equal(created.status, 201);
    assert.equal(created.body.slug, "health-care");
    assert.equal((await call("/admin/project-categories", { method: "POST", token: editor, body: { name: { en: "Health Care" } } })).status, 400);

    // New category is usable on a project straight away.
    assert.equal((await call("/admin/content/programmes", { method: "POST", token: editor, body: project("health-care", "both", "Clinic Days") })).status, 201);

    const renamed = await call(`/admin/project-categories/${created.body.id}`, { method: "PUT", token: editor, body: { name: { en: "Health", fr: "Santé" }, active: true } });
    assert.equal(renamed.body.name.fr, "Santé");
    assert.equal(renamed.body.slug, "health-care");

    await call(`/admin/project-categories/${created.body.id}/move`, { method: "POST", token: editor, body: { direction: "up" } });
    const order = (await call("/project-categories")).body.map((c: { slug: string }) => c.slug);
    assert.equal(order.indexOf("health-care"), order.length - 2);

    await call(`/admin/project-categories/${created.body.id}/active`, { method: "PATCH", token: editor, body: { active: false } });
    assert.ok(!(await call("/project-categories")).body.some((c: { slug: string }) => c.slug === "health-care"));
    const refused = await call("/admin/content/programmes", { method: "POST", token: editor, body: project("health-care", "both", "Another") });
    assert.equal(refused.status, 400);
    // A project that already has the switched-off category can still be edited.
    const clinic = (await call("/admin/content/programmes", { token: editor })).body.find((p: { slug: string }) => p.slug === "clinic-days");
    assert.equal((await call(`/admin/content/programmes/${clinic.id}`, { method: "PUT", token: editor, body: project("health-care", "both", "Clinic Days") })).status, 200);
  });

  test("a category with projects can't be deleted; an empty one can", async () => {
    const all = (await call("/admin/project-categories", { token: editor })).body;
    const widows = all.find((c: { slug: string }) => c.slug === "widows");
    assert.equal(widows.projects, 1);
    assert.equal((await call(`/admin/project-categories/${widows.id}`, { method: "DELETE", token: editor })).status, 400);
    const food = all.find((c: { slug: string }) => c.slug === "food-distribution");
    assert.equal((await call(`/admin/project-categories/${food.id}`, { method: "DELETE", token: editor })).status, 204);
  });

  test("viewers can read categories but not change them; the public list needs no sign-in", async () => {
    assert.equal((await call("/admin/project-categories", { token: viewer })).status, 200);
    assert.equal((await call("/admin/project-categories", { method: "POST", token: viewer, body: { name: { en: "Nope" } } })).status, 403);
    assert.equal((await call("/admin/project-categories")).status, 401);
  });
});

describe("mobile money by country", () => {
  before(startApi);
  after(stopApi);

  test("a Ugandan number is checked against Uganda's format and stored with its country", async () => {
    const created = await call("/donations", { method: "POST", headers: INTERNAL, body: { ...validDonation, currency: "USD", amount: "50", country: "UG", phone: "0772 123 456", method: "mtn_momo" } });
    assert.equal(created.status, 201, JSON.stringify(created.body));
    const donation = await dataSource.getRepository(Donation).findOneByOrFail({ reference: created.body.reference });
    assert.equal(donation.payerPhone, "256772123456");
    assert.equal(donation.payerCountry, "UG");
  });

  test("a number that isn't valid for the chosen country is refused, and unsupported networks are refused", async () => {
    const wrongCountry = await call("/donations", { method: "POST", headers: INTERNAL, body: { ...validDonation, currency: "USD", amount: "50", country: "KE", phone: "0212345678", method: "airtel_money" } });
    assert.equal(wrongCountry.status, 400);
    assert.equal(wrongCountry.body.fields.phone, "phone");
    const noMtn = await call("/donations", { method: "POST", headers: INTERNAL, body: { ...validDonation, currency: "USD", amount: "50", country: "KE", phone: "0712345678", method: "mtn_momo" } });
    assert.equal(noMtn.status, 400);
    assert.equal(noMtn.body.fields.method, "countryMethod");
    const airtel = await call("/donations", { method: "POST", headers: INTERNAL, body: { ...validDonation, currency: "USD", amount: "50", country: "KE", phone: "0712345678", method: "airtel_money" } });
    assert.equal(airtel.status, 201, JSON.stringify(airtel.body));
  });

  test("donations without a country keep working as Rwanda", async () => {
    const created = await call("/donations", { method: "POST", headers: INTERNAL, body: { ...validDonation } });
    assert.equal(created.status, 201);
    const donation = await dataSource.getRepository(Donation).findOneByOrFail({ reference: created.body.reference });
    assert.equal(donation.payerCountry, "RW");
    assert.equal(donation.payerPhone, "250781234567");
  });

  test("the country list says which networks work where", async () => {
    const { body } = await call("/donations/momo-countries");
    const rwanda = body.find((c: { code: string }) => c.code === "RW");
    assert.deepEqual(rwanda.methods.sort(), ["airtel_money", "mtn_momo"]);
    assert.equal(rwanda.currency, "RWF");
    assert.deepEqual(body.find((c: { code: string }) => c.code === "KE").methods, ["airtel_money"]);
  });
});
