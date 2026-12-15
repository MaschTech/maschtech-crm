"use client";

import { Suspense } from "react";
import { TasksWorkspace } from "@/components/TasksWorkspace";
import { PageSkeleton } from "@/components/ui/Skeleton";

export default function TarefasPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <TasksWorkspace />
    </Suspense>
  );
}
