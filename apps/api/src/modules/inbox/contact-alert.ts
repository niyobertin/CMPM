import { config } from "../../config";
import { staffAlertEmail } from "../email/templates";
import { notifyStaff } from "../notifications/staff";

type Contact = { id: string; name: string; email: string; phone: string | null; subject: string; message: string };

/** Everyone who may read the inbox hears about each new contact message (bell + email, retried), once per message. */
export async function alertStaffOfContact(contact: Contact): Promise<void> {
  const link = `/admin/messages?status=new`;
  await notifyStaff({
    event: "message.contact",
    dedupeKey: `message.contact:${contact.id}`,
    title: `New message from ${contact.name}`,
    body: contact.message.slice(0, 140),
    link,
    email: (user) =>
      staffAlertEmail({
        staffName: user.name,
        headline: `New contact message from ${contact.name}`,
        details: [["From", `${contact.name} <${contact.email}>`], ["Phone", contact.phone ?? ""], ["Topic", contact.subject], ["Message", contact.message.slice(0, 600)]],
        url: `${config.siteUrl}${link}`,
        cta: "Open and reply",
      }),
  });
}
