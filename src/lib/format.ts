import type { Lead } from "@/types/database";

export function formatCurrency(value: number): string {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number.isFinite(value) ? value : 0);
}

export function formatCurrencyCompact(value: number): string {
  const safe = Number.isFinite(value) ? value : 0;
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
    minimumFractionDigits: safe % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(safe);
}

/**
 * Returns local YYYY-MM-DD for today without UTC timezone drift.
 */
export function getTodayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function getCurrentYearMonth(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  return `${y}-${m}`;
}

/**
 * Computes whole calendar days difference: targetDate - today.
 * Negative = overdue, 0 = today, positive = remaining days.
 */
export function diffDaysFromToday(isoDate: string | null | undefined): number | null {
  if (!isoDate) return null;
  const parts = isoDate.slice(0, 10).split("-").map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return null;
  const target = new Date(parts[0], parts[1] - 1, parts[2]);
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const msPerDay = 1000 * 60 * 60 * 24;
  return Math.round((target.getTime() - today.getTime()) / msPerDay);
}

export function formatDateBR(isoDate: string | null | undefined): string {
  if (!isoDate) return "—";
  const parts = isoDate.slice(0, 10).split("-");
  if (parts.length !== 3) return isoDate;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

export function formatDateShortBR(isoDate: string | null | undefined): string {
  if (!isoDate) return "—";
  const parts = isoDate.slice(0, 10).split("-");
  if (parts.length !== 3) return isoDate;
  return `${parts[2]}/${parts[1]}`;
}

export function formatDateTimeBR(isoTimestamp: string | null | undefined): string {
  if (!isoTimestamp) return "—";
  const date = new Date(isoTimestamp);
  if (Number.isNaN(date.getTime())) return isoTimestamp;
  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export function formatElapsedSLA(openedAt: string, resolvedAt?: string | null): string {
  const start = new Date(openedAt).getTime();
  const end = resolvedAt ? new Date(resolvedAt).getTime() : Date.now();
  if (Number.isNaN(start) || Number.isNaN(end)) return "—";
  const diffMin = Math.max(0, Math.floor((end - start) / 60000));
  if (diffMin < 60) return `${diffMin}min`;
  const hours = Math.floor(diffMin / 60);
  const mins = diffMin % 60;
  if (hours < 24) return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`;
  const days = Math.floor(hours / 24);
  const remHours = hours % 24;
  return remHours > 0 ? `${days}d ${remHours}h` : `${days}d`;
}

export function normalizeUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  if (!trimmed) return null;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (trimmed.startsWith("@")) {
    return `https://instagram.com/${trimmed.slice(1)}`;
  }
  return `https://${trimmed}`;
}

/**
 * Generates a WhatsApp wa.me/55... URL with a contextual Masch Tech message
 * pre-filled using the lead's decision maker & company name.
 */
export function buildWhatsAppUrl(lead: Pick<Lead, "phone" | "decision_maker" | "company_name" | "stage" | "pain_points">): string | null {
  const rawDigits = (lead.phone ?? "").replace(/\D/g, "");
  if (!rawDigits) return null;
  const fullNumber = rawDigits.startsWith("55") ? rawDigits : `55${rawDigits}`;

  const firstName = lead.decision_maker.trim().split(/\s+/)[0] || lead.decision_maker;
  const company = lead.company_name.trim();
  const primaryPain = lead.pain_points?.[0];

  let message = "";
  switch (lead.stage) {
    case "mapeado":
      message = primaryPain
        ? `Olá ${firstName}, tudo bem? Aqui é da Masch Tech! Estava analisando a presença digital da ${company} e notei um ponto importante (${primaryPain.toLowerCase()}). Posso te mostrar em 2 minutos como podemos resolver isso e gerar mais clientes para vocês?`
        : `Olá ${firstName}, tudo bem? Aqui é da Masch Tech! Estava olhando o perfil da ${company} e tive uma ideia bem prática para fortalecer a presença digital de vocês. Podemos conversar rapidinho?`;
      break;
    case "abordado":
      message = `Olá ${firstName}, tudo certo por aí na ${company}? Passando para dar um retorno sobre a mensagem anterior — conseguimos agendar 10 minutinhos essa semana para te mostrar o projeto?`;
      break;
    case "reuniao_demo":
      message = `Oi ${firstName}! Tudo bem? Passando para alinhar nossa demonstração para a ${company}. Algum detalhe específico que você gostaria que eu focasse na apresentação?`;
      break;
    case "proposta_enviada":
      message = `Olá ${firstName}, tudo bem? Passando para saber o que você achou da proposta que enviei para a ${company}. Ficou alguma dúvida técnica ou de prazo que eu possa esclarecer?`;
      break;
    case "fechado":
      message = `Olá ${firstName}! Que excelente fecharmos essa parceria com a ${company}. Já estamos organizando o onboarding do projeto na Masch Tech para garantirmos a entrega rigorosamente no prazo!`;
      break;
    default:
      message = `Olá ${firstName}, tudo bem? Aqui é da Masch Tech! Passando para dar um oi e ver como estão os planos digitais aí na ${company}.`;
      break;
  }

  return `https://wa.me/${fullNumber}?text=${encodeURIComponent(message)}`;
}

export function buildClientWhatsAppUrl(phone: string | null | undefined, clientName: string, contactName?: string | null): string | null {
  const rawDigits = (phone ?? "").replace(/\D/g, "");
  if (!rawDigits) return null;
  const fullNumber = rawDigits.startsWith("55") ? rawDigits : `55${rawDigits}`;
  const greeting = contactName ? contactName.trim().split(/\s+/)[0] : clientName;
  const msg = `Olá ${greeting}, tudo bem? Aqui é da Masch Tech! Passando para acompanhar o andamento da ${clientName}.`;
  return `https://wa.me/${fullNumber}?text=${encodeURIComponent(msg)}`;
}
