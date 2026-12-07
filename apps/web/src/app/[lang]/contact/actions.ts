"use server";

export type ContactState = { status: "idle" | "success" | "error" };

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function readField(formData: FormData, name: string): string {
  return String(formData.get(name) ?? "").trim();
}

/** Validates the contact form. TODO(api): POST /api/v1/contact to save it to the admin inbox. */
export async function sendContactMessage(_prev: ContactState, formData: FormData): Promise<ContactState> {
  const name = readField(formData, "name");
  const email = readField(formData, "email");
  const message = readField(formData, "message");

  const isValid = name.length > 1 && emailPattern.test(email) && message.length > 4;
  return { status: isValid ? "success" : "error" };
}
