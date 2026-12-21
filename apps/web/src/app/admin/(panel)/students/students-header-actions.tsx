"use client";

import { Download, FileSpreadsheet, Plus } from "lucide-react";
import { buttonStyles } from "@/components/ui/button";
import { ModalButton } from "@/components/ui/modal-button";
import { saveStudentAction } from "./actions";
import { ImportForm } from "./import/import-form";
import { StudentForm } from "./student-form";

/** Import, Export and Add child. Import and Add open as side panels; Export downloads the CSV. */
export function StudentsHeaderActions({ canWrite }: { canWrite: boolean }) {
  return (
    <>
      {canWrite && (
        <ModalButton label={<><FileSpreadsheet className="size-4" aria-hidden /> Import</>} title="Import children from Excel" description="Choose the file, check and edit what was read, then save." variant="outline" size="xl" placement="right">
          {(close) => <ImportForm onClose={close} />}
        </ModalButton>
      )}
      {/* A file download, not a page: a plain link is right. */}
      {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
      <a href="/admin/students/export" className={buttonStyles({ variant: "outline", size: "sm" })}><Download className="size-4" aria-hidden /> Export</a>
      {canWrite && (
        <ModalButton label={<><Plus className="size-4" aria-hidden /> Add child</>} title="Add a child" description="You can add the photo after saving." size="lg" placement="right" variant="donate">
          {(close) => <StudentForm student={null} action={saveStudentAction.bind(null, null)} onDone={close} />}
        </ModalButton>
      )}
    </>
  );
}
