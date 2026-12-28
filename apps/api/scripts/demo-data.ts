/**
 * About 100 made-up records of each kind, to try lists, pagination and reports on your own computer.
 *   pnpm --filter api demo-data            adds them (once)
 *   pnpm --filter api demo-data --remove   takes them away again
 * Refuses to touch a database that is not on this computer. Every address ends in @demo.example.test,
 * nothing is queued for sending, and demo children are not shown on the website.
 */
import { Like } from "typeorm";
import { config } from "../src/config";
import { dataSource } from "../src/data-source";
import { ContactMessage, Donation, Donor, Gift, NewsletterSubscriber, Sponsorship, Student } from "../src/entities";

const COUNT = 100;
const DOMAIN = "demo.example.test";
const DAY = 86_400_000;

const first = ["Aline", "Eric", "Grace", "Jean", "Diane", "Patrick", "Claudine", "David", "Esther", "Samuel"];
const last = ["Uwase", "Mugisha", "Ineza", "Habimana", "Keza", "Niyonzima", "Smith", "Martin", "Otieno", "Johnson"];

const numbers = Array.from({ length: COUNT }, (_, i) => i);
const pick = <T>(list: readonly T[], i: number) => list[i % list.length];
const name = (i: number) => `${first[i % 10]} ${last[Math.floor(i / 10) % 10]}`;
const code = (i: number) => String(i + 1).padStart(3, "0");
/** Spread over the past year, never newer than two days, so no alert job picks them up. */
const past = (i: number) => new Date(Date.now() - (2 + i * 3.5) * DAY);

async function remove(): Promise<void> {
  const email = Like(`%@${DOMAIN}`);
  await dataSource.getRepository(Sponsorship).delete({ reference: Like("DEMO-%") });
  await dataSource.getRepository(Donation).delete({ reference: Like("DEMO-%") });
  await dataSource.getRepository(Gift).delete({ reference: Like("DEMO-%") });
  await dataSource.getRepository(Donor).delete({ email });
  await dataSource.getRepository(Student).delete({ code: Like("demo-%") });
  await dataSource.getRepository(ContactMessage).delete({ email });
  await dataSource.getRepository(NewsletterSubscriber).delete({ email });
}

async function add(): Promise<void> {
  const donors = await dataSource.getRepository(Donor).save(numbers.map((i) => ({ name: name(i), email: `donor${code(i)}@${DOMAIN}`, country: pick(["RW", "US", "KE", "FR"], i), locale: pick(["en", "fr", "sw", "rw"], i), isSponsor: i % 2 === 0, createdAt: past(i) })));
  const students = await dataSource.getRepository(Student).save(numbers.map((i) => ({ code: `demo-${code(i)}`, fullName: name(i + 37), school: pick(["GS Kigali", "EP Musanze", "GS Huye"], i), className: `P${1 + (i % 6)}`, location: pick(["Kigali", "Musanze", "Huye"], i), goalMinor: 4000, createdAt: past(i) })));
  await dataSource.getRepository(Sponsorship).insert(numbers.map((i) => ({ reference: `DEMO-S${code(i)}`, donorId: donors[i].id, studentId: students[i].id, amountMinor: 4000, status: "active" as const, startedAt: past(i), nextPaymentAt: new Date(Date.now() + (5 + (i % 25)) * DAY), createdAt: past(i) })));
  await dataSource.getRepository(Donation).insert(numbers.map((i) => {
    const status = pick(["succeeded", "succeeded", "succeeded", "succeeded", "failed", "succeeded", "cancelled"] as const, i);
    const method = pick(["card", "mtn_momo", "airtel_money"] as const, i);
    return { reference: `DEMO-${code(i)}`, donorId: donors[i].id, amountMinor: (10 + (i % 20) * 5) * 100, currency: "USD", purpose: pick(["general", "student", "project", "emergency"], i), method, provider: method === "card" ? "stripe" : "paypack", status, locale: donors[i].locale, receiptNumber: status === "succeeded" ? 900_000 + i : null, confirmedAt: status === "succeeded" ? past(i) : null, createdAt: past(i) };
  }));
  await dataSource.getRepository(Gift).insert(numbers.map((i) => ({ reference: `DEMO-G${code(i)}`, donorId: donors[i].id, category: pick(["clothing", "food", "school"], i), description: pick(["School bags", "Bags of rice", "Warm clothes"], i), quantity: 1 + (i % 12), unit: "items", estimatedValueMinor: (5 + (i % 30)) * 1000, delivery: "drop_off", status: "offered" as const, locale: donors[i].locale, createdAt: past(i) })));
  await dataSource.getRepository(ContactMessage).insert(numbers.map((i) => ({ name: name(i + 11), email: `message${code(i)}@${DOMAIN}`, subject: pick(["Volunteering", "Sponsorship", "Visit"], i), message: "This is a sample message for testing the list.", locale: "en", createdAt: past(i) })));
  await dataSource.getRepository(NewsletterSubscriber).insert(numbers.map((i) => ({ email: `reader${code(i)}@${DOMAIN}`, locale: pick(["en", "fr", "sw", "rw"], i), createdAt: past(i) })));
}

async function main(): Promise<void> {
  const host = new URL(config.databaseUrl).hostname;
  if (process.env.NODE_ENV === "production" || !["localhost", "127.0.0.1", "[::1]", ""].includes(host)) throw new Error("Demo data is for a database on this computer only.");
  await dataSource.initialize();
  if (process.argv.includes("--remove")) {
    await remove();
    console.log("Demo data removed.");
  } else if (await dataSource.getRepository(Donor).existsBy({ email: Like(`%@${DOMAIN}`) })) {
    console.log("Demo data is already there.");
  } else {
    await add();
    console.log(`Added ${COUNT} donors, children, sponsorships, donations, gifts, messages and subscribers.`);
  }
  await dataSource.destroy();
}

await main();
