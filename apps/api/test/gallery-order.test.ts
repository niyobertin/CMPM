import "./setup";
import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { call, staff, startApi, stopApi } from "./helpers";

const photo = (caption: string) => ({ status: "published", data: { caption: { en: caption }, image: { src: "/images/ministry/home_build_6.jpg", alt: { en: caption } }, tag: "community" } });
const news = { status: "published", data: { title: { en: "Older news" }, excerpt: { en: "x" }, body: { en: "y" }, publishedAt: "2026-12-01", focus: "shelter", image: { src: "/images/ministry/home_build_6.jpg", alt: { en: "a" } }, featured: false } };

let editor = "";
before(async () => {
  await startApi();
  editor = await staff("editor");
});
after(stopApi);

test("a new gallery photo goes to the front; other lists still grow at the end", async () => {
  for (const caption of ["First", "Second", "Third"]) assert.equal((await call("/admin/content/gallery", { method: "POST", token: editor, body: photo(caption) })).status, 201);
  const gallery = await call("/content/gallery");
  assert.deepEqual(gallery.body.map((entry: { data: { caption: { en: string } } }) => entry.data.caption.en), ["Third", "Second", "First"]);

  await call("/admin/content/news", { method: "POST", token: editor, body: news });
  await call("/admin/content/news", { method: "POST", token: editor, body: { ...news, data: { ...news.data, title: { en: "Newer news" } } } });
  const list = await call("/content/news");
  assert.deepEqual(list.body.map((entry: { data: { title: { en: string } } }) => entry.data.title.en), ["Older news", "Newer news"]);
});
