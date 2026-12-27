import { toast } from "./toast-store";

export const actionFailedMessage = "That didn't work. Please try again.";

/** Next.js signals "go to another page" (redirect) by throwing; that means the action worked. */
function isRedirect(error: unknown): boolean {
  const digest = (error as { digest?: unknown } | null)?.digest;
  return typeof digest === "string" && digest.startsWith("NEXT_REDIRECT");
}

/** An action can answer `{ ok: false, message }` to say why it did nothing. */
function refusalOf(result: unknown): string | undefined {
  const state = result as { ok?: boolean; message?: string } | null | undefined;
  return state?.ok === false ? (state.message ?? actionFailedMessage) : undefined;
}

/**
 * Runs a server action and says how it went: a success toast when it worked (also when it
 * moves on to another page, which then still happens), an error toast when it failed.
 */
export async function runWithToast(action: () => unknown, success: string): Promise<void> {
  try {
    const refusal = refusalOf(await action());
    if (refusal) return toast.error(refusal);
    toast.success(success);
  } catch (error) {
    if (!isRedirect(error)) return toast.error(actionFailedMessage);
    toast.success(success);
    throw error;
  }
}
