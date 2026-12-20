"use client";

import { AlertTriangle } from "lucide-react";
import { Button, EmptyState } from "@/components/ui/primitives";

export default function AppError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="py-12">
      <EmptyState
        icon={<AlertTriangle className="h-5 w-5 text-rose-500" />}
        title="Something went wrong"
        description={error.message || "An unexpected error occurred while loading this module."}
        action={<Button onClick={reset}>Try again</Button>}
      />
    </div>
  );
}
