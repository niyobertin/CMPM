import { Download } from "lucide-react";
import Link from "next/link";
import { importColumns } from "@cmp/shared/sponsorship";
import { requirePermission } from "@/auth/guard";
import { PageHeader } from "@/components/admin/page-header";
import { Panel } from "@/components/admin/panel";
import { buttonStyles } from "@/components/ui/button";
import { ImportForm } from "./import-form";

export const metadata = { title: "Import children" };

export default async function ImportStudentsPage() {
  await requirePermission("sponsorship:write");
  return (
    <>
      <PageHeader eyebrow={<Link href="/admin/students" className="hover:underline">← Children</Link>} title="Import children from Excel" description="Each row becomes a profile. Profiles start unpublished: add a photo and check consent before sharing the link." />
      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="1. Download the template">
          <a href="/admin/students/template" download className={buttonStyles({ variant: "outline", size: "sm" })}><Download className="size-4" aria-hidden /> cmp-students-template.xlsx</a>
          <p className="mt-4 text-sm text-ink-600">Columns, in this order:</p>
          <ol className="mt-1 list-decimal pl-5 text-sm text-ink-700">{importColumns.map((c) => <li key={c}>{c}</li>)}</ol>
        </Panel>
        <Panel title="2. Upload the filled-in file"><ImportForm /></Panel>
      </div>
    </>
  );
}
