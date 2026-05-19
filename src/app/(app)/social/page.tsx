import Link from "next/link";
import { requireProfile } from "@/lib/auth/session";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { LinkButton } from "@/components/ui/link-button";

export default async function SocialPage() {
  await requireProfile();
  const supabase = await createSupabaseServerClient();
  const { data: posts } = await supabase
    .from("social_posts")
    .select("id,post_type,status,scheduled_at,caption")
    .order("scheduled_at", { ascending: true })
    .limit(50);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold">Social Media</h1>
          <p className="text-sm text-muted-foreground">Content calendar drafts and scheduling.</p>
        </div>
        <LinkButton href="/social/new" size="sm">
          New Post
        </LinkButton>
      </div>

      <div className="space-y-2">
        {(posts ?? []).length === 0 ? (
          <p className="text-sm text-muted-foreground">No posts yet.</p>
        ) : (
          (posts ?? []).map((p) => (
            <Link key={p.id} href={`/social/${p.id}`}>
              <Card className="hover:bg-muted/40 transition-colors">
                <CardContent className="py-3 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <div className="font-medium truncate">{p.post_type}</div>
                    <Badge variant="secondary">{p.status}</Badge>
                  </div>
                  <div className="text-xs text-muted-foreground truncate">
                    {p.scheduled_at ? new Date(p.scheduled_at).toLocaleString() : "Not scheduled"}
                  </div>
                  <div className="text-sm text-muted-foreground line-clamp-2">{p.caption ?? "—"}</div>
                </CardContent>
              </Card>
            </Link>
          ))
        )}
      </div>
    </div>
  );
}
