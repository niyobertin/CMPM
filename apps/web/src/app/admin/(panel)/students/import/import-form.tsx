"use client";

import { CheckCircle2, Download, FileSpreadsheet, Loader2, Trash2, UploadCloud } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { DEFAULT_MONTHLY_USD, importColumns, optionalImportColumns } from "@cmp/shared/sponsorship";
import { inputClass } from "@/components/admin/controls";
import { buttonStyles } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { toast } from "@/components/ui/toast-store";
import { cn } from "@/lib/cn";
import { genderOptions } from "../student-form";
import { commitImportAction, previewImportAction, type CommitState, type ImportChild, type PreviewState } from "../actions";

type Step = { name: "choose" } | { name: "review"; preview: PreviewState; fileName: string } | { name: "done"; result: CommitState };

/** Import in three steps: choose the file, check and edit what was read, then save. Nothing is stored until step 3. */
export function ImportForm({ onClose }: { onClose: () => void }) {
  const router = useRouter();
  const [step, setStep] = useState<Step>({ name: "choose" });

  if (step.name === "choose") return <ChooseStep onPreview={(preview, fileName) => setStep({ name: "review", preview, fileName })} />;
  if (step.name === "review") {
    return (
      <ReviewStep preview={step.preview} fileName={step.fileName} onBack={() => setStep({ name: "choose" })}
        onSaved={(result) => {
          setStep({ name: "done", result });
          router.refresh();
          if (result.created?.length) toast.success(`Saved ${result.created.length} ${result.created.length === 1 ? "child" : "children"}.`);
        }} />
    );
  }
  return <DoneStep result={step.result} onClose={onClose} />;
}

/* ---------- Step 1: choose the file ---------- */

function ChooseStep({ onPreview }: { onPreview: (preview: PreviewState, fileName: string) => void }) {
  const [fileName, setFileName] = useState("");
  const [error, setError] = useState("");
  const [pending, start] = useTransition();

  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const file = form.get("file");
    if (!(file instanceof File) || file.size === 0) return setError("Choose your Excel file (.xlsx).");
    if (!/\.xlsx$/i.test(file.name)) return setError("Use an Excel .xlsx file.");
    if (!(Number(form.get("monthlyAmountUsd")) >= 1)) return setError("Enter the monthly amount in US dollars.");
    setError("");
    start(async () => {
      const preview = await previewImportAction(form);
      if (!preview.ok) return setError(preview.message ?? "We couldn't read that file.");
      onPreview(preview, file.name);
    });
  };

  return (
    <form onSubmit={submit} className="space-y-5">
      <label className={cn("flex cursor-pointer flex-col items-center gap-2 rounded-2xl border-2 border-dashed px-6 py-10 text-center transition-colors focus-within:ring-2 focus-within:ring-brand-500/40", fileName ? "border-brand-400 bg-brand-50" : "border-ink-200 bg-ink-50 hover:border-brand-300 hover:bg-brand-50/60")}>
        <span className="grid size-14 place-items-center rounded-full bg-white text-brand-700 shadow-card">{fileName ? <FileSpreadsheet className="size-7" aria-hidden /> : <UploadCloud className="size-7" aria-hidden />}</span>
        <span className="text-body font-semibold text-ink-900">{fileName || "Choose your Excel file"}</span>
        <span className="text-caption text-ink-500">{fileName ? "Click to choose a different file" : "An .xlsx file, up to 5 MB. You will check every child before anything is saved."}</span>
        <input type="file" name="file" accept=".xlsx" className="sr-only" onChange={(event) => { setFileName(event.target.files?.[0]?.name ?? ""); setError(""); }} />
      </label>

      <div>
        <label htmlFor="monthlyAmountUsd" className="mb-1 block text-body font-semibold text-ink-800">Monthly sponsorship amount (USD)</label>
        <input id="monthlyAmountUsd" name="monthlyAmountUsd" inputMode="decimal" placeholder={String(DEFAULT_MONTHLY_USD)} defaultValue={DEFAULT_MONTHLY_USD} className={`${inputClass} max-w-40`} />
        <p className="mt-1 text-caption text-ink-500">Used for every child whose row has no amount of its own. You can change it per child in the next step.</p>
      </div>

      <details className="rounded-xl bg-ink-50 p-4 text-body text-ink-600">
        <summary className="cursor-pointer font-semibold text-ink-800">Which columns are read?</summary>
        <p className="mt-2">Columns are found by their heading, in any order, and blank rows above the headings are fine. A CMPI number column is ignored: each child gets their own code.</p>
        <p className="mt-2 font-semibold text-ink-800">{importColumns.join(" · ")}</p>
        <p className="mt-1">Also understood: {optionalImportColumns.join(", ")}.</p>
      </details>

      {error && <p role="alert" className="rounded-lg bg-danger/5 px-3 py-2 text-body font-semibold text-danger">{error}</p>}

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-ink-100 pt-4">
        <a href="/admin/students/template" download className={buttonStyles({ variant: "outline", size: "sm" })}><Download className="size-4" aria-hidden /> Download template</a>
        <button type="submit" disabled={pending} className={buttonStyles({ size: "sm" })}>{pending && <Loader2 className="size-4 animate-spin" aria-hidden />} Preview children</button>
      </div>
    </form>
  );
}

/* ---------- Step 2: check and edit ---------- */

function ReviewStep({ preview, fileName, onBack, onSaved }: { preview: PreviewState; fileName: string; onBack: () => void; onSaved: (result: CommitState) => void }) {
  const [rows, setRows] = useState<ImportChild[]>(preview.children ?? []);
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  const edit = (row: number, patch: Partial<ImportChild>) => setRows((current) => current.map((r) => (r.row === row ? { ...r, ...patch } : r)));
  const setAll = (patch: Partial<ImportChild>) => setRows((current) => current.map((r) => ({ ...r, ...patch })));
  const publishedCount = rows.filter((r) => r.consent && r.published).length;
  const warningsFor = (row: number) => (preview.warnings ?? []).filter((w) => w.row === row);

  const save = () => {
    setError("");
    start(async () => {
      const result = await commitImportAction(rows);
      if (!result.ok) return setError(result.message ?? "We couldn't save these children.");
      onSaved(result);
    });
  };

  return (
    <div className="space-y-4">
      <p className="text-body text-ink-700">
        <strong>{fileName}</strong>: {rows.length} {rows.length === 1 ? "child" : "children"} found. Check each one, correct anything, remove rows you don&apos;t want, then save.
      </p>
      {preview.errors && preview.errors.length > 0 && (
        <div className="rounded-lg bg-danger/5 p-3 text-body">
          <p className="font-semibold text-danger">Not included (nothing to import from these rows):</p>
          <ul className="mt-1 list-disc pl-5">{preview.errors.map((e) => <li key={e.row}>Row {e.row}: {e.message}</li>)}</ul>
        </div>
      )}
      <div className="rounded-xl bg-ink-50 p-4">
        <p className="text-body font-semibold text-ink-900">Public website</p>
        <p className="mt-0.5 text-caption text-ink-600">A child appears on the Sponsor page only when guardian consent is recorded <em>and</em> the profile is published. Use these to set it for everyone, or tick them child by child below.</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" onClick={() => setAll({ consent: true })} className={buttonStyles({ variant: "outline", size: "sm" })}>Consent recorded for all</button>
          <button type="button" onClick={() => setAll({ consent: true, published: true })} className={buttonStyles({ variant: "outline", size: "sm" })}>Consent and publish all</button>
          <button type="button" onClick={() => setAll({ consent: false, published: false })} className={buttonStyles({ variant: "outline", size: "sm" })}>Keep all private</button>
        </div>
        <p className="mt-2 text-caption text-ink-500">{publishedCount} of {rows.length} will be visible on the website after saving.</p>
      </div>
      <ul className="space-y-3">
        {rows.map((child, index) => (
          <ChildCard key={child.row} child={child} index={index + 1} warnings={warningsFor(child.row)} onChange={(patch) => edit(child.row, patch)}
            onRemove={() => setRows((current) => current.filter((r) => r.row !== child.row))} />
        ))}
      </ul>
      {rows.length === 0 && <p className="rounded-xl bg-ink-50 p-6 text-center text-body text-ink-600">Every row was removed. Go back to choose the file again.</p>}
      {error && <p role="alert" className="rounded-lg bg-danger/5 px-3 py-2 text-body font-semibold text-danger">{error}</p>}
      <div className="sticky bottom-0 -mx-6 flex items-center justify-between gap-3 border-t border-ink-100 bg-white px-6 py-4">
        <button type="button" onClick={onBack} className={buttonStyles({ variant: "outline", size: "sm" })}>Back</button>
        <button type="button" onClick={save} disabled={pending || rows.length === 0} className={buttonStyles({ size: "sm" })}>
          {pending && <Loader2 className="size-4 animate-spin" aria-hidden />} Save {rows.length} {rows.length === 1 ? "child" : "children"}
        </button>
      </div>
    </div>
  );
}

type FieldSpec = { key: keyof ImportChild; label: string; type?: "date" | "number"; wide?: boolean };

const fields: FieldSpec[] = [
  { key: "fullName", label: "Name" },
  { key: "dateOfBirth", label: "Date of birth", type: "date" },
  { key: "birthYear", label: "Birth year", type: "number" },
  { key: "className", label: "School grade" },
  { key: "school", label: "School" },
  { key: "location", label: "Location" },
  { key: "fatherName", label: "Father" },
  { key: "motherName", label: "Mother" },
  { key: "siblings", label: "Siblings", type: "number" },
  { key: "monthlyAmountUsd", label: "Monthly amount (USD)", type: "number" },
  { key: "favoriteSubject", label: "Favorite subject" },
  { key: "favoriteColour", label: "Favorite colour" },
  { key: "favoriteFood", label: "Favorite food" },
  { key: "favoriteGame", label: "Favorite game" },
  { key: "dream", label: "Dream" },
  { key: "familyInfo", label: "Family information", wide: true },
];

function ChildCard({ child, index, warnings, onChange, onRemove }: { child: ImportChild; index: number; warnings: { message: string }[]; onChange: (patch: Partial<ImportChild>) => void; onRemove: () => void }) {
  return (
    <li className="rounded-2xl border border-ink-100 bg-white p-4 shadow-card">
      <div className="mb-3 flex items-center justify-between gap-3">
        <p className="text-body font-bold text-ink-900"><span className="mr-2 text-caption font-semibold text-ink-400">{index}</span>{child.fullName || "Unnamed child"} <span className="text-caption font-normal text-ink-400">(row {child.row})</span></p>
        <button type="button" onClick={onRemove} className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-caption font-semibold text-danger hover:bg-danger/5"><Trash2 className="size-4" aria-hidden /> Remove</button>
      </div>
      {warnings.map((w) => <p key={w.message} className="mb-2 rounded-lg bg-accent-500/10 px-3 py-2 text-caption text-accent-700">{w.message}</p>)}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {fields.map((f) => (
          <label key={f.key} className={cn("block", f.wide && "sm:col-span-2 lg:col-span-3")}>
            <span className="mb-1 block text-caption font-semibold text-ink-600">{f.label}</span>
            <input type={f.type === "date" ? "date" : "text"} inputMode={f.type === "number" ? "decimal" : undefined} value={String(child[f.key] ?? "")}
              onChange={(event) => onChange({ [f.key]: event.target.value } as Partial<ImportChild>)} className={`${inputClass} h-10`} />
          </label>
        ))}
        <label className="block">
          <span className="mb-1 block text-caption font-semibold text-ink-600">Gender</span>
          <Select options={genderOptions} value={child.gender} onChange={(gender) => onChange({ gender })} aria-label="Gender" />
        </label>
        <label className="flex items-center gap-2 self-end pb-2 text-body">
          <input type="checkbox" checked={child.consent} onChange={(event) => onChange(event.target.checked ? { consent: true } : { consent: false, published: false })} className="size-4 accent-brand-600" />
          <span>Guardian consent recorded</span>
        </label>
        <label className={cn("flex items-center gap-2 self-end pb-2 text-body", !child.consent && "text-ink-400")}>
          <input type="checkbox" checked={child.published && child.consent} disabled={!child.consent} onChange={(event) => onChange({ published: event.target.checked })} className="size-4 accent-brand-600" />
          <span>Publish on the website</span>
        </label>
      </div>
    </li>
  );
}

/* ---------- Step 3: result ---------- */

function DoneStep({ result, onClose }: { result: CommitState; onClose: () => void }) {
  const created = result.created ?? [];
  const live = created.filter((c) => c.published).length;
  return (
    <div className="space-y-4" role="status">
      <div className="flex items-center gap-3 rounded-2xl bg-success/10 p-4">
        <CheckCircle2 className="size-8 shrink-0 text-success" aria-hidden />
        <div>
          <p className="text-lg font-bold text-ink-900">Saved {created.length} {created.length === 1 ? "child" : "children"}</p>
          <p className="text-body text-ink-600">{live > 0 ? `${live} now ${live === 1 ? "shows" : "show"} on the Sponsor page` : "None are on the Sponsor page yet"}.{live < created.length && " To show the others, open their profile, record guardian consent and publish."}</p>
        </div>
      </div>
      {created.length > 0 && (
        <ul className="divide-y divide-ink-100 rounded-xl border border-ink-100 text-body">
          {created.map((c) => (
            <li key={c.id} className="flex items-center justify-between gap-3 px-4 py-2">
              <span className="font-semibold text-ink-900">{c.fullName}</span>
              <Link href={`/admin/students/${c.id}`} className="font-semibold text-brand-700 hover:underline">Open profile</Link>
            </li>
          ))}
        </ul>
      )}
      {result.errors && result.errors.length > 0 && (
        <div className="rounded-lg bg-danger/5 p-3 text-body">
          <p className="font-semibold text-danger">Not saved:</p>
          <ul className="mt-1 list-disc pl-5">{result.errors.map((e) => <li key={e.row}>Row {e.row}: {e.message}</li>)}</ul>
        </div>
      )}
      <div className="flex justify-end border-t border-ink-100 pt-4">
        <button type="button" onClick={onClose} className={buttonStyles({ size: "sm" })}>Done</button>
      </div>
    </div>
  );
}
