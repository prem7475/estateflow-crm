"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRouter } from "next/navigation";
import { primaryNav, moreNav } from "@/components/app/nav";
import { cn } from "@/lib/utils";
import { Button, buttonVariants } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";

export type AppShellProps = {
  userLabel: string;
  roleLabel: string;
  onSignOut?: () => void;
  children: React.ReactNode;
};

function NavLinks({ items }: { items: typeof primaryNav }) {
  const pathname = usePathname();
  return (
    <>
      {items.map((item) => {
        const Icon = item.icon;
        const active = pathname === item.href || pathname.startsWith(item.href + "/");
        return (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              "flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium",
              active ? "bg-muted text-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground",
            )}
          >
            <Icon className="h-4 w-4" />
            <span className="truncate">{item.label}</span>
          </Link>
        );
      })}
    </>
  );
}

export function AppShell({ userLabel, roleLabel, children }: AppShellProps) {
  return (
    <div className="min-h-dvh bg-background text-foreground">
      <div className="mx-auto flex w-full max-w-6xl">
        {/* Desktop sidebar */}
        <aside className="hidden md:flex md:w-64 md:flex-col md:border-r md:min-h-dvh md:sticky md:top-0">
          <div className="flex items-center justify-between px-4 py-4">
            <div className="font-semibold">EstateFlow CRM</div>
          </div>
          <nav className="flex flex-col gap-1 px-2 pb-4">
            <NavLinks items={primaryNav} />
            <div className="my-2 h-px bg-border" />
            <NavLinks items={moreNav} />
          </nav>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col">
          {/* Top bar */}
          <header className="sticky top-0 z-30 border-b bg-background/80 backdrop-blur">
            <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
              <div className="md:hidden font-semibold">EstateFlow CRM</div>
              <div className="hidden md:block text-sm text-muted-foreground">{roleLabel}</div>
              <UserMenu userLabel={userLabel} roleLabel={roleLabel} />
            </div>
          </header>

          <main className="flex-1 px-4 py-4 pb-24 md:pb-6">{children}</main>

          {/* Mobile bottom nav */}
          <nav className="fixed bottom-0 left-0 right-0 z-40 border-t bg-background md:hidden">
            <div className="mx-auto max-w-6xl px-2 py-2">
              <MobileNav items={primaryNav} />
            </div>
          </nav>
        </div>
      </div>
    </div>
  );
}

function MobileNav({ items }: { items: typeof primaryNav }) {
  const pathname = usePathname();
  return (
    <div style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }} className="grid gap-1">
      {items.map((item) => {
        const Icon = item.icon;
        const active = pathname === item.href || pathname.startsWith(item.href + "/");
        return (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              "flex flex-col items-center justify-center gap-1 rounded-md px-2 py-2 text-xs",
              active ? "text-foreground" : "text-muted-foreground",
            )}
          >
            <Icon className="h-5 w-5" />
            <span className="truncate">{item.label}</span>
          </Link>
        );
      })}
    </div>
  );
}

function UserMenu({ userLabel, roleLabel }: { userLabel: string; roleLabel: string }) {
  const router = useRouter();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger className={cn(buttonVariants({ variant: "ghost" }), "h-10 px-2")}>
          <Avatar className="h-8 w-8">
            <AvatarFallback>{userLabel.slice(0, 2).toUpperCase()}</AvatarFallback>
          </Avatar>
          <div className="ml-2 hidden sm:block text-left">
            <div className="text-sm leading-4">{userLabel}</div>
            <div className="text-xs text-muted-foreground">{roleLabel}</div>
          </div>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuItem onSelect={() => router.push("/notifications")}>Notifications</DropdownMenuItem>
        <DropdownMenuItem onSelect={() => router.push("/settings")}>Settings</DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          variant="destructive"
          onSelect={async () => {
            await fetch("/auth/signout", { method: "POST" });
            router.replace("/login");
          }}
        >
          Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
