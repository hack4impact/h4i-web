import Plunk from "@plunk/node";
import { ADMIN_ROLES } from "@/lib/auth/roles";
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
      console.log(
        `[dev] Email to ${email.to}: ${email.subject}\n${emailText(email.body)}`
      );
    }
    return;
  }
  await new Plunk(process.env.PLUNK_API_KEY).emails.send(email);
};

// Plain-text version of an email body for the dev console, keeping link
// targets so the flow can be followed locally.
export const emailText = (html: string) =>
  html
    .replace(/<a\s+href="([^"]*)"[^>]*>(.*?)<\/a>/gs, "$2 ($1)")
    .replace(/<[^>]+>/g, "")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, " ")
    .trim();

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
  const [chapterLeads, claim] = await Promise.all([
    db.user.findMany({
      where: { chapterId: event.sourcingChapterId, role: "CHAPTER_LEAD" },
      select: { email: true },
    }),
    db.projectClaim.findUniqueOrThrow({
      where: { id: event.claimId },
      select: { message: true, claimingChapter: { select: { name: true } } },
    }),
  ]);
  // A chapter with no lead on record would otherwise never hear about the
  // request, and it would sit until it expires. Nationals can act for any
  // chapter, so they get it instead.
  let leads = chapterLeads;
  if (leads.length === 0) {
    console.warn(
      `Sourcing chapter ${event.sourcingChapterId} has no chapter lead; ` +
        "sending the claim notification to National Admins"
    );
    leads = await db.user.findMany({
      where: { role: { in: [...ADMIN_ROLES] } },
      select: { email: true },
    });
  }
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
