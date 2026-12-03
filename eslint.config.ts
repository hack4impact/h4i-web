import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import prettier from "eslint-config-prettier";

/**
 * Modules allowed to query Member / Alumni directly. Everything else must go
 * through them, so the visibility rule in src/lib/directory/visibility.ts
 * cannot be bypassed by a new call site that forgets its where clause.
 *
 * Adding a file here is a deliberate decision, not a formality: whatever is
 * added becomes responsible for applying directoryListWhere /
 * directoryDetailWhere itself.
 */
const DIRECTORY_QUERY_ALLOWLIST = [
  "src/lib/directory/workflows.ts",
  "src/lib/directory/search.ts",
  "src/actions/members.ts",
  "src/actions/alumni.ts",
  // Project team-member pickers (#32); they apply directoryListWhere /
  // directoryDetailWhere themselves.
  "src/lib/projects/references.ts",
  "src/lib/projects/service.ts",
];

const DIRECTORY_QUERY_MESSAGE =
  "Query Member/Alumni through src/actions/members.ts or alumni.ts, or add a " +
  "workflow in src/lib/directory/workflows.ts. A direct db.member / db.alumni " +
  "call here would bypass the visibility rule in src/lib/directory/visibility.ts. " +
  "If this file genuinely needs direct access, add it to " +
  "DIRECTORY_QUERY_ALLOWLIST in eslint.config.ts and apply the where clause yourself.";

export default defineConfig([
  ...nextVitals,
  ...nextTs,
  prettier,
  globalIgnores([".next/**", "out/**", "build/**", "next-env.d.ts"]),
  {
    files: ["src/**/*.ts", "src/**/*.tsx"],
    ignores: [
      ...DIRECTORY_QUERY_ALLOWLIST,
      "src/**/*.test.ts",
      "src/**/*.test.tsx",
    ],
    rules: {
      "no-restricted-syntax": [
        "error",
        {
          // db.member.findMany(...), tx.alumni.update(...) — a Prisma model
          // accessor on a client, then a call.
          //
          // The receiver is pinned to the names the codebase actually uses for
          // a Prisma client, and a call is required, so ordinary data access
          // like `row.member.displayName` in a component is not flagged. The
          // cost is that aliasing the accessor first (`const m = db.member`)
          // slips through; this is a guardrail against forgetting, not a
          // sandbox against someone determined to get around it.
          selector:
            "CallExpression[callee.object.object.name=/^(db|tx|prisma|client)$/][callee.object.property.name=/^(member|alumni)$/]",
          message: DIRECTORY_QUERY_MESSAGE,
        },
      ],
    },
  },
]);
