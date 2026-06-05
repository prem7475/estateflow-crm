import { z } from "zod";

const emptyStringToUndefined = z.string().trim().transform((value) => (value.length > 0 ? value : undefined));

export const followupPrioritySchema = z.enum(["low", "medium", "high", "urgent"]);

export const followupChannelSchema = z.enum(["whatsapp", "sms", "email", "call"]);

export const createFollowupSchema = z.object({
  leadId: z.string().uuid(),
  assignedTo: z.string().uuid().optional().nullable(),
  title: z.string().min(2),
  channel: followupChannelSchema,
  dueAt: z.string().datetime(),
  priority: followupPrioritySchema.default("medium"),
  message: z.string().optional().default(""),
  templateKey: emptyStringToUndefined.optional().nullable(),
  reminderSettings: z.record(z.string(), z.any()).default({}),
});

export const updateFollowupStatusSchema = z.object({
  followupId: z.string().uuid(),
  leadId: z.string().uuid().optional().nullable(),
  status: z.enum(["due", "completed", "snoozed", "canceled"]),
  completedAt: z.string().datetime().optional().nullable(),
});

export const createTemplateSchema = z.object({
  name: z.string().min(2),
  category: z.string().min(2),
  channel: z.enum(["whatsapp", "sms", "email"]),
  subject: emptyStringToUndefined.optional().nullable(),
  body: z.string().min(4),
  variables: z.array(z.string()).default([]),
});

export const createSequenceSchema = z.object({
  name: z.string().min(2),
  description: z.string().optional().nullable(),
  triggerType: z.enum(["manual", "lead_created", "lead_status_changed", "lead_reactivated", "followup_due"]),
  status: z.enum(["draft", "active", "paused", "archived"]).default("draft"),
});

export const createSequenceStepSchema = z.object({
  stepOrder: z.number().int().nonnegative(),
  stepType: z.enum([
    "wait",
    "send_whatsapp",
    "send_sms",
    "send_email",
    "create_task",
    "notify_manager",
    "assign_lead",
    "update_stage",
  ]),
  delayHours: z.number().int().nonnegative().default(0),
  channel: z.enum(["whatsapp", "sms", "email"]).optional().nullable(),
  templateId: z.string().uuid().optional().nullable(),
  title: z.string().optional().nullable(),
  body: z.string().optional().nullable(),
});

export const sendCommunicationSchema = z.object({
  leadId: z.string().uuid(),
  threadId: z.string().uuid().optional().nullable(),
  channel: z.enum(["whatsapp", "sms", "email"]),
  toNumber: emptyStringToUndefined.optional().nullable(),
  toEmail: z.string().email().optional().nullable().or(z.literal("")).transform((value) => (value ? value : undefined)),
  subject: emptyStringToUndefined.optional().nullable(),
  body: z.string().min(1),
  templateId: emptyStringToUndefined.optional().nullable(),
});
