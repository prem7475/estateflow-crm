import type { AppRole } from "@/lib/auth/types";

export function roleLabel(role: AppRole) {
  switch (role) {
    case "admin":
      return "Admin / Owner";
    case "sales_manager":
      return "Sales Manager";
    case "sales_agent":
      return "Sales Agent";
    case "field_executive":
      return "Field Executive";
    case "social_media_manager":
      return "Social Media Manager";
    default:
      return "User";
  }
}

