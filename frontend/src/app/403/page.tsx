import Link from "next/link";
import { AuthCard } from "@/app/components/AuthCard";

export default function ForbiddenPage() {
  return (
    <AuthCard
      title="Acesso Restrito"
      subtitle="Área reservada a administradores ou participantes autorizados"
      badge="Código 403"
    >
      <div className="space-y-5 text-center">
        <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-amber-300 text-xs sm:text-sm leading-relaxed">
          Você não possui os privilégios necessários para visualizar ou executar ações nesta seção do FutBolão.
        </div>

        <div className="space-y-2.5 pt-2">
          <Link
            href="/app"
            className="block w-full py-3 px-4 rounded-xl bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-400 hover:to-emerald-500 text-slate-950 font-bold text-sm shadow-lg shadow-emerald-500/20 transition-all hover:scale-[1.01] active:scale-[0.99] text-center"
          >
            Voltar ao Dashboard
          </Link>

          <Link
            href="/login"
            className="block w-full py-3 px-4 rounded-xl bg-slate-950/80 hover:bg-slate-800 text-slate-200 border border-white/10 hover:border-emerald-500/30 font-semibold text-sm transition-all text-center"
          >
            Acessar com Outra Conta
          </Link>
        </div>

        <div className="pt-2">
          <Link
            href="/"
            className="text-[11px] text-slate-500 hover:text-slate-300 transition-colors"
          >
            ← Voltar para a página inicial
          </Link>
        </div>
      </div>
    </AuthCard>
  );
}
