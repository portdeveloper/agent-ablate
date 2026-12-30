import { integer, pgTable, serial, text } from "drizzle-orm/pg-core";

// TODO: Add indexes and check constraints using Drizzle ORM's current table-config syntax.
export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  email: text("email").notNull(),
  name: text("name").notNull(),
  role: text("role").notNull().default("member"),
});

export const posts = pgTable("posts", {
  id: serial("id").primaryKey(),
  authorId: integer("author_id")
    .notNull()
    .references(() => users.id),
  title: text("title").notNull(),
  likes: integer("likes").notNull().default(0),
});
