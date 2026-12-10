"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { AlertCircle, ArrowRight, Eye, EyeOff, Lock, Mail } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useTheme } from "@/components/ThemeProvider";
import { APPLE_EASE } from "@/lib/motion";

export default function LoginPage() {
  const router = useRouter();
  const { theme } = useTheme();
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
    <div className="min-h-screen w-full bg-[var(--bg-app)] text-[var(--text-primary)] flex items-center justify-center px-4 py-12">
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.24, ease: APPLE_EASE }}
        className="w-full max-w-[380px]"
      >
        {/* Official Brand Header */}
        <div className="mb-7 flex flex-col items-center text-center">
          {theme === "light" ? (
            <div className="mb-4 h-11 w-[176px] overflow-hidden rounded-lg bg-white border border-[var(--border-hairline)]">
              <img
                src="/brand/logo-light.jpeg"
                alt="MaschTech"
                className="h-full w-full object-cover scale-[1.55]"
              />
            </div>
          ) : (
            <div className="mb-4 h-12 w-12 overflow-hidden rounded-xl border border-[var(--border-hairline)] bg-[#090D16]">
              <img
                src="/brand/logo-icon.jpeg"
                alt="MaschTech"
                className="h-full w-full object-cover scale-[1.25]"
              />
            </div>
          )}

          <h1 className="font-display text-xl font-bold tracking-[-0.03em] text-[var(--text-primary)]">
            MaschTech CRM
          </h1>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            Acesso administrativo interno
          </p>
        </div>

        {/* Sober Architectural Card */}
        <div className="rounded-xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-6">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label
                htmlFor="email"
                className="block text-xs font-medium text-[var(--text-secondary)]"
              >
                E-mail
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
                  className="w-full rounded-lg bg-[var(--bg-input)] border border-[var(--border-hairline)] pl-9 pr-3 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--border-strong)] transition-colors"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="password"
                className="block text-xs font-medium text-[var(--text-secondary)]"
              >
                Senha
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
                  className="w-full rounded-lg bg-[var(--bg-input)] border border-[var(--border-hairline)] pl-9 pr-9 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--border-strong)] transition-colors"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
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
                className="flex items-start gap-2 rounded-lg border px-3 py-2 text-xs"
                style={{
                  backgroundColor: "var(--status-danger-bg)",
                  borderColor: "var(--status-danger-border)",
                  color: "var(--status-danger-text)",
                }}
              >
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </motion.div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="mt-1 flex w-full items-center justify-center gap-2 rounded-lg bg-[var(--accent-bg)] hover:bg-[var(--accent-hover)] active:scale-[0.99] disabled:opacity-50 disabled:pointer-events-none px-4 py-2.5 font-display text-sm font-semibold text-[var(--accent-fg)] transition cursor-pointer"
            >
              {loading ? (
                <>
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent opacity-70" />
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

        <p className="mt-5 text-center font-mono text-[11px] text-[var(--text-muted)]">
          MaschTech • Uso interno
        </p>
      </motion.div>
    </div>
  );
}
