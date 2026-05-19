export type AppRole =
  | "admin"
  | "sales_manager"
  | "sales_agent"
  | "field_executive"
  | "social_media_manager";

export type Profile = {
  id: string;
  organization_id: string | null;
  role: AppRole;
  full_name: string | null;
  phone: string | null;
  is_active: boolean;
};

