
import { redirect } from "next/navigation";

import { getAuthenticatedUser } from "@/lib/auth";
import MotherDashboardClient from "./MotherDashboardClient";

export const dynamic = "force-dynamic";

export default async function MotherPage() {
  const user = await getAuthenticatedUser();

  if (!user) {
    redirect("/login");
  }

  if (user.role !== "mother") {
    redirect("/admin");
  }

  return <MotherDashboardClient />;
}
