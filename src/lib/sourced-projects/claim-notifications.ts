import Plunk from "@plunk/node";
import { db } from "@/lib/db";
import {
  claimEvents,
  type ClaimRequestedEvent,
} from "@/lib/sourced-projects/claim-events";
import { CLAIM_TIMEOUT_DAYS } from "@/lib/sourced-projects/claims";

export type Email = { to: string; subject: string; body: string };
export type SendEmail = (email: Email) => Promise<void>;

// Same setup as magic links: Plunk when configured, otherwise the email is
// printed in development so the flow can be followed locally.
export const sendEmail: SendEmail = async (email) => {
  if (!process.env.PLUNK_API_KEY) {
    if (process.env.NODE_ENV === "production") {
      console.error("PLUNK_API_KEY is not set; claim email not sent");
    } else {
      console.log(`[dev] Email to ${email.to}: ${email.subject}`);
    }
    return;
  }
  await new Plunk(process.env.PLUNK_API_KEY).emails.send(email);
};

const escapeHtml = (text: string) =>
  text.replace(
    /[&<>"']/g,
    (char) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        char
      ]!
  );

export function claimRequestedEmail(
  event: ClaimRequestedEvent,
  claimingChapterName: string,
  message: string | null,
  baseUrl = process.env.PUBLIC_URL ?? ""
): Omit<Email, "to"> {
  const reviewUrl = `${baseUrl}/exchange/claims`;
  return {
    subject: `${claimingChapterName} wants to take on "${event.listingTitle}"`,
    body: `
      <p><strong>${escapeHtml(claimingChapterName)}</strong> requested to claim
      your chapter's listing <strong>${escapeHtml(event.listingTitle)}</strong>.</p>
      ${message ? `<blockquote>${escapeHtml(message)}</blockquote>` : ""}
      <p><a href="${reviewUrl}">Approve or reject the request</a>.
      Requests expire after ${CLAIM_TIMEOUT_DAYS} days without an answer.</p>
    `,
  };
}

// Emails every lead of the sourcing chapter about a new claim. One failed
// send doesn't stop the others.
export async function notifySourcingChapter(
  event: ClaimRequestedEvent,
  send: SendEmail = sendEmail
) {
  const [leads, claim] = await Promise.all([
    db.user.findMany({
      where: { chapterId: event.sourcingChapterId, role: "CHAPTER_LEAD" },
      select: { email: true },
    }),
    db.projectClaim.findUniqueOrThrow({
      where: { id: event.claimId },
      select: { message: true, claimingChapter: { select: { name: true } } },
    }),
  ]);
  const email = claimRequestedEmail(
    event,
    claim.claimingChapter.name,
    claim.message
  );
  const results = await Promise.allSettled(
    leads.map((lead) => send({ ...email, to: lead.email }))
  );
  for (const result of results) {
    if (result.status === "rejected") {
      console.error("Claim notification failed", result.reason);
    }
  }
  return leads.length;
}

// Subscribes once per emitter. Next loads route handlers and server components
// as separate module graphs, each with its own claimEvents, and dev reloads
// modules, so the record of what's subscribed lives on globalThis and is keyed
// by emitter rather than being a single flag.
const SUBSCRIBED = Symbol.for("h4i.claimNotificationEmitters");

export function registerClaimNotifications() {
  const store = globalThis as { [SUBSCRIBED]?: WeakSet<object> };
  const subscribed = (store[SUBSCRIBED] ??= new WeakSet());
  if (subscribed.has(claimEvents)) return;
  subscribed.add(claimEvents);
  claimEvents.on("claimRequested", (event) => {
    notifySourcingChapter(event).catch((error) =>
      console.error("Claim notification failed", error)
    );
  });
}
