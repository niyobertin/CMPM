import ExcelJS from "exceljs";
import { normalizeRwandaPhone } from "@cmp/shared/donations/config";
import { dataSource } from "../../data-source";
import { SmsCampaign, SmsContact, SmsGroup, SmsGroupMember, SmsMessage } from "../../entities";
import { senderId, smsProvider } from "./providers";

export type ImportedContact = { name: string; phone: string; group: string; locale: string };
export type ImportResult = { created: number; updated: number; errors: { row: number; message: string }[] };

function cellText(cell: ExcelJS.Cell): string {
  const value = cell.value;
  if (value && typeof value === "object" && "text" in value) return String(value.text).trim();
  return value === null || value === undefined ? "" : String(value).trim();
}

/** Rows from an .xlsx or .csv file with columns: name, phone, group (optional), language (optional). */
export async function readContactsFile(fileName: string, buffer: Buffer): Promise<string[][]> {
  if (/\.csv$/i.test(fileName)) {
    return buffer.toString("utf8").split(/\r?\n/).map((line) => line.split(",").map((cell) => cell.replace(/^"|"$/g, "").trim()));
  }
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(buffer as unknown as ArrayBuffer);
  const rows: string[][] = [];
  workbook.worksheets[0]?.eachRow((row) => rows.push([1, 2, 3, 4].map((column) => cellText(row.getCell(column)))));
  return rows;
}

/** Adds or updates contacts and puts them in their groups. Row 1 is skipped when it looks like a header. */
export async function importContacts(rows: string[][]): Promise<ImportResult> {
  const result: ImportResult = { created: 0, updated: 0, errors: [] };
  for (const [index, [name = "", rawPhone = "", groupName = "", locale = ""]] of rows.entries()) {
    if (index === 0 && /phone|tel/i.test(rawPhone)) continue;
    if (!name && !rawPhone) continue;
    const phone = normalizeRwandaPhone(rawPhone);
    if (!phone) {
      result.errors.push({ row: index + 1, message: `“${rawPhone}” is not a Rwandan mobile number.` });
      continue;
    }
    const existed = await dataSource.getRepository(SmsContact).existsBy({ phone });
    await dataSource.getRepository(SmsContact).upsert({ phone, name, ...(locale ? { locale: locale.toLowerCase().slice(0, 2) } : {}) }, ["phone"]);
    if (groupName) await addToGroup(groupName, phone);
    result[existed ? "updated" : "created"] += 1;
  }
  return result;
}

async function addToGroup(groupName: string, phone: string): Promise<void> {
  await dataSource.getRepository(SmsGroup).upsert({ name: groupName.trim() }, ["name"]);
  const [group, contact] = await Promise.all([
    dataSource.getRepository(SmsGroup).findOneByOrFail({ name: groupName.trim() }),
    dataSource.getRepository(SmsContact).findOneByOrFail({ phone }),
  ]);
  await dataSource.getRepository(SmsGroupMember).upsert({ groupId: group.id, contactId: contact.id }, ["groupId", "contactId"]);
}

/** Recipients of a campaign: the group's members (or everyone), never opted-out contacts. */
async function recipients(groupId: string | null): Promise<SmsContact[]> {
  const query = dataSource.getRepository(SmsContact).createQueryBuilder("c").where("c.opted_out = false");
  if (groupId) query.innerJoin(SmsGroupMember, "m", "m.contact_id = c.id AND m.group_id = :groupId", { groupId });
  return query.getMany();
}

const personalise = (body: string, contact: SmsContact) => body.replace(/\{name\}/g, contact.name.split(" ")[0] || "");

/** Queues one message per recipient, then sends them in the background so the request returns at once. */
export async function startCampaign(campaign: SmsCampaign): Promise<number> {
  const provider = smsProvider();
  if (!provider) throw new Error("SMS is not configured (set AT_USERNAME and AT_API_KEY).");
  const list = await recipients(campaign.groupId);
  await dataSource.getRepository(SmsMessage).insert(list.map((contact) => ({ campaignId: campaign.id, contactId: contact.id, phone: contact.phone, body: personalise(campaign.body, contact) })));
  await dataSource.getRepository(SmsCampaign).update(campaign.id, { status: "sending", provider: provider.name, senderId: senderId() });
  setImmediate(() => void sendQueued(campaign.id));
  return list.length;
}

/** Sends queued messages one by one and records each result. Safe to call again (only "queued" rows are sent). */
export async function sendQueued(campaignId: string): Promise<void> {
  const provider = smsProvider();
  if (!provider) return;
  const queued = await dataSource.getRepository(SmsMessage).find({ where: { campaignId, status: "queued" } });
  for (const message of queued) {
    const result = await provider.send(message.phone, message.body, senderId()).catch((error: Error) => ({ ok: false as const, error: error.message }));
    await dataSource.getRepository(SmsMessage).update(message.id, result.ok ? { status: provider.isTest ? "delivered" : "sent", providerMessageId: result.providerMessageId } : { status: "failed", error: result.error });
  }
  await dataSource.getRepository(SmsCampaign).update(campaignId, { status: "sent", sentAt: new Date() });
}

/** Delivery report from the provider (Africa's Talking posts id + status). */
export async function recordDelivery(providerMessageId: string, providerStatus: string): Promise<void> {
  const status = /^success$/i.test(providerStatus) ? "delivered" : /failed|rejected|expired/i.test(providerStatus) ? "failed" : null;
  if (status) await dataSource.getRepository(SmsMessage).update({ providerMessageId }, { status, ...(status === "failed" ? { error: providerStatus } : {}) });
}

