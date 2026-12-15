"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Check, Copy, Printer, X } from "lucide-react";
import type { ProposalOption } from "@/types/database";
import { getEffectivePixSetup } from "@/lib/finance";
import { formatCurrency, formatDateBR, getTodayISO } from "@/lib/format";
import { APPLE_MODAL } from "@/lib/motion";

interface ProposalPrintModalProps {
  open: boolean;
  clientName: string;
  companyName: string;
  validUntil: string | null;
  options: ProposalOption[];
  onClose: () => void;
  onCopyWhatsApp: () => void;
}

export function ProposalPrintModal({
  open,
  clientName,
  companyName,
  validUntil,
  options,
  onClose,
  onCopyWhatsApp,
}: ProposalPrintModalProps) {
  const hasFidelity = options.some((o) => o.fidelity_6m);

  return (
    <AnimatePresence>
      {open && (
        <div className="proposal-print-root fixed inset-0 z-[70] flex flex-col bg-black/70 backdrop-blur-[2px] overflow-y-auto p-3 sm:p-6">
          {/* Action Toolbar (hidden when printing) */}
          <div className="no-print mx-auto mb-4 w-full max-w-[210mm] flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] px-4 py-2.5">
            <div>
              <p className="font-display text-xs font-bold text-[var(--text-primary)]">
                Pré-visualização A4 — Proposta Comercial
              </p>
              <p className="text-[11px] text-[var(--text-muted)]">
                Documento limpo para o cliente (sem custos internos ou preço
                piso)
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onCopyWhatsApp}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] hover:bg-[var(--bg-surface-hover)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] transition-colors cursor-pointer"
              >
                <Copy className="h-3.5 w-3.5" />
                <span>Copiar WhatsApp</span>
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent-bg)] hover:bg-[var(--accent-hover)] px-3.5 py-1.5 font-display text-xs font-semibold text-[var(--accent-fg)] transition cursor-pointer"
              >
                <Printer className="h-3.5 w-3.5" />
                <span>Imprimir / Salvar PDF</span>
              </button>
              <button
                type="button"
                onClick={onClose}
                aria-label="Fechar pré-visualização"
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-hairline)] text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Official MaschTech A4 Paper Document */}
          <motion.div
            initial={{ opacity: 0, y: 10, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.98 }}
            transition={APPLE_MODAL}
            className="proposal-print-root mx-auto w-full max-w-[210mm] rounded-xl bg-white text-[#0F172A] shadow-2xl border border-[#E2E8F0] p-6 sm:p-10 space-y-7"
          >
            {/* Brand Header */}
            <header className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E2E8F0] pb-5">
              <div className="h-10 w-[160px] overflow-hidden bg-white">
                <img
                  src="/brand/logo-light.jpeg"
                  alt="MaschTech"
                  className="h-full w-full object-cover scale-[1.55]"
                />
              </div>

              <div className="text-right">
                <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#475569]">
                  Proposta Comercial
                </p>
                <p className="mt-0.5 font-mono text-xs text-[#0F172A]">
                  Emissão: {formatDateBR(getTodayISO())}
                </p>
                {validUntil && (
                  <p className="font-mono text-[11px] text-[#475569]">
                    Válida até: {formatDateBR(validUntil)}
                  </p>
                )}
              </div>
            </header>

            {/* Client Intro */}
            <section className="space-y-1.5">
              <p className="font-mono text-[10px] uppercase tracking-wider text-[#475569]">
                Preparada para
              </p>
              <h1 className="font-display text-2xl font-extrabold tracking-[-0.03em] text-[#0F172A]">
                {companyName || "Cliente"}
              </h1>
              <p className="text-sm text-[#475569]">
                A/C <strong className="text-[#0F172A]">{clientName || "Responsável"}</strong> —
                Soluções digitais sob medida desenvolvidas pela MaschTech com foco
                em posicionamento, prazo rigoroso e acompanhamento no pós-venda.
              </p>
            </section>

            {/* Anchored Options Comparison */}
            <section className="space-y-3">
              <p className="font-mono text-[10px] uppercase tracking-wider text-[#475569]">
                {options.length > 1
                  ? "Opções de Investimento e Escopo"
                  : "Escopo e Investimento"}
              </p>

              <div
                className={`grid grid-cols-1 gap-4 ${
                  options.length === 2
                    ? "sm:grid-cols-2"
                    : options.length >= 3
                    ? "sm:grid-cols-3"
                    : ""
                }`}
              >
                {options.map((opt, idx) => {
                  const pixSetup = getEffectivePixSetup(opt);
                  return (
                    <div
                      key={opt.id}
                      className={`rounded-xl border p-5 flex flex-col justify-between gap-5 ${
                        opt.highlighted
                          ? "border-[#0F172A] bg-[#F8FAFC] ring-1 ring-[#0F172A]"
                          : "border-[#E2E8F0] bg-white"
                      }`}
                    >
                      <div className="space-y-3">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-[10px] uppercase tracking-wider text-[#475569]">
                            Opção 0{idx + 1} · {opt.label}
                          </span>
                          {opt.highlighted && (
                            <span className="rounded bg-[#0F172A] px-2 py-0.5 font-mono text-[9px] uppercase tracking-wider text-white">
                              Recomendada
                            </span>
                          )}
                        </div>

                        <div>
                          <h2 className="font-display text-base font-bold text-[#0F172A] leading-snug">
                            {opt.service_name}
                          </h2>
                          {opt.description && (
                            <p className="mt-1 text-xs text-[#475569] leading-relaxed">
                              {opt.description}
                            </p>
                          )}
                        </div>

                        {/* Deliverables */}
                        {opt.deliverables.length > 0 && (
                          <ul className="space-y-1.5 pt-2 border-t border-[#E2E8F0]">
                            {opt.deliverables.map((item, i) => (
                              <li
                                key={i}
                                className="flex items-start gap-2 text-xs text-[#0F172A]"
                              >
                                <Check className="h-3.5 w-3.5 mt-0.5 shrink-0 text-[#0F172A]" />
                                <span>{item}</span>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>

                      {/* Pricing Footer */}
                      <div className="pt-4 border-t border-[#E2E8F0] space-y-2">
                        {opt.setup_price > 0 && (
                          <div>
                            <p className="font-mono text-[10px] uppercase text-[#475569]">
                              Implantação / Setup
                            </p>
                            {opt.pix_discount_pct > 0 ? (
                              <div className="mt-0.5 space-y-0.5">
                                <p className="font-mono text-lg font-bold text-[#0F172A]">
                                  {formatCurrency(pixSetup)}{" "}
                                  <span className="text-[11px] font-medium text-[#475569]">
                                    à vista (Pix {opt.pix_discount_pct}% OFF)
                                  </span>
                                </p>
                                <p className="font-mono text-[11px] text-[#475569]">
                                  Parcelado: {formatCurrency(opt.setup_price)}
                                </p>
                              </div>
                            ) : (
                              <p className="mt-0.5 font-mono text-lg font-bold text-[#0F172A]">
                                {formatCurrency(opt.setup_price)}
                              </p>
                            )}
                          </div>
                        )}

                        {opt.monthly_price > 0 && (
                          <div className="pt-1">
                            <p className="font-mono text-[10px] uppercase text-[#475569]">
                              Recorrência Mensal
                            </p>
                            <p className="mt-0.5 font-mono text-base font-bold text-[#0F172A]">
                              {formatCurrency(opt.monthly_price)}
                              <span className="text-xs font-normal text-[#475569]">
                                /mês
                              </span>
                            </p>
                            {opt.fidelity_6m && (
                              <p className="mt-1 text-[11px] text-[#475569]">
                                Condição promocional de setup vinculada à
                                fidelidade mínima de 6 meses.
                              </p>
                            )}
                          </div>
                        )}

                        <p className="pt-2 font-mono text-[11px] text-[#475569]">
                          Prazo de entrega:{" "}
                          <strong className="text-[#0F172A]">
                            {opt.delivery_days} dias úteis
                          </strong>
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Commercial Terms */}
            <section className="rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] p-4 space-y-2 text-xs text-[#475569]">
              <h3 className="font-display text-xs font-bold uppercase tracking-wider text-[#0F172A]">
                Condições Comerciais &amp; Início do Projeto
              </h3>
              <ul className="space-y-1">
                <li>
                  • <strong>Pagamento do Setup:</strong> 50% na aprovação para
                  início imediato e 50% na entrega final em produção (ou 100% no
                  Pix quando aplicável desconto à vista).
                </li>
                <li>
                  • <strong>Garantia de Prazo:</strong> Cronograma acompanhado
                  por marcos claros desde o briefing até a publicação no domínio
                  oficial.
                </li>
                {hasFidelity && (
                  <li>
                    • <strong>Cláusula de Fidelidade (6 meses):</strong> O
                    desconto aplicado na implantação está condicionado à
                    permanência mínima de 6 mensalidades consecutivas no plano
                    contratado.
                  </li>
                )}
              </ul>
            </section>

            {/* Footer */}
            <footer className="border-t border-[#E2E8F0] pt-4 flex flex-wrap items-center justify-between gap-2 font-mono text-[10px] text-[#475569]">
              <span>MaschTech Digital Solutions • maschtech.com.br</span>
              <span>Desenvolvimento Web, Sistemas &amp; Presença Digital</span>
            </footer>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
