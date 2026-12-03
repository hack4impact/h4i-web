import Link from "next/link";
import { SearchX } from "lucide-react";
import type { ReactNode } from "react";

// The one "nothing here" screen: a missing page, a withdrawn project, or a page
// the viewer's role can't open. Same canvas, type and button as everywhere.
export function NotAvailable({
  title = "Page not found",
  children = "This page doesn't exist, or your role can't open it.",
  href,
  action,
}: {
  title?: string;
  children?: ReactNode;
  href: string;
  action: string;
}) {
  return (
    <div className="from-x-canvas to-x-canvas-end flex h-full min-h-[60vh] items-start justify-center overflow-y-auto bg-linear-to-b px-24 pt-80">
      <div className="text-x-ink max-w-[460px] text-center">
        <span className="bg-x-sky text-x-navy mx-auto flex h-56 w-56 items-center justify-center rounded-full">
          <SearchX size={24} aria-hidden="true" />
        </span>
        <h1 className="font-display text-x-navy mt-20 text-[36px] leading-[1.1] font-[700] italic">
          {title}
        </h1>
        <p className="mt-10 text-[14px] leading-[20px]">{children}</p>
        <Link href={href} className="btn btn-brand mt-24 h-41 px-16">
          {action}
        </Link>
      </div>
    </div>
  );
}
