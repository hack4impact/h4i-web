import { getCurrentSession } from "@/lib/auth/session";
import { createGraphQLHandler } from "@/lib/graphql/yoga";

// The app's GraphQL handler, authenticated with the session cookie. Used by
// the API route and, in-process, by server components, so it reads the cookie
// through next/headers, which works in both.
export const graphqlHandler = createGraphQLHandler(async () => {
  const user = (await getCurrentSession())?.user;
  return user
    ? { id: user.id, role: user.role, chapterId: user.chapterId }
    : null;
});
