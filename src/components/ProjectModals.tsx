"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import { CheckCircle2, Plus, Save } from "lucide-react";
import {
  DEFAULT_PROJECT_CHECKLIST,
  PROJECT_EXECUTION_STATUSES,
  PROJECT_TYPES,
  SETUP_PAYMENT_STATUSES,
  TASK_PRIORITIES,
  type Company,
  type Lead,
  type Project,
  type ProjectStatus,
  type RecurringClient,
  type ServiceCatalogItem,
  type SetupPaymentStatus,
  type TaskPriority,
} from "@/types/database";
import { addDaysISO, getTodayISO, maskPhoneBR } from "@/lib/format";
import { useCRM } from "@/context/CRMContext";
import { ModalShell } from "./ui/ModalShell";
import { Button } from "./ui/Button";
import { FieldWrapper, SelectInput, TextareaInput, TextInput } from "./ui/Field";

interface ProjectFormModalProps {
  open: boolean;
  editingProject: Project | null;
  convertingLead: Lead | null;
  convertingCompany?: Company | null;
  onClose: () => void;
  onCreateProject: (
    payload: Omit<Project, "id" | "created_at" | "updated_at">
  ) => Promise<void>;
  onUpdateProject: (id: string, patch: Partial<Project>) => Promise<void>;
}

const NEW_COMPANY_OPTION = "__new_company__";

export function ProjectFormModal({
  open,
  editingProject,
  convertingLead,
  convertingCompany = null,
  onClose,
  onCreateProject,
  onUpdateProject,
}: ProjectFormModalProps) {
  const { effectiveCompanies, services, createCompany } = useCRM();

  const activeServices = useMemo<ServiceCatalogItem[]>(
    () => services.filter((s) => s.active),
    [services]
  );

  const [selectedCompanyId, setSelectedCompanyId] = useState<string>("");
  const [clientName, setClientName] = useState("");
  const [decisionMaker, setDecisionMaker] = useState("");
  const [phone, setPhone] = useState("");
  const [serviceId, setServiceId] = useState("");
  const [projectType, setProjectType] = useState<string>("Site Institucional");
  const [status, setStatus] = useState<ProjectStatus>("em_producao");
  const [priority, setPriority] = useState<TaskPriority>("media");
  const [setupPaymentStatus, setSetupPaymentStatus] =
    useState<SetupPaymentStatus>("pendente");
  const [setupValue, setSetupValue] = useState("1500");
  const [monthlyValue, setMonthlyValue] = useState("250");
  const [dueDate, setDueDate] = useState(addDaysISO(14));
  const [githubUrl, setGithubUrl] = useState("");
  const [stagingUrl, setStagingUrl] = useState("");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;

    const firstSvc = activeServices[0];

    if (editingProject) {
      setSelectedCompanyId(editingProject.company_id ?? "");
      setClientName(editingProject.client_name);
      setDecisionMaker(editingProject.decision_maker ?? "");
      setPhone(editingProject.phone ?? "");
      setServiceId(editingProject.service_id ?? "");
      setProjectType(editingProject.project_type);
      setStatus(
        editingProject.status === "concluido"
          ? "entregue"
          : editingProject.status
      );
      setPriority(editingProject.priority ?? "media");
      setSetupPaymentStatus(editingProject.setup_payment_status ?? "pendente");
      setSetupValue(String(editingProject.setup_value ?? 0));
      setMonthlyValue(String(editingProject.monthly_value ?? 0));
      setDueDate(editingProject.due_date);
      setGithubUrl(editingProject.github_url ?? "");
      setStagingUrl(editingProject.staging_url ?? "");
      setNotes(editingProject.notes ?? "");
    } else if (convertingCompany) {
      setSelectedCompanyId(convertingCompany.id);
      setClientName(convertingCompany.name);
      setDecisionMaker(convertingCompany.contact_name);
      setPhone(convertingCompany.whatsapp ?? "");
      setServiceId(firstSvc?.id ?? "");
      setProjectType(firstSvc?.name ?? "Site Institucional");
      setStatus("em_producao");
      setPriority("media");
      setSetupPaymentStatus("pendente");
      setSetupValue(
        String(convertingCompany.setup_value || firstSvc?.table_setup_price || 0)
      );
      setMonthlyValue(
        String(
          convertingCompany.monthly_value || firstSvc?.table_monthly_price || 0
        )
      );
      setDueDate(addDaysISO(14));
      setGithubUrl("");
      setStagingUrl("");
      setNotes("");
    } else if (convertingLead) {
      setSelectedCompanyId(convertingLead.company_id ?? "");
      setClientName(convertingLead.company_name);
      setDecisionMaker(convertingLead.decision_maker);
      setPhone(convertingLead.phone ?? "");
      setServiceId(firstSvc?.id ?? "");
      setProjectType(firstSvc?.name ?? "Site Institucional");
      setStatus("em_producao");
      setPriority("media");
      setSetupPaymentStatus("pendente");
      setSetupValue(String(convertingLead.setup_value ?? 0));
      setMonthlyValue(String(convertingLead.monthly_value ?? 0));
      setDueDate(addDaysISO(14));
      setGithubUrl("");
      setStagingUrl("");
      setNotes("");
    } else {
      setSelectedCompanyId("");
      setClientName("");
      setDecisionMaker("");
      setPhone("");
      setServiceId(firstSvc?.id ?? "");
      setProjectType(firstSvc?.name ?? "Site Institucional");
      setStatus("nao_iniciado");
      setPriority("media");
      setSetupPaymentStatus("pendente");
      setSetupValue(String(firstSvc?.table_setup_price ?? 1500));
      setMonthlyValue(String(firstSvc?.table_monthly_price ?? 250));
      setDueDate(addDaysISO(14));
      setGithubUrl("");
      setStagingUrl("");
      setNotes("");
    }
  }, [open, editingProject, convertingLead, convertingCompany, activeServices]);

  function handleSelectCompany(val: string) {
    setSelectedCompanyId(val);
    if (val === NEW_COMPANY_OPTION || val === "") {
      if (val === NEW_COMPANY_OPTION) {
        setClientName("");
        setDecisionMaker("");
        setPhone("");
      }
      return;
    }
    const found = effectiveCompanies.find((c) => c.id === val);
    if (found) {
      setClientName(found.name);
      setDecisionMaker(found.contact_name);
      setPhone(found.whatsapp ?? "");
      if (Number(found.setup_value) > 0) {
        setSetupValue(String(found.setup_value));
      }
      if (Number(found.monthly_value) > 0) {
        setMonthlyValue(String(found.monthly_value));
      }
    }
  }

  function handleSelectService(nextVal: string) {
    const svc = activeServices.find((s) => s.id === nextVal);
    if (svc) {
      setServiceId(svc.id);
      setProjectType(svc.name);
      if (!editingProject) {
        setSetupValue(String(svc.table_setup_price ?? 0));
        setMonthlyValue(String(svc.table_monthly_price ?? 0));
      }
    } else {
      setServiceId("");
      setProjectType(nextVal);
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!clientName.trim() || !dueDate) return;
    setSubmitting(true);
    try {
      let resolvedCompanyId: string | null =
        selectedCompanyId && selectedCompanyId !== NEW_COMPANY_OPTION
          ? selectedCompanyId
          : null;

      // Criar empresa na hora se o usuário selecionou "+ Cadastrar nova empresa"
      if (selectedCompanyId === NEW_COMPANY_OPTION) {
        const createdCompany = await createCompany({
          name: clientName.trim(),
          niche: "Outro",
          contact_name: decisionMaker.trim() || clientName.trim(),
          whatsapp: phone.trim() || null,
          instagram_url: null,
          website_url: null,
          has_website: false,
          origin: "outro",
          stage: "fechado",
          pain_points: [],
          setup_value: Number(setupValue) || 0,
          monthly_value: Number(monthlyValue) || 0,
          next_followup_date: null,
          next_action: null,
          loss_reason: null,
          notes: "Cadastrada direto na criação do projeto",
          notes_history: [],
        });
        if (createdCompany) {
          resolvedCompanyId = createdCompany.id;
        }
      }

      if (editingProject) {
        await onUpdateProject(editingProject.id, {
          company_id: resolvedCompanyId,
          service_id: serviceId || null,
          client_name: clientName.trim(),
          decision_maker: decisionMaker.trim() || null,
          phone: phone.trim() || null,
          project_type: projectType,
          status,
          priority,
          setup_payment_status: setupPaymentStatus,
          setup_value: Number(setupValue) || 0,
          monthly_value: Number(monthlyValue) || 0,
          due_date: dueDate,
          github_url: githubUrl.trim() || null,
          staging_url: stagingUrl.trim() || null,
          notes: notes.trim() || null,
        });
      } else {
        await onCreateProject({
          company_id: resolvedCompanyId,
          lead_id: convertingLead?.id ?? null,
          service_id: serviceId || null,
          client_name: clientName.trim(),
          decision_maker: decisionMaker.trim() || null,
          phone: phone.trim() || null,
          project_type: projectType,
          setup_value: Number(setupValue) || 0,
          monthly_value: Number(monthlyValue) || 0,
          start_date: getTodayISO(),
          due_date: dueDate,
          status,
          priority,
          setup_payment_status: setupPaymentStatus,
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
    : convertingLead || convertingCompany
    ? "Iniciar produção"
    : "Novo projeto";

  const isCreatingNewCompany =
    selectedCompanyId === NEW_COMPANY_OPTION || !selectedCompanyId;

  return (
    <ModalShell
      open={open}
      onClose={onClose}
      title={title}
      subtitle="Serviços sincronizados direto com o Cardápio"
      maxWidthClass="max-w-lg"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancelar
          </Button>
          <Button
            type="submit"
            form="project-form"
            variant="primary"
            loading={submitting}
          >
            {editingProject ? (
              <Save className="h-4 w-4" />
            ) : (
              <Plus className="h-4 w-4" />
            )}
            <span>{editingProject ? "Salvar" : "Criar projeto"}</span>
          </Button>
        </>
      }
    >
      <form id="project-form" onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <FieldWrapper label="Empresa" required>
            <SelectInput
              value={selectedCompanyId}
              onChange={(e) => handleSelectCompany(e.target.value)}
            >
              <option value="">Selecionar empresa...</option>
              <option value={NEW_COMPANY_OPTION}>
                + Cadastrar nova empresa agora
              </option>
              {effectiveCompanies.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </SelectInput>
          </FieldWrapper>

          <FieldWrapper label="Serviço (Cardápio)" required>
            <SelectInput
              value={serviceId || projectType}
              onChange={(e) => handleSelectService(e.target.value)}
            >
              {activeServices.length > 0
                ? activeServices.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))
                : PROJECT_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
              {editingProject &&
                !activeServices.some(
                  (s) =>
                    s.id === serviceId || s.name === editingProject.project_type
                ) && (
                  <option value={editingProject.project_type}>
                    {editingProject.project_type}
                  </option>
                )}
            </SelectInput>
          </FieldWrapper>
        </div>

        {isCreatingNewCompany && (
          <FieldWrapper
            label={
              selectedCompanyId === NEW_COMPANY_OPTION
                ? "Nome da nova empresa"
                : "Nome do cliente / empresa"
            }
            required
          >
            <TextInput
              required
              autoFocus
              value={clientName}
              onChange={(e) => setClientName(e.target.value)}
              placeholder="Ex: Clínica Odonto Vida"
            />
          </FieldWrapper>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <FieldWrapper label="Execução">
            <SelectInput
              value={status}
              onChange={(e) => setStatus(e.target.value as ProjectStatus)}
            >
              {PROJECT_EXECUTION_STATUSES.map((st) => (
                <option key={st.id} value={st.id}>
                  {st.label}
                </option>
              ))}
            </SelectInput>
          </FieldWrapper>

          <FieldWrapper label="Prioridade">
            <SelectInput
              value={priority}
              onChange={(e) => setPriority(e.target.value as TaskPriority)}
            >
              {TASK_PRIORITIES.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label}
                </option>
              ))}
            </SelectInput>
          </FieldWrapper>

          <FieldWrapper label="Pagamento setup">
            <SelectInput
              value={setupPaymentStatus}
              onChange={(e) =>
                setSetupPaymentStatus(e.target.value as SetupPaymentStatus)
              }
            >
              {SETUP_PAYMENT_STATUSES.map((sp) => (
                <option key={sp.id} value={sp.id}>
                  {sp.label}
                </option>
              ))}
            </SelectInput>
          </FieldWrapper>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <FieldWrapper label="Responsável">
            <TextInput
              value={decisionMaker}
              onChange={(e) => setDecisionMaker(e.target.value)}
              placeholder="Nome do contato"
            />
          </FieldWrapper>
          <FieldWrapper label="Prazo de entrega" required>
            <TextInput
              type="date"
              required
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className="tabular-nums"
            />
          </FieldWrapper>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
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
          <FieldWrapper label="Mensal (R$)">
            <TextInput
              type="number"
              min="0"
              step="0.01"
              value={monthlyValue}
              onChange={(e) => setMonthlyValue(e.target.value)}
              className="tabular-nums"
            />
          </FieldWrapper>
          <FieldWrapper label="WhatsApp">
            <TextInput
              type="tel"
              value={phone}
              onChange={(e) => setPhone(maskPhoneBR(e.target.value))}
              placeholder="(11) 99999-8888"
              className="tabular-nums"
            />
          </FieldWrapper>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <FieldWrapper label="Link de preview (homologação)">
            <TextInput
              value={stagingUrl}
              onChange={(e) => setStagingUrl(e.target.value)}
              placeholder="https://cliente.vercel.app"
            />
          </FieldWrapper>
          <FieldWrapper label="Repositório GitHub">
            <TextInput
              value={githubUrl}
              onChange={(e) => setGithubUrl(e.target.value)}
              placeholder="https://github.com/..."
            />
          </FieldWrapper>
        </div>

        <FieldWrapper label="Observações">
          <TextareaInput
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Domínio, acessos DNS, escopo..."
          />
        </FieldWrapper>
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
  const [slaHours, setSlaHours] = useState("24");
  const [liveUrl, setLiveUrl] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!project) return;
    setPlanService(`${project.project_type} · Manutenção & SLA`);
    setMonthlyValue(String(project.monthly_value || 250));
    setBillingDay("10");
    setSlaHours("24");
    setLiveUrl(project.staging_url ?? "");
  }, [project]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!project) return;
    setSubmitting(true);
    try {
      await onConfirmComplete(project, {
        company_id: project.company_id ?? null,
        project_id: project.id,
        client_name: project.client_name,
        contact_name: project.decision_maker,
        phone: project.phone,
        plan_service: planService.trim() || "Manutenção & Hospedagem",
        monthly_value: Number(monthlyValue) || 0,
        billing_day: Math.min(28, Math.max(1, Number(billingDay) || 10)),
        payment_status: "pendente",
        last_paid_month: null,
        system_status: "online",
        plan_status: "ativo",
        sla_hours: Math.max(1, Number(slaHours) || 24),
        start_date: getTodayISO(),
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
      title="Entregar projeto e ativar recorrência"
      subtitle={project?.client_name}
      maxWidthClass="max-w-md"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancelar
          </Button>
          <Button
            type="submit"
            form="complete-project-form"
            variant="primary"
            loading={submitting}
          >
            <CheckCircle2 className="h-4 w-4" />
            <span>Confirmar entrega</span>
          </Button>
        </>
      }
    >
      <form
        id="complete-project-form"
        onSubmit={handleSubmit}
        className="space-y-4"
      >
        <FieldWrapper label="Plano / Serviço" required>
          <TextInput
            required
            value={planService}
            onChange={(e) => setPlanService(e.target.value)}
          />
        </FieldWrapper>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <FieldWrapper label="Mensalidade (R$)" required>
            <TextInput
              type="number"
              required
              min="0"
              step="0.01"
              value={monthlyValue}
              onChange={(e) => setMonthlyValue(e.target.value)}
              className="tabular-nums"
            />
          </FieldWrapper>
          <FieldWrapper label="Vencimento (1–28)" required>
            <TextInput
              type="number"
              required
              min="1"
              max="28"
              value={billingDay}
              onChange={(e) => setBillingDay(e.target.value)}
              className="tabular-nums"
            />
          </FieldWrapper>
          <FieldWrapper label="SLA (h)">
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

        <FieldWrapper label="URL em produção">
          <TextInput
            value={liveUrl}
            onChange={(e) => setLiveUrl(e.target.value)}
            placeholder="https://cliente.com.br"
          />
        </FieldWrapper>
      </form>
    </ModalShell>
  );
}
