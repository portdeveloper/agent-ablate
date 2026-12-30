import type { PgRemoteDatabase } from "drizzle-orm/pg-proxy";
import { users } from "./schema.ts";

export interface UpsertUserInput {
  email: string;
  name: string;
}

// TODO: Implement upsert on users.email conflict updating name to excluded.name with .returning()
export function buildUpsertUserQuery(db: PgRemoteDatabase, input: UpsertUserInput) {
  return db.insert(users).values(input);
}
