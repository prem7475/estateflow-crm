import { z } from "zod";
import { leadSources, leadStatuses, leadTemperatures } from "@/lib/leads/constants";

export const leadStatusSchema = z.enum(leadStatuses);
export const leadTemperatureSchema = z.enum(leadTemperatures);
export const leadSourceEnumSchema = z.enum(leadSources);

export const leadInboxQuerySchema = z.object({
  q: z.string().trim().optional(),
  status: z.array(leadStatusSchema).optional(),
  temperature: z.array(leadTemperatureSchema).optional(),
  source: z.array(leadSourceEnumSchema).optional(),
  assignedAgentId: z.array(z.string().uuid()).optional(),
  followupDue: z.enum(["overdue", "today", "week"]).optional(),
  cursor: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(100).optional(),
});

export type LeadInboxQuery = z.infer<typeof leadInboxQuerySchema>;

