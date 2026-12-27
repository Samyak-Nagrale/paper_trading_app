"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";

import { Button } from "@/components/ui/button";

/** Shown in place of content that couldn't be loaded. */
export function LoadError({
  message,
  onRetry,
}: {
  message: string;
  /** What "Try again" does. Reloads the page's data unless given. */
  onRetry?: () => void;
}) {
  const router = useRouter();
  const [retrying, startTransition] = useTransition();

  return (
    <div className="flex flex-col items-center gap-4 px-6 py-12 text-center">
      <p role="alert" className="max-w-sm text-sm text-muted-foreground">
        {message}
      </p>
      <Button
        variant="outline"
        disabled={retrying}
        onClick={() => startTransition(onRetry ?? (() => router.refresh()))}
      >
        {retrying ? "Trying again…" : "Try again"}
      </Button>
    </div>
  );
}
