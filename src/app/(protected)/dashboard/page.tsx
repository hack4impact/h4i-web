import { redirect } from "next/navigation";
import { HOME_PATH } from "@/lib/home";

// There is no dashboard yet; old links land on the home page instead.
export default function DashboardPage() {
  redirect(HOME_PATH);
}
