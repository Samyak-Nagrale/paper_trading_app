"use client";

import { useClerk } from "@clerk/nextjs";

import { Button } from "@/components/ui/button";

/** Opens Clerk's own account window, which handles email, password and photo. */
export function ManageAccountButton() {
  const { openUserProfile } = useClerk();
  return (
    <Button
      variant="outline"
      size="lg"
      className="rounded-lg"
      onClick={() => openUserProfile()}
    >
      Change email, password or photo
    </Button>
  );
}
