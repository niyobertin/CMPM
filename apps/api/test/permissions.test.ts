import "./setup";
import assert from "node:assert/strict";
import { after, before, describe, test } from "node:test";
import { roles } from "@cmp/shared/enums";
import { can, type Permission } from "@cmp/shared/permissions";
import { call, staff, startApi, stopApi } from "./helpers";

/** Every staff page's data route and the permission that should unlock it. */
const pages: [path: string, permission: Permission][] = [
  ["/admin/content/news", "content:read"],
  ["/admin/media", "content:read"],
  ["/admin/students", "sponsorship:read"],
  ["/admin/sponsors", "sponsorship:read"],
  ["/admin/letters", "sponsorship:read"],
  ["/admin/donations", "donations:read"],
  ["/admin/donations/summary", "donations:read"],
  ["/admin/gifts", "donations:read"],
  ["/admin/reports", "donations:read"],
  ["/admin/settlements", "donations:read"],
  ["/admin/messages", "inbox:read"],
  ["/admin/subscribers", "inbox:read"],
  ["/admin/users", "users:manage"],
  ["/admin/audit", "audit:read"],
];

describe("every staff role sees all the data its permissions allow, and no more", () => {
  before(startApi);
  after(stopApi);

  for (const role of roles) {
    test(`${role}: pages open exactly when the role allows them`, async () => {
      const token = await staff(role, `matrix-${role}@test.local`);
      for (const [path, permission] of pages) {
        const response = await call(path, { token });
        const expected = can(role, permission) ? 200 : 403;
        assert.equal(response.status, expected, `${role} ${path}: expected ${expected}, got ${response.status}`);
      }
      assert.equal((await call("/admin/dashboard", { token })).status, 200); // everyone gets their landing page
    });
  }
});
