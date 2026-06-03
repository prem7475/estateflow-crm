export const leadStatuses = [
  "new",
  "call_pending",
  "contacted",
  "interested",
  "site_visit_scheduled",
  "negotiation",
  "won",
  "lost",
  "not_responding",
] as const;

export type LeadStatus = (typeof leadStatuses)[number];

export const leadTemperatures = ["cold", "warm", "hot"] as const;
export type LeadTemperature = (typeof leadTemperatures)[number];

export const leadSources = [
  "36_acre",
  "magicbricks",
  "housing",
  "facebook",
  "instagram",
  "website",
  "referral",
  "manual",
  "other",
] as const;
export type LeadSource = (typeof leadSources)[number];

export const propertyTypes = ["apartment", "villa", "plot", "commercial", "rental"] as const;
export type PropertyType = (typeof propertyTypes)[number];

export const leadStatusLabels: Record<LeadStatus, string> = {
  new: "New",
  call_pending: "Call pending",
  contacted: "Contacted",
  interested: "Interested",
  site_visit_scheduled: "Site visit",
  negotiation: "Negotiation",
  won: "Won",
  lost: "Lost",
  not_responding: "Not responding",
};

export const leadTemperatureLabels: Record<LeadTemperature, string> = {
  cold: "Cold",
  warm: "Warm",
  hot: "Hot",
};

