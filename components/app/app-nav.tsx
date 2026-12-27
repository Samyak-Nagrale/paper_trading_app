"use client";

import { ChartPie, House, Settings } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense } from "react";

import { cn } from "@/lib/utils";

const links = [
  { href: "/home", label: "Home", icon: House },
  { href: "/dashboard", label: "Dashboard", icon: ChartPie },
  { href: "/settings", label: "Settings", icon: Settings },
];

function HeaderLinks({ pathname }: { pathname?: string }) {
  return links.map(({ href, label }) => (
    <Link
      key={href}
      href={href}
      aria-current={pathname === href ? "page" : undefined}
      className="flex h-16 items-center border-b-2 border-transparent px-3 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground aria-[current=page]:border-brand aria-[current=page]:text-foreground"
    >
      {label}
    </Link>
  ));
}

function TabLinks({ pathname }: { pathname?: string }) {
  return links.map(({ href, label, icon: Icon }) => (
    <Link
      key={href}
      href={href}
      aria-current={pathname === href ? "page" : undefined}
      className="flex flex-1 flex-col items-center gap-1 py-2.5 text-xs font-medium text-muted-foreground aria-[current=page]:text-gain"
    >
      <Icon className="size-5" aria-hidden />
      {label}
    </Link>
  ));
}

// The current path isn't known when dynamic pages are prerendered, so the links
// are shown without a highlight until it is.
function WithPathname({
  children: Links,
}: {
  children: React.ComponentType<{ pathname?: string }>;
}) {
  return <Links pathname={usePathname()} />;
}

function Nav({
  links: Links,
  className,
}: {
  links: React.ComponentType<{ pathname?: string }>;
  className: string;
}) {
  return (
    <nav aria-label="Main" className={cn("items-center", className)}>
      <Suspense fallback={<Links />}>
        <WithPathname>{Links}</WithPathname>
      </Suspense>
    </nav>
  );
}

/** Links in the header, from tablet size up. */
export function HeaderNav() {
  return <Nav links={HeaderLinks} className="hidden md:flex" />;
}

/** Links along the bottom of the screen on phones. */
export function TabBar() {
  return (
    <Nav
      links={TabLinks}
      className="fixed inset-x-0 bottom-0 z-40 flex border-t bg-background pb-[env(safe-area-inset-bottom)] md:hidden"
    />
  );
}
