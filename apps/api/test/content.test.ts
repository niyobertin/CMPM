import "./setup";
import assert from "node:assert/strict";
import { after, before, describe, test } from "node:test";
import { call, staff, startApi, stopApi } from "./helpers";

const article = {
  status: "draft",
  data: {
    title: { en: "Three new homes", fr: "Trois nouvelles maisons" },
    excerpt: { en: "Families moved in." },
    body: { en: "Paragraph one.\n\nParagraph two." },
    publishedAt: "2026-12-01",
    focus: "shelter",
    image: { src: "/images/ministry/home_build_6.jpg", alt: { en: "A new house" } },
    featured: false,
  },
};

describe("content (CMS)", () => {
  let editor = "";
  before(async () => {
    await startApi();
    editor = await staff("editor");
  });
  after(stopApi);

  test("rejects missing required fields with per-field messages", async () => {
    const response = await call("/admin/content/news", { method: "POST", token: editor, body: { status: "draft", data: { title: { en: "" } } } });
    assert.equal(response.status, 400);
    assert.ok(response.body.fields.title);
    assert.ok(response.body.fields.image);
  });

  test("drafts stay hidden; publishing makes them public; slugs are unique", async () => {
    const created = await call("/admin/content/news", { method: "POST", token: editor, body: article });
    assert.equal(created.status, 201);
    assert.equal(created.body.slug, "three-new-homes");
    assert.equal((await call("/content/news")).body.length, 0);

    await call(`/admin/content/news/${created.body.id}/status`, { method: "PATCH", token: editor, body: { status: "published" } });
    const published = await call("/content/news");
    assert.equal(published.body.length, 1);
    assert.equal(published.body[0].data.title.fr, "Trois nouvelles maisons");

    const duplicate = await call("/admin/content/news", { method: "POST", token: editor, body: { ...article, slug: "three-new-homes" } });
    assert.equal(duplicate.status, 400);
    assert.ok(duplicate.body.fields.slug);
  });

  test("viewers cannot edit", async () => {
    const viewer = await staff("viewer");
    assert.equal((await call("/admin/content/news", { method: "POST", token: viewer, body: article })).status, 403);
  });
});
