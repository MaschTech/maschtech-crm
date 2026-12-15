"use client";

import { useEffect, useState, type FormEvent } from "react";
import { motion } from "framer-motion";
import { CheckCircle2, Plus, Save } from "lucide-react";
import {
  DEFAULT_PROJECT_CHECKLIST,
  PROJECT_TYPES,
  type Lead,
  type Project,
  type ProjectType,
  type RecurringClient,
} from "@/types/database";
import { getTodayISO } from "@/lib/format";
import { ModalShell } from "./ui/ModalShell";

function addDaysISO(days: number): string {
  const date = new Date();
  date.setDate(date.getDate() + days);
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

interface ProjectFormModalProps {
  open: boolean;
  editingProject: Project | null;
  convertingLead: Lead | null;
  onClose: () => void;
  onCreateProject: (
    payload: Omit<Project, "id" | "created_at" | "updated_at">
  ) => Promise<void>;
  onUpdateProject: (id: string, patch: Partial<Project>) => Promise<void>;
}

export function ProjectFormModal({
  open,
  editingProject,
  convertingLead,
  onClose,
  onCreateProject,
  onUpdateProject,
}: ProjectFormModalProps) {
  const [clientName, setClientName] = useState("");
  const [decisionMaker, setDecisionMaker] = useState("");
  const [phone, setPhone] = useState("");
  const [projectType, setProjectType] =
    useState<ProjectType>("Site Institucional");
  const [setupValue, setSetupValue] = useState("1500");
  const [monthlyValue, setMonthlyValue] = useState("250");
  const [dueDate, setDueDate] = useState(addDaysISO(14));
  const [githubUrl, setGithubUrl] = useState("");
  const [stagingUrl, setStagingUrl] = useState("");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;

    if (editingProject) {
      setClientName(editingProject.client_name);
      setDecisionMaker(editingProject.decision_maker ?? "");
      setPhone(editingProject.phone ?? "");
      setProjectType(editingProject.project_type);
      setSetupValue(String(editingProject.setup_value ?? 0));
      setMonthlyValue(String(editingProject.monthly_value ?? 0));
      setDueDate(editingProject.due_date);
      setGithubUrl(editingProject.github_url ?? "");
      setStagingUrl(editingProject.staging_url ?? "");
      setNotes(editingProject.notes ?? "");
    } else if (convertingLead) {
      setClientName(convertingLead.company_name);
      setDecisionMaker(convertingLead.decision_maker);
      setPhone(convertingLead.phone ?? "");
      setProjectType("Site Institucional");
      setSetupValue(String(convertingLead.setup_value ?? 0));
      setMonthlyValue(String(convertingLead.monthly_value ?? 0));
      setDueDate(addDaysISO(14));
      setGithubUrl("");
      setStagingUrl("");
      setNotes("");
    } else {
      setClientName("");
      setDecisionMaker("");
      setPhone("");
      setProjectType("Site Institucional");
      setSetupValue("1500");
      setMonthlyValue("250");
      setDueDate(addDaysISO(14));
      setGithubUrl("");
      setStagingUrl("");
      setNotes("");
    }
  }, [open, editingProject, convertingLead]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!clientName.trim() || !dueDate) return;
    setSubmitting(true);
    try {
      if (editingProject) {
        await onUpdateProject(editingProject.id, {
          client_name: clientName.trim(),
          decision_maker: decisionMaker.trim() || null,
          phone: phone.trim() || null,
          project_type: projectType,
          setup_value: Number(setupValue) || 0,
          monthly_value: Number(monthlyValue) || 0,
          due_date: dueDate,
          github_url: githubUrl.trim() || null,
          staging_url: stagingUrl.trim() || null,
          notes: notes.trim() || null,
        });
      } else {
        await onCreateProject({
          lead_id: convertingLead?.id ?? null,
          client_name: clientName.trim(),
          decision_maker: decisionMaker.trim() || null,
          phone: phone.trim() || null,
          project_type: projectType,
          setup_value: Number(setupValue) || 0,
          monthly_value: Number(monthlyValue) || 0,
          start_date: getTodayISO(),
          due_date: dueDate,
          status: "em_producao",
          checklist: DEFAULT_PROJECT_CHECKLIST.map((item) => ({ ...item })),
          github_url: githubUrl.trim() || null,
          staging_url: stagingUrl.trim() || null,
          notes: notes.trim() || null,
        });
      }
      onClose();
    } finally {
      setSubmitting(false);
    }
  }

  const title = editingProject
    ? "Editar projeto"
    : convertingLead
    ? "Mover lead para produção"
    : "Novo projeto";

  return (
    <ModalShell
      open={open}
      onClose={onClose}
      title={title}
      maxWidthClass="max-w-lg"
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-[var(--border)] hover:border-[var(--border-strong)] px-3 py-1.5 text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text)] transition-colors cursor-pointer"
          >
            Cancelar
          </button>
          <motion.button
            type="submit"
            form="project-form"
            whileTap={{ scale: 0.98 }}
            disabled={submitting}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--primary)] hover:bg-[var(--primary-hover)] disabled:opacity-50 px-3.5 py-1.5 font-display text-xs font-semibold text-[var(--primary-fg)] transition cursor-pointer"
          >
            {editingProject ? (
              <Save className="h-3.5 w-3.5" />
            ) : (
              <Plus className="h-3.5 w-3.5" />
            )}
            <span>
              {submitting
                ? "Salvando..."
                : editingProject
                ? "Salvar"
                : "Iniciar produção"}
            </span>
          </motion.button>
        </>
      }
    >
      <form id="project-form" onSubmit={handleSubmit} className="space-y-3.5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1">
            <label className="text-[12px] leading-[16px] font-medium text-[var(--text-muted)]">
              Cliente *
            </label>
            <input
              type="text"
              required
              autoFocus
              value={clientName}
              onChange={(e) => setClientName(e.target.value)}
              placeholder="Ex: Clínica Odonto Vida"
              className="crm-input w-full rounded-lg px-3 py-2 text-xs"
            />
          </div>
          <div className="space-y-1">
            <label className="text-[12px] leading-[16px] font-medium text-[var(--text-muted)]">
              Tipo *
            </label>
            <select
              value={projectType}
              onChange={(e) => setProjectType(e.target.value as ProjectType)}
              className="crm-input w-full rounded-lg px-3 py-2 text-xs"
            >
              {PROJECT_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1">
            <label className="text-[12px] leading-[16px] font-medium text-[var(--text-muted)]">
              Responsável
            </label>
            <input
              type="text"
              value={decisionMaker}
              onChange={(e) => setDecisionMaker(e.target.value)}
              className="crm-input w-full rounded-lg px-3 py-2 text-xs"
            />
          </div>
          <div className="space-y-1">
            <label className="text-[12px] leading-[16px] font-medium text-[var(--text-muted)]">
              Data de entrega *
            </label>
            <input
              type="date"
              required
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className="crm-input w-full rounded-lg px-3 py-2 tabular-nums text-xs"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="space-y-1">
            <label className="text-[12px] leading-[16px] font-medium text-[var(--text-muted)]">
              Setup (R$)
            </label>
            <input
              type="number"
              min="0"
              step="0.01"
              value={setupValue}
              onChange={(e) => setSetupValue(e.target.value)}
              className="crm-input w-full rounded-lg px-3 py-2 tabular-nums text-xs"
            />
          </div>
          <div className="space-y-1">
            <label className="text-[12px] leading-[16px] font-medium text-[var(--text-muted)]">
              Mensal (R$)
            </label>
            <input
              type="number"
              min="0"
              step="0.01"
              value={monthlyValue}
              onChange={(e) => setMonthlyValue(e.target.value)}
              className="crm-input w-full rounded-lg px-3 py-2 tabular-nums text-xs"
            />
          </div>
          <div className="space-y-1">
            <label className="text-[12px] leading-[16px] font-medium text-[var(--text-muted)]">
              WhatsApp
            </label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="11999998888"
              className="crm-input w-full rounded-lg px-3 py-2 tabular-nums text-xs"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1">
            <label className="text-[12px] leading-[16px] font-medium text-[var(--text-muted)]">
              Repositório GitHub
            </label>
            <input
              type="text"
              value={githubUrl}
              onChange={(e) => setGithubUrl(e.target.value)}
              placeholder="https://github.com/..."
              className="crm-input w-full rounded-lg px-3 py-2 text-xs"
            />
          </div>
          <div className="space-y-1">
            <label className="text-[12px] leading-[16px] font-medium text-[var(--text-muted)]">
              URL Homologação
            </label>
            <input
              type="text"
              value={stagingUrl}
              onChange={(e) => setStagingUrl(e.target.value)}
              placeholder="https://cliente.vercel.app"
              className="crm-input w-full rounded-lg px-3 py-2 text-xs"
            />
          </div>
        </div>

        <div className="space-y-1">
          <label className="text-[12px] leading-[16px] font-medium text-[var(--text-muted)]">
            Observações
          </label>
          <textarea
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Domínio, acessos DNS, escopo..."
            className="crm-input w-full resize-none rounded-lg px-3 py-2 text-xs"
          />
        </div>
      </form>
    </ModalShell>
  );
}

interface CompleteProjectModalProps {
  project: Project | null;
  onClose: () => void;
  onConfirmComplete: (
    project: Project,
    recurringPayload: Omit<RecurringClient, "id" | "created_at" | "updated_at">
  ) => Promise<void>;
}

export function CompleteProjectModal({
  project,
  onClose,
  onConfirmComplete,
}: CompleteProjectModalProps) {
  const [planService, setPlanService] = useState("");
  const [monthlyValue, setMonthlyValue] = useState("250");
  const [billingDay, setBillingDay] = useState("10");
  const [liveUrl, setLiveUrl] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!project) return;
    setPlanService(`${project.project_type} · Manutenção & SLA`);
    setMonthlyValue(String(project.monthly_value || 250));
    setBillingDay("10");
    setLiveUrl(project.staging_url ?? "");
  }, [project]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!project) return;
    setSubmitting(true);
    try {
      await onConfirmComplete(project, {
        project_id: project.id,
        client_name: project.client_name,
        contact_name: project.decision_maker,
        phone: project.phone,
        plan_service: planService.trim() || "Manutenção & Hospedagem",
        monthly_value: Number(monthlyValue) || 0,
        billing_day: Math.min(31, Math.max(1, Number(billingDay) || 10)),
        payment_status: "pendente",
        last_paid_month: null,
        system_status: "online",
        live_url: liveUrl.trim() || null,
        active: true,
      });
      onClose();
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <ModalShell
      open={Boolean(project)}
      onClose={onClose}
      title="Concluir entrega e mover para recorrente"
      subtitle={project?.client_name}
      maxWidthClass="max-w-md"
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-[var(--border)] hover:border-[var(--border-strong)] px-3 py-1.5 text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text)] transition-colors cursor-pointer"
          >
            Cancelar
          </button>
          <motion.button
            type="submit"
            form="complete-project-form"
            whileTap={{ scale: 0.98 }}
            disabled={submitting}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--primary)] hover:bg-[var(--primary-hover)] disabled:opacity-50 px-3.5 py-1.5 font-display text-xs font-semibold text-[var(--primary-fg)] transition cursor-pointer"
          >
            <CheckCircle2 className="h-3.5 w-3.5" />
            <span>{submitting ? "Salvando..." : "Confirmar"}</span>
          </motion.button>
        </>
      }
    >
      <form
        id="complete-project-form"
        onSubmit={handleSubmit}
        className="space-y-3.5"
      >
        <div className="space-y-1">
          <label className="text-[12px] leading-[16px] font-medium text-[var(--text-muted)]">
            Plano / Serviço *
          </label>
          <input
            type="text"
            required
            value={planService}
            onChange={(e) => setPlanService(e.target.value)}
            className="crm-input w-full rounded-lg px-3 py-2 text-xs"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1">
            <label className="text-[12px] leading-[16px] font-medium text-[var(--text-muted)]">
              Valor mensal (R$) *
            </label>
            <input
              type="number"
              required
              min="0"
              step="0.01"
              value={monthlyValue}
              onChange={(e) => setMonthlyValue(e.target.value)}
              className="crm-input w-full rounded-lg px-3 py-2 tabular-nums text-xs"
            />
          </div>
          <div className="space-y-1">
            <label className="text-[12px] leading-[16px] font-medium text-[var(--text-muted)]">
              Dia vencimento *
            </label>
            <input
              type="number"
              required
              min="1"
              max="31"
              value={billingDay}
              onChange={(e) => setBillingDay(e.target.value)}
              className="crm-input w-full rounded-lg px-3 py-2 tabular-nums text-xs"
            />
          </div>
        </div>

        <div className="space-y-1">
          <label className="text-[12px] leading-[16px] font-medium text-[var(--text-muted)]">
            URL em produção
          </label>
          <input
            type="text"
            value={liveUrl}
            onChange={(e) => setLiveUrl(e.target.value)}
            placeholder="https://cliente.com.br"
            className="crm-input w-full rounded-lg px-3 py-2 text-xs"
          />
        </div>
      </form>
    </ModalShell>
  );
}
