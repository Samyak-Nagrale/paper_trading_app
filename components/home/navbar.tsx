"use client";

import Link from "next/link";

import {
  NavigationMenu,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  navigationMenuTriggerStyle,
} from "@/components/ui/navigation-menu";

import { Show, UserButton } from "@clerk/nextjs";

import { ModeToggle } from "../mode-toggle";

const linkStyle = `${navigationMenuTriggerStyle()} bg-transparent text-foreground/80 hover:bg-accent hover:text-accent-foreground focus:bg-accent focus:text-accent-foreground`;

export function Navbar() {
  return (
    <header className="w-full border-b border-border bg-background">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        {/* Left: logo + main links */}
        <div className="flex items-center gap-8">
          <Link
            href="/"
            className="text-xl font-bold tracking-tight text-foreground"
          >
            Paper
            <span className="text-brand">Folio</span>
          </Link>

          <NavigationMenu className="hidden sm:flex">
            <NavigationMenuList>
              <NavigationMenuItem>
                <NavigationMenuLink
                  className={linkStyle}
                  render={<Link href="/#features" />}
                >
                  Features
                </NavigationMenuLink>
              </NavigationMenuItem>
              <NavigationMenuItem>
                <NavigationMenuLink
                  className={linkStyle}
                  render={<Link href="/#about" />}
                >
                  About
                </NavigationMenuLink>
              </NavigationMenuItem>
            </NavigationMenuList>
          </NavigationMenu>
        </div>

        {/* Right: auth + theme */}
        <div className="flex items-center gap-1 sm:gap-3">
          <Show when={"signed-out"}>
            <Link
              href="/sign-in"
              className="rounded-lg px-2 py-2 sm:px-4 text-sm font-medium text-foreground/80 transition hover:bg-accent hover:text-accent-foreground"
            >
              Login
            </Link>
            <Link
              href="/sign-up"
              className="rounded-lg whitespace-nowrap bg-brand px-4 py-2 text-sm font-semibold text-white border border-white transition  hover:text-brand hover:bg-white hover:border-brand"
            >
              Sign up
            </Link>
          </Show>
          <Show when={"signed-in"}>
            <Link
              href="/home"
              className="rounded-lg px-2 py-2 sm:px-4 text-sm font-medium text-foreground/80 transition hover:bg-accent hover:text-accent-foreground"
            >
              Open app
            </Link>
            <UserButton />
          </Show>
          <ModeToggle />
        </div>
      </div>
    </header>
  );
}
