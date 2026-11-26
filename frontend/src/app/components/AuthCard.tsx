import React from "react";
import Link from "next/link";

type AuthCardProps = {
  title?: string;
  subtitle?: string;
  badge?: string;
  showBrand?: boolean;
  children: React.ReactNode;
};

export function AuthCard({
  title,
  subtitle,
  badge,
  showBrand = true,
  children,
}: AuthCardProps) {
  return (
    <main className="min-h-screen bg-slate-950 text-slate-100 flex flex-col justify-center items-center px-4 py-12 relative overflow-hidden selection:bg-emerald-500 selection:text-slate-950">
      {/* Luzes de ambientação de fundo */}
      <div className="absolute top-1/4 -left-20 w-80 h-80 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-1/4 -right-20 w-80 h-80 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />

      <div className="w-full max-w-md bg-slate-900/90 border border-white/10 rounded-3xl p-6 sm:p-8 shadow-2xl backdrop-blur-md relative z-10">
        {showBrand && (
          <div className="flex flex-col items-center text-center mb-6">
            <Link
              href="/"
              className="flex items-center gap-3 mb-4 group transition-transform hover:scale-105"
            >
              <div className="w-12 h-12 rounded-2xl bg-slate-950 border border-emerald-500/30 flex items-center justify-center shadow-lg shadow-emerald-500/10 overflow-hidden">
                <img
                  src="/icons/futbolao-logo-icone-app.png"
                  alt="Escudo FutBolão"
                  className="w-9 h-9 object-contain"
                />
              </div>
              <div className="text-left leading-tight">
                <div className="text-2xl font-black tracking-tight text-white">
                  Fut<span className="text-emerald-400">Bolão</span>
                </div>
                <div className="text-[10px] text-emerald-400/80 font-bold tracking-wider uppercase">
                  Ligas & Palpites
                </div>
              </div>
            </Link>

            {badge && (
              <span className="inline-block px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 mb-2 uppercase tracking-wide">
                {badge}
              </span>
            )}

            {title && (
              <h1 className="text-xl sm:text-2xl font-extrabold text-white tracking-tight">
                {title}
              </h1>
            )}

            {subtitle && (
              <p className="text-sm text-slate-400 mt-1 max-w-xs">
                {subtitle}
              </p>
            )}
          </div>
        )}

        {children}
      </div>
    </main>
  );
}
