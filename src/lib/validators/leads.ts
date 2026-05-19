import { z } from "zod";

export const leadSourceSchema = z
  .string()
  .transform((v) => v.trim())
  .transform((v) => v.toLowerCase())
  .transform((v) => v.replace(/\s+/g, " "))
  .transform((v) => {
    const map: Record<string, string> = {
      "36 acre": "36_acre",
      "36_acre": "36_acre",
      magicbricks: "magicbricks",
      "magic bricks": "magicbricks",
      housing: "housing",
      "housing.com": "housing",
      facebook: "facebook",
      "facebook ads": "facebook",
      instagram: "instagram",
      "instagram ads": "instagram",
      website: "website",
      referral: "referral",
      manual: "manual",
      other: "other",
    };
    return (map[v] ?? "other") as
      | "36_acre"
      | "magicbricks"
      | "housing"
      | "facebook"
      | "instagram"
      | "website"
      | "referral"
      | "manual"
      | "other";
  });

export const propertyTypeSchema = z
  .string()
  .transform((v) => v.trim().toLowerCase())
  .transform((v) => {
    const map: Record<string, string> = {
      apartment: "apartment",
      flat: "apartment",
      villa: "villa",
      plot: "plot",
      land: "plot",
      commercial: "commercial",
      rental: "rental",
      rent: "rental",
    };
    return (map[v] ?? "apartment") as "apartment" | "villa" | "plot" | "commercial" | "rental";
  });

export const leadWebhookSchema = z.object({
  fullName: z.string().min(2),
  phone: z.string().min(8),
  email: z.string().email().optional().or(z.literal("").transform(() => undefined)),
  source: z.string().optional().default("other"),
  propertyType: z.string().optional(),
  budgetMin: z.number().optional(),
  budgetMax: z.number().optional(),
  preferredLocation: z.string().optional(),
  notes: z.string().optional(),
});

export const createLeadSchema = z.object({
  fullName: z.string().min(2),
  phone: z.string().min(8),
  email: z.string().email().optional().or(z.literal("").transform(() => undefined)),
  source: leadSourceSchema.optional().default("manual"),
  propertyType: propertyTypeSchema.optional(),
  budgetMin: z.coerce.number().optional(),
  budgetMax: z.coerce.number().optional(),
  preferredLocation: z.string().optional(),
  notes: z.string().optional(),
  nextFollowUpAt: z.string().datetime().optional(),
});

