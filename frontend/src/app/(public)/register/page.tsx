"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { AuthCard } from "@/app/components/AuthCard";
import { registerUser } from "@/app/api/users";

export default function RegisterPage() {
  const router = useRouter();

  const [nome, setNome] = useState("");
  const [login, setLogin] = useState("");
  const [senha, setSenha] = useState("");

  const [msg, setMsg] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleRegister(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    setLoading(true);
    setSuccess(false);

    try {
      await registerUser({
        nome: nome.trim(),
        email_login: login.trim(),
        senha,
      });

      setSuccess(true);
      setMsg("Cadastro realizado com sucesso! Sua conta está pronta para palpitar.");
      setLoading(false);
      setNome("");
      setLogin("");
      setSenha("");
    } catch (err) {
      console.error("REGISTER ERROR:", err);
      setSuccess(false);
      setMsg("Erro ao cadastrar usuário. Verifique os dados e tente novamente.");
      setLoading(false);
    }
  }

  return (
    <AuthCard
      title="Crie sua conta"
      subtitle="Cadastre-se gratuitamente e dispute bolões com sua galera"
    >
      {success ? (
        <div className="space-y-4 text-center py-2">
          <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-sm font-medium">
            {msg}
          </div>

          <button
            type="button"
            onClick={() => router.push("/login")}
            className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-400 hover:to-emerald-500 text-slate-950 font-bold text-sm shadow-lg shadow-emerald-500/20 transition-all hover:scale-[1.01] active:scale-[0.99] cursor-pointer"
          >
            Ir para o Login
          </button>

          <p className="text-xs text-slate-400 pt-2">
            Já tem conta?{" "}
            <Link
              href="/login"
              className="font-bold text-emerald-400 hover:text-emerald-300 transition-colors"
            >
              Entrar
            </Link>
          </p>
        </div>
      ) : (
        <>
          <form onSubmit={handleRegister} className="space-y-4">
            {msg && (
              <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-300 text-xs text-center font-medium">
                {msg}
              </div>
            )}

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider">
                Nome completo
              </label>
              <input
                type="text"
                required
                value={nome}
                onChange={(e) => setNome(e.target.value)}
                placeholder="Ex: Carlos Silva"
                className="w-full px-4 py-2.5 rounded-xl bg-slate-950/80 border border-white/10 text-white placeholder-slate-500 text-sm focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-all"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider">
                Usuário ou email
              </label>
              <input
                type="text"
                required
                autoCapitalize="none"
                autoCorrect="off"
                value={login}
                onChange={(e) => setLogin(e.target.value)}
                placeholder="seu_usuario ou email@exemplo.com"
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
                value={senha}
                onChange={(e) => setSenha(e.target.value)}
                placeholder="Mínimo de 6 caracteres"
                className="w-full px-4 py-2.5 rounded-xl bg-slate-950/80 border border-white/10 text-white placeholder-slate-500 text-sm focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-all"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-400 hover:to-emerald-500 text-slate-950 font-bold text-sm shadow-lg shadow-emerald-500/20 transition-all hover:scale-[1.01] active:scale-[0.99] disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer mt-2"
            >
              {loading ? "Cadastrando..." : "Criar Conta Gratuita"}
            </button>
          </form>

          <div className="mt-6 pt-5 border-t border-white/5 text-center space-y-2">
            <p className="text-xs text-slate-400">
              Já possui cadastro?{" "}
              <Link
                href="/login"
                className="font-bold text-emerald-400 hover:text-emerald-300 transition-colors"
              >
                Entrar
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
        </>
      )}
    </AuthCard>
  );
}
