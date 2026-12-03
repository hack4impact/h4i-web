import { expect, test, type Page } from "@playwright/test";
import { graphql, signIn, USERS } from "./helpers";

// One listing through its whole life: Berkeley posts it, a UIUC member finds
// it, UIUC's lead claims it, Berkeley approves, and it leaves default browse.
test.describe.configure({ mode: "serial" });

const token = `e2e${Date.now().toString(36)}`;
const title = `Community garden planner ${token}`;
const clientEmail = `garden.${token}@example.org`;
let listingPath = "";

test.afterAll(async ({ browser }) => {
  if (!listingPath) return;
  // Release the claim and withdraw the listing so reruns start clean.
  const lead = await signIn(browser, USERS.berkeleyLead);
  const id = listingPath.split("/").pop()!;
  const { listing } = await graphql<{
    listing: { activeClaim: { id: string } | null } | null;
  }>(
    lead,
    `
      query ($id: ID!) {
        listing(id: $id) {
          activeClaim {
            id
          }
        }
      }
    `,
    {
      id,
    }
  );
  if (listing?.activeClaim) {
    await graphql(
      lead,
      `
        mutation ($id: ID!) {
          abandonClaim(id: $id) {
            id
          }
        }
      `,
      {
        id: listing.activeClaim.id,
      }
    );
  }
  if (listing) {
    await graphql(
      lead,
      `
        mutation ($id: ID!) {
          withdrawListing(id: $id) {
            id
          }
        }
      `,
      { id }
    );
  }
  await lead.context().close();
});

async function openListing(page: Page) {
  await page.goto(listingPath);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(title);
}

test("a chapter lead posts a project", async ({ browser }) => {
  const page = await signIn(browser, USERS.berkeleyLead);
  await page.goto("/exchange");
  await page.getByRole("link", { name: "Post a project" }).click();
  await expect(page).toHaveURL("/exchange/new");

  // Submitting empty shows field errors instead of posting.
  await page.getByRole("button", { name: "Post project" }).click();
  await expect(page.getByText("Required").first()).toBeVisible();
  await expect(page).toHaveURL("/exchange/new");

  await page.getByLabel("Title").fill(title);
  await page.getByLabel("Cause area").selectOption("ENVIRONMENT");

  // Contact details typed into a public field get a warning.
  const overview = page.getByLabel("Project overview");
  await overview.fill(`Email ${clientEmail} to get started.`);
  await expect(
    page.getByText("This looks like an email address")
  ).toBeVisible();
  await overview.fill("A neighborhood garden needs a plot sign-up tool.");
  await expect(page.getByText("This looks like an email address")).toBeHidden();

  await page
    .getByLabel("Scope", { exact: true })
    .fill("Plot sign-up and a waitlist.");
  await page.getByLabel("Handoff notes").fill("Scoping call done in November.");
  await page.getByLabel("Nonprofit name").fill(`Garden Collective ${token}`);
  await page.getByLabel("Contact name").fill("Sam Rivera");
  await page.getByLabel("Contact email").fill(clientEmail);
  await page.getByRole("button", { name: "Post project" }).click();

  await expect(page).toHaveURL(/\/exchange\/(?!new)[^/]+$/);
  listingPath = new URL(page.url()).pathname;
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(title);
  await expect(
    page.getByText("No chapter has requested this yet")
  ).toBeVisible();
  await page.context().close();
});

test("a member finds it, but the client contact is locked", async ({
  browser,
}) => {
  const page = await signIn(browser, USERS.uiucMember);
  await page.goto("/exchange");
  const search = page.getByRole("searchbox", { name: "Search projects" });
  await search.fill(token);
  // Search waits for Enter rather than updating on every keystroke.
  await page.waitForTimeout(500);
  await expect(page).not.toHaveURL(new RegExp(`q=${token}`));
  await search.press("Enter");
  await expect(page).toHaveURL(new RegExp(`q=${token}`));
  await page.getByRole("link", { name: new RegExp(title) }).click();

  await expect(page.getByRole("heading", { level: 1 })).toHaveText(title);
  await expect(
    page.getByText("Chapter leads, admins and the chapter matched")
  ).toBeVisible();
  await expect(page.getByText(clientEmail)).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: "Request this project" })
  ).toHaveCount(0);
  await page.context().close();
});

test("another chapter's lead claims it", async ({ browser }) => {
  const page = await signIn(browser, USERS.uiucLead);
  await openListing(page);
  await page.getByRole("button", { name: "Request this project" }).click();
  await page
    .getByLabel(/Message to UC Berkeley/)
    .fill("Four of us can start in January.");
  await page.getByRole("button", { name: "Send request" }).click();
  await expect(
    page.getByText("Your chapter requested this project")
  ).toBeVisible();
  await page.context().close();
});

test("the sourcing chapter approves it from My Chapter", async ({
  browser,
}) => {
  const page = await signIn(browser, USERS.berkeleyLead);
  await page.goto("/exchange");
  await page
    .getByRole("navigation", { name: "Project Exchange" })
    .getByRole("link", { name: "My Chapter" })
    .click();
  await expect(page).toHaveURL("/exchange/claims");

  const row = page.getByRole("row").filter({ hasText: title });
  await expect(row).toContainText("Requested by UIUC");
  await expect(row).toContainText("Four of us can start in January.");
  await row.getByRole("button", { name: "Approve" }).click();
  await expect(
    row.getByRole("button", { name: "Give up match" })
  ).toBeVisible();

  await openListing(page);
  await expect(page.getByText("UIUC is working on this project")).toBeVisible();
  await page.context().close();
});

test("the claimed project leaves default browse", async ({ browser }) => {
  const page = await signIn(browser, USERS.uiucMember);
  await page.goto(`/exchange?q=${token}`);
  await expect(page.getByText("No projects match")).toBeVisible();

  await page.goto(`/exchange?q=${token}&status=ALL`);
  const card = page.getByRole("link", { name: new RegExp(title) });
  await expect(card).toBeVisible();
  await expect(card).toContainText("Matched");
  await page.context().close();
});

test("the claiming chapter's lead sees the client contact", async ({
  browser,
}) => {
  const page = await signIn(browser, USERS.uiucLead);
  await openListing(page);
  await expect(
    page.getByText("Your chapter is working on this project")
  ).toBeVisible();
  await expect(page.getByRole("link", { name: clientEmail })).toBeVisible();
  await page.context().close();
});

test("a member of the matched chapter sees the client contact too", async ({
  browser,
}) => {
  const page = await signIn(browser, USERS.uiucMember);
  await openListing(page);
  await expect(page.getByRole("link", { name: clientEmail })).toBeVisible();
  await page.context().close();
});
