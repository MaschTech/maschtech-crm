import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { createClient } from "@/lib/supabase/server";
import { loadInitialCRMData } from "@/lib/crm-server";
import { CRMProvider } from "@/context/CRMContext";
import { CRMShell } from "@/components/CRMShell";

export const dynamic = "force-dynamic";

export default async function CRMLayout({ children }: { children: ReactNode }) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const initialData = await loadInitialCRMData(
    user.email ?? "admin@maschtech.com.br"
  );

  return (
    <CRMProvider initialData={initialData}>
      <CRMShell>{children}</CRMShell>
    </CRMProvider>
  );
}
