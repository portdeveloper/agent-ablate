import { z } from "zod";

// TODO: Implement strict config schema with normalized serviceName and numeric limits map.
export const serviceConfigSchema = z.object({
  serviceName: z.string(),
  limits: z.object({}),
});

export type ServiceConfig = z.infer<typeof serviceConfigSchema>;
