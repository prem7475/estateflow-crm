import Link from "next/link";
import { notFound } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { requireProfile } from "@/lib/auth/session";
import { getLeadById, getLeadTimeline } from "@/lib/db/leads";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { LinkButton } from "@/components/ui/link-button";
import {
  addLeadNoteAction,
  scheduleFollowupAction,
  sendWhatsAppFollowupAction,
  sharePropertyAction,
  triggerInstantCallAction,
  updateLeadStatusAction,
} from "./actions";

function waLink(phone: string, text: string) {
  const to = phone.replace(/[^\d]/g, "");
  return `https://wa.me/${to}?text=${encodeURIComponent(text)}`;
}

export default async function LeadDetailPage({ params }: { params: Promise<{ id: string }> }) {
  await requireProfile();
  const { id } = await params;

  let lead;
  try {
    lead = await getLeadById(id);
  } catch {
    notFound();
  }

  const timeline = await getLeadTimeline(id);

  const supabase = await createSupabaseServerClient();
  let propQuery = supabase
    .from("properties")
    .select("id,title,location,price,property_type,availability_status,share_slug")
    .eq("availability_status", "available")
    .order("created_at", { ascending: false })
    .limit(5);
  if (lead.interested_property_type) propQuery = propQuery.eq("property_type", lead.interested_property_type);
  if (lead.budget_min != null) propQuery = propQuery.gte("price", lead.budget_min);
  if (lead.budget_max != null) propQuery = propQuery.lte("price", lead.budget_max);
  if (lead.preferred_location) propQuery = propQuery.ilike("location", `%${lead.preferred_location}%`);
  const { data: recommended } = await propQuery;

  const followupTemplate = `Hi ${lead.full_name}, just checking if you had a chance to review the property details I shared.`;

  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-xl font-semibold truncate">{lead.full_name}</h1>
          <p className="text-sm text-muted-foreground truncate">
            {lead.phone} • {lead.preferred_location ?? "—"} • {lead.source}
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            <Badge variant="secondary">{lead.status}</Badge>
            <Badge>{lead.temperature}</Badge>
          </div>
        </div>
        <div className="flex flex-col gap-2">
          <form action={sendWhatsAppFollowupAction.bind(null, lead.id)}>
            <input type="hidden" name="message" value={followupTemplate} />
            <Button size="sm" type="submit" variant="secondary" className="w-full">
              Quick WhatsApp
            </Button>
          </form>
          <LinkButton href={waLink(lead.phone, followupTemplate)} target="_blank" rel="noreferrer" size="sm" variant="outline">
            Open WhatsApp
          </LinkButton>
          <form action={triggerInstantCallAction.bind(null, lead.id)}>
            <Button size="sm" type="submit">
              Call now
            </Button>
          </form>
        </div>
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Update</CardTitle>
          </CardHeader>
          <CardContent>
            <form action={updateLeadStatusAction.bind(null, lead.id)} className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="status">Status</Label>
                <select id="status" name="status" defaultValue={lead.status} className="h-10 w-full rounded-md border bg-background px-3 text-sm">
                  <option value="new">New</option>
                  <option value="call_pending">Call Pending</option>
                  <option value="contacted">Contacted</option>
                  <option value="interested">Interested</option>
                  <option value="site_visit_scheduled">Site Visit Scheduled</option>
                  <option value="negotiation">Negotiation</option>
                  <option value="won">Won</option>
                  <option value="lost">Lost</option>
                  <option value="not_responding">Not Responding</option>
                </select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="temperature">Temperature</Label>
                <select
                  id="temperature"
                  name="temperature"
                  defaultValue={lead.temperature}
                  className="h-10 w-full rounded-md border bg-background px-3 text-sm"
                >
                  <option value="cold">Cold</option>
                  <option value="warm">Warm</option>
                  <option value="hot">Hot</option>
                </select>
              </div>
              <div className="sm:col-span-2">
                <Button type="submit" className="w-full sm:w-auto">
                  Save
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Schedule follow-up</CardTitle>
          </CardHeader>
          <CardContent>
            <form action={scheduleFollowupAction.bind(null, lead.id)} className="space-y-3">
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="channel">Channel</Label>
                  <select id="channel" name="channel" className="h-10 w-full rounded-md border bg-background px-3 text-sm" defaultValue="call">
                    <option value="whatsapp">WhatsApp</option>
                    <option value="sms">SMS</option>
                    <option value="email">Email</option>
                    <option value="call">Call</option>
                  </select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="dueAt">Due at</Label>
                  <Input id="dueAt" name="dueAt" type="datetime-local" required />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="message">Message (optional)</Label>
                <Textarea id="message" name="message" rows={3} defaultValue={followupTemplate} />
              </div>
              <Button type="submit">Add follow-up</Button>
            </form>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Recommended properties</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {(recommended ?? []).length === 0 ? (
            <p className="text-sm text-muted-foreground">No matching properties yet.</p>
          ) : (
            (recommended ?? []).map((p) => (
              <div key={p.id} className="flex items-center justify-between gap-3 rounded-md border p-3">
                <div className="min-w-0">
                  <div className="font-medium truncate">{p.title}</div>
                  <div className="text-xs text-muted-foreground truncate">
                    {p.location ?? "—"} • {p.property_type} • {p.price ? `₹${Number(p.price).toLocaleString()}` : "—"}
                  </div>
                </div>
                <div className="flex gap-2">
                  <LinkButton href={`/properties/${p.id}`} size="sm" variant="outline">
                    View
                  </LinkButton>
                  <form action={sharePropertyAction.bind(null, lead.id)}>
                    <input type="hidden" name="propertyId" value={p.id} />
                    <input type="hidden" name="channel" value="whatsapp" />
                    <Button size="sm" type="submit" variant="secondary">
                      Share
                    </Button>
                  </form>
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Timeline</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <form action={addLeadNoteAction.bind(null, lead.id)} className="flex flex-col gap-2 sm:flex-row">
              <Input name="note" placeholder="Add a quick note…" required />
              <Button type="submit" className="sm:w-auto">
                Add note
              </Button>
            </form>
          </div>

          <div className="space-y-3">
            {timeline.calls.map((c) => (
              <div key={c.id} className="rounded-lg border p-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="font-medium">Call</div>
                  <Badge variant="secondary">{c.status}</Badge>
                </div>
                <div className="mt-1 text-xs text-muted-foreground">
                  {c.duration_seconds ? `${c.duration_seconds}s` : "—"} • {c.outcome ?? "—"}
                </div>
              </div>
            ))}

            {timeline.followups.map((f) => (
              <div key={f.id} className="rounded-lg border p-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="font-medium">Follow-up</div>
                  <Badge variant="secondary">{f.status}</Badge>
                </div>
                <div className="mt-1 text-xs text-muted-foreground">
                  {f.channel} • {new Date(f.due_at).toLocaleString()}
                </div>
              </div>
            ))}

            {timeline.shares.map((s) => (
              <div key={s.id} className="rounded-lg border p-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="font-medium">Property shared</div>
                  <Badge variant="secondary">{s.channel}</Badge>
                </div>
                <div className="mt-1 text-xs text-muted-foreground truncate">{s.share_link}</div>
              </div>
            ))}

            {timeline.messages.map((m) => (
              <div key={m.id} className="rounded-lg border p-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="font-medium">Message</div>
                  <Badge variant="secondary">{m.status}</Badge>
                </div>
                <div className="mt-1 text-xs text-muted-foreground">
                  {m.channel} • {m.to_number ?? m.to_email ?? "—"}
                </div>
              </div>
            ))}

            {timeline.activities.map((a) => (
              <div key={a.id} className="rounded-lg border p-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="font-medium">{a.activity_type}</div>
                  <div className="text-xs text-muted-foreground">{new Date(a.created_at).toLocaleString()}</div>
                </div>
                <div className="mt-1 text-sm text-muted-foreground">{a.message ?? "—"}</div>
              </div>
            ))}

            {timeline.calls.length +
              timeline.followups.length +
              timeline.shares.length +
              timeline.messages.length +
              timeline.activities.length ===
            0 ? (
              <p className="text-sm text-muted-foreground">No timeline events yet.</p>
            ) : null}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
