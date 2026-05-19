import { AppShell } from "@/components/layout/AppShell";
import { requireProfile } from "@/lib/auth/session";
import { roleLabel } from "@/lib/auth/labels";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const profile = await requireProfile();
  const userLabel = profile.full_name || "User";
  return (
    <AppShell userLabel={userLabel} roleLabel={roleLabel(profile.role)}>
      {children}
    </AppShell>
  );
}
