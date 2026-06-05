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
                <Label htmlFor="propertyCode">Property code</Label>
                <Input id="propertyCode" name="propertyCode" placeholder="EF-101" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="slug">Slug</Label>
                <Input id="slug" name="slug" placeholder="green-valley-towers" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="category">Category</Label>
                <select id="category" name="category" className="h-10 w-full rounded-md border bg-background px-3 text-sm" defaultValue="residential">
                  <option value="residential">Residential</option>
                  <option value="commercial">Commercial</option>
                  <option value="land">Land</option>
                  <option value="investment">Investment</option>
                  <option value="rental">Rental</option>
                </select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="listingType">Listing type</Label>
                <select id="listingType" name="listingType" className="h-10 w-full rounded-md border bg-background px-3 text-sm" defaultValue="sale">
                  <option value="sale">Sale</option>
                  <option value="rent">Rent</option>
                  <option value="lease">Lease</option>
                  <option value="prelaunch">Prelaunch</option>
                </select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="city">City</Label>
                <Input id="city" name="city" placeholder="Gurgaon" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="locality">Locality</Label>
                <Input id="locality" name="locality" placeholder="Golf Course Road" />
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
                <Label htmlFor="pincode">Pincode</Label>
                <Input id="pincode" name="pincode" placeholder="122001" />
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
              <div className="space-y-2">
                <Label htmlFor="totalFloors">Total floors</Label>
                <Input id="totalFloors" name="totalFloors" type="number" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="balconies">Balconies</Label>
                <Input id="balconies" name="balconies" type="number" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="facing">Facing</Label>
                <select id="facing" name="facing" className="h-10 w-full rounded-md border bg-background px-3 text-sm" defaultValue="">
                  <option value="">Select</option>
                  <option value="north">North</option>
                  <option value="south">South</option>
                  <option value="east">East</option>
                  <option value="west">West</option>
                </select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="furnishing">Furnishing</Label>
                <select id="furnishing" name="furnishing" className="h-10 w-full rounded-md border bg-background px-3 text-sm" defaultValue="">
                  <option value="">Select</option>
                  <option value="unfurnished">Unfurnished</option>
                  <option value="semi_furnished">Semi-furnished</option>
                  <option value="furnished">Furnished</option>
                  <option value="luxury_furnished">Luxury furnished</option>
                </select>
              </div>
              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="ownerName">Owner / Developer / Broker</Label>
                <Input id="ownerName" name="ownerName" placeholder="Developer / Owner name" />
              </div>
              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="address">Address</Label>
                <Input id="address" name="address" />
              </div>
              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="description">Description</Label>
                <Textarea id="description" name="description" rows={4} />
              </div>
              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="amenities">Amenities (comma separated)</Label>
                <Input id="amenities" name="amenities" placeholder="Parking, Gym, Pool" />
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
