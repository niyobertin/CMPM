import "server-only";
import { ApiError } from "@/lib/api";
import { failure, type ActionState } from "./action-state";

/** Turns an API validation error into a form result; anything else (including redirects) is re-thrown. */
export async function fromApi(run: () => Promise<ActionState>): Promise<ActionState> {
  try {
    return await run();
  } catch (error) {
    if (error instanceof ApiError && error.status < 500) return failure(error.message, error.fields);
    throw error;
  }
}

/** For fire-and-forget form actions: ignores API refusals (e.g. "keep one administrator") but re-throws redirects. */
export function ignoreApiRefusal(error: unknown): void {
  if (error instanceof ApiError && error.status < 500) return;
  throw error;
}
