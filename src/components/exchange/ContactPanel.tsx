import { Lock } from "lucide-react";
import { Card } from "@/components/ui/Card";
import type { ListingContact } from "@/lib/sourced-projects/listings-api";

function Row({ label, children }: { label: string; children: string }) {
  return (
    <div className="space-y-2">
      <dt className="text-gray-3">{label}</dt>
      <dd className="text-gray-1 text-lg break-words whitespace-pre-line">
        {children}
      </dd>
    </div>
  );
}

// Client contact details. The API returns `contact` as null for members, so
// they get the locked panel and the details never reach their browser.
export function ContactPanel({ contact }: { contact: ListingContact | null }) {
  return (
    <Card className="rounded-6 border-x-line bg-x-card p-20">
      <h2 className="text-x-navy flex items-center gap-6 text-xl font-semibold">
        Client contact
        {!contact && <Lock size={12} strokeWidth={1.75} aria-hidden />}
      </h2>
      {contact ? (
        <dl className="mt-16 space-y-16">
          <Row label="Nonprofit">{contact.clientOrgName}</Row>
          <Row label="Contact">{contact.clientContactName}</Row>
          <div className="space-y-2">
            <dt className="text-gray-3">Email</dt>
            <dd className="text-lg break-words">
              <a
                href={`mailto:${contact.clientContactEmail}`}
                className="text-x-blue hover:underline"
              >
                {contact.clientContactEmail}
              </a>
            </dd>
          </div>
          {contact.clientContactPhone && (
            <Row label="Phone">{contact.clientContactPhone}</Row>
          )}
          {contact.partnerNotes && (
            <Row label="Partner notes">{contact.partnerNotes}</Row>
          )}
        </dl>
      ) : (
        <p className="text-gray-2 mt-12">
          Only chapter leads and admins can see the client&apos;s contact
          details. Ask your chapter lead if you need them.
        </p>
      )}
    </Card>
  );
}
