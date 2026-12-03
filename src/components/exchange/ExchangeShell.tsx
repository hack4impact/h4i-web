import Link from "next/link";
import { ChevronRight } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

// Page chrome for the Project Exchange, following the IMA 2026 design: a pale
// blue-to-white canvas, 68px side margins on a 1280px frame, Baskervville
// titles, and Discover / My Chapter tabs. The app's shared sidebar stays.
// The project archive (/projects) reuses the page, header, heading, chip and
// card pieces so the two features look like one product.

export function ExchangePage({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className="h-full overflow-y-auto">
      <div className="from-x-canvas to-x-canvas-end min-h-full bg-linear-to-b">
        <div
          className={cn(
            "x-form text-x-ink mx-auto max-w-[1280px] px-24 pt-24 pb-56 text-[14px] leading-[19px] md:px-68",
            className
          )}
        >
          {children}
        </div>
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
    { id: "discover", href: "/exchange", label: "Discover Projects" },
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
            "rounded-[7px] px-10 py-6 text-[13px] outline-none focus-visible:outline-2 focus-visible:outline-(--color-focus)",
            tab.id === active
              ? "bg-x-sky text-x-navy"
              : "text-x-ink hover:text-x-navy"
          )}
        >
          {tab.label}
        </Link>
      ))}
    </nav>
  );
}

// Page title (Baskervville Bold Italic 48px) and subtitle (14px).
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
        <h1 className="font-display text-x-navy text-[48px] leading-[1.1] font-[700] italic">
          {title}
        </h1>
        {subtitle && (
          <p className="text-x-ink mt-8 text-[14px] leading-none">{subtitle}</p>
        )}
      </div>
      {actions && <div className="flex items-center gap-10">{actions}</div>}
    </header>
  );
}

// Section heading inside an Exchange page (Inclusive Sans Bold ~21px).
export function XHeading({
  children,
  className,
  id,
}: {
  children: ReactNode;
  className?: string;
  id?: string;
}) {
  return (
    <h2
      id={id}
      className={cn(
        "text-x-navy text-[21px] leading-[25px] font-[700] tracking-[-0.41px]",
        className
      )}
    >
      {children}
    </h2>
  );
}

// Tag chips from the design: blue for skills, green for categories.
export function Chip({
  children,
  tone = "category",
}: {
  children: ReactNode;
  tone?: "skill" | "category";
}) {
  return (
    <span
      className={cn(
        "inline-flex h-23 max-w-full items-center overflow-hidden rounded-[7px] px-8 text-[12px] leading-none font-semibold whitespace-nowrap",
        tone === "skill"
          ? "bg-x-sky text-x-skill-fg"
          : "bg-x-cat-bg text-x-cat-fg"
      )}
    >
      {children}
    </span>
  );
}

// White panel with the card border (#B8C7D8) and 7px radius.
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
      className={cn(
        "border-x-line bg-x-card rounded-[7px] border p-20",
        className
      )}
    >
      {children}
    </Tag>
  );
}

// "Section › Page" trail at the top of a detail or form page. The last item is
// the current page.
export function Breadcrumbs({
  items,
}: {
  items: { label: string; href?: string }[];
}) {
  return (
    <nav aria-label="Breadcrumb" className="min-w-0">
      <ol className="text-x-ink flex flex-wrap items-center gap-6 text-[13px]">
        {items.map((item, index) => {
          const last = index === items.length - 1;
          return (
            <li key={item.label} className="flex min-w-0 items-center gap-6">
              {index > 0 && <ChevronRight size={14} aria-hidden="true" />}
              {item.href && !last ? (
                <Link href={item.href} className="hover:text-x-navy">
                  {item.label}
                </Link>
              ) : (
                <span
                  aria-current={last ? "page" : undefined}
                  className="text-x-navy max-w-[40ch] truncate font-semibold"
                >
                  {item.label}
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
