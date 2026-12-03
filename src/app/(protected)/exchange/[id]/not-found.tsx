import { NotAvailable } from "@/components/layout/NotAvailable";

export default function ListingNotFound() {
  return (
    <NotAvailable
      title="Project not found"
      href="/exchange"
      action="Back to the Exchange"
    >
      It may have been withdrawn by its chapter, or the link is wrong. If you
      were trying to edit it, only the posting chapter&apos;s leads and admins
      can.
    </NotAvailable>
  );
}
