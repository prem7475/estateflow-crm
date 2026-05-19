import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { signInAction } from "./actions";

export default async function LoginPage({
  searchParams,
}: {
  searchParams?: Promise<{ next?: string }>;
}) {
  const next = searchParams ? (await searchParams).next : undefined;

  return (
    <Card>
      <CardHeader>
        <CardTitle>EstateFlow CRM</CardTitle>
        <CardDescription>Sign in to your team workspace.</CardDescription>
      </CardHeader>
      <CardContent>
        <form action={signInAction} className="space-y-4">
          <input type="hidden" name="next" value={next ?? ""} />
          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input id="email" name="email" type="email" placeholder="you@company.com" required />
          </div>
          <div className="space-y-2">
            <Label htmlFor="password">Password</Label>
            <Input id="password" name="password" type="password" required />
          </div>
          <Button className="w-full" type="submit">
            Sign in
          </Button>
        </form>
        <p className="mt-4 text-xs text-muted-foreground">
          Demo: after seeding, use `agent1@estateflow.local` / `Password123!` or your seeded admin login.
        </p>
      </CardContent>
    </Card>
  );
}
