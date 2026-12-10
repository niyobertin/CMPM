import { config } from "../../config";
import { Gift } from "../../entities";
import { button, escape, layout } from "../email/templates";
import { notifyStaff } from "../notifications/staff";

/** Finance and admins hear about every new in-kind offer (bell + email), so no offer waits unseen. */
export async function alertStaffOfGiftOffer(gift: Gift, giver: string): Promise<void> {
  const items = `${gift.quantity} ${gift.unit} · ${gift.description}`;
  const link = `/admin/gifts/${gift.id}`;
  await notifyStaff({
    permission: "donations:read",
    kind: "gift-offer",
    title: `New in-kind offer from ${giver}`,
    body: items.slice(0, 140),
    link,
    email: (user) => offerEmail({ staffName: user.name, giver, items, reference: gift.reference, url: `${config.siteUrl}${link}` }),
  });
}

type OfferEmail = { staffName: string; giver: string; items: string; reference: string; url: string };

function offerEmail(e: OfferEmail): { subject: string; html: string; text: string } {
  const html = layout(
    `<p>Hello ${escape(e.staffName)},</p><p><strong>${escape(e.giver)}</strong> offered an in-kind gift on the website (${escape(e.reference)}):</p>` +
      `<p style="margin:16px 0;padding:12px 16px;background:#f6f4ef;border-radius:8px">${escape(e.items)}</p>` +
      `<p>Please approve or decline it so the giver hears back.</p>${button(e.url, "Open the offer")}`,
  );
  const text = `Hello ${e.staffName},\n\n${e.giver} offered an in-kind gift on the website (${e.reference}):\n${e.items}\n\nOpen the offer: ${e.url}`;
  return { subject: `New in-kind offer from ${e.giver}`, html, text };
}
