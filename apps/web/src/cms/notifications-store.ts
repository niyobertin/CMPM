import "server-only";
import { adminApi } from "@/auth/admin-api";
import type { DeliveryHealth, DeliveryPage, EventRow, NotificationPage, PreferenceState, TemplateList } from "@/lib/notification-types";

type Params = Record<string, string | undefined>;

function query(params: Params): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) if (value) search.set(key, value);
  const text = search.toString();
  return text ? `?${text}` : "";
}

export const listNotificationPage = (params: Params): Promise<NotificationPage> => adminApi(`/notifications/list${query(params)}`);
export const getPreferences = (): Promise<PreferenceState> => adminApi("/notifications/preferences");
export const listEvents = (): Promise<EventRow[]> => adminApi("/notifications/events");
export const listDelivery = (params: Params): Promise<DeliveryPage> => adminApi(`/delivery${query(params)}`);
export const getDeliveryHealth = (): Promise<DeliveryHealth> => adminApi("/delivery/health");
export const listTemplates = (): Promise<TemplateList> => adminApi("/delivery/templates");
export const previewTemplate = (key: string, locale: string): Promise<{ subject: string; html: string }> => adminApi(`/delivery/templates/${key}/${locale}/preview`);
