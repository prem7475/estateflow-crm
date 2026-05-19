import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { createSocialPostAction } from "./actions";
import { LinkButton } from "@/components/ui/link-button";

export default function NewSocialPostPage() {
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold">New social post</h1>
          <p className="text-sm text-muted-foreground">Idea → Draft → Scheduled → Published.</p>
        </div>
        <LinkButton href="/social" variant="outline" size="sm">
          Back
        </LinkButton>
      </div>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Post</CardTitle>
        </CardHeader>
        <CardContent>
          <form action={createSocialPostAction} className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="postType">Type</Label>
                <select id="postType" name="postType" className="h-10 w-full rounded-md border bg-background px-3 text-sm" defaultValue="instagram_post">
                  <option value="instagram_reel">Instagram Reel</option>
                  <option value="instagram_post">Instagram Post</option>
                  <option value="facebook_post">Facebook Post</option>
                  <option value="linkedin_post">LinkedIn Post</option>
                  <option value="story">Story</option>
                </select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="status">Status</Label>
                <select id="status" name="status" className="h-10 w-full rounded-md border bg-background px-3 text-sm" defaultValue="idea">
                  <option value="idea">Idea</option>
                  <option value="draft">Draft</option>
                  <option value="scheduled">Scheduled</option>
                  <option value="published">Published</option>
                </select>
              </div>
              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="scheduledAt">Scheduled at (optional)</Label>
                <Input id="scheduledAt" name="scheduledAt" type="datetime-local" />
              </div>
              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="caption">Caption</Label>
                <Textarea id="caption" name="caption" rows={5} />
              </div>
              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="notes">Notes</Label>
                <Textarea id="notes" name="notes" rows={3} />
              </div>
            </div>
            <Button type="submit">Create</Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
