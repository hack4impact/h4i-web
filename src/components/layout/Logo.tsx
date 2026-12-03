import Link from "next/link";
import { HOME_PATH } from "@/lib/home";

// The IMA logo (the globe from the IMA 2026 design) and the Hack4Impact name.
export function Logo({ href = HOME_PATH }: { href?: string }) {
  return (
    <Link
      href={href}
      aria-label="Hack4Impact home"
      className="text-x-navy flex items-center gap-10 rounded-[7px] px-4 py-4 outline-none focus-visible:outline-2 focus-visible:outline-(--color-focus)"
    >
      {/* Plain img: a small static file, no next/image optimisation needed. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/logo.png"
        alt=""
        width={36}
        height={36}
        className="h-36 w-36 shrink-0"
      />
      <span className="text-[19px] leading-none font-[700] tracking-[-0.01em]">
        Hack4Impact
      </span>
    </Link>
  );
}
