import "server-only";
import { z } from "zod";

const emptyToUndefined = <T extends z.ZodTypeAny>(schema: T) =>
  z.preprocess((v) => {
    if (typeof v === "string" && v.trim() === "") return undefined;
    return v;
  }, schema);

const serverSchema = z.object({
  // Optional at build-time; required at runtime for routes that need them.
  SUPABASE_URL: emptyToUndefined(z.string().url().optional()),
  SUPABASE_SERVICE_ROLE_KEY: emptyToUndefined(z.string().min(1).optional()),

  LEAD_WEBHOOK_SECRET: emptyToUndefined(z.string().min(8).optional()),

  TWILIO_ACCOUNT_SID: emptyToUndefined(z.string().min(1).optional()),
  TWILIO_AUTH_TOKEN: emptyToUndefined(z.string().min(1).optional()),
  TWILIO_FROM_NUMBER: emptyToUndefined(z.string().min(6).optional()),
  TWILIO_SMS_FROM_NUMBER: emptyToUndefined(z.string().min(6).optional()),
  TWILIO_WHATSAPP_FROM_NUMBER: emptyToUndefined(z.string().min(6).optional()),
  TWILIO_RECORD_CALLS: z
    .string()
    .optional()
    .transform((v) => v === "true"),

  TWILIO_DRY_RUN: z
    .string()
    .optional()
    .transform((v) => v !== "false"),

  TWILIO_PUBLIC_VOICE_BASE_URL: emptyToUndefined(z.string().url().optional()),

  RESEND_API_KEY: emptyToUndefined(z.string().min(1).optional()),
  SMTP_URL: emptyToUndefined(z.string().min(1).optional()),

  OPENAI_COMPAT_API_KEY: emptyToUndefined(z.string().min(1).optional()),
  OPENAI_COMPAT_BASE_URL: emptyToUndefined(z.string().url().optional()),
  OPENAI_COMPAT_MODEL: emptyToUndefined(z.string().min(1).optional()),
});

let cached: z.infer<typeof serverSchema> | null = null;

export function getServerEnv() {
  if (cached) return cached;
  cached = serverSchema.parse({
    SUPABASE_URL: process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL,
    SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY,

  LEAD_WEBHOOK_SECRET: process.env.LEAD_WEBHOOK_SECRET,

  TWILIO_ACCOUNT_SID: process.env.TWILIO_ACCOUNT_SID,
  TWILIO_AUTH_TOKEN: process.env.TWILIO_AUTH_TOKEN,
  TWILIO_FROM_NUMBER: process.env.TWILIO_FROM_NUMBER,
  TWILIO_SMS_FROM_NUMBER: process.env.TWILIO_SMS_FROM_NUMBER,
  TWILIO_WHATSAPP_FROM_NUMBER: process.env.TWILIO_WHATSAPP_FROM_NUMBER,
  TWILIO_RECORD_CALLS: process.env.TWILIO_RECORD_CALLS,
  TWILIO_DRY_RUN: process.env.TWILIO_DRY_RUN,
  TWILIO_PUBLIC_VOICE_BASE_URL: process.env.TWILIO_PUBLIC_VOICE_BASE_URL,

  RESEND_API_KEY: process.env.RESEND_API_KEY,
  SMTP_URL: process.env.SMTP_URL,

  OPENAI_COMPAT_API_KEY: process.env.OPENAI_COMPAT_API_KEY,
  OPENAI_COMPAT_BASE_URL: process.env.OPENAI_COMPAT_BASE_URL,
    OPENAI_COMPAT_MODEL: process.env.OPENAI_COMPAT_MODEL,
  });
  return cached;
}

export const serverEnv = new Proxy({} as z.infer<typeof serverSchema>, {
  get(_target, prop) {
    if (typeof prop !== "string") return undefined;
    const env = getServerEnv();
    return (env as Record<string, unknown>)[prop];
  },
}) as z.infer<typeof serverSchema>;
