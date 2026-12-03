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
    <div className="rounded-6 border-x-line bg-x-card flex flex-col items-center gap-8 border border-dashed px-24 py-48 text-center">
      <Icon size={20} strokeWidth={1.5} className="text-gray-3" aria-hidden />
      <h3 className="text-x-navy text-xl">{title}</h3>
      {children && <p className="text-gray-2 max-w-[48ch]">{children}</p>}
      {action && <div className="pt-8">{action}</div>}
    </div>
  );
}
