import { z } from "zod";

export const createPropertySchema = z.object({
  title: z.string().min(2),
  location: z.string().optional(),
  address: z.string().optional(),
  propertyType: z.enum(["apartment", "villa", "plot", "commercial", "rental"]),
  price: z.coerce.number().optional(),
  sizeSqft: z.coerce.number().optional(),
  bedrooms: z.coerce.number().int().optional(),
  bathrooms: z.coerce.number().int().optional(),
  floor: z.coerce.number().int().optional(),
  furnishingStatus: z.string().optional(),
  availabilityStatus: z.enum(["available", "hold", "sold", "rented"]).default("available"),
  description: z.string().optional(),
});

