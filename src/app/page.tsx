import { HOME_PATH } from "@/lib/home";
import { redirect } from "next/navigation";
import { getCurrentSession } from "@/lib/auth/session";

export default async function RootPage() {
  const session = await getCurrentSession();
  redirect(session ? HOME_PATH : "/sign-in");
}
