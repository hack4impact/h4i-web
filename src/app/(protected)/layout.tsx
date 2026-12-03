import { Sidebar } from "@/components/layout/Sidebar";
import { getMyAlumniProfile } from "@/actions/alumni";
import { getMyMemberProfile } from "@/actions/members";
import { requireSession } from "@/lib/auth/guards";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // The real gate. proxy.ts only checked that a cookie existed; this looks the
  // session up in the database and redirects if it is missing or expired.
  // Applies to every page nested under (protected).
  const session = await requireSession();
  // The viewer's own directory profile, if any: the sidebar shows their name
  // and highlights My Profile while they're on it.
  const [member, alumni] = await Promise.all([
    getMyMemberProfile(),
    getMyAlumniProfile(),
  ]);
  const own = member
    ? { href: `/members/member/${member.id}`, name: member.displayName }
    : alumni
      ? { href: `/members/alumni/${alumni.id}`, name: alumni.displayName }
      : null;

  return (
    <div className="flex h-dvh flex-col sm:flex-row">
      <Sidebar
        user={{
          email: session.user.email,
          role: session.user.role,
          name: own?.name ?? null,
          profileHref: own?.href ?? null,
        }}
      />
      <main className="min-h-0 min-w-0 flex-1 overflow-hidden">{children}</main>
    </div>
  );
}
