import Link from "next/link";
import { notFound } from "next/navigation";
import { requireProfile } from "@/lib/auth/session";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { updateSocialPostAction } from "./actions";
import { LinkButton } from "@/components/ui/link-button";

export default async function SocialDetailPage({ params }: { params: Promise<{ id: string }> }) {
  await requireProfile();
  const supabase = await createSupabaseServerClient();
  const { data: post, error } = await supabase
    .from("social_posts")
    .select("id,post_type,status,scheduled_at,caption,notes,created_at")
    .eq("id", (await params).id)
    .single();
  if (error || !post) notFound();

  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-xl font-semibold truncate">Social post</h1>
          <p className="text-sm text-muted-foreground truncate">{post.post_type}</p>
          <div className="mt-2">
            <Badge variant="secondary">{post.status}</Badge>
          </div>
        </div>
        <LinkButton href="/social" variant="outline" size="sm">
          Back
        </LinkButton>
      </div>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Edit</CardTitle>
        </CardHeader>
        <CardContent>
          <form action={updateSocialPostAction.bind(null, post.id)} className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="postType">Type</Label>
                <select id="postType" name="postType" className="h-10 w-full rounded-md border bg-background px-3 text-sm" defaultValue={post.post_type}>
                  <option value="instagram_reel">Instagram Reel</option>
                  <option value="instagram_post">Instagram Post</option>
                  <option value="facebook_post">Facebook Post</option>
                  <option value="linkedin_post">LinkedIn Post</option>
                  <option value="story">Story</option>
                </select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="status">Status</Label>
                <select id="status" name="status" className="h-10 w-full rounded-md border bg-background px-3 text-sm" defaultValue={post.status}>
                  <option value="idea">Idea</option>
                  <option value="draft">Draft</option>
                  <option value="scheduled">Scheduled</option>
                  <option value="published">Published</option>
                </select>
              </div>
              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="scheduledAt">Scheduled at</Label>
                <Input id="scheduledAt" name="scheduledAt" type="datetime-local" />
                <div className="text-xs text-muted-foreground">
                  Current: {post.scheduled_at ? new Date(post.scheduled_at).toLocaleString() : "—"}
                </div>
              </div>
              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="caption">Caption</Label>
                <Textarea id="caption" name="caption" rows={6} defaultValue={post.caption ?? ""} />
              </div>
              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="notes">Notes</Label>
                <Textarea id="notes" name="notes" rows={3} defaultValue={post.notes ?? ""} />
              </div>
            </div>
            <Button type="submit">Save</Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
