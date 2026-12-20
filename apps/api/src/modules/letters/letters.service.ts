import { dataSource } from "../../data-source";
import { ChildMessage, Donation, Donor, Sponsorship, Student } from "../../entities";
import { HttpError } from "../../lib/http";
import { config } from "../../config";
import { button, escape, layout } from "../email/templates";
import { notifyStaff } from "../notifications/staff";

const letters = () => dataSource.getRepository(ChildMessage);
/** A sponsor may send this many letters a day (stops accidental floods and abuse). */
export const DAILY_LETTER_LIMIT = 5;

/** Children this donor supports: a confirmed gift for that child or a live sponsorship agreement. */
export async function supportedStudentIds(donorId: string): Promise<string[]> {
  const gifted = await dataSource.getRepository(Donation).createQueryBuilder("d")
    .select("DISTINCT d.student_id", "id")
    .where("d.donor_id = :donorId AND d.status = 'succeeded' AND d.student_id IS NOT NULL", { donorId })
    .getRawMany<{ id: string }>();
  const sponsored = await dataSource.getRepository(Sponsorship).createQueryBuilder("s")
    .select("DISTINCT s.student_id", "id")
    .where("s.donor_id = :donorId AND s.status IN ('active', 'paused')", { donorId })
    .getRawMany<{ id: string }>();
  return [...new Set([...gifted, ...sponsored].map((row) => row.id))];
}

type NewLetter = { studentId: string; subject: string; body: string; locale: string };

/** Saves a sponsor's letter and alerts the staff who look after sponsorship. */
export async function sendLetter(donor: Donor, input: NewLetter): Promise<ChildMessage> {
  if (!(await supportedStudentIds(donor.id)).includes(input.studentId)) throw new HttpError(403, "You can only write to children you support.");
  const today = await letters().createQueryBuilder("l").where("l.donor_id = :id AND l.created_at > now() - interval '1 day'", { id: donor.id }).getCount();
  if (today >= DAILY_LETTER_LIMIT) throw new HttpError(429, "You have sent several letters today. Please try again tomorrow.");
  const student = await dataSource.getRepository(Student).findOneByOrFail({ id: input.studentId });
  const letter = await letters().save(letters().create({ ...input, donorId: donor.id }));
  const sender = donor.organization ?? donor.name;
  const link = `/admin/letters/${letter.id}`;
  await notifyStaff({
    permission: "sponsorship:read",
    kind: "child-letter",
    title: `New letter for ${student.fullName}`,
    body: `${sender}: ${input.subject}`,
    link,
    email: (user) => staffEmail({ staffName: user.name, sender, child: student.fullName, subject: input.subject, body: input.body, url: `${config.siteUrl}${link}` }),
  });
  return letter;
}

type StaffEmail = { staffName: string; sender: string; child: string; subject: string; body: string; url: string };

function staffEmail(e: StaffEmail): { subject: string; html: string; text: string } {
  const preview = e.body.length > 400 ? `${e.body.slice(0, 400)}…` : e.body;
  const html = layout(
    `<p>Hello ${escape(e.staffName)},</p><p><strong>${escape(e.sender)}</strong> sent a letter to <strong>${escape(e.child)}</strong> from the sponsor portal.</p>` +
      `<p style="margin:16px 0;padding:12px 16px;background:#f6f4ef;border-radius:8px"><strong>${escape(e.subject)}</strong><br>${escape(preview).replace(/\n/g, "<br>")}</p>` +
      `<p>Please read it, pass it on to the child, then mark it delivered.</p>${button(e.url, "Open the letter")}`,
  );
  const text = `Hello ${e.staffName},\n\n${e.sender} sent a letter to ${e.child} from the sponsor portal.\n\n${e.subject}\n${preview}\n\nOpen the letter: ${e.url}`;
  return { subject: `New letter for ${e.child} from ${e.sender}`, html, text };
}

const deliveredCopy: Record<string, { subject: (child: string) => string; body: (child: string) => string; cta: string }> = {
  en: { subject: (c) => `Your letter reached ${c}`, body: (c) => `Good news: our team has given your letter to <strong>${c}</strong>. Thank you for your encouragement.`, cta: "Open my sponsor page" },
  fr: { subject: (c) => `Votre lettre est arrivée à ${c}`, body: (c) => `Bonne nouvelle : notre équipe a remis votre lettre à <strong>${c}</strong>. Merci pour votre encouragement.`, cta: "Ouvrir mon espace parrain" },
  sw: { subject: (c) => `Barua yako imemfikia ${c}`, body: (c) => `Habari njema: timu yetu imempa <strong>${c}</strong> barua yako. Asante kwa kumtia moyo.`, cta: "Fungua ukurasa wangu" },
  rw: { subject: (c) => `Ibaruwa yawe yageze kuri ${c}`, body: (c) => `Inkuru nziza: itsinda ryacu ryahaye <strong>${c}</strong> ibaruwa yawe. Murakoze kumutera inkunga.`, cta: "Fungura paji yanjye" },
};

/** Email to the sponsor once staff have handed the letter to the child. */
export function deliveredEmail(locale: string, child: string): { subject: string; html: string; text: string } {
  const lang = locale in deliveredCopy ? locale : "en";
  const copy = deliveredCopy[lang];
  const url = `${config.siteUrl}/${lang}/sponsor/my`;
  const body = copy.body(escape(child));
  return { subject: copy.subject(child), html: layout(`<p>${body}</p>${button(url, copy.cta)}`), text: `${body.replace(/<[^>]+>/g, "")}\n\n${url}` };
}
