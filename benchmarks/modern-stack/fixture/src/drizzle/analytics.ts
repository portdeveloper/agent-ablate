import type { PgRemoteDatabase } from "drizzle-orm/pg-proxy";
import { posts } from "./schema.ts";

// TODO: Implement active_authors CTE query joined with posts.
export function buildActiveAuthorPostsQuery(db: PgRemoteDatabase, minLikes: number) {
  void minLikes;
  return db.select().from(posts);
}
