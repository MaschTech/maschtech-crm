"use client";

import { useEffect, useState, type FormEvent } from "react";
import { CheckCircle2, FolderKanban, Repeat, Wallet } from "lucide-react";
import {
  DEFAULT_PROJECT_CHECKLIST,
  type Company,
  type ServiceCatalogItem,
} from "@/types/database";
import { addDaysISO, formatCurrency, getTodayISO } from "@/lib/format";
import { useCRM } from "@/context/CRMContext";
import { ModalShell } from "./ui/ModalShell";
import { Button } from "./ui/Button";
import { FieldWrapper, SelectInput, TextInput } from "./ui/Field";

interface CloseLeadFlowModalProps {
  company: Company | null;
  services: ServiceCatalogItem[];
  onClose: () => void;
}

export function CloseLeadFlowModal({
  company,
  services,
  onClose,
}: CloseLeadFlowModalProps) {
  const {
    createProject,
    createClient,
    createAccount,
    needsV2Schema,
    pushToast,
  } = useCRM();

  const activeServices = services.filter((s) => s.active);

  const [createProj, setCreateProj] = useState(true);
  const [createRec, setCreateRec] = useState(true);
  const [createSetupAcc, setCreateSetupAcc] = useState(true);

  const [serviceId, setServiceId] = useState("");
  const [projectType, setProjectType] = useState("Site Institucional");
  const [setupValue, setSetupValue] = useState("0");
  const [monthlyValue, setMonthlyValue] = useState("0");
  const [dueDate, setDueDate] = useState(addDaysISO(14));
  const [billingDay, setBillingDay] = useState("10");
  const [slaHours, setSlaHours] = useState("24");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!company) return;
    const firstSvc = activeServices[0];
    setServiceId(firstSvc?.id ?? "");
    setProjectType(firstSvc?.name ?? "Site Institucional");
    const sv = Number(company.setup_value || firstSvc?.table_setup_price || 0);
    const mv = Number(
      company.monthly_value || firstSvc?.table_monthly_price || 0
    );
    setSetupValue(String(sv));
    setMonthlyValue(String(mv));
    setDueDate(addDaysISO(14));
    setBillingDay("10");
    setSlaHours("24");
    setCreateProj(true);
    setCreateRec(mv > 0);
    setCreateSetupAcc(sv > 0 && !needsV2Schema);
  }, [company, activeServices.length, needsV2Schema]);

  function handleServiceChange(nextId: string) {
    setServiceId(nextId);
    const svc = activeServices.find((s) => s.id === nextId);
    if (svc) {
      setProjectType(svc.name);
      if (Number(setupValue) === 0 && Number(svc.table_setup_price) > 0) {
        setSetupValue(String(svc.table_setup_price));
      }
      if (Number(monthlyValue) === 0 && Number(svc.table_monthly_price) > 0) {
        setMonthlyValue(String(svc.table_monthly_price));
      }
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!company) return;
    setSubmitting(true);
    try {
      const setupNum = Number(setupValue) || 0;
      const monthlyNum = Number(monthlyValue) || 0;
      let createdProjectId: string | null = null;

      if (createProj) {
        const created = await createProject({
          company_id: company.id,
          lead_id: company.legacy_lead_id ?? null,
          service_id: serviceId || null,
          client_name: company.name,
          decision_maker: company.contact_name,
          phone: company.whatsapp,
          project_type: projectType,
          setup_value: setupNum,
          monthly_value: monthlyNum,
          start_date: getTodayISO(),
          due_date: dueDate,
          status: needsV2Schema ? "em_producao" : "em_producao",
          priority: "media",
          setup_payment_status: "pendente",
          checklist: DEFAULT_PROJECT_CHECKLIST.map((i) => ({ ...i })),
          github_url: null,
          staging_url: null,
          notes: `Fechado a partir do funil (${company.niche})`,
        });
        createdProjectId = created?.id ?? null;
      }

      if (createRec && monthlyNum > 0) {
        await createClient({
          company_id: company.id,
          project_id: createdProjectId,
          client_name: company.name,
          contact_name: company.contact_name,
          phone: company.whatsapp,
          plan_service: `${projectType} · Recorrência`,
          monthly_value: monthlyNum,
          billing_day: Math.min(28, Math.max(1, Number(billingDay) || 10)),
          payment_status: "pendente",
          last_paid_month: null,
          system_status: "online",
          plan_status: "ativo",
          sla_hours: Math.max(1, Number(slaHours) || 24),
          start_date: getTodayISO(),
          live_url: company.website_url,
          active: true,
        });
      }

      if (createSetupAcc && !needsV2Schema && setupNum > 0) {
        await createAccount({
          type: "receber",
          description: `Setup — ${company.name} (${projectType})`,
          category: "Setup de Projeto",
          amount: setupNum,
          due_date: addDaysISO(3),
          status: "pendente",
          paid_at: null,
          recurrence: "unica",
          company_id: company.id,
          recurring_id: null,
          project_id: createdProjectId,
          fixed_cost_id: null,
          reference_month: getTodayISO().slice(0, 7),
          notes: "Gerado automaticamente ao fechar negócio",
        });
      }

      pushToast(
        "success",
        `Onboarding de "${company.name}" criado sem redigitar dados.`
      );
      onClose();
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <ModalShell
      open={Boolean(company)}
      onClose={onClose}
      title="Negócio fechado! Iniciar entrega?"
      subtitle={
        company
          ? `${company.name} · ${company.contact_name} · ${
              company.whatsapp || "Sem WhatsApp"
            }`
          : undefined
      }
      maxWidthClass="max-w-lg"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Agora não
          </Button>
          <Button
            type="submit"
            form="close-lead-flow-form"
            variant="primary"
            loading={submitting}
            disabled={!createProj && !createRec && !createSetupAcc}
          >
            <CheckCircle2 className="h-4 w-4" />
            <span>Criar registros selecionados</span>
          </Button>
        </>
      }
    >
      <form
        id="close-lead-flow-form"
        onSubmit={handleSubmit}
        className="space-y-4"
      >
        <p className="type-secondary text-[var(--text-muted)]">
          Todos os dados de <strong>{company?.name}</strong> já foram
          preenchidos automaticamente. Escolha o que deseja gerar agora:
        </p>

        {/* Toggles do que gerar */}
        <div className="space-y-2">
          <label className="flex items-center gap-2.5 rounded-lg border border-[var(--border)] bg-[var(--surface-muted)] px-3 py-2.5 cursor-pointer">
            <input
              type="checkbox"
              checked={createProj}
              onChange={(e) => setCreateProj(e.target.checked)}
              className="h-4 w-4 accent-[var(--primary)]"
            />
            <FolderKanban className="h-4 w-4 text-[var(--primary)] shrink-0" />
            <span className="type-secondary font-medium text-[var(--text)]">
              Criar projeto em Produção
            </span>
          </label>

          <label className="flex items-center gap-2.5 rounded-lg border border-[var(--border)] bg-[var(--surface-muted)] px-3 py-2.5 cursor-pointer">
            <input
              type="checkbox"
              checked={createRec}
              onChange={(e) => setCreateRec(e.target.checked)}
              className="h-4 w-4 accent-[var(--primary)]"
            />
            <Repeat className="h-4 w-4 text-[var(--success)] shrink-0" />
            <span className="type-secondary font-medium text-[var(--text)]">
              Ativar recorrência &amp; SLA ({formatCurrency(Number(monthlyValue) || 0)}/mês)
            </span>
          </label>

          {!needsV2Schema && (
            <label className="flex items-center gap-2.5 rounded-lg border border-[var(--border)] bg-[var(--surface-muted)] px-3 py-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={createSetupAcc}
                onChange={(e) => setCreateSetupAcc(e.target.checked)}
                className="h-4 w-4 accent-[var(--primary)]"
              />
              <Wallet className="h-4 w-4 text-[var(--info)] shrink-0" />
              <span className="type-secondary font-medium text-[var(--text)]">
                Lançar conta a receber do setup ({formatCurrency(Number(setupValue) || 0)})
              </span>
            </label>
          )}
        </div>

        <FieldWrapper label="Serviço do Cardápio">
          <SelectInput
            value={serviceId}
            onChange={(e) => handleServiceChange(e.target.value)}
          >
            {activeServices.length === 0 ? (
              <option value="">Site Institucional</option>
            ) : (
              activeServices.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))
            )}
          </SelectInput>
        </FieldWrapper>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <FieldWrapper label="Setup (R$)">
            <TextInput
              type="number"
              min="0"
              step="0.01"
              value={setupValue}
              onChange={(e) => setSetupValue(e.target.value)}
              className="tabular-nums"
            />
          </FieldWrapper>
          <FieldWrapper label="Mensalidade (R$)">
            <TextInput
              type="number"
              min="0"
              step="0.01"
              value={monthlyValue}
              onChange={(e) => setMonthlyValue(e.target.value)}
              className="tabular-nums"
            />
          </FieldWrapper>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <FieldWrapper label="Prazo de entrega">
            <TextInput
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className="tabular-nums"
            />
          </FieldWrapper>
          <FieldWrapper label="Dia vencimento (1–28)">
            <TextInput
              type="number"
              min="1"
              max="28"
              value={billingDay}
              onChange={(e) => setBillingDay(e.target.value)}
              className="tabular-nums"
            />
          </FieldWrapper>
          <FieldWrapper label="SLA (horas)">
            <TextInput
              type="number"
              min="1"
              max="168"
              value={slaHours}
              onChange={(e) => setSlaHours(e.target.value)}
              className="tabular-nums"
            />
          </FieldWrapper>
        </div>
      </form>
    </ModalShell>
  );
}
