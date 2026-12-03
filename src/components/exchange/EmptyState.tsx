import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";

// A centered message for a list with nothing in it, with an optional next step.
export function EmptyState({
  icon: Icon,
  title,
  children,
  action,
}: {
  icon: LucideIcon;
  title: string;
  children?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="border-x-line bg-x-card text-x-ink flex flex-col items-center gap-8 rounded-[7px] border px-24 py-48 text-center">
      <span className="bg-x-sky text-x-navy mb-4 flex h-48 w-48 items-center justify-center rounded-full">
        <Icon size={20} strokeWidth={1.75} aria-hidden />
      </span>
      <h3 className="text-x-navy text-[18px] font-[700]">{title}</h3>
      {children && (
        <p className="max-w-[48ch] text-[14px] leading-[20px]">{children}</p>
      )}
      {action && <div className="pt-8">{action}</div>}
    </div>
  );
}
