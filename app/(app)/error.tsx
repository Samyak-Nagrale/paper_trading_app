"use client";

import { LoadError } from "@/components/app/notice";

export default function AppError({ retry }: { retry: () => void }) {
  return (
    <LoadError
      message="Something went wrong on our side. Try again."
      onRetry={retry}
    />
  );
}
