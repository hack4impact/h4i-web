import { cn } from "@/lib/utils";

// Initials on the sky-blue circle. Directory profiles have no photo field yet.
export function PersonAvatar({
  name,
  size = "md",
  className,
}: {
  name: string | null | undefined;
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  const initials = (name ?? "")
    .split(/\s+/)
    .filter((part) => /^[A-Za-z0-9]/.test(part))
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join("");
  return (
    <span
      aria-hidden="true"
      className={cn(
        "bg-x-sky text-x-navy flex shrink-0 items-center justify-center rounded-full font-semibold",
        size === "sm" && "h-32 w-32 text-[12px]",
        size === "md" && "h-40 w-40 text-[14px]",
        size === "lg" && "font-display h-96 w-96 text-[36px] font-[700] italic",
        className
      )}
    >
      {initials || "?"}
    </span>
  );
}
