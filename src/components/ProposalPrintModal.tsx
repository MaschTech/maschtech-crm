"use client";

import { useEffect } from "react";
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

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Pré-visualização da Proposta Comercial"
          className="proposal-print-root fixed inset-0 z-[70] flex flex-col bg-black/70 backdrop-blur-[2px] overflow-y-auto p-2.5 sm:p-6"
        >
          {/* Action Toolbar (hidden when printing) */}
          <div className="no-print mx-auto mb-3 sm:mb-4 w-full max-w-[210mm] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 rounded-xl crm-elevated px-4 py-3">
            <div className="min-w-0">
              <p className="font-display text-xs font-bold text-[var(--text)]">
                Pré-visualização A4 — Proposta Comercial
              </p>
              <p className="text-[12px] leading-[16px] text-[var(--text-muted)]">
                Documento limpo para o cliente (sem custos internos ou preço
                piso)
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <motion.button
                type="button"
                whileTap={{ scale: 0.98 }}
                onClick={onCopyWhatsApp}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface-muted)] hover:bg-[var(--surface-muted)] hover:border-[var(--border-strong)] px-3 py-1.5 text-xs font-medium text-[var(--text)] transition-colors cursor-pointer"
              >
                <Copy className="h-3.5 w-3.5" />
                <span>Copiar WhatsApp</span>
              </motion.button>
              <motion.button
                type="button"
                whileTap={{ scale: 0.98 }}
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--primary)] hover:bg-[var(--primary-hover)] px-3.5 py-1.5 font-display text-xs font-semibold text-[var(--primary-fg)] transition cursor-pointer"
              >
                <Printer className="h-3.5 w-3.5" />
                <span>Imprimir / Salvar PDF</span>
              </motion.button>
              <motion.button
                type="button"
                whileTap={{ scale: 0.92 }}
                onClick={onClose}
                aria-label="Fechar pré-visualização"
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface-muted)] text-[var(--text-muted)] hover:text-[var(--text)] hover:border-[var(--border-strong)] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </motion.button>
            </div>
          </div>

          {/* Official MaschTech A4 Paper Document */}
          <motion.div
            initial={{ opacity: 0, y: 10, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.98 }}
            transition={APPLE_MODAL}
            className="proposal-print-root mx-auto w-full max-w-[210mm] rounded-xl bg-white text-[#141824] shadow-2xl border border-[#E2E6EF] p-5 sm:p-10 space-y-6 sm:space-y-7"
          >
            {/* Brand Header */}
            <header className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E2E6EF] pb-5">
              <div className="h-10 w-[160px] overflow-hidden bg-white">
                <img
                  src="/brand/logo-light.jpeg"
                  alt="MaschTech"
                  className="h-full w-full object-cover scale-[1.55]"
                />
              </div>

              <div className="text-left sm:text-right">
                <p className="tabular-nums text-[12px] leading-[16px] font-medium text-[#5B6478]">
                  Proposta Comercial
                </p>
                <p className="mt-0.5 tabular-nums text-[13px] leading-[18px] text-[#141824]">
                  Emissão: {formatDateBR(getTodayISO())}
                </p>
                {validUntil && (
                  <p className="tabular-nums text-[12px] leading-[16px] text-[#5B6478]">
                    Válida até: {formatDateBR(validUntil)}
                  </p>
                )}
              </div>
            </header>

            {/* Client Intro */}
            <section className="space-y-1.5">
              <p className="text-[12px] leading-[16px] font-medium text-[#5B6478]">
                Preparada para
              </p>
              <h1 className="type-page-title text-[#141824]">
                {companyName || "Cliente"}
              </h1>
              <p className="type-body text-[#5B6478]">
                A/C{" "}
                <strong className="text-[#141824]">
                  {clientName || "Responsável"}
                </strong>{" "}
                — Soluções digitais sob medida desenvolvidas pela MaschTech com
                foco em posicionamento, prazo rigoroso e acompanhamento no
                pós-venda.
              </p>
            </section>

            {/* Anchored Options Comparison */}
            <section className="space-y-3">
              <p className="tabular-nums text-[12px] leading-[16px] font-medium text-[#5B6478]">
                {options.length > 1
                  ? "Opções de Investimento e Escopo"
                  : "Escopo e Investimento"}
              </p>

              <div
                className={`grid grid-cols-1 gap-4 ${
                  options.length === 2
                    ? "sm:grid-cols-2"
                    : options.length >= 3
                    ? "md:grid-cols-3"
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
                          ? "border-[#4F46E5] bg-[#EEF0FF]/40 ring-1 ring-[#4F46E5]"
                          : "border-[#E2E6EF] bg-white"
                      }`}
                    >
                      <div className="space-y-3">
                        <div className="flex items-center justify-between gap-2">
                          <span className="tabular-nums text-[12px] leading-[16px] text-[#5B6478]">
                            Opção 0{idx + 1} · {opt.label}
                          </span>
                          {opt.highlighted && (
                            <span className="rounded-full bg-[#4F46E5] px-2.5 py-0.5 tabular-nums text-[12px] leading-[16px] font-medium text-white">
                              Recomendada
                            </span>
                          )}
                        </div>

                        <div>
                          <h2 className="font-display text-base font-bold text-[#141824] leading-snug">
                            {opt.service_name}
                          </h2>
                          {opt.description && (
                            <p className="mt-1 text-xs text-[#5B6478] leading-relaxed">
                              {opt.description}
                            </p>
                          )}
                        </div>

                        {opt.deliverables.length > 0 && (
                          <ul className="space-y-1.5 pt-2 border-t border-[#E2E6EF]">
                            {opt.deliverables.map((item, i) => (
                              <li
                                key={i}
                                className="flex items-start gap-2 text-xs text-[#141824]"
                              >
                                <Check className="h-3.5 w-3.5 mt-0.5 shrink-0 text-[#4F46E5]" />
                                <span>{item}</span>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>

                      <div className="pt-4 border-t border-[#E2E6EF] space-y-2">
                        {opt.setup_price > 0 && (
                          <div>
                            <p className="tabular-nums text-[12px] leading-[16px] text-[#5B6478]">
                              Implantação / Setup
                            </p>
                            {opt.pix_discount_pct > 0 ? (
                              <div className="mt-0.5 space-y-0.5">
                                <p className="tabular-nums text-lg font-bold text-[#141824]">
                                  {formatCurrency(pixSetup)}{" "}
                                  <span className="text-[12px] leading-[16px] font-medium text-[#5B6478]">
                                    à vista (Pix {opt.pix_discount_pct}% OFF)
                                  </span>
                                </p>
                                <p className="tabular-nums text-[12px] leading-[16px] text-[#5B6478]">
                                  Parcelado: {formatCurrency(opt.setup_price)}
                                </p>
                              </div>
                            ) : (
                              <p className="mt-0.5 tabular-nums text-lg font-bold text-[#141824]">
                                {formatCurrency(opt.setup_price)}
                              </p>
                            )}
                          </div>
                        )}

                        {opt.monthly_price > 0 && (
                          <div className="pt-1">
                            <p className="tabular-nums text-[12px] leading-[16px] text-[#5B6478]">
                              Recorrência Mensal
                            </p>
                            <p className="mt-0.5 tabular-nums text-base font-bold text-[#141824]">
                              {formatCurrency(opt.monthly_price)}
                              <span className="text-xs font-normal text-[#5B6478]">
                                /mês
                              </span>
                            </p>
                            {opt.fidelity_6m && (
                              <p className="mt-1 text-[12px] leading-[16px] text-[#5B6478]">
                                Condição promocional de setup vinculada à
                                fidelidade mínima de 6 meses.
                              </p>
                            )}
                          </div>
                        )}

                        <p className="pt-2 tabular-nums text-[12px] leading-[16px] text-[#5B6478]">
                          Prazo de entrega:{" "}
                          <strong className="text-[#141824]">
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
            <section className="rounded-xl bg-[#F6F7F9] border border-[#E2E6EF] p-4 space-y-2 text-xs text-[#5B6478]">
              <h3 className="font-display text-xs font-bold text-[#141824]">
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
            <footer className="border-t border-[#E2E6EF] pt-4 flex flex-wrap items-center justify-between gap-2 tabular-nums text-[12px] leading-[16px] text-[#5B6478]">
              <span>MaschTech Digital Solutions • maschtech.com.br</span>
              <span>Desenvolvimento Web, Sistemas &amp; Presença Digital</span>
            </footer>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
