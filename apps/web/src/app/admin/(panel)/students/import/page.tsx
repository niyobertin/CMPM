import { redirect } from "next/navigation";

/** Import now happens in a modal on the Children page. */
export default function ImportStudentsPage() {
  redirect("/admin/students");
}
