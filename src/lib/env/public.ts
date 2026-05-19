import { z } from "zod";

const publicSchema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z.string().url(),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().min(1),
  NEXT_PUBLIC_APP_URL: z.string().url().optional(),
});

let cached: z.infer<typeof publicSchema> | null = null;

export function getPublicEnv() {
  if (cached) return cached;
  cached = publicSchema.parse({
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL,
  });
  return cached;
}

// Back-compat for existing imports.
export const publicEnv = new Proxy({} as z.infer<typeof publicSchema>, {
  get(_target, prop) {
    if (typeof prop !== "string") return undefined;
    const env = getPublicEnv();
    return (env as Record<string, unknown>)[prop];
  },
}) as z.infer<typeof publicSchema>;
