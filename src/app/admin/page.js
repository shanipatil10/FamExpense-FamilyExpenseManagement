
import { redirect } from "next/navigation";

import { getAuthenticatedUser } from "@/lib/auth";
import AdminDashboardClient from "./AdminDashboardClient";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const user = await getAuthenticatedUser();

  if (!user) {
    redirect("/login");
  }

  if (user.role !== "father") {
    redirect("/");
  }

  return <AdminDashboardClient />;
}
