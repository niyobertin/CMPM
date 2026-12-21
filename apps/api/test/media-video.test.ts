import "./setup";
import assert from "node:assert/strict";
import { access, rm } from "node:fs/promises";
import path from "node:path";
import { after, before, describe, test } from "node:test";
import { looksLikeVideo, videoUploadProblem } from "@cmp/shared/uploads";
import { apiBase, call, staff, startApi, stopApi, upload } from "./helpers";

let admin: string;
let editor: string;
let viewer: string;

/** A tiny file that starts like a real MP4 ("ftyp" at byte 4) or WebM (EBML header). */
const mp4 = () => Buffer.concat([Buffer.from([0, 0, 0, 24]), Buffer.from("ftypisom"), Buffer.alloc(40)]);
const webm = () => Buffer.concat([Buffer.from([0x1a, 0x45, 0xdf, 0xa3]), Buffer.alloc(60)]);

function form(bytes: Buffer, type: string, name: string, alt = "A short clip") {
  const body = new FormData();
  body.set("file", new File([new Uint8Array(bytes)], name, { type }));
  body.set("alt", JSON.stringify({ en: alt }));
  return body;
}

before(async () => {
  await rm(path.resolve(".uploads"), { recursive: true, force: true });
  await startApi();
  admin = await staff("admin");
  editor = await staff("editor");
  viewer = await staff("viewer");
});
after(stopApi);

describe("video uploads", () => {
  test("the type and size rules are shared with the dashboard", () => {
    assert.equal(videoUploadProblem({ type: "video/mp4", size: 5_000_000 }), null);
    assert.match(videoUploadProblem({ type: "video/quicktime", size: 5 }) ?? "", /MP4 or WebM/);
    assert.match(videoUploadProblem({ type: "video/webm", size: 200 * 1024 * 1024 }) ?? "", /limit is 100 MB/);
    assert.equal(looksLikeVideo(mp4(), "video/mp4"), true);
    assert.equal(looksLikeVideo(Buffer.from("not a video at all"), "video/mp4"), false);
    assert.equal(looksLikeVideo(webm(), "video/webm"), true);
  });

  test("editors upload MP4 and WebM; they appear in the library as videos and stream with Range support", async () => {
    const saved = await upload("/admin/media", form(mp4(), "video/mp4", "clip.mp4"), editor);
    assert.equal(saved.status, 201);
    assert.equal(saved.body.kind, "video");
    assert.match(saved.body.url, /\/media\/[0-9a-f-]+\.mp4$/);
    assert.equal((await upload("/admin/media", form(webm(), "video/webm", "clip.webm"), editor)).status, 201);

    const library = await call("/admin/media", { token: viewer });
    assert.equal(library.body.filter((item: { kind: string }) => item.kind === "video").length, 2);

    const file = new URL(saved.body.url).pathname.replace(/^\/media\//, "");
    const range = await fetch(`${apiBase().replace("/api/v1", "")}/media/${file}`, { headers: { Range: "bytes=0-7" } });
    assert.equal(range.status, 206);
    assert.equal(range.headers.get("content-type"), "video/mp4");
    assert.equal((await range.arrayBuffer()).byteLength, 8);
  });

  test("anything else is refused: wrong type, a renamed file, no permission", async () => {
    assert.equal((await upload("/admin/media", form(Buffer.from("plain text"), "video/mp4", "fake.mp4"), editor)).status, 400, "not really a video");
    assert.equal((await upload("/admin/media", form(mp4(), "video/quicktime", "clip.mov"), editor)).status, 400, "unsupported type");
    assert.equal((await upload("/admin/media", form(Buffer.from("MZ"), "application/x-msdownload", "run.exe"), editor)).status, 400);
    assert.equal((await upload("/admin/media", form(mp4(), "video/mp4", "clip.mp4"), viewer)).status, 403);
  });

  test("direct upload: without Cloudinary the API says to upload through it; registering is refused", async () => {
    const signed = await call("/admin/media/video/sign", { method: "POST", token: admin });
    assert.equal(signed.status, 200);
    assert.equal(signed.body.mode, "server");
    const registered = await call("/admin/media/video/register", { method: "POST", token: admin, body: { publicId: "cmp/media/abcdef123456", alt: { en: "x" } } });
    assert.equal(registered.status, 400);
    assert.equal((await call("/admin/media/video/sign", { method: "POST", token: viewer })).status, 403);
  });

  test("deleting a video removes the file", async () => {
    const saved = await upload("/admin/media", form(mp4(), "video/mp4", "gone.mp4"), admin);
    const name = new URL(saved.body.url).pathname.replace(/^\/media\//, "");
    await access(path.resolve(".uploads", name));
    assert.equal((await call(`/admin/media/${saved.body.id}`, { method: "DELETE", token: admin })).status, 204);
    await assert.rejects(access(path.resolve(".uploads", name)));
    assert.equal((await fetch(`${apiBase().replace("/api/v1", "")}/media/${name}`)).status, 404);
  });

  test("traversal names never reach the disk", async () => {
    assert.equal((await fetch(`${apiBase().replace("/api/v1", "")}/media/..%2F..%2Fpackage.json`)).status, 404);
  });
});
