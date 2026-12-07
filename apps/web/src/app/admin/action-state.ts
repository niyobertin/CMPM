/** Result returned by admin server actions to `useActionState`. */
export type ActionState = {
  ok?: boolean;
  message?: string;
  errors?: Record<string, string>;
};

export const initialActionState: ActionState = {};

export function failure(message: string, errors?: Record<string, string>): ActionState {
  return { ok: false, message, errors };
}

export function success(message: string): ActionState {
  return { ok: true, message };
}

