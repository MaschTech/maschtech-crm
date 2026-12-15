"use client";

import { Suspense } from "react";
import { ClientsDirectorySection } from "@/components/ClientsDirectorySection";
import { PageSkeleton } from "@/components/ui/Skeleton";

export default function ClientesPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <ClientsDirectorySection />
    </Suspense>
  );
}
