import { getCurrentSession } from "@/lib/auth/session";
import { createGraphQLHandler } from "@/lib/graphql/yoga";
import type { Viewer } from "@/lib/sourced-projects/contact-gating";

// The signed-in user as the API sees them, or null. Reads the session cookie
// through next/headers, which works in server components and route handlers.
export async function getViewer(): Promise<Viewer | null> {
  const user = (await getCurrentSession())?.user;
  return user
    ? { id: user.id, role: user.role, chapterId: user.chapterId }
    : null;
}

// The app's GraphQL handler. Used by the API route and, in-process, by server
// components.
export const graphqlHandler = createGraphQLHandler(getViewer);
