import { z } from "zod";

// TODO: Update schema for Zod v4 validation and custom errors.
export const userSchema = z.object({
  id: z.string(),
  email: z.string(),
  age: z.number(),
});

export type UserInput = z.infer<typeof userSchema>;
