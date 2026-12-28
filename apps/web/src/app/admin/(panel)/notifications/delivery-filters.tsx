"use client";

import { ListFilter, Send } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { useTransition } from "react";
import { Select } from "@/components/ui/select";

const statuses = [{ value: "", label: "All status" }, { value: "sent", label: "Sent" }, { value: "queued", label: "Waiting" }, { value: "sending", label: "Sending" }, { value: "dead", label: "Undelivered" }];
const channels = [{ value: "", label: "All channels" }, { value: "email", label: "Email" }, { value: "sms", label: "SMS" }];

export function DeliveryFilters({ params }: { params: Record<string, string | undefined> }) {
  const router = useRouter();
  const pathname = usePathname();
  const [, startTransition] = useTransition();
  const update = (changes: Record<string, string | undefined>) => {
    const next = new URLSearchParams();
    for (const [key, value] of Object.entries({ ...params, page: undefined, ...changes })) if (value) next.set(key, value);
    startTransition(() => router.replace(`${pathname}?${next}`, { scroll: false }));
  };
  return (
    <>
      <Select aria-label="Status" icon={ListFilter} value={params.status ?? ""} className="w-44" options={statuses} onChange={(value) => update({ status: value || undefined })} />
      <Select aria-label="Channel" icon={Send} value={params.channel ?? ""} className="w-44" options={channels} onChange={(value) => update({ channel: value || undefined })} />
    </>
  );
}
