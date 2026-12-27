import { UserButton } from "@clerk/nextjs";
import Link from "next/link";

import { ModeToggle } from "@/components/mode-toggle";
import { StockSearch } from "@/components/stocks/stock-search";
import { HeaderNav } from "./app-nav";

export function AppHeader() {
  return (
    <header className="sticky top-0 z-40 w-full border-b bg-background">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-4 px-4 sm:px-6 md:h-16 md:flex-nowrap md:gap-x-6">
        <Link
          href="/home"
          className="flex h-14 items-center text-xl font-bold tracking-tight md:h-16"
        >
          Paper<span className="text-brand">Folio</span>
        </Link>
        <HeaderNav />

        {/* On phones the search bar takes a full row of its own */}
        <div className="order-last w-full pb-3 md:order-none md:ml-auto md:w-80 md:pb-0 lg:w-96">
          <StockSearch />
        </div>

        <div className="ml-auto flex items-center gap-3 md:ml-0">
          <div className="flex size-7 items-center">
            <UserButton />
          </div>
          <ModeToggle />
        </div>
      </div>
    </header>
  );
}
