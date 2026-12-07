import "server-only";
import { redirect } from "next/navigation";
import { can, type Permission } from "@cmp/shared/permissions";
import { getSessionUser, type StaffUser } from "./session";

/** For admin pages and actions: the signed-in user, or a redirect to the login page. */
export async function requireUser(): Promise<StaffUser> {
  const user = await getSessionUser();
  if (!user) redirect("/admin/login");
  return user;
}

/** Like `requireUser`, but also sends users without `permission` back to the dashboard. */
export async function requirePermission(permission: Permission): Promise<StaffUser> {
  const user = await requireUser();
  if (!can(user.role, permission)) redirect("/admin?denied=1");
  return user;
}
