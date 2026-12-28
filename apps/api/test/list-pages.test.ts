import "./setup";
import assert from "node:assert/strict";
import { after, before, describe, test } from "node:test";
import { call, staff, startApi, stopApi } from "./helpers";

type Page = { all: unknown[]; pages: { all: { items: unknown[]; total: number; page: number; pageSize: number } } };

describe("list pages", () => {
  before(startApi);
  after(stopApi);

  test("the API answers one page of a list, and the plain list without ?pages", async () => {
    const admin = await staff("admin", "admin-pages@test.local");
    await staff("finance", "finance-pages@test.local");
    const plain = (await call("/admin/users", { token: admin })).body as unknown[];
    assert.ok(Array.isArray(plain) && plain.length >= 2);
    const { pages } = (await call("/admin/users?pages=all:2:1,constructor:1:1", { token: admin })).body as Page;
    assert.deepEqual([pages.all.items.length, pages.all.total, pages.all.page], [1, plain.length, 2]);
    assert.deepEqual(Object.keys(pages), ["all"]);
    assert.equal(((await call("/admin/users?pages=all:99:1", { token: admin })).body as Page).pages.all.page, plain.length);
    assert.equal((await call("/admin/users?pages=all:1:1")).status, 401);
  });
});
