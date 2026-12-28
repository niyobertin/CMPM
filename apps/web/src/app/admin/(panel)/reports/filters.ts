import { paymentMethods } from "@cmp/shared/enums";
import { methodLabels, purposeLabels } from "../giving-labels";
import type { QueryFilterField } from "@/components/admin/query-filters";

/** Filters the API applies to confirmed gifts. */
export const giftFilterKeys = ["from", "to", "method", "purpose"];

const everything = (label: string) => ({ value: "", label });

export const giftFields: QueryFilterField[] = [
  { key: "method", label: "Channel", icon: "channel", options: [everything("All channels"), ...paymentMethods.map((value) => ({ value, label: methodLabels[value] }))] },
  { key: "purpose", label: "Purpose", width: "w-52", icon: "purpose", options: [everything("All purposes"), ...Object.entries(purposeLabels).map(([value, label]) => ({ value, label }))] },
];

export const statusField = (values: string[]): QueryFilterField => ({
  key: "status",
  label: "Status",
  width: "w-48",
  options: [everything("All statuses"), ...values.map((value) => ({ value, label: value }))],
});
