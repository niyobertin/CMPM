"use client";

import { Trash2, UserCheck, UserX } from "lucide-react";
import { ActionButton } from "@/components/admin/action-button";
import { ConfirmButton } from "@/components/admin/confirm-button";
import { removeUserAction, setUserActiveAction } from "./actions";

/** Deactivate (reversible) or reactivate, and remove, for someone else's account. */
export function UserAccessButtons({ id, name, active }: { id: string; name: string; active: boolean }) {
  return (
    <>
      {active ? (
        <ConfirmButton title="Deactivate account?" message={`${name} will be signed out and can't sign in until you reactivate them.`} confirmLabel="Deactivate" pendingLabel="Deactivating…" successMessage={`${name} is deactivated.`} formAction={setUserActiveAction.bind(null, id, false)}>
          <UserX className="size-4" aria-hidden /> Deactivate
        </ConfirmButton>
      ) : (
        <ActionButton action={setUserActiveAction.bind(null, id, true)} success={`${name} can sign in again.`}>
          <UserCheck className="size-4" aria-hidden /> Reactivate
        </ActionButton>
      )}
      <ConfirmButton title="Remove account?" message={`Remove ${name}? They lose access and disappear from this list. Their past actions stay in the history.`} confirmLabel="Remove" pendingLabel="Removing…" successMessage={`${name} was removed.`} formAction={removeUserAction.bind(null, id)} className="text-danger">
        <Trash2 className="size-4" aria-hidden /> Remove
      </ConfirmButton>
    </>
  );
}
