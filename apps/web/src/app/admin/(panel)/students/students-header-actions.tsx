"use client";

import { FileSpreadsheet, Plus } from "lucide-react";
import { ModalButton } from "@/components/ui/modal-button";
import { importStudentsAction, saveStudentAction } from "./actions";
import { ImportForm } from "./import/import-form";
import { StudentForm } from "./student-form";

/** "Import from Excel" and "Add child", both open as side panels. */
export function StudentsHeaderActions() {
  return (
    <>
      <ModalButton label={<><FileSpreadsheet className="size-4" aria-hidden /> Import from Excel</>} title="Import children from Excel" description="Download the template, fill one row per child, then upload it." variant="outline" placement="right">
        {() => <ImportForm action={importStudentsAction} />}
      </ModalButton>
      <ModalButton label={<><Plus className="size-4" aria-hidden /> Add child</>} title="Add a child" description="You can add the photo after saving." size="lg" placement="right">
        {(close) => <StudentForm student={null} action={saveStudentAction.bind(null, null)} onDone={close} />}
      </ModalButton>
    </>
  );
}
