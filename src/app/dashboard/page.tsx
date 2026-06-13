import { redirect } from "next/navigation";

// /dashboard redirects to the pipeline board — it's the main daily-use screen
export default function DashboardPage() {
  redirect("/dashboard/pipeline");
}
