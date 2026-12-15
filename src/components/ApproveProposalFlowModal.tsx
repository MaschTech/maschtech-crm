"use client";

import { useEffect, useState, type FormEvent } from "react";
import { CheckCircle2, FolderKanban, Repeat, Wallet } from "lucide-react";
import {
  DEFAULT_PROJECT_CHECKLIST,
  type Proposal,
  type ProposalOption,
} from "@/types/database";
import { getEffectivePixSetup } from "@/lib/finance";
import { addDaysISO, formatCurrency, getTodayISO } from "@/lib/format";
import { useCRM } from "@/context/CRMContext";
import { ModalShell } from "./ui/ModalShell";
import { Button } from "./ui/Button";
import { FieldWrapper, TextInput } from "./ui/Field";

interface ApproveProposalFlowModalProps {
  proposal: Proposal | null;
  onClose: () => void;
}

export function ApproveProposalFlowModal({
  proposal,
  onClose,
}: ApproveProposalFlowModalProps) {
  const {
    effectiveCompanies,
    createProject,
    createClient,
    createAccount,
    updateCompany,
    needsV2Schema,
    pushToast,
  } = useCRM();

  const [selectedOptionId, setSelectedOptionId] = useState<string>("");
  const [createProj, setCreateProj] = useState(true);
  const [createRec, setCreateRec] = useState(true);
  const [createSetupAcc, setCreateSetupAcc] = useState(true);
  const [billingDay, setBillingDay] = useState("10");
  const [setupDueDate, setSetupDueDate] = useState(addDaysISO(3));
  const [submitting, setSubmitting] = useState(false);

  const options = proposal?.options_json ?? [];
  const chosenOption: ProposalOption | null =
    options.find((o) => o.id === selectedOptionId) ??
    options.find((o) => o.highlighted) ??
    options[0] ??
    null;

  useEffect(() => {
    if (!proposal) return;
    const defaultOpt =
      (proposal.options_json ?? []).find((o) => o.highlighted) ??
      proposal.options_json?.[0];
    setSelectedOptionId(defaultOpt?.id ?? "");
    setCreateProj(true);
    setCreateRec(Number(defaultOpt?.monthly_price || 0) > 0);
    setCreateSetupAcc(
      Number(defaultOpt?.setup_price || 0) > 0 && !needsV2Schema
    );
    setBillingDay("10");
    setSetupDueDate(addDaysISO(3));
  }, [proposal, needsV2Schema]);

  const effectiveSetup = chosenOption ? getEffectivePixSetup(chosenOption) : 0;
  const effectiveMonthly = Number(chosenOption?.monthly_price || 0);
  const deliveryDays = Math.max(1, Number(chosenOption?.delivery_days || 14));

  const linkedCompany = proposal
    ? effectiveCompanies.find(
        (c) =>
          (proposal.company_id && c.id === proposal.company_id) ||
          (proposal.lead_id && c.legacy_lead_id === proposal.lead_id) ||
          c.name.toLowerCase() === proposal.company_name.toLowerCase()
      ) ?? null
    : null;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!proposal || !chosenOption) return;
    setSubmitting(true);
    try {
      let createdProjectId: string | null = null;

      // Atualiza empresa vinculada para Fechado
      if (linkedCompany && linkedCompany.stage !== "fechado") {
        await updateCompany(linkedCompany.id, {
          stage: "fechado",
          setup_value: effectiveSetup,
          monthly_value: effectiveMonthly,
        });
      }

      if (createProj) {
        const created = await createProject({
          company_id: linkedCompany?.id ?? proposal.company_id ?? null,
          lead_id: proposal.lead_id,
          service_id: chosenOption.service_id,
          client_name: proposal.company_name,
          decision_maker: proposal.client_name,
          phone: linkedCompany?.whatsapp ?? null,
          project_type: chosenOption.service_name || chosenOption.label,
          setup_value: effectiveSetup,
          monthly_value: effectiveMonthly,
          start_date: getTodayISO(),
          due_date: addDaysISO(deliveryDays),
          status: "em_producao",
          priority: "media",
          setup_payment_status: "pendente",
          checklist: DEFAULT_PROJECT_CHECKLIST.map((i) => ({ ...i })),
          github_url: null,
          staging_url: null,
          notes: `Origem: Proposta aprovada (${chosenOption.label})`,
        });
        createdProjectId = created?.id ?? null;
      }

      if (createRec && effectiveMonthly > 0) {
        await createClient({
          company_id: linkedCompany?.id ?? proposal.company_id ?? null,
          project_id: createdProjectId,
          client_name: proposal.company_name,
          contact_name: proposal.client_name,
          phone: linkedCompany?.whatsapp ?? null,
          plan_service: `${chosenOption.service_name} · ${chosenOption.label}`,
          monthly_value: effectiveMonthly,
          billing_day: Math.min(28, Math.max(1, Number(billingDay) || 10)),
          payment_status: "pendente",
          last_paid_month: null,
          system_status: "online",
          plan_status: "ativo",
          sla_hours: 24,
          start_date: getTodayISO(),
          live_url: linkedCompany?.website_url ?? null,
          active: true,
        });
      }

      if (createSetupAcc && !needsV2Schema && effectiveSetup > 0) {
        await createAccount({
          type: "receber",
          description: `Setup — ${proposal.company_name} (${chosenOption.service_name})`,
          category: "Setup de Projeto",
          amount: effectiveSetup,
          due_date: setupDueDate || addDaysISO(3),
          status: "pendente",
          paid_at: null,
          recurrence: "unica",
          company_id: linkedCompany?.id ?? proposal.company_id ?? null,
          recurring_id: null,
          project_id: createdProjectId,
          fixed_cost_id: null,
          reference_month: (setupDueDate || getTodayISO()).slice(0, 7),
          notes: `Proposta aprovada · Opção ${chosenOption.label}`,
        });
      }

      pushToast(
        "success",
        `Proposta de "${proposal.company_name}" convertida em operação.`
      );
      onClose();
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <ModalShell
      open={Boolean(proposal)}
      onClose={onClose}
      title="Proposta aprovada! Gerar operação?"
      subtitle={
        proposal
          ? `${proposal.company_name} · Decisor: ${proposal.client_name}`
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
            form="approve-proposal-flow-form"
            variant="primary"
            loading={submitting}
            disabled={!chosenOption || (!createProj && !createRec && !createSetupAcc)}
          >
            <CheckCircle2 className="h-4 w-4" />
            <span>Gerar selecionados</span>
          </Button>
        </>
      }
    >
      <form
        id="approve-proposal-flow-form"
        onSubmit={handleSubmit}
        className="space-y-4"
      >
        {/* Escolher opção fechada */}
        {options.length > 0 && (
          <div className="space-y-2">
            <p className="type-label text-[var(--text-muted)]">
              Qual opção o cliente aprovou?
            </p>
            <div className="grid grid-cols-1 gap-2">
              {options.map((opt) => {
                const selected = chosenOption?.id === opt.id;
                const setupPix = getEffectivePixSetup(opt);
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      setSelectedOptionId(opt.id);
                      setCreateRec(Number(opt.monthly_price || 0) > 0);
                      setCreateSetupAcc(setupPix > 0 && !needsV2Schema);
                    }}
                    className={`rounded-xl border p-3 text-left transition-colors cursor-pointer ${
                      selected
                        ? "border-[var(--primary)] bg-[var(--primary-soft)]"
                        : "border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--surface-muted)]"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="type-card-title text-[var(--text)]">
                        {opt.label} · {opt.service_name}
                      </span>
                      <span className="tabular-nums type-secondary font-semibold text-[var(--text)]">
                        {formatCurrency(setupPix)}
                        {Number(opt.monthly_price) > 0
                          ? ` + ${formatCurrency(Number(opt.monthly_price))}/m`
                          : ""}
                      </span>
                    </div>
                    <p className="mt-0.5 type-label text-[var(--text-muted)]">
                      Prazo: {opt.delivery_days} dias
                      {opt.pix_discount_pct > 0
                        ? ` · Pix ${opt.pix_discount_pct}% OFF aplicado`
                        : ""}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Itens a gerar */}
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
              Criar projeto em Produção (prazo {deliveryDays}d)
            </span>
          </label>

          {effectiveMonthly > 0 && (
            <label className="flex items-center gap-2.5 rounded-lg border border-[var(--border)] bg-[var(--surface-muted)] px-3 py-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={createRec}
                onChange={(e) => setCreateRec(e.target.checked)}
                className="h-4 w-4 accent-[var(--primary)]"
              />
              <Repeat className="h-4 w-4 text-[var(--success)] shrink-0" />
              <span className="type-secondary font-medium text-[var(--text)]">
                Ativar recorrência ({formatCurrency(effectiveMonthly)}/mês)
              </span>
            </label>
          )}

          {!needsV2Schema && effectiveSetup > 0 && (
            <label className="flex items-center gap-2.5 rounded-lg border border-[var(--border)] bg-[var(--surface-muted)] px-3 py-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={createSetupAcc}
                onChange={(e) => setCreateSetupAcc(e.target.checked)}
                className="h-4 w-4 accent-[var(--primary)]"
              />
              <Wallet className="h-4 w-4 text-[var(--info)] shrink-0" />
              <span className="type-secondary font-medium text-[var(--text)]">
                Criar conta a receber do setup ({formatCurrency(effectiveSetup)})
              </span>
            </label>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {createSetupAcc && !needsV2Schema && (
            <FieldWrapper label="Vencimento do setup">
              <TextInput
                type="date"
                value={setupDueDate}
                onChange={(e) => setSetupDueDate(e.target.value)}
                className="tabular-nums"
              />
            </FieldWrapper>
          )}
          {createRec && effectiveMonthly > 0 && (
            <FieldWrapper label="Dia de vencimento mensal (1–28)">
              <TextInput
                type="number"
                min="1"
                max="28"
                value={billingDay}
                onChange={(e) => setBillingDay(e.target.value)}
                className="tabular-nums"
              />
            </FieldWrapper>
          )}
        </div>
      </form>
    </ModalShell>
  );
}
