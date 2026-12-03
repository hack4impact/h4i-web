import { Logo } from "@/components/layout/Logo";
import { NotAvailable } from "@/components/layout/NotAvailable";
import { HOME_PATH } from "@/lib/home";

// Outside the signed-in layout (no sidebar), e.g. a mistyped address.
export default function RootNotFound() {
  return (
    <div className="from-x-canvas to-x-canvas-end min-h-dvh bg-linear-to-b">
      <div className="flex justify-center pt-40">
        <Logo />
      </div>
      <NotAvailable href={HOME_PATH} action="Go to the Project Directory">
        This address doesn&apos;t match any page.
      </NotAvailable>
    </div>
  );
}
