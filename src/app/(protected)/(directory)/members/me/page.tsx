import Link from "next/link";
import { redirect } from "next/navigation";
import {
  ExchangeHeader,
  ExchangePage,
  XCard,
} from "@/components/exchange/ExchangeShell";
import { getMyMemberProfile } from "@/actions/members";
import { getMyAlumniProfile } from "@/actions/alumni";

// "My profile": open the viewer's own directory profile, whichever kind it is.
export default async function MyProfilePage() {
  const [member, alumni] = await Promise.all([
    getMyMemberProfile(),
    getMyAlumniProfile(),
  ]);
  if (member) redirect(`/members/member/${encodeURIComponent(member.id)}`);
  if (alumni) redirect(`/members/alumni/${encodeURIComponent(alumni.id)}`);
  return (
    <ExchangePage className="max-w-[860px]">
      <ExchangeHeader
        title="My profile"
        subtitle="You don't have a directory profile yet."
      />
      <XCard className="mt-24 space-y-12 p-24 text-[14px]">
        <p>
          Your profile lets other members find you by chapter, role and skills.
          A National Admin reviews new profiles before they appear in the
          directory.
        </p>
        <Link href="/members/me/new" className="btn btn-brand h-41 px-16">
          Create my profile
        </Link>
      </XCard>
    </ExchangePage>
  );
}
