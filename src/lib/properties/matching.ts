import type { Lead } from "@/lib/leads/models";
import type { PropertyRecord } from "@/lib/properties/models";

export type PropertyMatch = {
  property: PropertyRecord;
  matchScore: number;
  reasons: string[];
};

function normalize(value: string | null | undefined) {
  return (value ?? "").trim().toLowerCase();
}

function overlapScore(minA: number | null, maxA: number | null, minB: number | null, maxB: number | null) {
  if (minA == null || maxA == null || minB == null || maxB == null) return 0.5;
  const lower = Math.max(minA, minB);
  const upper = Math.min(maxA, maxB);
  if (lower > upper) return 0;
  const union = Math.max(maxA, maxB) - Math.min(minA, minB);
  return Math.max(0, Math.min(1, (upper - lower) / Math.max(union, 1)));
}

export function scorePropertyMatch(lead: Lead, property: PropertyRecord) {
  const reasons: string[] = [];
  let score = 0;

  const budgetScore = overlapScore(lead.budget_min ?? null, lead.budget_max ?? null, property.price ?? null, property.price ?? null);
  score += budgetScore * 35;
  if (budgetScore > 0.7) reasons.push("Budget aligned");

  const leadType = normalize(lead.interested_property_type);
  const propertyType = normalize(property.property_type);
  if (!leadType || leadType === propertyType || (leadType === "rental" && property.listing_type === "rent")) {
    score += 22;
    reasons.push("Property type matches");
  }

  const preferredLocation = normalize(lead.preferred_location);
  const locality = normalize(property.locality ?? property.location ?? property.city);
  if (preferredLocation && locality.includes(preferredLocation)) {
    score += 25;
    reasons.push("Location matches");
  } else if (preferredLocation && normalize(property.city).includes(preferredLocation)) {
    score += 16;
    reasons.push("City matches");
  }

  const bedroomScore = lead.interested_property_type === "plot" ? 10 : Math.max(0, Math.min(10, (property.bedrooms ?? 0) * 2));
  score += bedroomScore;
  if ((property.availability_status ?? "") === "available") {
    score += 8;
    reasons.push("Available now");
  }

  if (property.match_score) {
    score += Math.min(10, Number(property.match_score));
  }

  return {
    matchScore: Math.max(0, Math.min(100, Math.round(score))),
    reasons,
  };
}

export function rankPropertyMatches(lead: Lead, properties: PropertyRecord[], limit = 8): PropertyMatch[] {
  return properties
    .map((property) => {
      const scored = scorePropertyMatch(lead, property);
      return { property, matchScore: scored.matchScore, reasons: scored.reasons };
    })
    .sort((left, right) => right.matchScore - left.matchScore)
    .slice(0, limit);
}

