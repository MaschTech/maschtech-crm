"use client";

import { Suspense } from "react";
import { AccountsWorkspace } from "@/components/AccountsWorkspace";
import { PageSkeleton } from "@/components/ui/Skeleton";

export default function ContasPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <AccountsWorkspace />
    </Suspense>
  );
}
