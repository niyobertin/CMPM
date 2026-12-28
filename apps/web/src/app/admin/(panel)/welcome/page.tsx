import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { requireUser } from "@/auth/guard";
import { PageHeader } from "@/components/admin/page-header";
import { Panel } from "@/components/admin/panel";
import { SubmitButton } from "@/components/admin/submit-button";
import { PasswordForm } from "../account/password-form";
import { keepPasswordAction } from "./actions";

export const metadata: Metadata = { title: "Welcome" };

/** Shown after signing in with a password an administrator chose or generated. */
export default async function WelcomePage() {
  const user = await requireUser();
  if (!user.passwordTemporary) redirect("/admin");
  return (
    <>
      <PageHeader title={`Welcome, ${user.name}`} />
      <Panel title="Your password">
        <p className="mb-5 max-w-prose text-body text-ink-600">You signed in with a password that was emailed or shared with you. We recommend choosing your own, but you can keep this one.</p>
        <div className="flex flex-wrap items-center gap-3">
          <PasswordForm />
          <form action={keepPasswordAction}>
            <SubmitButton variant="outline" size="sm" pendingLabel="Saving…">Keep this password</SubmitButton>
          </form>
        </div>
      </Panel>
    </>
  );
}
