import { z } from "zod";

export const propertyCategorySchema = z.enum(["residential", "commercial", "land", "investment", "rental"]);
export const listingTypeSchema = z.enum(["sale", "rent", "lease", "prelaunch"]);
export const propertyAvailabilitySchema = z.enum(["available", "hold", "sold", "rented", "upcoming"]);
export const furnishingSchema = z.enum(["unfurnished", "semi_furnished", "furnished", "luxury_furnished"]);
export const propertyFacingSchema = z.enum(["north", "south", "east", "west", "north_east", "north_west", "south_east", "south_west"]);

export const createPropertySchema = z.object({
  title: z.string().min(2),
  slug: z.string().optional(),
  propertyCode: z.string().optional(),
  category: propertyCategorySchema.optional().default("residential"),
  listingType: listingTypeSchema.optional().default("sale"),
  city: z.string().optional(),
  locality: z.string().optional(),
  location: z.string().optional(),
  address: z.string().optional(),
  propertyType: z.enum(["apartment", "villa", "plot", "commercial", "rental"]),
  pincode: z.string().optional(),
  latitude: z.coerce.number().optional(),
  longitude: z.coerce.number().optional(),
  price: z.coerce.number().optional(),
  negotiable: z.coerce.boolean().optional().default(false),
  maintenance: z.coerce.number().optional(),
  bookingAmount: z.coerce.number().optional(),
  sizeSqft: z.coerce.number().optional(),
  carpetArea: z.coerce.number().optional(),
  builtupArea: z.coerce.number().optional(),
  bedrooms: z.coerce.number().int().optional(),
  bathrooms: z.coerce.number().int().optional(),
  balconies: z.coerce.number().int().optional(),
  floor: z.coerce.number().int().optional(),
  totalFloors: z.coerce.number().int().optional(),
  facing: propertyFacingSchema.optional(),
  furnishing: furnishingSchema.optional(),
  furnishingStatus: z.string().optional(),
  availabilityStatus: propertyAvailabilitySchema.default("available"),
  description: z.string().optional(),
  amenities: z.array(z.string()).optional(),
  highlights: z.array(z.string()).optional(),
  tags: z.array(z.string()).optional(),
  notes: z.string().optional(),
  developerName: z.string().optional(),
  brokerName: z.string().optional(),
  ownerName: z.string().optional(),
});
