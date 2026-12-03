# Hack4Impact — Volunteer Platform

Internal platform (the National IMA) for Hack4Impact chapters: a member and alumni directory, a Sourced Project Exchange for passing vetted nonprofit projects between chapters, and Notion-backed pages for chapters, projects, volunteers and partners.

## What's in the app

| Area                           | Pages / API                                        | Data                                                           |
| ------------------------------ | -------------------------------------------------- | -------------------------------------------------------------- |
| Sign-in                        | `/sign-in`, `/api/auth/*`                          | Postgres (`User`, `Session`, `MagicLinkToken`)                 |
| Member & alumni directory      | `/members`, `/admin/directory-audit`               | Postgres (`Member`, `Alumni`, …)                               |
| Sourced Project Exchange       | `/exchange`, `/exchange/claims`, `/api/graphql`    | Postgres (`SourcedProject`, `ProjectClaim`, …)                 |
| Project archive                | `/projects`, `/projects/drafts`, `/api/projects/*` | Postgres (`Project`, …); uploads on disk (`PROJECT_MEDIA_DIR`) |
| Chapters, volunteers, partners | `/chapters`, `/volunteers`, `/partners`            | Notion, read-only. The create and edit pages don't save yet.   |

Built with Next.js 16 (App Router), Prisma 7 on PostgreSQL, Tailwind and GraphQL Yoga.

## Setup

You need Node.js 22, pnpm 10 and Docker.

```bash
pnpm install
cp .env.local.example .env.local
pnpm db:up        # Postgres in Docker on localhost:5432
pnpm db:deploy    # apply migrations
pnpm db:seed      # chapters, users, Sourced Project Exchange data
pnpm dev          # http://localhost:3000
```

Optional: `ALLOW_DIRECTORY_SEED=true pnpm db:seed:directory` adds about 60 member and alumni profiles so `/members` has something to show.

### Environment variables

| Variable            | Needed for                                                                                                                                             |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `DATABASE_URL`      | Everything. The example value matches `docker-compose.yml`.                                                                                            |
| `PUBLIC_URL`        | Links in magic-link emails (`http://localhost:3000` locally)                                                                                           |
| `PLUNK_API_KEY`     | Sending magic-link and claim emails. Leave empty locally: they are printed in the dev console.                                                         |
| `NOTION_API_KEY`    | The Notion-backed pages and the project form's partner search. Without it they load but show no rows.                                                  |
| `PROJECT_MEDIA_DIR` | Where project uploads are stored. Defaults to `.data/project-media` (Git-ignored). In production it must be persistent storage, e.g. a Railway volume. |

`db:seed` and `db:deploy` refuse to run against a non-local database unless `ALLOW_REMOTE_SEED` / `ALLOW_REMOTE_DEPLOY` is `"true"`.

### Seed accounts

Every account's password is `password`.

| Email                                                                | Role             | Chapter                    |
| -------------------------------------------------------------------- | ---------------- | -------------------------- |
| `admin@hack4impact.org`                                              | `NATIONAL_ADMIN` | none                       |
| `lead@hack4impact.org`, `lead.uiuc@…`, `lead.berkeley@…`             | `CHAPTER_LEAD`   | Cornell, UIUC, UC Berkeley |
| `lead.gt@hack4impact.org`, `lead.bu@hack4impact.org`                 | `CHAPTER_LEAD`   | GT, BU                     |
| `projectlead@hack4impact.org`                                        | `PROJECT_LEAD`   | Cornell                    |
| `member@hack4impact.org`, `volunteer.uiuc@…`, `volunteer.berkeley@…` | `MEMBER`         | Cornell, UIUC, UC Berkeley |

Re-running the seed is safe. If your local database is older than the current migrations, run `pnpm db:reset` (it wipes the database, re-applies migrations and re-seeds).

## Auth and roles

- **Sign-in** is by email and password, or by a one-time magic link. The first magic-link sign-in for a new email creates a `MEMBER` account.
- **Sessions** are rows in the `Session` table. The `sessionToken` cookie holds the session id and lasts 30 days.
- **`src/proxy.ts`** sends anyone without a session cookie to `/sign-in`. It runs on the Edge and only checks that the cookie exists, so every page and action must also check the session itself.

Use these instead of reading cookies yourself:

| Where                                   | Use                                                 |
| --------------------------------------- | --------------------------------------------------- |
| Pages and layouts                       | `requireSession()`, `requireRole(roles)` (redirect) |
| Server actions and route handlers       | `assertSession()`, `assertRole(roles)` (throw)      |
| Route handlers that receive a `Request` | `getSessionFromRequest(request)`                    |

All of these are in `src/lib/auth/`.

**Roles** are `NATIONAL_ADMIN`, `CHAPTER_LEAD`, `PROJECT_LEAD` and `MEMBER`. Check them with the lists and helpers in `src/lib/auth/roles.ts` rather than comparing strings:

| Helper                              | Who                                                     |
| ----------------------------------- | ------------------------------------------------------- |
| `ADMIN_ROLES`                       | `NATIONAL_ADMIN`                                        |
| `CHAPTER_LEADERSHIP_ROLES`          | `NATIONAL_ADMIN`, `CHAPTER_LEAD`                        |
| `EDITOR_ROLES`                      | `NATIONAL_ADMIN`, `CHAPTER_LEAD`, `PROJECT_LEAD`        |
| `DIRECTORY_ADMIN_ROLES`             | `NATIONAL_ADMIN` (directory moderation)                 |
| `canActForChapter(user, chapterId)` | Nationals for any chapter, a chapter lead for their own |

Each user has one home chapter (`User.chapterId`, null for Nationals). There is a single `Chapter` table; link to it by foreign key.

## Database

- Schema: `prisma/schema.prisma`. Migrations: `prisma/migrations/`.
- To change the schema, edit `schema.prisma` on an up-to-date `develop` and run `pnpm db:migrate --name <change>`. Never add a new baseline or `init` migration.
- Some rules live only in migration SQL because Prisma can't express them: the one-active-claim index on `project_claim`, and the trigger that clears directory opt-in when a profile changes owner. Apply schema changes through migrations, never `prisma db push`.
- Seed data is one file per feature in `prisma/seed/`, with fixed ids so it can be re-run. Shared users are in `prisma/seed/users.ts`.

## Member & alumni directory

`Member` and `Alumni` are separate profile tables. A profile shows up in the directory only when it has an owner, is approved, is opted in, and isn't hidden by an admin (`src/lib/directory/visibility.ts`).

- `/members` searches visible members and alumni, with filters kept in the URL.
- Admin actions are server actions in `src/actions/directory-admin.ts`: approve, reject, manual create, claim tokens, member-to-alumni transition and role changes. Each one writes to `AdminAuditLog`, viewable at `/admin/directory-audit`.
- A person claims an admin-created profile with a one-time token. Claiming never opts them in; they consent separately.
- `pnpm db:verify:directory-workflows` runs these flows end to end against a local `volunteer_platform*` database and cleans up after itself.

## Sourced Project Exchange

When a chapter sources a vetted nonprofit project it can't take on, a chapter lead posts it as a listing. Every member can browse listings from every chapter. A lead of another chapter can claim one, and the sourcing chapter approves or rejects the claim. Client contact details are only ever sent to chapter leads and admins.

### How it fits together

Pages never query Prisma directly. Server components and client components both go through the same typed wrapper and the same GraphQL schema, so contact gating and permissions are enforced in one place.

```mermaid
flowchart LR
  subgraph Browser
    CC["Client components<br/>ListingForm, ListingFilters,<br/>ClaimPanel, ClaimActions"]
  end
  subgraph Server
    SC["Server components<br/>/exchange pages"]
    API["listings-api.ts<br/>typed queries and mutations"]
    Y["GraphQL Yoga<br/>/api/graphql, schema.ts"]
    SVC["claims.ts, contact-gating.ts,<br/>permissions.ts, listing-input.ts"]
    EV(["claimEvents"])
    N["claim-notifications.ts"]
  end
  DB[("Postgres<br/>sourced_project, project_claim,<br/>sourced_project_link")]
  MAIL["Plunk email"]

  CC -- "browserRequest: HTTP + session cookie" --> API
  SC -- "createServerRequest: in-process" --> API
  API --> Y --> SVC --> DB
  SVC -- "claimRequested" --> EV --> N --> MAIL
```

- `src/lib/graphql/handler.ts` builds the one GraphQL handler. The `/api/graphql` route and server components (through `listings-server.ts`) both use it, and it reads the viewer from the session cookie.
- `src/lib/sourced-projects/listings-api.ts` holds every query and its result type, so a field change shows up as a type error in the UI.

### Claim lifecycle

A listing has at most one active (pending or approved) claim. Every change below goes through `src/lib/sourced-projects/claims.ts`, which also sets the listing's status.

```mermaid
stateDiagram-v2
  direction LR
  [*] --> AVAILABLE: lead posts listing
  AVAILABLE --> CLAIM_PENDING: requestClaim<br/>(lead of another chapter)
  CLAIM_PENDING --> CLAIMED: approveClaim<br/>(sourcing chapter)
  CLAIM_PENDING --> AVAILABLE: rejectClaim / withdrawClaim /<br/>expires after 14 days
  CLAIMED --> AVAILABLE: abandonClaim<br/>(either chapter)
  AVAILABLE --> [*]: withdrawListing
```

### Requesting a claim

```mermaid
sequenceDiagram
  actor UL as UIUC lead
  participant P as Listing page (ClaimPanel)
  participant G as /api/graphql
  participant C as claims.ts
  participant D as Postgres
  participant N as claim-notifications.ts
  actor BL as Berkeley leads

  UL->>P: Claim this project + message
  P->>G: requestClaim(listingId, message)
  G->>C: requestClaim(viewer, …)
  C->>D: expire stale claims, then AVAILABLE → CLAIM_PENDING<br/>(conditional update, one wins a race)
  C->>D: insert PENDING claim
  C-->>N: claimRequested (after commit)
  N->>BL: email: approve or reject at /exchange/claims
  G-->>P: claim
  BL->>G: approveClaim(id) from /exchange/claims
  G->>C: PENDING → APPROVED, listing → CLAIMED
```

### API

Listings are served over GraphQL at `/api/graphql` (GraphiQL is enabled outside production). Requests use the session cookie; unauthenticated requests get an `UNAUTHENTICATED` error.

- `listings(first, after, filter, search)` returns paginated, non-withdrawn listings from every chapter, newest first. `filter` narrows by `status`, `causeArea`, and `sourcingChapterId`; `search` does a case-insensitive match on title, description, and scope.
- `listing(id)` returns one listing.
- `chapters` returns every chapter by name, for the filter panel and the admin chapter picker.
- `claims(direction, status)` returns claims on the viewer's chapter's listings (`INCOMING`) or made by the viewer's chapter (`OUTGOING`). Admins see every chapter's incoming claims. Members get `FORBIDDEN`.
- `createListing(input)`, `updateListing(id, input)`, and `withdrawListing(id)` are limited to leads of the sourcing chapter and admins (`FORBIDDEN` otherwise). Input is validated with zod (`src/lib/sourced-projects/listing-input.ts`); failures return `BAD_USER_INPUT` with per-field `issues`. Withdrawing sets `withdrawnAt`, and listings are never hard-deleted.

Client contact fields and partner notes are exposed under `contact`. For anyone who isn't a `CHAPTER_LEAD` or `NATIONAL_ADMIN`, they are never selected from the database and `contact` is `null` (see `src/lib/sourced-projects/contact-gating.ts`).

### Pages

| Route                                  | Who                                   | What                                         |
| -------------------------------------- | ------------------------------------- | -------------------------------------------- |
| `/exchange`                            | Everyone signed in                    | Browse, search, and filter listings          |
| `/exchange/[id]`                       | Everyone signed in                    | Listing details, claim panel, client contact |
| `/exchange/new`, `/exchange/[id]/edit` | Leads of the sourcing chapter, admins | Post and edit listings                       |
| `/exchange/claims`                     | Chapter leads, admins                 | Approve or reject requests, follow your own  |

- `/exchange` lists every chapter's open projects (available or claim pending). Pick a status, or "Any status" (`status=ALL`), to see claimed and finished ones. Search and filters (status, cause area, chapter) live in the URL as `q`, `status`, `cause`, and `chapter`, so a filtered view can be shared or reloaded. Unknown values are ignored.
- `/exchange/[id]` is the detail page. Leads of the sourcing chapter and admins also get Edit and Withdraw. The Claim panel shows each viewer only the claim actions the API allows them (`src/lib/sourced-projects/claim-view.ts`). The Client contact panel is locked for members.
- `/exchange/claims` is where leads approve or reject requests for their listings and follow their own chapter's requests. It's linked from the sidebar for leads and admins.
- `/exchange/new` and `/exchange/[id]/edit` are the posting and edit form. It validates with the same zod schema as the API and warns, without blocking, when an email or phone number is typed into a field every member can read (`src/lib/sourced-projects/contact-detection.ts`).

### Listing freshness

Each listing shows when the sourcing chapter last confirmed it ("Verified &lt;date&gt;"). Saving an edit, or "Mark as verified" on the listing page, resets it. After 90 days (`STALE_AFTER_DAYS` in `verification.ts`) cards and the listing page flag it as possibly out of date.

### Claims

Every claim status change goes through `src/lib/sourced-projects/claims.ts`, which also sets the matching listing status. Nothing else writes either.

| Mutation        | Who                       | Claim                    | Listing                       |
| --------------- | ------------------------- | ------------------------ | ----------------------------- |
| `requestClaim`  | Lead of another chapter   | → `PENDING`              | `AVAILABLE` → `CLAIM_PENDING` |
| `approveClaim`  | Sourcing chapter or admin | `PENDING` → `APPROVED`   | → `CLAIMED`                   |
| `rejectClaim`   | Sourcing chapter or admin | `PENDING` → `REJECTED`   | → `AVAILABLE`                 |
| `withdrawClaim` | Claiming chapter or admin | `PENDING` → `WITHDRAWN`  | → `AVAILABLE`                 |
| `abandonClaim`  | Either chapter or admin   | `APPROVED` → `ABANDONED` | → `AVAILABLE`                 |

- A transition that no longer applies (for example, approving a claim that was just rejected) returns `CONFLICT`. When two chapters claim the same listing at once, one gets `CONFLICT`. The one-active-claim index in the migration is a second guard.
- Pending claims expire after 14 days (`CLAIM_TIMEOUT_DAYS`) and the listing returns to `AVAILABLE`. Schedule `pnpm claims:expire` to run daily. A stale claim is also expired when another chapter requests the same listing.
- Withdrawing a listing rejects its pending claim. A listing with an approved claim can't be withdrawn until the claim is abandoned.
- The listing page and `/exchange/claims` both use `ClaimActions`, and `claimPanelMode` (`claim-view.ts`) decides what each viewer sees, matching the API's rules.
- New claims emit `claimRequested` on `claimEvents` (`src/lib/sourced-projects/claim-events.ts`). `claim-notifications.ts` subscribes and emails every lead of the sourcing chapter through Plunk, or the National Admins if the chapter has no lead. Without `PLUNK_API_KEY` the email, including its review link, is printed in the dev console.

## Tests and checks

```bash
pnpm test        # unit tests: *.test.ts, no database
pnpm test:int    # integration tests: *.int.test.ts, against DATABASE_URL
pnpm test:e2e    # Playwright end-to-end tests in e2e/, against DATABASE_URL
pnpm typecheck
pnpm lint
```

Integration and end-to-end tests expect a migrated and seeded database (`pnpm db:deploy && pnpm db:seed`). Name a test `*.int.test.ts` if it touches the database, otherwise `*.test.ts`.

The end-to-end tests (`e2e/exchange.spec.ts`) walk one listing through its life in a real browser: a Berkeley lead posts it, a UIUC member finds it with the contact locked, UIUC's lead claims it, Berkeley approves it from Claim requests, and it leaves default browse. They start `pnpm dev` on port 3000, or reuse one that's already running (set `E2E_PORT` for another port). Run `pnpm exec playwright install chromium` once first.

CI (`.github/workflows/ci.yml`) runs on every PR into `develop` or `main`: typecheck, lint, unit tests and build, then migrations, a check that `schema.prisma` matches the migrations, the seed, integration tests and end-to-end tests against a fresh Postgres.

## Scripts

| Script                               | Does                                                        |
| ------------------------------------ | ----------------------------------------------------------- |
| `pnpm dev` / `build` / `start`       | Next.js dev server, production build, production server     |
| `pnpm db:up`                         | Start local Postgres (`docker compose up -d`)               |
| `pnpm db:migrate`                    | Create and apply a new migration (`prisma migrate dev`)     |
| `pnpm db:deploy`                     | Apply pending migrations (local only unless allowed)        |
| `pnpm db:seed`                       | Seed chapters, users and Sourced Project Exchange data      |
| `pnpm db:seed:directory`             | Seed directory profiles (needs `ALLOW_DIRECTORY_SEED=true`) |
| `pnpm db:reset`                      | Wipe the local database, re-migrate and re-seed             |
| `pnpm db:verify:directory-workflows` | End-to-end check of the directory admin flows               |
| `pnpm claims:expire`                 | Expire pending claims older than 14 days                    |
| `pnpm test:e2e`                      | Playwright end-to-end tests (`e2e/`)                        |
| `pnpm format` / `lint:fix`           | Prettier and ESLint fixes                                   |

## Project structure

```
src/
├── app/
│   ├── (auth)/sign-in/             # Sign-in page (password or magic link)
│   ├── (protected)/                # Signed-in app shell with sidebar
│   │   ├── dashboard/  settings/
│   │   ├── exchange/               # Sourced Project Exchange pages
│   │   ├── (directory)/            # members, chapters, projects, volunteers, partners
│   │   └── admin/directory-audit/  # Directory audit log (admins)
│   └── api/
│       ├── auth/                   # login, logout, magic-link, magic-link/verify
│       └── graphql/                # Sourced Project Exchange API
├── actions/                        # Server actions
├── components/                     # layout/ (Sidebar), ui/ primitives, exchange/
├── lib/
│   ├── auth/                       # sessions, cookies, guards, roles, passwords
│   ├── directory/                  # directory search, visibility, admin workflows
│   ├── graphql/                    # GraphQL schema and handler
│   ├── sourced-projects/           # listings, claims, contact gating, notifications
│   ├── notion/                     # Notion client and readers
│   ├── validators/                 # zod schemas
│   └── db.ts                       # Prisma client
├── proxy.ts                        # Redirects signed-out visitors to /sign-in
└── types/
prisma/
├── schema.prisma
├── migrations/
├── seed.ts  seed/                  # dev seed, one file per feature
└── seed-directory.ts  verify-*.ts  # directory seed and checks
scripts/expire-claims.ts
e2e/                                # Playwright end-to-end tests
```

## Project archive

Projects live in Postgres (`Project`, `ProjectTeamMember`, `ProjectResourceLink`) and are linked to `Chapter` and `User`.

- Members see published projects at `/projects` and their detail pages. Drafts are never shown to them.
- Project leads and chapter leads create, edit and publish projects for their own chapter; the chapter is always set from their account. National Admins can do this for any chapter and are the only ones who can delete.
- The add/edit form autosaves drafts. **Publish Changes** checks the stage's required fields and lists everything missing at once. Leads find unpublished work under **Resume a draft** (`/projects/drafts`).
- Team members are picked from visible Member Directory profiles; partners from the Notion Partner Directory, with a free-text fallback and an optional uploaded photo.
- Uploads (PNG, JPEG, WebP, GIF, MP4, WebM, up to 20 MB) are stored under `PROJECT_MEDIA_DIR`. Local paths in media fields must point at an uploaded file.

API reference: [docs/projects-api.md](docs/projects-api.md). Walkthrough for leads and admins: [docs/projects-guide.md](docs/projects-guide.md).

`pnpm test:e2e:projects` runs an opt-in browser check against a running local app (`PROJECT_E2E_URL`, default `http://localhost:3108`) using the same local `DATABASE_URL`.

## Contributing

Branch off `develop` and open PRs into `develop`, not `main`. CI must pass before merging.
