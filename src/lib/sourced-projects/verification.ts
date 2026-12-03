// A listing the sourcing chapter hasn't confirmed in this long may be out of
// date: the nonprofit's needs or contact may have changed. Saving an edit or
// "Mark as verified" resets it.
export const STALE_AFTER_DAYS = 90;

const DAY_MS = 24 * 60 * 60 * 1000;

export function isStale(lastVerifiedAt: string, now = new Date()) {
  return (
    now.getTime() - new Date(lastVerifiedAt).getTime() >
    STALE_AFTER_DAYS * DAY_MS
  );
}
