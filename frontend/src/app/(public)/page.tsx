import Link from "next/link";

export default function HomePage() {
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col justify-between selection:bg-emerald-500 selection:text-slate-950 relative overflow-hidden">
      {/* Luzes de ambientação */}
      <div className="absolute top-0 right-1/4 w-96 h-96 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-10 left-10 w-80 h-80 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />

      {/* Topbar simples */}
      <header className="border-b border-white/5 bg-slate-950/80 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3.5 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-3 group">
            <div className="w-10 h-10 rounded-xl bg-slate-900 border border-emerald-500/30 flex items-center justify-center shadow-md shadow-emerald-500/10 overflow-hidden group-hover:border-emerald-500/60 transition-colors">
              <img
                src="/icons/futbolao-logo-icone-app.png"
                alt="Escudo FutBolão"
                className="w-7 h-7 object-contain"
              />
            </div>
            <div className="flex flex-col leading-tight">
              <span className="text-xl font-black tracking-tight text-white">
                Fut<span className="text-emerald-400">Bolão</span>
              </span>
              <span className="text-[10px] text-emerald-400/80 uppercase font-semibold tracking-wider">
                Ligas & Palpites
              </span>
            </div>
          </Link>

          <div className="flex items-center gap-3">
            <Link
              href="/login"
              className="px-4 py-2 text-sm font-semibold text-slate-300 hover:text-white transition-colors"
            >
              Entrar
            </Link>
            <Link
              href="/register"
              className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm shadow-md shadow-emerald-500/20 transition-all hover:scale-105 active:scale-95"
            >
              Cadastrar
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Central */}
      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-16 sm:py-24 flex-1 flex flex-col justify-center items-center text-center relative z-10">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-semibold tracking-wide uppercase mb-6">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          Temporada 2026
        </div>

        <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black tracking-tight text-white max-w-3xl leading-tight sm:leading-tight">
          O Bolão Oficial da{" "}
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 to-teal-300">
            Sua Galera
          </span>
        </h1>

        <p className="text-base sm:text-lg text-slate-400 mt-6 max-w-2xl leading-relaxed">
          Crie ligas privadas, envie seus palpites antes do apito inicial, dispute a liderança com seus amigos e acompanhe a pontuação rodada a rodada.
        </p>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 mt-8 w-full max-w-md">
          <Link
            href="/login"
            className="w-full sm:w-auto px-8 py-3.5 rounded-xl bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-400 hover:to-emerald-500 text-slate-950 font-bold text-base shadow-xl shadow-emerald-500/25 transition-all hover:scale-[1.02] active:scale-[0.98] text-center"
          >
            Acessar Minha Conta
          </Link>
          <Link
            href="/register"
            className="w-full sm:w-auto px-8 py-3.5 rounded-xl bg-slate-900/90 hover:bg-slate-800 text-slate-200 border border-white/10 hover:border-emerald-500/40 font-semibold text-base transition-all text-center"
          >
            Criar Conta Gratuita
          </Link>
        </div>

        {/* 3 Destaques Rápidos */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-16 sm:mt-20 w-full text-left">
          <div className="bg-slate-900/60 border border-white/5 rounded-2xl p-5 hover:border-emerald-500/30 transition-colors">
            <div className="w-8 h-8 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 font-bold text-xs flex items-center justify-center mb-3">
              01
            </div>
            <h3 className="text-base font-bold text-white mb-1">Palpites Rodada a Rodada</h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              Dê seus palpites de placar até o início de cada jogo e trave suas apostas.
            </p>
          </div>

          <div className="bg-slate-900/60 border border-white/5 rounded-2xl p-5 hover:border-emerald-500/30 transition-colors">
            <div className="w-8 h-8 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 font-bold text-xs flex items-center justify-center mb-3">
              02
            </div>
            <h3 className="text-base font-bold text-white mb-1">Ligas Fechadas & Amigos</h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              Convide seu grupo com código exclusivo e dispute posições na tabela.
            </p>
          </div>

          <div className="bg-slate-900/60 border border-white/5 rounded-2xl p-5 hover:border-emerald-500/30 transition-colors">
            <div className="w-8 h-8 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 font-bold text-xs flex items-center justify-center mb-3">
              03
            </div>
            <h3 className="text-base font-bold text-white mb-1">Pontuação Automatizada</h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              Cálculo de pontos imediato após o término das partidas com ranking geral.
            </p>
          </div>
        </div>
      </main>

      {/* Footer simples */}
      <footer className="border-t border-white/5 py-6 text-center text-xs text-slate-500">
        FutBolão © {new Date().getFullYear()} · Plataforma de bolões e palpites
      </footer>
    </div>
  );
}
