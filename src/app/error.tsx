"use client";

import { DatabaseError } from "@/components/DatabaseError";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return <DatabaseError reset={reset} />;
}
