import Link from "next/link";
import {
  ExchangeHeader,
  ExchangePage,
} from "@/components/exchange/ExchangeShell";
import {
  listDirectoryChapters,
  searchDirectory,
} from "@/actions/directory-search";
import { getViewer } from "@/lib/graphql/handler";
import { isDirectoryAdmin } from "@/lib/auth/roles";
import { parseDirectorySearchParams } from "@/lib/validators/directory-search";
import { DirectorySearchControls } from "./DirectorySearchControls";
import { DirectoryResults } from "./DirectoryResults";

type PageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function MembersDirectoryPage({
  searchParams,
}: PageProps) {
  const raw = await searchParams;
  const params = parseDirectorySearchParams(raw);

  const [result, chapters, viewer] = await Promise.all([
    searchDirectory(params),
    listDirectoryChapters(),
    getViewer(),
  ]);
  const admin = viewer ? isDirectoryAdmin(viewer.role) : false;

  return (
    <ExchangePage>
      <ExchangeHeader
        title="Member Directory"
        subtitle="Find Hack4Impact members and alumni across every chapter."
        className="border-x-ink/80 border-b pb-16"
        actions={
          <>
            <Link
              href="/members/me"
              className="btn btn-x btn-x-outline h-41 px-14"
            >
              My profile
            </Link>
            {admin && (
              <Link href="/admin/members" className="btn btn-brand h-41 px-14">
                Review profiles
              </Link>
            )}
          </>
        }
      />
      <div className="mt-24 flex flex-col gap-16">
        <DirectorySearchControls
          params={result.params}
          chapters={chapters}
          total={result.total}
          pageCount={result.pageCount}
        />
        <DirectoryResults items={result.items} />
      </div>
    </ExchangePage>
  );
}
