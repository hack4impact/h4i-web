import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

// Page chrome for the Project Exchange, following the IMA 2026 design: a light
// blue canvas, a serif page title, and Discover / My Chapter tabs. The app's
// shared sidebar stays in place around it.

export function ExchangePage({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className="bg-x-canvas h-full overflow-y-auto">
      <div
        className={cn("mx-auto max-w-[1180px] px-32 pt-24 pb-48", className)}
      >
        {children}
      </div>
    </div>
  );
}

type ExchangeTab = "discover" | "my-chapter";

// "My Chapter" is the claim inbox, which only chapter leads and admins can open.
export function ExchangeTabs({
  active,
  showMyChapter,
}: {
  active: ExchangeTab | null;
  showMyChapter: boolean;
}) {
  const tabs: { id: ExchangeTab; href: string; label: string }[] = [
    { id: "discover", href: "/exchange", label: "Discover projects" },
    ...(showMyChapter
      ? [
          {
            id: "my-chapter" as const,
            href: "/exchange/claims",
            label: "My Chapter",
          },
        ]
      : []),
  ];
  return (
    <nav aria-label="Project Exchange" className="flex justify-end gap-4">
      {tabs.map((tab) => (
        <Link
          key={tab.id}
          href={tab.href}
          aria-current={tab.id === active ? "page" : undefined}
          className={cn(
            "rounded-4 px-10 py-6 text-lg outline-none focus-visible:outline-2 focus-visible:outline-(--color-focus)",
            tab.id === active
              ? "bg-x-sky text-x-navy"
              : "text-gray-2 hover:text-x-navy"
          )}
        >
          {tab.label}
        </Link>
      ))}
    </nav>
  );
}

export function ExchangeHeader({
  title,
  subtitle,
  actions,
  className,
}: {
  title: string;
  subtitle?: ReactNode;
  actions?: ReactNode;
  className?: string;
}) {
  return (
    <header
      className={cn(
        "flex flex-wrap items-end justify-between gap-16 pt-16",
        className
      )}
    >
      <div className="min-w-0">
        <h1 className="font-display text-x-navy text-[40px] leading-[48px] font-semibold italic">
          {title}
        </h1>
        {subtitle && <p className="text-gray-2 mt-4 text-lg">{subtitle}</p>}
      </div>
      {actions && <div className="flex items-center gap-8">{actions}</div>}
    </header>
  );
}

// Small tag, like the design's skill and category chips.
export function Chip({ children }: { children: ReactNode }) {
  return (
    <span className="rounded-3 bg-x-sky text-x-navy inline-flex h-18 items-center px-6 text-sm">
      {children}
    </span>
  );
}

// White rounded panel used for boxes on Exchange pages.
export function XCard({
  className,
  children,
  as: Tag = "div",
}: {
  className?: string;
  children: ReactNode;
  as?: "div" | "section" | "aside";
}) {
  return (
    <Tag
      className={cn("rounded-6 border-x-line bg-x-card border p-20", className)}
    >
      {children}
    </Tag>
  );
}
