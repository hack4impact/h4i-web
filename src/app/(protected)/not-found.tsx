import { NotAvailable } from "@/components/layout/NotAvailable";
import { HOME_PATH } from "@/lib/home";

export default function ProtectedNotFound() {
  return <NotAvailable href={HOME_PATH} action="Go to the Project Directory" />;
}
