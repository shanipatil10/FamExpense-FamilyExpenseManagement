
import { redirect } from "next/navigation";

import { getAuthenticatedUser } from "@/lib/auth";
import HistoryClient from "./HistoryClient";

export const dynamic = "force-dynamic";

export default async function HistoryPage() {
  const user = await getAuthenticatedUser();

  if (!user) {
    redirect("/login");
  }

  if (user.role !== "father") {
    redirect("/");
  }

  return <HistoryClient />;
}
