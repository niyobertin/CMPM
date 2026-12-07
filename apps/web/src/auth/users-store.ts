import "server-only";
import { and, asc, count, eq, ne } from "drizzle-orm";
import { getDb } from "@/db/client";
import { users, type Role } from "@/db/schema";

export type StaffAccount = Omit<typeof users.$inferSelect, "passwordHash">;

const publicColumns = {
  id: users.id,
  email: users.email,
  name: users.name,
  role: users.role,
  active: users.active,
  lastLoginAt: users.lastLoginAt,
  createdAt: users.createdAt,
};

export async function listUsers(): Promise<StaffAccount[]> {
  return getDb().select(publicColumns).from(users).orderBy(asc(users.name));
}

export async function findUserByEmail(email: string) {
  const [user] = await getDb().select().from(users).where(eq(users.email, email)).limit(1);
  return user;
}

export async function findUserById(id: string) {
  const [user] = await getDb().select().from(users).where(eq(users.id, id)).limit(1);
  return user;
}

export async function insertUser(values: { email: string; name: string; role: Role; passwordHash: string }) {
  const [user] = await getDb().insert(users).values(values).returning(publicColumns);
  return user;
}

export async function updateUser(id: string, values: Partial<{ role: Role; active: boolean; passwordHash: string; name: string }>) {
  await getDb().update(users).set(values).where(eq(users.id, id));
}

/** Guards against locking everyone out: true if another active administrator exists. */
export async function hasOtherActiveAdmin(exceptId: string): Promise<boolean> {
  const [{ total }] = await getDb()
    .select({ total: count() })
    .from(users)
    .where(and(eq(users.role, "admin"), eq(users.active, true), ne(users.id, exceptId)));
  return total > 0;
}
