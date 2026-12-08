import "server-only";
import { adminApi } from "@/auth/admin-api";
import type { SmsCampaignDetail, SmsContactRow, SmsOverview } from "@/lib/api-types";

export const getSmsOverview = () => adminApi<SmsOverview>("/sms/overview");
export const listSmsContacts = (q?: string) => adminApi<SmsContactRow[]>(`/sms/contacts${q ? `?q=${encodeURIComponent(q)}` : ""}`);
export const getSmsCampaign = (id: string) => adminApi<SmsCampaignDetail>(`/sms/campaigns/${id}`);
