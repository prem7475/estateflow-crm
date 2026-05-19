import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { createLeadAction } from "./actions";
import { LinkButton } from "@/components/ui/link-button";

export default function NewLeadPage() {
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold">Add lead</h1>
          <p className="text-sm text-muted-foreground">Manual entry triggers instant call automation.</p>
        </div>
        <LinkButton href="/leads" variant="outline" size="sm">
          Back
        </LinkButton>
      </div>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Lead details</CardTitle>
        </CardHeader>
        <CardContent>
          <form action={createLeadAction} className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="fullName">Full name</Label>
                <Input id="fullName" name="fullName" required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="phone">Phone</Label>
                <Input id="phone" name="phone" placeholder="+919999999999" required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input id="email" name="email" type="email" placeholder="lead@example.com" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="source">Source</Label>
                <select
                  id="source"
                  name="source"
                  className="h-10 w-full rounded-md border bg-background px-3 text-sm"
                  defaultValue="manual"
                >
                  <option value="36_acre">36 Acre</option>
                  <option value="magicbricks">MagicBricks</option>
                  <option value="housing">Housing</option>
                  <option value="facebook">Facebook</option>
                  <option value="instagram">Instagram</option>
                  <option value="website">Website</option>
                  <option value="referral">Referral</option>
                  <option value="manual">Manual</option>
                  <option value="other">Other</option>
                </select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="propertyType">Interested property type</Label>
                <select
                  id="propertyType"
                  name="propertyType"
                  className="h-10 w-full rounded-md border bg-background px-3 text-sm"
                  defaultValue="apartment"
                >
                  <option value="apartment">Apartment</option>
                  <option value="villa">Villa</option>
                  <option value="plot">Plot</option>
                  <option value="commercial">Commercial</option>
                  <option value="rental">Rental</option>
                </select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="preferredLocation">Preferred location</Label>
                <Input id="preferredLocation" name="preferredLocation" placeholder="Gurgaon" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="budgetMin">Budget min</Label>
                <Input id="budgetMin" name="budgetMin" type="number" placeholder="7500000" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="budgetMax">Budget max</Label>
                <Input id="budgetMax" name="budgetMax" type="number" placeholder="12000000" />
              </div>
              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="nextFollowUpAt">Next follow-up (optional)</Label>
                <Input id="nextFollowUpAt" name="nextFollowUpAt" type="datetime-local" />
              </div>
              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="notes">Notes</Label>
                <Textarea id="notes" name="notes" rows={4} />
              </div>
            </div>
            <Button type="submit" className="w-full sm:w-auto">
              Create lead
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
