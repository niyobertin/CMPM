import { redirect } from "next/navigation";

/** Adding a child now happens in a modal on the Children page. */
export default function NewStudentPage() {
  redirect("/admin/students");
}
