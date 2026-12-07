import type { Metadata } from "next";
import { requirePermission } from "@/auth/guard";
import { getStoredSettings } from "@/cms/admin-store";
import { settingsGroups, settingsKeys } from "@/cms/settings-defs";
import { PageHeader } from "@/components/admin/page-header";
import { saveSettingsAction } from "./actions";
import { SettingsForm } from "./settings-form";

export const metadata: Metadata = { title: "Site settings" };

export default async function SettingsPage() {
  await requirePermission("settings:write");
  const values = await Promise.all(settingsKeys.map((key) => getStoredSettings(key)));
  return (
    <>
      <PageHeader title="Site settings" description="Organisation details used across the website." />
      <div className="space-y-6">
        {settingsKeys.map((key, index) => {
          const group = settingsGroups[key];
          return (
            <SettingsForm
              key={key}
              title={group.label}
              description={group.description}
              fields={group.fields}
              values={values[index] as Record<string, unknown>}
              action={saveSettingsAction.bind(null, key)}
            />
          );
        })}
      </div>
    </>
  );
}
