import type { Role } from "./enums";

/** What each staff role may do. Checked on the server for every page and action. */
const grants = {
  "content:read": ["admin", "editor", "finance", "viewer"],
  "content:write": ["admin", "editor"],
  "media:write": ["admin", "editor"],
  "inbox:read": ["admin", "editor"],
  "inbox:write": ["admin", "editor"],
  "settings:write": ["admin"],
  "users:manage": ["admin"],
  "audit:read": ["admin"],
  "donations:read": ["admin", "finance"],
  "donations:write": ["admin", "finance"],
  "sponsorship:read": ["admin", "editor", "finance"],
  "sponsorship:write": ["admin", "editor"],
  "delivery:read": ["admin", "finance"],
  "delivery:write": ["admin"],
} as const satisfies Record<string, readonly Role[]>;

export type Permission = keyof typeof grants;

export function can(role: Role, permission: Permission): boolean {
  return (grants[permission] as readonly Role[]).includes(role);
}

export const roleLabels: Record<Role, string> = {
  admin: "Administrator",
  editor: "Content editor",
  finance: "Finance",
  viewer: "Read only",
};

export const roleDescriptions: Record<Role, string> = {
  admin: "Everything, including staff accounts, settings and the audit log.",
  editor: "Content, media, messages, newsletter subscribers and student profiles.",
  finance: "Donations, gifts, reports and sponsorship funding; read-only content.",
  viewer: "Read-only access to content.",
};
