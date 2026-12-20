import { createHash, randomBytes } from "node:crypto";
import { IsNull, MoreThan } from "typeorm";
import { config } from "../../config";
import { dataSource } from "../../data-source";
import { Donor, SponsorAccount, SponsorToken } from "../../entities";
import { HttpError } from "../../lib/http";
import { sendEmail } from "../email/mailer";
import { button, escape, layout } from "../email/templates";
import { ensureSponsorDonor } from "./sponsor-profile.service";

export const tokens = () => dataSource.getRepository(SponsorToken);
export const accounts = () => dataSource.getRepository(SponsorAccount);
export const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

const LINK_MINUTES = 30;
const SESSION_DAYS = 30;

type EmailedKind = "login" | "verify" | "reset" | "link";
export type Session = { token: string; expiresAt: string };

async function issue(email: string, kind: SponsorToken["kind"], minutes: number): Promise<string> {
  const token = randomBytes(32).toString("base64url");
  await tokens().insert({ id: hashToken(token), email, kind, expiresAt: new Date(Date.now() + minutes * 60 * 1000) });
  return token;
}

/** A 30-day portal session for this (verified) email. */
export async function startSession(email: string): Promise<Session> {
  await accounts().update({ email }, { lastLoginAt: new Date() });
  const token = await issue(email, "session", SESSION_DAYS * 24 * 60);
  return { token, expiresAt: new Date(Date.now() + SESSION_DAYS * 86_400_000).toISOString() };
}

/** Uses an emailed token once. Returns its email, or throws when it is unknown, used or expired. */
export async function consumeToken(token: string, kinds: EmailedKind[]): Promise<{ email: string; kind: EmailedKind }> {
  for (const kind of kinds) {
    const found = await tokens().findOneBy({ id: hashToken(token), kind, usedAt: IsNull(), expiresAt: MoreThan(new Date()) });
    if (found) {
      const { affected } = await tokens().update({ id: found.id, usedAt: IsNull() }, { usedAt: new Date() });
      if (affected) return { email: found.email, kind };
    }
  }
  throw new HttpError(400, "This link has expired or was already used.");
}

/** Makes sure a verified account exists for an email the person has just proved they own, and links its sponsor profile. */
export async function ensureVerifiedAccount(email: string, name?: string, locale = "en"): Promise<SponsorAccount> {
  const existing = await accounts().findOneBy({ email });
  if (existing) {
    if (!existing.emailVerifiedAt) {
      await accounts().update(existing.id, { emailVerifiedAt: new Date() });
      existing.emailVerifiedAt = new Date();
    }
    await ensureSponsorDonor(existing);
    return existing;
  }
  const donor = await dataSource.getRepository(Donor).findOneBy({ email });
  const created = await accounts().save(accounts().create({ email, name: name ?? donor?.organization ?? donor?.name ?? email.split("@")[0], emailVerifiedAt: new Date(), locale }));
  await ensureSponsorDonor(created);
  return created;
}

const copy: Record<string, Record<EmailedKind | "exists", { subject: string; text: string; cta: string }>> = {
  en: {
    login: { subject: "Your sign-in link", text: "Use this link to open your sponsor page. It works once, for 30 minutes.", cta: "Open my sponsor page" },
    verify: { subject: "Confirm your email", text: "Welcome! Please confirm your email to finish creating your sponsor account. The link works once, for 30 minutes.", cta: "Confirm my email" },
    link: { subject: "Your sponsor account is ready", text: "Comfort My People has invited you to your sponsor page. Sign in to see the children you support, your gifts and receipts. This link works once, for 30 minutes.", cta: "Open my sponsor page" },
    reset: { subject: "Choose a new password", text: "Someone asked to reset the password of your sponsor account. If it was you, use this link (30 minutes). If not, ignore this email.", cta: "Choose a new password" },
    exists: { subject: "You already have an account", text: "Someone tried to create a sponsor account with this email, but you already have one. You can sign in here, or reset your password from the sign-in page.", cta: "Sign in" },
  },
  fr: {
    login: { subject: "Votre lien de connexion", text: "Utilisez ce lien pour ouvrir votre espace parrain. Il fonctionne une fois, pendant 30 minutes.", cta: "Ouvrir mon espace parrain" },
    verify: { subject: "Confirmez votre e-mail", text: "Bienvenue ! Confirmez votre e-mail pour terminer la création de votre compte parrain. Le lien fonctionne une fois, pendant 30 minutes.", cta: "Confirmer mon e-mail" },
    link: { subject: "Votre espace parrain est prêt", text: "Comfort My People vous invite à ouvrir votre espace parrain. Connectez-vous pour voir les enfants que vous soutenez, vos dons et vos reçus. Ce lien fonctionne une fois, pendant 30 minutes.", cta: "Ouvrir mon espace parrain" },
    reset: { subject: "Choisissez un nouveau mot de passe", text: "Une demande de réinitialisation du mot de passe de votre compte parrain a été faite. Si c'est vous, utilisez ce lien (30 minutes). Sinon, ignorez cet e-mail.", cta: "Choisir un mot de passe" },
    exists: { subject: "Vous avez déjà un compte", text: "Quelqu'un a essayé de créer un compte parrain avec cet e-mail, mais vous en avez déjà un. Connectez-vous ici ou réinitialisez votre mot de passe depuis la page de connexion.", cta: "Se connecter" },
  },
  sw: {
    login: { subject: "Kiungo chako cha kuingia", text: "Tumia kiungo hiki kufungua ukurasa wako wa ufadhili. Kinafanya kazi mara moja, kwa dakika 30.", cta: "Fungua ukurasa wangu" },
    verify: { subject: "Thibitisha barua pepe yako", text: "Karibu! Thibitisha barua pepe yako ili kumaliza kufungua akaunti. Kiungo kinafanya kazi mara moja, kwa dakika 30.", cta: "Thibitisha barua pepe" },
    link: { subject: "Akaunti yako ya ufadhili iko tayari", text: "Comfort My People imekualika kwenye ukurasa wako wa ufadhili. Ingia ili kuona watoto unaowaunga mkono, michango na risiti. Kiungo hiki kinafanya kazi mara moja, kwa dakika 30.", cta: "Fungua ukurasa wangu" },
    reset: { subject: "Chagua nenosiri jipya", text: "Kuna ombi la kubadilisha nenosiri la akaunti yako. Ikiwa ni wewe, tumia kiungo hiki (dakika 30). Vinginevyo, puuza barua hii.", cta: "Chagua nenosiri jipya" },
    exists: { subject: "Tayari una akaunti", text: "Mtu alijaribu kufungua akaunti kwa barua pepe hii, lakini tayari una akaunti. Ingia hapa, au badilisha nenosiri kwenye ukurasa wa kuingia.", cta: "Ingia" },
  },
  rw: {
    login: { subject: "Umurongo wo kwinjira", text: "Koresha uyu murongo ufungure paji yawe. Ukora rimwe, mu minota 30.", cta: "Fungura paji yanjye" },
    verify: { subject: "Emeza imeri yawe", text: "Murakaza neza! Emeza imeri yawe kugira ngo urangize gufungura konti. Umurongo ukora rimwe, mu minota 30.", cta: "Emeza imeri" },
    link: { subject: "Konti yawe y'inkunga yiteguye", text: "Comfort My People yakutumiriye kuri paji yawe y'inkunga. Injira urebe abana urengera, inkunga n'inyemezabwishyu. Uyu murongo ukora rimwe, mu minota 30.", cta: "Fungura paji yanjye" },
    reset: { subject: "Hitamo ijambo ry'ibanga rishya", text: "Hari usabye guhindura ijambo ry'ibanga rya konti yawe. Niba ari wowe, koresha uyu murongo (iminota 30). Niba atari wowe, wirengagize iyi imeri.", cta: "Hitamo ijambo ry'ibanga" },
    exists: { subject: "Usanzwe ufite konti", text: "Hari ugerageje gufungura konti akoresheje iyi imeri, ariko usanzwe uyifite. Injira hano, cyangwa uhindure ijambo ry'ibanga ku paji yo kwinjira.", cta: "Injira" },
  },
};

const paths: Record<EmailedKind | "exists", string> = { login: "sponsor/my/verify", verify: "sponsor/my/verify", reset: "sponsor/my/reset", link: "sponsor/my/verify", exists: "sponsor/my" };

/** Emails a one-time link (sign in, confirm account, reset password, invite/link a guest), or the "you already have an account" note. */
export async function emailLink(email: string, kind: EmailedKind | "exists", locale: string): Promise<void> {
  const lang = locale in copy ? locale : "en";
  const text = copy[lang][kind];
  const url = new URL(`${config.siteUrl}/${lang}/${paths[kind]}`);
  if (kind !== "exists") url.searchParams.set("token", await issue(email, kind, LINK_MINUTES));
  await sendEmail({ to: email, subject: text.subject, html: layout(`<p>${escape(text.text)}</p>${button(url.toString(), text.cta)}`), text: `${text.text}\n\n${url}` });
}
