"use client";

import { use } from "react";
import { CompanyProfileView } from "@/components/CompanyProfileView";

export default function ClienteDetalhePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  return <CompanyProfileView id={id} />;
}
