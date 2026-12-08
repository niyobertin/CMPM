import Link from "next/link";
import { requirePermission } from "@/auth/guard";
import { PageHeader } from "@/components/admin/page-header";
import { saveStudentAction } from "../actions";
import { StudentForm } from "../student-form";

export const metadata = { title: "Add child" };

export default async function NewStudentPage() {
  await requirePermission("sponsorship:write");
  return (
    <>
      <PageHeader eyebrow={<Link href="/admin/students" className="hover:underline">← Children</Link>} title="Add a child" description="You can add the photo after saving." />
      <StudentForm student={null} action={saveStudentAction.bind(null, null)} />
    </>
  );
}
