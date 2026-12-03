import type { Browser, Page } from "@playwright/test";

export const PASSWORD = "password";

// Seed accounts (prisma/seed/users.ts).
export const USERS = {
  berkeleyLead: "lead.berkeley@hack4impact.org",
  uiucLead: "lead.uiuc@hack4impact.org",
  uiucMember: "volunteer.uiuc@hack4impact.org",
} as const;

// A fresh browser context signed in through the login API, so each user has
// their own session cookie.
export async function signIn(browser: Browser, email: string): Promise<Page> {
  const context = await browser.newContext();
  const response = await context.request.post("/api/auth/login", {
    data: { email, password: PASSWORD },
  });
  if (!response.ok()) {
    throw new Error(`Sign-in failed for ${email}: ${response.status()}`);
  }
  return context.newPage();
}

// Runs a GraphQL operation with the page's session.
export async function graphql<T>(
  page: Page,
  query: string,
  variables: Record<string, unknown> = {}
): Promise<T> {
  const response = await page.request.post("/api/graphql", {
    data: { query, variables },
  });
  const body = (await response.json()) as {
    data?: T;
    errors?: { message: string }[];
  };
  if (body.errors?.length) throw new Error(body.errors[0].message);
  return body.data as T;
}
