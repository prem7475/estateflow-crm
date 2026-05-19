export type NotificationType =
  | "new_lead"
  | "missed_call"
  | "followup_due"
  | "property_shared"
  | "attendance_alert"
  | "social_post_reminder";

export type AppNotification = {
  id: string;
  type: NotificationType;
  title: string;
  body?: string;
  href?: string;
  createdAt: string;
  read: boolean;
};

