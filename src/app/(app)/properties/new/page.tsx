import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { createPropertyAction } from "./actions";
import { LinkButton } from "@/components/ui/link-button";

export default function NewPropertyPage() {
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold">Add property</h1>
          <p className="text-sm text-muted-foreground">Create inventory and generate share links.</p>
        </div>
        <LinkButton href="/properties" variant="outline" size="sm">
          Back
        </LinkButton>
      </div>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Property details</CardTitle>
        </CardHeader>
        <CardContent>
          <form action={createPropertyAction} className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="title">Title</Label>
                <Input id="title" name="title" required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="propertyType">Property type</Label>
                <select id="propertyType" name="propertyType" className="h-10 w-full rounded-md border bg-background px-3 text-sm" defaultValue="apartment">
                  <option value="apartment">Apartment</option>
                  <option value="villa">Villa</option>
                  <option value="plot">Plot</option>
                  <option value="commercial">Commercial</option>
                  <option value="rental">Rental</option>
                </select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="availabilityStatus">Availability</Label>
                <select
                  id="availabilityStatus"
                  name="availabilityStatus"
                  className="h-10 w-full rounded-md border bg-background px-3 text-sm"
                  defaultValue="available"
                >
                  <option value="available">Available</option>
                  <option value="hold">Hold</option>
                  <option value="sold">Sold</option>
                  <option value="rented">Rented</option>
                </select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="location">Location</Label>
                <Input id="location" name="location" placeholder="Gurgaon" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="price">Price</Label>
                <Input id="price" name="price" type="number" placeholder="8500000" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="sizeSqft">Size (sqft)</Label>
                <Input id="sizeSqft" name="sizeSqft" type="number" placeholder="1200" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="bedrooms">Bedrooms</Label>
                <Input id="bedrooms" name="bedrooms" type="number" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="bathrooms">Bathrooms</Label>
                <Input id="bathrooms" name="bathrooms" type="number" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="floor">Floor</Label>
                <Input id="floor" name="floor" type="number" />
              </div>
              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="address">Address</Label>
                <Input id="address" name="address" />
              </div>
              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="description">Description</Label>
                <Textarea id="description" name="description" rows={4} />
              </div>
            </div>
            <Button type="submit" className="w-full sm:w-auto">
              Create property
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
