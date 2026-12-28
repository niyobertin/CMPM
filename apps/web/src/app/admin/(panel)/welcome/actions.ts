"use server";

import { redirect } from "next/navigation";
import { sessionToken } from "@/auth/session";
import { api } from "@/lib/api";

export async function keepPasswordAction(): Promise<void> {
  await api("/auth/password/keep", { method: "POST", token: await sessionToken() });
  redirect("/admin");
}
