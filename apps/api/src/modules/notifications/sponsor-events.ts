import { dataSource } from "../../data-source";
import { config } from "../../config";
import { button, escape, layout } from "../email/templates";
import { notifySponsor } from "./sponsor";

type Locale = "en" | "fr" | "sw" | "rw";
const lang = (value: string): Locale => (["en", "fr", "sw", "rw"].includes(value) ? (value as Locale) : "en");

const copy: Record<Locale, { title: (child: string) => string; subject: string; text: string; cta: string }> = {
  en: { title: (c) => `New update about ${c}`, subject: "There is news about a child you support", text: "There is a new update about a child you sponsor. Sign in to your sponsor account to read it.", cta: "Open your account" },
  fr: { title: (c) => `Nouvelles de ${c}`, subject: "Des nouvelles d'un enfant que vous parrainez", text: "Il y a une nouvelle mise à jour sur un enfant que vous parrainez. Connectez-vous à votre compte pour la lire.", cta: "Ouvrir votre compte" },
  sw: { title: (c) => `Habari mpya kuhusu ${c}`, subject: "Kuna habari kuhusu mtoto unayemdhamini", text: "Kuna habari mpya kuhusu mtoto unayemdhamini. Ingia kwenye akaunti yako kuisoma.", cta: "Fungua akaunti yako" },
  rw: { title: (c) => `Amakuru mashya kuri ${c}`, subject: "Hari amakuru y'umwana mushyigikiye", text: "Hari amakuru mashya ku mwana mushyigikiye. Injira kuri konti yawe uyasome.", cta: "Fungura konti yawe" },
};

type Recipient = { email: string; locale: string };

/** Sponsors of a child: anyone with a confirmed gift for the child or a live sponsorship agreement. */
export async function sponsorsOfChild(studentId: string): Promise<Recipient[]> {
  return dataSource.query(
    `SELECT DISTINCT ON (lower(d.email)) lower(d.email) AS email, d.locale FROM donors d
     WHERE d.email IS NOT NULL AND d.archived_at IS NULL AND (
       EXISTS (SELECT 1 FROM donations x WHERE x.donor_id = d.id AND x.student_id = $1 AND x.status = 'succeeded')
       OR EXISTS (SELECT 1 FROM sponsorships s WHERE s.donor_id = d.id AND s.student_id = $1 AND s.status IN ('active','pending')))`,
    [studentId],
  );
}

/**
 * Tells each sponsor of a child about a new update. The in-app note (signed-in portal) names the child; the email
 * and nothing else leaves the portal, so it says only that there is news and never the child's name or the update.
 */
export async function notifySponsorsOfUpdate(student: { id: string; fullName: string }, update: { id: string; title: string }): Promise<number> {
  const recipients = await sponsorsOfChild(student.id);
  for (const { email, locale } of recipients) {
    const c = copy[lang(locale)];
    const html = layout(`<p>${escape(c.text)}</p>${button(`${config.siteUrl}/${lang(locale)}/sponsor/my?tab=children`, c.cta)}`);
    await notifySponsor({ event: "sponsor.child-update", email, title: c.title(student.fullName), body: update.title, link: "/sponsor/my?tab=children", dedupeKey: `child-update:${update.id}`, mail: { subject: c.subject, html, text: c.text } });
  }
  return recipients.length;
}
