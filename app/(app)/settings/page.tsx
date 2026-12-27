import { currentUser } from "@clerk/nextjs/server";
import type { Metadata } from "next";
import { Suspense } from "react";

import { ManageAccountButton } from "@/components/settings/manage-account-button";
import { ProfileForm } from "@/components/settings/profile-form";
import { Skeleton } from "@/components/ui/skeleton";
import { requireUser } from "@/lib/auth";
import { formatDate } from "@/lib/format";

export const metadata: Metadata = { title: "Settings | PaperFolio" };

async function SettingsContent() {
  const user = await requireUser();
  const profile = await currentUser();

  const details = [
    { label: "Full name", value: profile?.fullName || "Not set" },
    { label: "Username", value: profile?.username || "Not set" },
    {
      label: "Email address",
      value: profile?.primaryEmailAddress?.emailAddress ?? user.email,
    },
    { label: "Member since", value: formatDate(user.createdAt) },
  ];

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border bg-card p-4 sm:p-6">
        <h2 className="text-lg font-semibold">Your account</h2>
        <dl className="mt-2 divide-y">
          {details.map(({ label, value }) => (
            <div
              key={label}
              className="flex flex-wrap justify-between gap-x-6 gap-y-1 py-4 text-sm"
            >
              <dt className="text-muted-foreground">{label}</dt>
              <dd className="font-medium break-all">{value}</dd>
            </div>
          ))}
        </dl>
        <div className="mt-4">
          <ManageAccountButton />
        </div>
      </section>

      <section className="rounded-2xl border bg-card p-4 sm:p-6">
        <h2 className="mb-5 text-lg font-semibold">Edit your name</h2>
        <ProfileForm
          firstName={profile?.firstName ?? ""}
          lastName={profile?.lastName ?? ""}
        />
      </section>
    </div>
  );
}

export default function SettingsPage() {
  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="mb-8 text-3xl font-semibold tracking-tight">Settings</h1>
      <Suspense
        fallback={
          <div className="space-y-6" aria-hidden>
            <Skeleton className="h-80" />
            <Skeleton className="h-56" />
          </div>
        }
      >
        <SettingsContent />
      </Suspense>
    </div>
  );
}
