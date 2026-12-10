"use client";

import { useEffect, useState, type FormEvent } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { CheckCircle2, Plus, Save, X } from "lucide-react";
import {
  DEFAULT_PROJECT_CHECKLIST,
  PROJECT_TYPES,
  type Lead,
  type Project,
  type ProjectType,
  type RecurringClient,
} from "@/types/database";
import { getTodayISO } from "@/lib/format";
import { APPLE_MODAL } from "@/lib/motion";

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

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/55 backdrop-blur-[2px]"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.97, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 6 }}
            transition={APPLE_MODAL}
            className="relative z-10 w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[var(--border-hairline)] px-5 py-3.5">
              <h2 className="font-display text-sm font-bold text-[var(--text-primary)]">
                {editingProject
                  ? "Editar projeto"
                  : convertingLead
                  ? "Mover lead para produção"
                  : "Novo projeto"}
              </h2>
              <button
                type="button"
                onClick={onClose}
                className="flex h-7 w-7 items-center justify-center rounded-md text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-5 space-y-3.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-[var(--text-secondary)]">
                    Cliente *
                  </label>
                  <input
                    type="text"
                    required
                    autoFocus
                    value={clientName}
                    onChange={(e) => setClientName(e.target.value)}
                    placeholder="Ex: Clínica Odonto Vida"
                    className="w-full rounded-lg bg-[var(--bg-input)] border border-[var(--border-hairline)] px-3 py-2 text-xs text-[var(--text-primary)] focus:outline-none focus:border-[var(--border-strong)]"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-[var(--text-secondary)]">
                    Tipo *
                  </label>
                  <select
                    value={projectType}
                    onChange={(e) =>
                      setProjectType(e.target.value as ProjectType)
                    }
                    className="w-full rounded-lg bg-[var(--bg-input)] border border-[var(--border-hairline)] px-3 py-2 text-xs text-[var(--text-primary)] focus:outline-none focus:border-[var(--border-strong)]"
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
                  <label className="text-[11px] font-medium text-[var(--text-secondary)]">
                    Responsável
                  </label>
                  <input
                    type="text"
                    value={decisionMaker}
                    onChange={(e) => setDecisionMaker(e.target.value)}
                    className="w-full rounded-lg bg-[var(--bg-input)] border border-[var(--border-hairline)] px-3 py-2 text-xs text-[var(--text-primary)] focus:outline-none focus:border-[var(--border-strong)]"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-[var(--text-secondary)]">
                    Data de entrega *
                  </label>
                  <input
                    type="date"
                    required
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="w-full rounded-lg bg-[var(--bg-input)] border border-[var(--border-hairline)] px-3 py-2 font-mono text-xs text-[var(--text-primary)] focus:outline-none focus:border-[var(--border-strong)]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-[var(--text-secondary)]">
                    Setup (R$)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={setupValue}
                    onChange={(e) => setSetupValue(e.target.value)}
                    className="w-full rounded-lg bg-[var(--bg-input)] border border-[var(--border-hairline)] px-3 py-2 font-mono text-xs text-[var(--text-primary)] focus:outline-none focus:border-[var(--border-strong)]"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-[var(--text-secondary)]">
                    Mensal (R$)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={monthlyValue}
                    onChange={(e) => setMonthlyValue(e.target.value)}
                    className="w-full rounded-lg bg-[var(--bg-input)] border border-[var(--border-hairline)] px-3 py-2 font-mono text-xs text-[var(--text-primary)] focus:outline-none focus:border-[var(--border-strong)]"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-[var(--text-secondary)]">
                    WhatsApp
                  </label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="11999998888"
                    className="w-full rounded-lg bg-[var(--bg-input)] border border-[var(--border-hairline)] px-3 py-2 font-mono text-xs text-[var(--text-primary)] focus:outline-none focus:border-[var(--border-strong)]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-[var(--text-secondary)]">
                    Repositório GitHub
                  </label>
                  <input
                    type="text"
                    value={githubUrl}
                    onChange={(e) => setGithubUrl(e.target.value)}
                    placeholder="https://github.com/..."
                    className="w-full rounded-lg bg-[var(--bg-input)] border border-[var(--border-hairline)] px-3 py-2 text-xs text-[var(--text-primary)] focus:outline-none focus:border-[var(--border-strong)]"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-[var(--text-secondary)]">
                    URL Homologação
                  </label>
                  <input
                    type="text"
                    value={stagingUrl}
                    onChange={(e) => setStagingUrl(e.target.value)}
                    placeholder="https://cliente.vercel.app"
                    className="w-full rounded-lg bg-[var(--bg-input)] border border-[var(--border-hairline)] px-3 py-2 text-xs text-[var(--text-primary)] focus:outline-none focus:border-[var(--border-strong)]"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-medium text-[var(--text-secondary)]">
                  Observações
                </label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Domínio, acessos DNS, escopo..."
                  className="w-full resize-none rounded-lg bg-[var(--bg-input)] border border-[var(--border-hairline)] px-3 py-2 text-xs text-[var(--text-primary)] focus:outline-none focus:border-[var(--border-strong)]"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-[var(--border-hairline)]">
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-lg border border-[var(--border-hairline)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent-bg)] hover:bg-[var(--accent-hover)] disabled:opacity-50 px-3.5 py-1.5 font-display text-xs font-semibold text-[var(--accent-fg)] transition cursor-pointer"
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
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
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
    <AnimatePresence>
      {project && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/55 backdrop-blur-[2px]"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.97, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 6 }}
            transition={APPLE_MODAL}
            className="relative z-10 w-full max-w-md rounded-xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[var(--border-hairline)] px-5 py-3.5">
              <div>
                <h2 className="font-display text-sm font-bold text-[var(--text-primary)]">
                  Concluir entrega e mover para recorrente
                </h2>
                <p className="text-[11px] text-[var(--text-muted)]">
                  {project.client_name}
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="flex h-7 w-7 items-center justify-center rounded-md text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-5 space-y-3.5">
              <div className="space-y-1">
                <label className="text-[11px] font-medium text-[var(--text-secondary)]">
                  Plano / Serviço *
                </label>
                <input
                  type="text"
                  required
                  value={planService}
                  onChange={(e) => setPlanService(e.target.value)}
                  className="w-full rounded-lg bg-[var(--bg-input)] border border-[var(--border-hairline)] px-3 py-2 text-xs text-[var(--text-primary)] focus:outline-none focus:border-[var(--border-strong)]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-[var(--text-secondary)]">
                    Valor mensal (R$) *
                  </label>
                  <input
                    type="number"
                    required
                    min="0"
                    step="0.01"
                    value={monthlyValue}
                    onChange={(e) => setMonthlyValue(e.target.value)}
                    className="w-full rounded-lg bg-[var(--bg-input)] border border-[var(--border-hairline)] px-3 py-2 font-mono text-xs text-[var(--text-primary)] focus:outline-none focus:border-[var(--border-strong)]"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-[var(--text-secondary)]">
                    Dia vencimento *
                  </label>
                  <input
                    type="number"
                    required
                    min="1"
                    max="31"
                    value={billingDay}
                    onChange={(e) => setBillingDay(e.target.value)}
                    className="w-full rounded-lg bg-[var(--bg-input)] border border-[var(--border-hairline)] px-3 py-2 font-mono text-xs text-[var(--text-primary)] focus:outline-none focus:border-[var(--border-strong)]"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-medium text-[var(--text-secondary)]">
                  URL em produção
                </label>
                <input
                  type="text"
                  value={liveUrl}
                  onChange={(e) => setLiveUrl(e.target.value)}
                  placeholder="https://cliente.com.br"
                  className="w-full rounded-lg bg-[var(--bg-input)] border border-[var(--border-hairline)] px-3 py-2 text-xs text-[var(--text-primary)] focus:outline-none focus:border-[var(--border-strong)]"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-[var(--border-hairline)]">
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-lg border border-[var(--border-hairline)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent-bg)] hover:bg-[var(--accent-hover)] disabled:opacity-50 px-3.5 py-1.5 font-display text-xs font-semibold text-[var(--accent-fg)] transition cursor-pointer"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>{submitting ? "Salvando..." : "Confirmar"}</span>
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
