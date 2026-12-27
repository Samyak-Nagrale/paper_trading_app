import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { onBoardUser } from "@/actions/auth";
import { Navbar } from "@/components/home/navbar";

export const metadata: Metadata = {
  title: "Home | PaperFolio",
};

// Everything in here is only rendered for a logged in user
const HomeContent = async () => {
  const user = await onBoardUser();
  if (!user) return redirect("/sign-in");

  return (
    <>
      <h1 className="text-3xl font-semibold tracking-tight">
        Welcome{user.name ? `, ${user.name}` : ""}
      </h1>
      <p className="mt-2 text-muted-foreground">
        This is your PaperFolio home page.
      </p>
    </>
  );
};

export default function HomePage() {
  return (
    <>
      <Navbar />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6">
        <Suspense
          fallback={<p className="text-muted-foreground">Loading…</p>}
        >
          <HomeContent />
        </Suspense>
      </main>
    </>
  );
}
