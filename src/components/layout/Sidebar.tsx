"use client";
import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Menu } from "@base-ui/react/menu";
import {
  ChevronsUpDown,
  CircleUserRound,
  Compass,
  FolderOpen,
  UserCheck,
  Users,
} from "lucide-react";
import { Logo } from "@/components/layout/Logo";
import { isDirectoryAdmin } from "@/lib/auth/roles";
import { cn } from "@/lib/utils";

export type SidebarUser = {
  email: string;
  role: string;
  // From the viewer's directory profile, when they have one.
  name?: string | null;
  profileHref?: string | null;
};

/** "ada@x.org" -> "AD". Users have no name column, so initials come from the email. */
function initialsFromEmail(email: string) {
  return email.slice(0, 2).toUpperCase();
}

/** "PROJECT_LEAD" -> "Project lead" */
function formatRole(role: string) {
  const words = role.toLowerCase().replace(/_/g, " ");
  return words.charAt(0).toUpperCase() + words.slice(1);
}

function UserMenu({ user }: { user: SidebarUser }) {
  const router = useRouter();
  const [isSigningOut, setIsSigningOut] = useState(false);

  const initials = user.name
    ? user.name
        .split(/\s+/)
        .slice(0, 2)
        .map((part) => part[0]?.toUpperCase() ?? "")
        .join("")
    : initialsFromEmail(user.email);
  const name = user.name || formatRole(user.role);
  const email = user.email;

  async function handleSignOut() {
    setIsSigningOut(true);
    try {
      // POST, not a link: a GET logout can be triggered by any <img> tag
      // pointing at the URL, which would sign people out unexpectedly.
      await fetch("/api/auth/logout", { method: "POST" });
    } catch {
      // Network failure -- fall through and send them to sign-in anyway.
    }
    router.push("/sign-in");
    router.refresh();
  }

  return (
    <Menu.Root>
      <Menu.Trigger className="hover:bg-x-sky data-[popup-open]:bg-x-sky flex w-full min-w-0 items-center gap-10 rounded-[7px] px-8 py-8 text-left outline-none focus-visible:outline-2 focus-visible:outline-(--color-focus)">
        <span className="flex h-32 w-32 shrink-0 items-center justify-center rounded-full bg-(--color-x-blue) text-[12px] font-semibold text-white">
          {initials}
        </span>
        <span className="min-w-0 flex-1">
          <span className="text-x-navy block truncate text-[13px] font-semibold">
            {name}
          </span>
          <span className="text-x-ink/70 block truncate text-[12px]">
            {email}
          </span>
        </span>
        <ChevronsUpDown
          size={14}
          strokeWidth={1.75}
          className="text-x-ink/60 shrink-0"
        />
      </Menu.Trigger>

      <Menu.Portal>
        <Menu.Positioner
          align="start"
          side="top"
          sideOffset={6}
          className="z-50"
        >
          <Menu.Popup className="menu-popup max-w-224">
            <div className="flex flex-col gap-2 px-12 py-4">
              <span className="text-x-ink/70">Signed in as</span>
              <span className="text-x-navy truncate">{email}</span>
            </div>
            <div className="menu-separator mx-0" />
            <Menu.Item
              className="menu-item"
              disabled={isSigningOut}
              onClick={handleSignOut}
            >
              {isSigningOut ? "Signing out…" : "Sign out"}
            </Menu.Item>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  );
}

type NavItemProps = {
  href: string;
  label: string;
  icon: React.ReactNode;
  // Paths that also count as this item (e.g. a profile inside the directory).
  matches?: string[];
  // A sub-path with its own nav item, so this one isn't active there too.
  excludes?: string[];
};

function NavItem({
  href,
  label,
  icon,
  matches = [],
  excludes = [],
}: NavItemProps) {
  const pathname = usePathname();
  const under = (path: string) =>
    pathname === path || pathname.startsWith(path + "/");
  const isActive = [href, ...matches].some(under) && !excludes.some(under);

  return (
    <Link
      href={href}
      aria-current={isActive ? "page" : undefined}
      className={cn(
        "flex h-40 shrink-0 items-center gap-10 rounded-[7px] px-12 text-[14px] outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--color-focus) sm:w-full",
        isActive
          ? "bg-(--color-x-blue) font-semibold text-white"
          : "text-x-ink hover:bg-x-sky hover:text-x-navy"
      )}
    >
      <span className="shrink-0">{icon}</span>
      <span className="whitespace-nowrap">{label}</span>
    </Link>
  );
}

const icon = { size: 17, strokeWidth: 1.75 } as const;

// The app's navigation, after the SP26 design: wordmark, the directories and
// tools that exist today, and the account at the bottom. Sections without a
// built page (dashboard, Notion-backed chapter / partner / volunteer lists)
// stay out until they're designed and built.
export function Sidebar({ user }: { user: SidebarUser }) {
  const admin = isDirectoryAdmin(user.role);

  return (
    <aside className="border-x-line flex w-full flex-none flex-col border-b bg-(--color-x-canvas) sm:h-full sm:w-240 sm:border-r sm:border-b-0">
      <div className="flex items-center gap-12 overflow-x-auto p-12 sm:flex-1 sm:flex-col sm:items-stretch sm:gap-28 sm:p-16">
        <div className="hidden sm:block">
          <Logo />
        </div>
        <nav
          aria-label="Main"
          className="flex gap-4 sm:flex-1 sm:flex-col sm:gap-4"
        >
          <NavItem
            href="/projects"
            label="Project Directory"
            icon={<FolderOpen {...icon} />}
          />
          <NavItem
            href="/exchange"
            label="Project Exchange"
            icon={<Compass {...icon} />}
          />
          <NavItem
            href="/members"
            label="Member Directory"
            icon={<Users {...icon} />}
            excludes={[
              "/members/me",
              ...(user.profileHref ? [user.profileHref] : []),
            ]}
          />
          {admin && (
            <NavItem
              href="/admin/members"
              label="Member Review"
              icon={<UserCheck {...icon} />}
              matches={["/admin/directory-audit"]}
            />
          )}
          <NavItem
            href="/members/me"
            label="My Profile"
            icon={<CircleUserRound {...icon} />}
            matches={user.profileHref ? [user.profileHref] : []}
          />
        </nav>
        <div className="border-x-line shrink-0 sm:border-t sm:pt-12">
          <UserMenu user={user} />
        </div>
      </div>
    </aside>
  );
}
