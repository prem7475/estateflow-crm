import Link from "next/link";
import { requireProfile } from "@/lib/auth/session";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { markAllReadAction } from "./actions";
import { LinkButton } from "@/components/ui/link-button";

export default async function NotificationsPage() {
  const profile = await requireProfile();
  const supabase = await createSupabaseServerClient();
  const { data: rows } = await supabase
    .from("notifications")
    .select("id,type,title,body,href,read_at,created_at")
    .eq("user_id", profile.id)
    .order("created_at", { ascending: false })
    .limit(50);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold">Notifications</h1>
          <p className="text-sm text-muted-foreground">New leads, missed calls, follow-ups due, and more.</p>
        </div>
        <form action={markAllReadAction}>
          <Button size="sm" variant="outline" type="submit">
            Mark all read
          </Button>
        </form>
      </div>

      <div className="space-y-2">
        {(rows ?? []).length === 0 ? (
          <p className="text-sm text-muted-foreground">No notifications.</p>
        ) : (
          (rows ?? []).map((n) => (
            <Card key={n.id}>
              <CardHeader className="pb-2">
                <CardTitle className="text-base flex items-center justify-between gap-2">
                  <span className="truncate">{n.title}</span>
                  <Badge variant={n.read_at ? "secondary" : "default"}>{n.read_at ? "read" : "new"}</Badge>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {n.body ? <div className="text-sm text-muted-foreground">{n.body}</div> : null}
                {n.href ? (
                  <LinkButton href={n.href} size="sm" variant="secondary">
                    Open
                  </LinkButton>
                ) : null}
                <div className="text-xs text-muted-foreground">{new Date(n.created_at).toLocaleString()}</div>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}
