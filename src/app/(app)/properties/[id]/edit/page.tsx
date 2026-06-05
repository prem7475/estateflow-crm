import { notFound } from "next/navigation";
import { requireProfile } from "@/lib/auth/session";
import { PageContainer } from "@/components/layout/PageContainer";
import { SectionHeader } from "@/components/layout/SectionHeader";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { LinkButton } from "@/components/ui/link-button";
import { fetchPropertyDetail } from "@/lib/services/propertyService";
import { updatePropertyAction } from "../actions";

export default async function EditPropertyPage({ params }: { params: Promise<{ id: string }> }) {
  const profile = await requireProfile();
  const { id } = await params;

  let detail;
  try {
    detail = await fetchPropertyDetail(profile.organization_id!, id);
  } catch {
    notFound();
  }

  const property = detail.property;

  return (
    <PageContainer className="py-6 space-y-6">
      <SectionHeader
        title="Edit property"
        description="Update inventory details, pricing, and listing metadata."
        right={
          <LinkButton href={`/properties/${property.id}`} variant="outline" size="sm">
            Back
          </LinkButton>
        }
      />

      <Card className="rounded-[2rem] border bg-card/80">
        <CardContent className="p-4">
          <form action={updatePropertyAction} className="space-y-4">
            <input type="hidden" name="propertyId" value={property.id} />
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Title" name="title" defaultValue={property.title} />
              <Field label="Property code" name="propertyCode" defaultValue={property.property_code ?? ""} />
              <Field label="City" name="city" defaultValue={property.city ?? ""} />
              <Field label="Locality" name="locality" defaultValue={property.locality ?? ""} />
              <Field label="Listing type" name="listingType" defaultValue={property.listing_type ?? "sale"} />
              <Field label="Category" name="category" defaultValue={property.category ?? "residential"} />
              <Field label="Property type" name="propertyType" defaultValue={property.property_type} />
              <Field label="Price" name="price" type="number" defaultValue={property.price ?? ""} />
              <Field label="Area" name="sizeSqft" type="number" defaultValue={property.size_sqft ?? ""} />
              <Field label="Bedrooms" name="bedrooms" type="number" defaultValue={property.bedrooms ?? ""} />
              <Field label="Bathrooms" name="bathrooms" type="number" defaultValue={property.bathrooms ?? ""} />
              <Field label="Floor" name="floor" type="number" defaultValue={property.floor ?? ""} />
              <Field label="Pincode" name="pincode" defaultValue={property.pincode ?? ""} />
            </div>

            <div className="space-y-2">
              <Label htmlFor="address">Address</Label>
              <Input id="address" name="address" defaultValue={property.address ?? ""} className="h-11 rounded-2xl" />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Owner name" name="ownerName" defaultValue={property.owner_name ?? ""} />
              <Field label="Developer name" name="developerName" defaultValue={property.developer_name ?? ""} />
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">Description</Label>
              <Textarea id="description" name="description" defaultValue={property.description ?? ""} className="min-h-[130px] rounded-2xl" />
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <Field label="Amenities (comma separated)" name="amenities" defaultValue={property.amenities.join(", ")} />
              <Field label="Highlights (comma separated)" name="highlights" defaultValue={property.highlights.join(", ")} />
              <Field label="Tags (comma separated)" name="tags" defaultValue={property.tags.join(", ")} />
            </div>

            <Button type="submit" className="rounded-2xl">
              Save changes
            </Button>
          </form>
        </CardContent>
      </Card>
    </PageContainer>
  );
}

function Field({
  label,
  name,
  defaultValue,
  type = "text",
}: {
  label: string;
  name: string;
  defaultValue?: string | number;
  type?: string;
}) {
  return (
    <div className="space-y-2">
      <Label htmlFor={name}>{label}</Label>
      <Input id={name} name={name} type={type} defaultValue={defaultValue as string | number | undefined} className="h-11 rounded-2xl" />
    </div>
  );
}

