import { NotAvailable } from "@/components/layout/NotAvailable";

export default function ExchangeNotFound() {
  return (
    <NotAvailable
      title="Page not available"
      href="/exchange"
      action="Back to the Exchange"
    >
      This page doesn&apos;t exist, or it&apos;s only for chapter leads and
      admins.
    </NotAvailable>
  );
}
