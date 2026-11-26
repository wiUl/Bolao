"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { AuthCard } from "@/app/components/AuthCard";
import { useAuth } from "@/app/auth/AuthContext";

export default function LoginPage() {
  const router = useRouter();
  const { login } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    setLoading(true);

    try {
      await login({ username: email.trim(), password });
      router.replace("/app");
    } catch (err) {
      setMsg("Falha no login. Verifique usuário e senha.");
      setLoading(false);
    }
  }

  return (
    <AuthCard
      title="Acesse sua conta"
      subtitle="Informe seus dados para entrar nas suas ligas"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {msg && (
          <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-300 text-xs text-center font-medium">
            {msg}
          </div>
        )}

        <div className="space-y-1.5">
          <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider">
            Email ou usuário
          </label>
          <input
            type="text"
            required
            autoCapitalize="none"
            autoCorrect="off"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Digite seu email ou nome de usuário"
            className="w-full px-4 py-2.5 rounded-xl bg-slate-950/80 border border-white/10 text-white placeholder-slate-500 text-sm focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-all"
          />
        </div>

        <div className="space-y-1.5">
          <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider">
            Senha
          </label>
          <input
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Digite sua senha de acesso"
            className="w-full px-4 py-2.5 rounded-xl bg-slate-950/80 border border-white/10 text-white placeholder-slate-500 text-sm focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-all"
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-400 hover:to-emerald-500 text-slate-950 font-bold text-sm shadow-lg shadow-emerald-500/20 transition-all hover:scale-[1.01] active:scale-[0.99] disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer mt-2"
        >
          {loading ? "Entrando..." : "Entrar no Bolão"}
        </button>
      </form>

      <div className="mt-6 pt-5 border-t border-white/5 text-center space-y-2">
        <p className="text-xs text-slate-400">
          Ainda não tem conta?{" "}
          <Link
            href="/register"
            className="font-bold text-emerald-400 hover:text-emerald-300 transition-colors"
          >
            Cadastrar-se
          </Link>
        </p>

        <div>
          <Link
            href="/"
            className="text-[11px] text-slate-500 hover:text-slate-300 transition-colors"
          >
            ← Voltar para o início
          </Link>
        </div>
      </div>
    </AuthCard>
  );
}
