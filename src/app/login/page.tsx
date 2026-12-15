"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { AlertCircle, ArrowRight, Eye, EyeOff, Lock, Mail } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { APPLE_EASE } from "@/lib/motion";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const supabase = createClient();
      const { error: authError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (authError) {
        if (authError.message.toLowerCase().includes("invalid login")) {
          setError("E-mail ou senha incorretos.");
        } else if (
          authError.message.toLowerCase().includes("email not confirmed")
        ) {
          setError("E-mail ainda não confirmado no Supabase Auth.");
        } else {
          setError(authError.message);
        }
        setLoading(false);
        return;
      }

      router.push("/");
      router.refresh();
    } catch {
      setError("Não foi possível conectar ao servidor de autenticação.");
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen w-full bg-[var(--bg)] text-[var(--text)] flex items-center justify-center px-4 py-12">
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.24, ease: APPLE_EASE }}
        className="w-full max-w-[400px]"
      >
        <div className="mb-8 flex flex-col items-center text-center">
          <div className="theme-light-only mb-4 h-11 w-[176px] overflow-hidden rounded-lg bg-[var(--surface)] border border-[var(--border)]">
            <img
              src="/brand/logo-light.jpeg"
              alt="MaschTech"
              className="h-full w-full object-cover scale-[1.55]"
            />
          </div>
          <div className="theme-dark-only mb-4 h-12 w-12 overflow-hidden rounded-xl border border-[var(--border)] bg-[#0E1117]">
            <img
              src="/brand/logo-icon.jpeg"
              alt="MaschTech"
              className="h-full w-full object-cover scale-[1.25]"
            />
          </div>

          <h1 className="type-page-title text-[var(--text)]">MaschTech CRM</h1>
          <p className="mt-1 type-secondary text-[var(--text-muted)]">
            Acesso administrativo interno
          </p>
        </div>

        <div className="crm-surface rounded-xl p-6">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label
                htmlFor="email"
                className="block type-label text-[var(--text-muted)]"
              >
                E-mail *
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--text-muted)]" />
                <input
                  id="email"
                  type="email"
                  required
                  autoComplete="email"
                  autoFocus
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="voce@maschtech.com.br"
                  className="crm-input w-full pl-9 pr-3 py-2.5"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="password"
                className="block type-label text-[var(--text-muted)]"
              >
                Senha *
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--text-muted)]" />
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="crm-input w-full pl-9 pr-10 py-2.5"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text)] transition-colors cursor-pointer rounded"
                  aria-label={showPassword ? "Ocultar senha" : "Mostrar senha"}
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            {error && (
              <motion.div
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.16 }}
                role="alert"
                className="flex items-start gap-2 rounded-lg border px-3 py-2.5 type-secondary"
                style={{
                  backgroundColor: "var(--danger-soft)",
                  borderColor: "var(--status-danger-border)",
                  color: "var(--danger-soft-text)",
                }}
              >
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </motion.div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="mt-2 flex w-full items-center justify-center gap-2 rounded-lg bg-[var(--primary)] hover:bg-[var(--primary-hover)] active:scale-[0.99] disabled:opacity-50 disabled:pointer-events-none px-4 py-2.5 text-[14px] font-semibold text-[var(--primary-fg)] transition cursor-pointer"
            >
              {loading ? (
                <>
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent opacity-75" />
                  <span>Entrando...</span>
                </>
              ) : (
                <>
                  <span>Entrar</span>
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </form>
        </div>

        <p className="mt-6 text-center type-label text-[var(--text-muted)]">
          MaschTech · Uso interno
        </p>
      </motion.div>
    </div>
  );
}
