"use client";

import Link from "next/link";
import { useEffect, useState, useMemo } from "react";
import { useAuth } from "@/app/auth/AuthContext";
import { isAdmin } from "@/app/auth/isAdmin";
import { listarMinhasLigas } from "@/app/api/ligas";
import { listarJogos, getInfoRodadas } from "@/app/api/jogos";
import { listarMeusPalpitesNaRodada } from "@/app/api/palpites";
import { getRankingGeral } from "@/app/api/ranking";
import { formatDateTimeSP } from "@/app/utils/datetime";
import type { Liga } from "@/app/types/liga";
import type { Jogo } from "@/app/types/jogo";
import type { MeuPalpiteRodadaItem } from "@/app/types/palpite";
import type { RankingGeralItem } from "@/app/types/ranking";

export default function DashboardPage() {
  const { user } = useAuth();

  // Estados principais
  const [ligas, setLigas] = useState<Liga[]>([]);
  const [selectedLigaId, setSelectedLigaId] = useState<number | null>(null);
  const [rodadaAtual, setRodadaAtual] = useState<number>(1);
  const [jogosRodada, setJogosRodada] = useState<Jogo[]>([]);
  const [palpitesRodada, setPalpitesRodada] = useState<MeuPalpiteRodadaItem[]>([]);
  const [rankingLiga, setRankingLiga] = useState<RankingGeralItem[]>([]);

  // Estados de controle e UI
  const [loading, setLoading] = useState(true);
  const [loadingRodada, setLoadingRodada] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [regrasOpen, setRegrasOpen] = useState(false);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  // 1. Carrega as ligas do usuário ao montar
  useEffect(() => {
    let alive = true;
    async function carregarLigas() {
      try {
        setLoading(true);
        setError(null);
        const data = await listarMinhasLigas();
        if (!alive) return;
        setLigas(data);
        const ativas = data.filter(
          (l) => l.temporada_status !== "finalizada" && l.temporada_status !== "encerrada"
        );
        if (ativas.length > 0) {
          setSelectedLigaId(ativas[0].id);
        } else if (data.length > 0) {
          setSelectedLigaId(data[0].id);
        }
      } catch (err: any) {
        console.error("Erro ao carregar ligas:", err);
        if (alive) {
          setError(
            err?.response?.data?.detail ||
            "Não foi possível carregar suas ligas. Verifique sua conexão."
          );
        }
      } finally {
        if (alive) setLoading(false);
      }
    }
    carregarLigas();
    return () => { alive = false; };
  }, []);

  // Ligas ativas (desconsidera ligas de temporadas finalizadas ou encerradas)
  const ligasAtivas = useMemo(() => {
    return ligas.filter(
      (l) => l.temporada_status !== "finalizada" && l.temporada_status !== "encerrada"
    );
  }, [ligas]);

  // Liga selecionada: prioriza sempre as ligas ativas
  const selectedLiga = useMemo(() => {
    if (selectedLigaId) {
      const encontradaAtiva = ligasAtivas.find((l) => l.id === selectedLigaId);
      if (encontradaAtiva) return encontradaAtiva;
      const encontradaGeral = ligas.find((l) => l.id === selectedLigaId);
      if (encontradaGeral) return encontradaGeral;
    }
    return ligasAtivas[0] || ligas[0] || null;
  }, [ligas, ligasAtivas, selectedLigaId]);

  // 2. Carrega rodada atual, jogos e palpites da liga selecionada
  useEffect(() => {
    if (!selectedLiga) return;

    let alive = true;
    async function carregarDadosLiga() {
      try {
        setLoadingRodada(true);

        const [infoRodadas, rankingData] = await Promise.all([
          selectedLiga.temporada_id ? getInfoRodadas(selectedLiga.temporada_id).catch(() => null) : null,
          getRankingGeral(selectedLiga.id).catch(() => []),
        ]);

        if (!alive) return;

        setRankingLiga(rankingData || []);

        const targetRodada = infoRodadas?.rodada_atual || infoRodadas?.default_rodada || 1;
        setRodadaAtual(targetRodada);

        const [jogosData, palpitesData] = await Promise.all([
          selectedLiga.temporada_id
            ? listarJogos({ temporada_id: selectedLiga.temporada_id, rodada: targetRodada }).catch(() => [])
            : [],
          listarMeusPalpitesNaRodada(selectedLiga.id, targetRodada).catch(() => []),
        ]);

        if (!alive) return;
        setJogosRodada(jogosData || []);
        setPalpitesRodada(palpitesData || []);
      } catch (err) {
        console.error("Erro ao carregar dados da rodada:", err);
      } finally {
        if (alive) setLoadingRodada(false);
      }
    }

    carregarDadosLiga();
    return () => { alive = false; };
  }, [selectedLiga]);

  const palpitesMap = useMemo(() => {
    const map = new Map<number, MeuPalpiteRodadaItem>();
    for (const p of palpitesRodada) {
      map.set(p.jogo_id, p);
    }
    return map;
  }, [palpitesRodada]);

  const estatisticasUsuario = useMemo(() => {
    if (!rankingLiga.length || !user?.nome) return null;
    const idx = rankingLiga.findIndex(
      (item) => item.nome?.toLowerCase() === user.nome?.toLowerCase()
    );
    if (idx === -1) return null;
    return {
      posicao: idx + 1,
      totalParticipantes: rankingLiga.length,
      dados: rankingLiga[idx],
    };
  }, [rankingLiga, user?.nome]);

  const partidasSemPalpite = useMemo(() => {
    const now = new Date();
    return jogosRodada.filter((jogo) => {
      const palpite = palpitesMap.get(jogo.id);
      const semPalpite = !palpite || palpite.palpite_casa === null || palpite.palpite_fora === null;
      const naoComecou = !jogo.data_hora || new Date(jogo.data_hora) > now;
      const naoFinalizado = jogo.status !== "finalizado";
      return semPalpite && naoComecou && naoFinalizado;
    });
  }, [jogosRodada, palpitesMap]);

  function copiarCodigo(codigo: string) {
    if (navigator?.clipboard) {
      navigator.clipboard.writeText(codigo);
      setCopiedCode(codigo);
      setTimeout(() => setCopiedCode(null), 2500);
    }
  }

  function getEscudoSrc(time: { escudo_url?: string | null; sigla?: string | null }) {
    if (time?.escudo_url) return time.escudo_url;
    if (time?.sigla) return `/escudos/${time.sigla.toUpperCase()}.png`;
    return "/icons/futbolao-logo-icone-app.png";
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 pb-16">
      {/* Banner Superior Hero */}
      <section className="relative overflow-hidden border-b border-white/5 bg-gradient-to-b from-slate-900 via-slate-900/80 to-slate-950 pt-8 pb-10 px-4 sm:px-6 lg:px-8">
        <div className="absolute top-0 right-1/4 w-96 h-96 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-10 left-10 w-72 h-72 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="max-w-7xl mx-auto relative z-10">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-semibold tracking-wide uppercase">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                Temporada Ativa
              </div>
              <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight text-white">
                Fala, {user?.nome?.split(" ")[0] || "Palpitador"}!
              </h1>
              <p className="text-sm sm:text-base text-slate-400 max-w-xl">
                Dispute o topo das suas ligas, envie seus palpites antes do apito inicial e crava o placar.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <Link
                href="/app/ligas"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-200 border border-white/10 text-sm font-semibold transition-all hover:border-emerald-500/40 shadow-sm"
              >
                Minhas Ligas ({ligas.length})
              </Link>
              <Link
                href="/app/ligas"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-400 hover:to-emerald-500 text-slate-950 text-sm font-bold shadow-lg shadow-emerald-500/20 transition-all hover:scale-[1.02] active:scale-[0.98]"
              >
                Criar ou Entrar
              </Link>
            </div>
          </div>

          {/* Métricas Rápidas (KPIs) */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mt-8">
            <div className="bg-slate-900/80 border border-white/5 rounded-2xl p-4 sm:p-5 relative overflow-hidden">
              <div className="text-xs font-medium text-slate-400 uppercase tracking-wider">
                Ligas Ativas
              </div>
              <div className="text-2xl sm:text-3xl font-extrabold text-white mt-1">
                {loading ? "-" : ligasAtivas.length}
              </div>
              <div className="text-xs text-slate-500 mt-1 truncate">
                {ligasAtivas.length > 0 ? `${ligasAtivas.length} em andamento` : "Nenhuma liga ativa"}
              </div>
            </div>

            <div className="bg-slate-900/80 border border-white/5 rounded-2xl p-4 sm:p-5 relative overflow-hidden">
              <div className="text-xs font-medium text-slate-400 uppercase tracking-wider">
                Sua Posição
              </div>
              <div className="text-2xl sm:text-3xl font-extrabold text-amber-400 mt-1 flex items-baseline gap-1">
                {loading || !estatisticasUsuario ? "-" : `#${estatisticasUsuario.posicao}`}
                {estatisticasUsuario && (
                  <span className="text-xs text-slate-400 font-normal">
                    de {estatisticasUsuario.totalParticipantes}
                  </span>
                )}
              </div>
              <div className="text-xs text-slate-500 mt-1 truncate">
                {selectedLiga ? selectedLiga.nome : "Selecione uma liga"}
              </div>
            </div>

            <div className="bg-slate-900/80 border border-white/5 rounded-2xl p-4 sm:p-5 relative overflow-hidden">
              <div className="text-xs font-medium text-slate-400 uppercase tracking-wider">
                Pontos na Liga
              </div>
              <div className="text-2xl sm:text-3xl font-extrabold text-emerald-400 mt-1">
                {loading || !estatisticasUsuario ? "0" : estatisticasUsuario.dados.pontos}
              </div>
              <div className="text-xs text-slate-500 mt-1 truncate">
                {estatisticasUsuario?.dados.acertos_placar ? `${estatisticasUsuario.dados.acertos_placar} placares em cheio` : "Pontuação geral acumulada"}
              </div>
            </div>

            <div className={`border rounded-2xl p-4 sm:p-5 relative overflow-hidden transition-all ${
              partidasSemPalpite.length > 0
                ? "bg-amber-950/20 border-amber-500/30"
                : "bg-slate-900/80 border-white/5"
            }`}>
              <div className="text-xs font-medium text-slate-400 uppercase tracking-wider">
                Palpites Pendentes
              </div>
              <div className={`text-2xl sm:text-3xl font-extrabold mt-1 ${
                partidasSemPalpite.length > 0 ? "text-amber-400 animate-pulse" : "text-emerald-400"
              }`}>
                {loading || loadingRodada ? "-" : partidasSemPalpite.length}
              </div>
              <div className="text-xs text-slate-400 mt-1 truncate">
                {partidasSemPalpite.length > 0 ? `Rodada ${rodadaAtual} precisa de atenção` : "Tudo palpitado nesta rodada"}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Conteúdo Principal */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-8 space-y-10">
        {!loading && ligas.length === 0 && (
          <section className="bg-gradient-to-br from-slate-900 via-slate-900/90 to-slate-950 border border-emerald-500/20 rounded-3xl p-8 sm:p-12 text-center max-w-2xl mx-auto shadow-2xl shadow-emerald-500/5">
            <div className="w-20 h-20 mx-auto rounded-2xl bg-slate-800/80 border border-emerald-500/40 p-3 shadow-inner flex items-center justify-center mb-6">
              <img src="/icons/futbolao-logo-icone-app.png" alt="FutBolão" className="w-14 h-14 object-contain" />
            </div>
            <h2 className="text-2xl font-bold text-white tracking-tight">
              Você ainda não está em nenhuma liga
            </h2>
            <p className="text-slate-400 text-sm sm:text-base mt-2 max-w-md mx-auto">
              O FutBolão ganha vida quando você disputa com amigos. Crie sua própria liga privada ou entre em uma com o código de convite.
            </p>
            <div className="flex flex-wrap justify-center gap-4 mt-8">
              <Link
                href="/app/ligas"
                className="px-6 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm transition-all shadow-lg shadow-emerald-500/20"
              >
                Entrar com Código de Convite
              </Link>
              <Link
                href="/app/ligas"
                className="px-6 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-semibold text-sm border border-white/10 transition-all"
              >
                Criar Nova Liga
              </Link>
            </div>
          </section>
        )}

        {ligas.length > 0 && (
          <>
            {/* Seletor de Liga Ativa: filtra e exibe APENAS ligas ativas */}
            {ligasAtivas.length > 0 ? (
              <div className="flex items-center gap-3 overflow-x-auto pb-2 scrollbar-none">
                <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider shrink-0">
                  Liga Ativa:
                </span>
                {ligasAtivas.map((liga) => {
                  const isSelected = liga.id === selectedLiga?.id;
                  return (
                    <button
                      key={liga.id}
                      onClick={() => setSelectedLigaId(liga.id)}
                      className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all shrink-0 ${
                        isSelected
                          ? "bg-emerald-500 text-slate-950 shadow-md shadow-emerald-500/20"
                          : "bg-slate-900 text-slate-300 border border-white/5 hover:border-white/20 hover:text-white"
                      }`}
                    >
                      {liga.nome}
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="p-4 rounded-xl bg-slate-900/60 border border-white/5 text-slate-400 text-xs">
                Todas as suas ligas anteriores estão encerradas.
              </div>
            )}

            {/* Partidas da Rodada */}
            <section className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-white/5 pb-3">
                <div>
                  <h2 className="text-lg sm:text-xl font-bold text-white flex items-center gap-2">
                    Jogos da Rodada {rodadaAtual}
                    {selectedLiga && (
                      <span className="text-xs font-normal text-slate-400">
                        ({selectedLiga.nome})
                      </span>
                    )}
                  </h2>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Palpites são congelados automaticamente assim que cada jogo começa.
                  </p>
                </div>

                {selectedLiga && (
                  <Link
                    href={`/app/ligas/${selectedLiga.id}/palpites?rodada=${rodadaAtual}`}
                    className="text-xs font-semibold text-emerald-400 hover:text-emerald-300 flex items-center gap-1 self-start sm:self-auto transition-colors"
                  >
                    Abrir tela completa de palpites &rarr;
                  </Link>
                )}
              </div>

              {partidasSemPalpite.length > 0 && (
                <div className="bg-amber-500/10 border border-amber-500/20 rounded-2xl p-4 flex items-center justify-between gap-4">
                  <div>
                    <div className="text-sm font-bold text-amber-300">
                      Você tem {partidasSemPalpite.length} {partidasSemPalpite.length === 1 ? "jogo" : "jogos"} sem palpite nesta rodada!
                    </div>
                    <div className="text-xs text-amber-300/70">
                      Envie seus palpites antes do início das partidas para não zerar na rodada.
                    </div>
                  </div>
                  {selectedLiga && (
                    <Link
                      href={`/app/ligas/${selectedLiga.id}/palpites?rodada=${rodadaAtual}`}
                      className="px-3.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs shrink-0 transition-all"
                    >
                      Palpitar Agora
                    </Link>
                  )}
                </div>
              )}

              {loadingRodada ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {[1, 2, 3, 4].map((i) => (
                    <div key={i} className="bg-slate-900/60 border border-white/5 rounded-2xl p-5 h-36 animate-pulse" />
                  ))}
                </div>
              ) : jogosRodada.length === 0 ? (
                <div className="bg-slate-900/40 border border-white/5 rounded-2xl p-8 text-center text-slate-400 text-sm">
                  Nenhum jogo cadastrado para a Rodada {rodadaAtual} ainda.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {jogosRodada.map((jogo) => {
                    const palpite = palpitesMap.get(jogo.id);
                    const temPalpite = palpite && palpite.palpite_casa !== null && palpite.palpite_fora !== null;
                    const finalizado = jogo.status === "finalizado";
                    const now = new Date();
                    const bloqueado = jogo.data_hora ? new Date(jogo.data_hora) <= now : false;

                    return (
                      <div
                        key={jogo.id}
                        className={`bg-slate-900/70 border rounded-2xl p-4 sm:p-5 transition-all relative overflow-hidden ${
                          !temPalpite && !bloqueado && !finalizado
                            ? "border-amber-500/30 hover:border-amber-500/60 shadow-sm shadow-amber-500/5"
                            : "border-white/5 hover:border-white/10"
                        }`}
                      >
                        <div className="flex items-center justify-between text-xs text-slate-400 mb-3">
                          <span className="font-medium">
                            {formatDateTimeSP(jogo.data_hora)}
                          </span>
                          <div>
                            {finalizado ? (
                              <span className="px-2 py-0.5 rounded-md bg-slate-800 text-slate-300 font-medium text-[11px]">
                                Finalizado
                              </span>
                            ) : bloqueado ? (
                              <span className="px-2 py-0.5 rounded-md bg-rose-500/20 text-rose-300 font-medium text-[11px]">
                                Em andamento / Bloqueado
                              </span>
                            ) : (
                              <span className="px-2 py-0.5 rounded-md bg-emerald-500/20 text-emerald-400 font-medium text-[11px]">
                                Aberto para palpite
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center justify-between gap-2 my-2">
                          <div className="flex items-center gap-3 flex-1 min-w-0">
                            <div className="w-9 h-9 rounded-full bg-slate-800/80 p-1 flex items-center justify-center shrink-0 border border-white/5">
                              <img
                                src={getEscudoSrc(jogo.time_casa)}
                                alt={jogo.time_casa?.nome || "Time Casa"}
                                className="w-7 h-7 object-contain"
                                onError={(e) => {
                                  (e.currentTarget as HTMLImageElement).src = "/icons/futbolao-logo-icone-app.png";
                                }}
                              />
                            </div>
                            <span className="font-bold text-sm sm:text-base text-white truncate">
                              {jogo.time_casa?.nome || "Casa"}
                            </span>
                          </div>

                          <div className="px-3 py-1 bg-slate-950/80 rounded-xl border border-white/5 text-center shrink-0 min-w-[64px]">
                            <span className="text-base sm:text-lg font-extrabold text-white tracking-wider">
                              {jogo.gols_casa !== null ? jogo.gols_casa : "-"}{" "}
                              <span className="text-slate-500 font-light text-xs">x</span>{" "}
                              {jogo.gols_fora !== null ? jogo.gols_fora : "-"}
                            </span>
                          </div>

                          <div className="flex items-center justify-end gap-3 flex-1 min-w-0 text-right">
                            <span className="font-bold text-sm sm:text-base text-white truncate">
                              {jogo.time_fora?.nome || "Fora"}
                            </span>
                            <div className="w-9 h-9 rounded-full bg-slate-800/80 p-1 flex items-center justify-center shrink-0 border border-white/5">
                              <img
                                src={getEscudoSrc(jogo.time_fora)}
                                alt={jogo.time_fora?.nome || "Time Fora"}
                                className="w-7 h-7 object-contain"
                                onError={(e) => {
                                  (e.currentTarget as HTMLImageElement).src = "/icons/futbolao-logo-icone-app.png";
                                }}
                              />
                            </div>
                          </div>
                        </div>

                        <div className="mt-4 pt-3 border-t border-white/5 flex items-center justify-between text-xs">
                          {temPalpite ? (
                            <div className="flex items-center gap-2">
                              <span className="text-slate-400">Seu palpite:</span>
                              <span className="font-bold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                                {palpite.palpite_casa} x {palpite.palpite_fora}
                              </span>
                              {finalizado && palpite.pontos !== null && (
                                <span className={`px-2 py-0.5 rounded-full font-bold ${
                                  palpite.pontos === 5 ? "bg-emerald-500 text-slate-950" :
                                  palpite.pontos === 4 ? "bg-amber-400 text-slate-950" :
                                  palpite.pontos === 3 ? "bg-blue-500 text-white" :
                                  "bg-slate-800 text-slate-400"
                                }`}>
                                  +{palpite.pontos} pts
                                </span>
                              )}
                            </div>
                          ) : (
                            <div className="text-amber-400 font-medium">
                              Nenhum palpite enviado
                            </div>
                          )}

                          {selectedLiga && !bloqueado && !finalizado && (
                            <Link
                              href={`/app/ligas/${selectedLiga.id}/palpites?rodada=${rodadaAtual}`}
                              className={`px-3 py-1 rounded-lg font-bold transition-all text-xs ${
                                temPalpite
                                  ? "text-slate-300 hover:text-white bg-slate-800 hover:bg-slate-700"
                                  : "text-slate-950 bg-emerald-400 hover:bg-emerald-300 shadow-sm shadow-emerald-400/20"
                              }`}
                            >
                              {temPalpite ? "Alterar" : "Palpitar"}
                            </Link>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            {/* Suas Ligas */}
            <section className="space-y-4">
              <div className="flex items-center justify-between border-b border-white/5 pb-3">
                <div>
                  <h2 className="text-lg sm:text-xl font-bold text-white">
                    Suas Ligas
                  </h2>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Acesse a classificação geral, ranking por rodada e convide novos amigos.
                  </p>
                </div>

                <Link
                  href="/app/ligas"
                  className="text-xs font-semibold text-emerald-400 hover:text-emerald-300 transition-colors"
                >
                  Gerenciar ligas &rarr;
                </Link>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {ligas.map((liga) => {
                  const isEncerrada = liga.temporada_status === "finalizada" || liga.temporada_status === "encerrada";
                  return (
                    <div
                      key={liga.id}
                      className="bg-slate-900/80 border border-white/5 hover:border-emerald-500/30 rounded-2xl p-5 flex flex-col justify-between transition-all group shadow-sm"
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <h3 className="font-bold text-base text-white group-hover:text-emerald-400 transition-colors">
                              {liga.nome}
                            </h3>
                            <span className="text-xs text-slate-400">
                              {liga.competicao_nome || "Brasileirão Série A"}{" "}
                              {liga.temporada_ano ? `· ${liga.temporada_ano}` : ""}
                            </span>
                          </div>
                          <span className={`px-2 py-0.5 rounded-full text-[11px] font-medium shrink-0 ${
                            isEncerrada
                              ? "bg-slate-800 text-slate-400"
                              : "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
                          }`}>
                            {isEncerrada ? "Encerrada" : "Ativa"}
                          </span>
                        </div>

                        <div className="mt-4 p-2.5 bg-slate-950/60 rounded-xl border border-white/5 flex items-center justify-between gap-2">
                          <div className="text-xs text-slate-400 truncate">
                            Código: <span className="font-mono font-bold text-slate-200">{liga.codigo_convite}</span>
                          </div>
                          <button
                            type="button"
                            onClick={() => copiarCodigo(liga.codigo_convite)}
                            className="text-[11px] font-semibold text-emerald-400 hover:text-emerald-300 shrink-0"
                          >
                            {copiedCode === liga.codigo_convite ? "Copiado!" : "Copiar"}
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-2 mt-5 pt-4 border-t border-white/5">
                        <Link
                          href={`/app/ligas/${liga.id}/ranking`}
                          className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold text-center transition-colors"
                        >
                          Ranking
                        </Link>
                        <Link
                          href={`/app/ligas/${liga.id}/palpites`}
                          className="px-3 py-2 rounded-xl bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 text-emerald-400 text-xs font-bold text-center transition-colors"
                        >
                          Palpites
                        </Link>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          </>
        )}

        {/* Regras de Pontuação */}
        <section className="bg-slate-900/60 border border-white/5 rounded-2xl overflow-hidden transition-all">
          <button
            type="button"
            onClick={() => setRegrasOpen(!regrasOpen)}
            className="w-full px-5 py-4 flex items-center justify-between text-left hover:bg-white/5 transition-colors"
          >
            <div>
              <h3 className="text-sm font-bold text-white">
                Critérios de Pontuação e Regras Oficiais
              </h3>
              <p className="text-xs text-slate-400">
                Como os pontos são calculados após o apito final
              </p>
            </div>
            <span className="text-xs font-bold text-emerald-400">
              {regrasOpen ? "Recolher" : "Visualizar"}
            </span>
          </button>

          {regrasOpen && (
            <div className="p-5 border-t border-white/5 space-y-4 text-xs sm:text-sm text-slate-300">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20">
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-bold text-emerald-400">Placar Exato</span>
                    <span className="px-2 py-0.5 rounded-full bg-emerald-500 text-slate-950 font-extrabold text-xs">5 pts</span>
                  </div>
                  <p className="text-[11px] text-slate-400">Ex: Palpite 2x1 · Jogo 2x1</p>
                </div>

                <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/20">
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-bold text-amber-400">Saldo de Gols</span>
                    <span className="px-2 py-0.5 rounded-full bg-amber-400 text-slate-950 font-extrabold text-xs">4 pts</span>
                  </div>
                  <p className="text-[11px] text-slate-400">Ex: Palpite 3x1 · Jogo 2x0 (+2 gols)</p>
                </div>

                <div className="p-3.5 rounded-xl bg-blue-500/10 border border-blue-500/20">
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-bold text-blue-400">Vencedor ou Empate</span>
                    <span className="px-2 py-0.5 rounded-full bg-blue-500 text-white font-extrabold text-xs">3 pts</span>
                  </div>
                  <p className="text-[11px] text-slate-400">Ex: Palpite 2x0 · Jogo 1x0</p>
                </div>

                <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/20">
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-bold text-rose-400">Errou o Resultado</span>
                    <span className="px-2 py-0.5 rounded-full bg-rose-500/30 text-rose-300 font-extrabold text-xs">0 pts</span>
                  </div>
                  <p className="text-[11px] text-slate-400">Ex: Palpite 2x0 · Jogo 0x1</p>
                </div>
              </div>

              <ul className="list-disc list-inside space-y-1 text-slate-400 text-xs pt-2">
                <li>Palpites são congelados automaticamente no horário marcado do início do jogo.</li>
                <li>Você pode editar seu palpite livremente quantas vezes quiser antes do jogo começar.</li>
                <li>O ranking geral acumula todos os pontos ganhos durante a temporada vigente.</li>
              </ul>
            </div>
          )}
        </section>

        {/* Painel de Acesso Rápido Admin */}
        {isAdmin(user) && (
          <section className="bg-slate-900/40 border border-amber-500/20 rounded-2xl p-5 space-y-3">
            <div className="text-amber-400 font-bold text-sm">
              Atalhos Administrativos
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 text-xs">
              {[
                { href: "/admin/jogos", label: "Jogos & Resultados" },
                { href: "/admin/times", label: "Times & Escudos" },
                { href: "/admin/temporadas", label: "Temporadas" },
                { href: "/admin/competicoes", label: "Competições" },
                { href: "/admin/usuarios", label: "Usuários" },
              ].map((adm) => (
                <Link
                  key={adm.href}
                  href={adm.href}
                  className="px-3 py-2 rounded-xl bg-slate-900 border border-white/5 hover:border-amber-500/40 text-slate-300 hover:text-white transition-all text-center font-medium"
                >
                  {adm.label}
                </Link>
              ))}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
