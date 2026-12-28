import "./setup";
import assert from "node:assert/strict";
import { after, before, describe, test } from "node:test";
import { dataSource } from "../src/data-source";
import { ContactMessage } from "../src/entities";
import { call, staff, startApi, stopApi } from "./helpers";

type Page = { items: { id: string; subject?: string }[]; total: number; page: number; pageSize: number; statusCounts: Record<string, number> };

describe("paged dashboard lists", () => {
  before(startApi);
  after(stopApi);

  test("messages are filtered, ordered and paged in the database, past the old 200 limit", async () => {
    const admin = await staff("admin", "admin-lists@test.local");
    const rows = Array.from({ length: 205 }, (_, i) => ({ name: "A", email: "a@test.local", subject: `s${i}`, message: "m", locale: "en", status: i % 5 === 0 ? ("read" as const) : ("new" as const), createdAt: new Date(Date.UTC(2026, 0, 1, 0, i)) }));
    await dataSource.getRepository(ContactMessage).insert(rows);
    const read = async (query: string) => (await call(`/admin/messages?${query}`, { token: admin })).body as Page;
    const last = await read("page=3&pageSize=100");
    assert.deepEqual([last.total, last.items.length, last.page, last.items[4].subject], [205, 5, 3, "s0"]);
    assert.equal((await read("page=1&sort=oldest")).items[0].subject, "s0");
    const readOnly = await read("page=1&status=read");
    assert.deepEqual([readOnly.total, readOnly.statusCounts], [41, { new: 164, read: 41 }]);
    assert.equal((await read("page=1&from=2026-01-02")).total, 0);
  });

  test("gifts, letters and the audit log answer a page", async () => {
    const admin = await staff("admin", "admin-lists2@test.local");
    for (const path of ["/admin/gifts", "/admin/letters", "/admin/audit"]) {
      const answer = await call(`${path}?page=2&pageSize=1&from=2020-01-01&status=new`, { token: admin });
      assert.equal(answer.status, 200, path);
      assert.ok(Array.isArray((answer.body as Page).items), path);
    }
    const audit = (await call("/admin/audit?page=1&pageSize=1", { token: admin })).body as { items: unknown[]; total: number; all: number; signIns: number; people: number };
    assert.ok(audit.items.length === 1 && audit.total === audit.all && audit.signIns >= 1 && audit.people >= 1);
  });
});
