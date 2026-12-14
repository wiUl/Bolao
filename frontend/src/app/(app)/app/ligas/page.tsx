"use client";

import Link from "next/link";
import BackButton from "@/app/components/BackButton";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";

import { listarMinhasLigas, criarLiga, entrarNaLiga } from "@/app/api/ligas";
import { listarTemporadas } from "@/app/api/temporadas";

import { listarCompeticoes } from "@/app/api/competicoes";
import type { Competicao } from "@/app/types/competicao";

import type { Liga } from "@/app/types/liga";
import type { Temporada } from "@/app/types/temporada";

export default function LigasPage() {
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  const [ligas, setLigas] = useState<Liga[]>([]);
  const [temporadas, setTemporadas] = useState<Temporada[]>([]);
  const temporadasOrdenadas = useMemo(() => {
    return [...temporadas].sort((a, b) => b.ano - a.ano);
  }, [temporadas]);

  // filtro por status da temporada (feito no cliente)
  const [filtroStatus, setFiltroStatus] = useState<"" | "ativa" | "encerrada">("");

  const ligasFiltradas = useMemo(() => {
    let resultado = [...ligas];
    if (filtroStatus === "ativa") {
      resultado = resultado.filter((l) => l.temporada_status !== "finalizada");
    } else if (filtroStatus === "encerrada") {
      resultado = resultado.filter((l) => l.temporada_status === "finalizada");
    }
    // ativas primeiro, depois encerradas; dentro de cada grupo por criação desc
    resultado.sort((a, b) => {
      const aEnc = a.temporada_status === "finalizada" ? 1 : 0;
      const bEnc = b.temporada_status === "finalizada" ? 1 : 0;
      if (aEnc !== bEnc) return aEnc - bEnc;
      return new Date(b.data_criacao).getTime() - new Date(a.data_criacao).getTime();
    });
    return resultado;
  }, [ligas, filtroStatus]);

  // form criar liga
  const [nomeLiga, setNomeLiga] = useState("");

  const [creating, setCreating] = useState(false);

  // form entrar
  const [codigoConvite, setCodigoConvite] = useState("");
  const [joining, setJoining] = useState(false);

  const [competicoes, setCompeticoes] = useState<Competicao[]>([]);

  const [competicaoId, setCompeticaoId] = useState<number | "">("");
  const [temporadaId, setTemporadaId] = useState<number | "">("");

  const [loadingCompeticoes, setLoadingCompeticoes] = useState(false);
  const [loadingTemporadas, setLoadingTemporadas] = useState(false);


  // auto-hide do sucesso (padrão UX)
  useEffect(() => {
    if (!msg) return;
    const t = setTimeout(() => setMsg(null), 3000);
    return () => clearTimeout(t);
  }, [msg]);

  useEffect(() => {
    let mounted = true;

    async function loadCompeticoes() {
      setLoadingCompeticoes(true);
      try {
        const lista = await listarCompeticoes();
        if (!mounted) return;
        setCompeticoes(lista);
      } catch (e: any) {
        if (!mounted) return;
        setErr(extractApiErrorMessage(e));
      } finally {
        if (!mounted) return;
        setLoadingCompeticoes(false);
      }
    }

    loadCompeticoes();

    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    let mounted = true;

    async function loadTemporadas() {
      // reset quando não tem competição
      if (competicaoId === "") {
        setTemporadas([]);
        setTemporadaId("");
        return;
      }

      setLoadingTemporadas(true);
      try {
        const lista = await listarTemporadas({ competicao_id: Number(competicaoId) });
        if (!mounted) return;

        setTemporadas(lista);
        setTemporadaId(""); // força o usuário escolher de novo
      } catch (e: any) {
        if (!mounted) return;
        setErr(extractApiErrorMessage(e));
      } finally {
        if (!mounted) return;
        setLoadingTemporadas(false);
      }
    }

    loadTemporadas();

    return () => {
      mounted = false;
    };
  }, [competicaoId]);



  async function carregarTudo() {
    setErr(null);
    setLoading(true);

    try {
      const minhas = await listarMinhasLigas();
      setLigas(minhas);
    } catch (e: any) {
      setErr(extractApiErrorMessage(e));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    carregarTudo();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleCriarLiga() {
    setErr(null);
    setMsg(null);

    const nome = nomeLiga.trim();
    if (nome.length < 3) {
      setErr("O nome da liga precisa ter pelo menos 3 caracteres.");
      return;
    }
    if (temporadaId === "") {
      setErr("Selecione uma temporada para criar a liga.");
      return;
    }

    setCreating(true);
    try {
      const liga = await criarLiga({ nome, temporada_id: temporadaId });

      setMsg(`Liga "${liga.nome}" criada com sucesso.`);
      setNomeLiga("");

      // Atualiza lista e já navega pra liga (padrão: ao criar, entrar nela)
      await carregarTudo();
      router.push(`/app/ligas/${liga.id}`);
    } catch (e: any) {
      setErr(extractApiErrorMessage(e));
    } finally {
      setCreating(false);
    }
  }

  async function handleEntrarLiga() {
    setErr(null);
    setMsg(null);

    const codigo = codigoConvite.trim();
    if (!codigo) {
      setErr("Informe o código de convite.");
      return;
    }

    setJoining(true);
    try {
      const liga = await entrarNaLiga({ codigo_convite: codigo });

      setMsg(`Você entrou na liga "${liga.nome}".`);
      setCodigoConvite("");

      await carregarTudo();
      router.push(`/app/ligas/${liga.id}`);
    } catch (e: any) {
      setErr(extractApiErrorMessage(e));
    } finally {
      setJoining(false);
    }
  }

  const contagem = useMemo(() => {
    const encerradas = ligas.filter((l) => l.temporada_status === "finalizada").length;
    return { todas: ligas.length, ativas: ligas.length - encerradas, encerradas };
  }, [ligas]);

  const [copiado, setCopiado] = useState<string | null>(null);

  function copiarCodigo(e: React.MouseEvent, codigo: string) {
    e.preventDefault();
    e.stopPropagation();
    if (!navigator?.clipboard) return;
    navigator.clipboard.writeText(codigo);
    setCopiado(codigo);
    setTimeout(() => setCopiado(null), 2000);
  }

  const filtros: { valor: "" | "ativa" | "encerrada"; label: string; total: number }[] = [
    { valor: "", label: "Todas", total: contagem.todas },
    { valor: "ativa", label: "Ativas", total: contagem.ativas },
    { valor: "encerrada", label: "Encerradas", total: contagem.encerradas },
  ];

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 pb-16">
      {/* Cabeçalho */}
      <section className="relative overflow-hidden border-b border-white/5 bg-gradient-to-b from-slate-900 via-slate-900/80 to-slate-950 pt-8 pb-10 px-4 sm:px-6 lg:px-8">
        <div className="absolute top-0 right-1/4 w-96 h-96 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-10 left-10 w-72 h-72 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="max-w-7xl mx-auto relative z-10 space-y-1.5">
          <div className="mb-4">
            <BackButton fallbackHref="/app" />
          </div>
          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight text-white">
            Minhas Ligas
          </h1>
          <p className="text-sm sm:text-base text-slate-400 max-w-xl">
            Crie uma liga nova, entre com um código de convite ou acompanhe as ligas de que você participa.
          </p>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-8 space-y-6">
        {err ? (
          <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-300" role="alert">
            {err}
          </div>
        ) : null}

        {msg ? (
          <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-300" role="status" aria-live="polite">
            {msg}
          </div>
        ) : null}

        {/* Blocos de ação */}
        <div className="grid gap-6 lg:grid-cols-2">
          {/* Bloco 1: Criar liga */}
          <section className="bg-slate-900/80 border border-white/5 rounded-2xl p-5 sm:p-6 flex flex-col">
            <div className="text-xs font-semibold text-emerald-400 uppercase tracking-wider">Nova liga</div>
            <h2 className="text-lg font-bold text-white mt-1">Criar liga</h2>
            <p className="text-sm text-slate-400 mt-1">Escolha a competição e a temporada e convide seus amigos.</p>

            <form
              className="mt-5 space-y-4 flex-1 flex flex-col"
              onSubmit={(e) => {
                e.preventDefault();
                handleCriarLiga();
              }}
            >
              <label className="block">
                <span className={labelCls}>Nome da liga</span>
                <input
                  value={nomeLiga}
                  onChange={(e) => setNomeLiga(e.target.value)}
                  placeholder="Ex: Bolão da Firma"
                  className={inputCls}
                />
              </label>

              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className={labelCls}>Competição</span>
                  <select
                    value={competicaoId}
                    onChange={(e) => setCompeticaoId(e.target.value ? Number(e.target.value) : "")}
                    className={inputCls}
                    disabled={loadingCompeticoes}
                  >
                    <option value="">{loadingCompeticoes ? "Carregando..." : "Selecione"}</option>
                    {competicoes.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.nome}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block">
                  <span className={labelCls}>Temporada</span>
                  <select
                    value={temporadaId}
                    onChange={(e) => setTemporadaId(e.target.value ? Number(e.target.value) : "")}
                    className={inputCls}
                    disabled={competicaoId === "" || loadingTemporadas}
                  >
                    <option value="">
                      {competicaoId === ""
                        ? "Escolha a competição"
                        : loadingTemporadas
                        ? "Carregando..."
                        : "Selecione"}
                    </option>
                    {temporadasOrdenadas.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.ano}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <div className="flex-1" />
              <button type="submit" disabled={creating} className={primaryBtnCls} style={{ color: "#020617" }}>
                {creating ? "Criando..." : "Criar liga"}
              </button>
            </form>
          </section>

          {/* Bloco 2: Entrar por código */}
          <section className="bg-slate-900/80 border border-white/5 rounded-2xl p-5 sm:p-6 flex flex-col">
            <div className="text-xs font-semibold text-amber-400 uppercase tracking-wider">Convite</div>
            <h2 className="text-lg font-bold text-white mt-1">Entrar com código</h2>
            <p className="text-sm text-slate-400 mt-1">Recebeu um código de um amigo? Cole aqui para entrar na liga.</p>

            <form
              className="mt-5 space-y-4 flex-1 flex flex-col"
              onSubmit={(e) => {
                e.preventDefault();
                handleEntrarLiga();
              }}
            >
              <label className="block">
                <span className={labelCls}>Código de convite</span>
                <input
                  value={codigoConvite}
                  onChange={(e) => setCodigoConvite(e.target.value)}
                  placeholder="Cole o código de convite"
                  className={`${inputCls} font-mono tracking-wider`}
                />
              </label>

              <div className="flex-1" />
              <button type="submit" disabled={joining} className={secondaryBtnCls}>
                {joining ? "Entrando..." : "Entrar na liga"}
              </button>
            </form>
          </section>
        </div>

        {/* Bloco 3: Suas ligas */}
        <section className="bg-slate-900/80 border border-white/5 rounded-2xl p-5 sm:p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold text-white">Suas ligas</h2>
              <p className="text-sm text-slate-400 mt-1">Ligas de que você participa.</p>
            </div>

            <div className="inline-flex rounded-xl bg-slate-950/60 border border-white/10 p-1" role="tablist" aria-label="Filtrar ligas">
              {filtros.map((f) => {
                const ativo = filtroStatus === f.valor;
                return (
                  <button
                    key={f.label}
                    type="button"
                    role="tab"
                    aria-selected={ativo}
                    onClick={() => setFiltroStatus(f.valor)}
                    className={`px-3 sm:px-4 py-1.5 rounded-lg text-sm font-semibold transition-colors ${
                      ativo ? "bg-emerald-500/15 border border-emerald-500/30" : "border border-transparent hover:bg-white/5"
                    }`}
                    style={{ color: ativo ? "#34d399" : "#94a3b8" }}
                  >
                    {f.label} <span className="opacity-70">({loading ? "-" : f.total})</span>
                  </button>
                );
              })}
            </div>
          </div>

          {loading ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 mt-6">
              {[0, 1, 2].map((i) => (
                <div key={i} className="h-32 rounded-2xl bg-slate-800/50 animate-pulse" />
              ))}
            </div>
          ) : null}

          {!loading && ligasFiltradas.length === 0 ? (
            <div className="mt-6 rounded-2xl border border-dashed border-white/10 px-6 py-10 text-center">
              <p className="text-sm font-semibold text-slate-300">
                {filtroStatus === "ativa"
                  ? "Nenhuma liga ativa no momento."
                  : filtroStatus === "encerrada"
                  ? "Nenhuma liga encerrada ainda."
                  : "Você ainda não participa de nenhuma liga."}
              </p>
              {filtroStatus !== "encerrada" ? (
                <p className="text-sm text-slate-500 mt-1">Crie uma liga ou entre com um código de convite acima.</p>
              ) : null}
            </div>
          ) : null}

          {!loading && ligasFiltradas.length > 0 ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 mt-6">
              {ligasFiltradas.map((liga) => {
                const encerrada = liga.temporada_status === "finalizada";
                return (
                  <Link
                    key={liga.id}
                    href={`/app/ligas/${liga.id}`}
                    className={`group rounded-2xl border p-5 flex flex-col gap-3 transition-all ${
                      encerrada
                        ? "bg-slate-900/40 border-white/5 opacity-75 hover:opacity-100"
                        : "bg-slate-950/60 border-white/10 hover:border-emerald-500/40 hover:-translate-y-0.5"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <strong className="text-base font-bold text-white leading-snug group-hover:text-emerald-300 transition-colors">
                        {liga.nome}
                      </strong>
                      <span
                        className={`shrink-0 inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
                          encerrada
                            ? "bg-slate-800 text-slate-400 border-white/10"
                            : "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"
                        }`}
                      >
                        {!encerrada ? <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" /> : null}
                        {encerrada ? "Encerrada" : "Ativa"}
                      </span>
                    </div>

                    <span className="text-sm text-slate-400">
                      {liga.competicao_nome ?? "Competição"} · {liga.temporada_ano ?? liga.temporada_id}
                    </span>

                    <div className="mt-auto pt-3 border-t border-white/5 flex items-center justify-between gap-2">
                      <span className="text-xs text-slate-500">
                        Código <code className="font-mono text-slate-300">{liga.codigo_convite}</code>
                      </span>
                      <button
                        type="button"
                        onClick={(e) => copiarCodigo(e, liga.codigo_convite)}
                        className="text-xs font-semibold px-2.5 py-1 rounded-lg border border-white/10 hover:border-emerald-500/40 transition-colors"
                        style={{ color: copiado === liga.codigo_convite ? "#34d399" : "#cbd5e1" }}
                      >
                        {copiado === liga.codigo_convite ? "Copiado" : "Copiar"}
                      </button>
                    </div>
                  </Link>
                );
              })}
            </div>
          ) : null}
        </section>
      </div>
    </div>
  );
}

const labelCls = "block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5";

const inputCls =
  "w-full h-11 px-3.5 rounded-xl border border-white/10 bg-slate-950 text-slate-100 placeholder:text-slate-500 outline-none focus:ring-2 focus:ring-emerald-500/40 disabled:opacity-50 disabled:cursor-not-allowed transition";

const primaryBtnCls =
  "w-full h-11 rounded-xl bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-400 hover:to-emerald-500 text-sm font-bold shadow-lg shadow-emerald-500/20 transition-all active:scale-[0.99]";

const secondaryBtnCls =
  "w-full h-11 rounded-xl bg-slate-800 hover:bg-slate-700 border border-white/10 hover:border-amber-500/40 text-sm font-bold text-white transition-all active:scale-[0.99]";

/** Extrator padrão pro FastAPI (evita "[object Object]") */
function extractApiErrorMessage(e: any): string {
  const data = e?.response?.data;
  const detail = data?.detail;

  if (typeof detail === "string") return detail;

  if (Array.isArray(detail)) {
    const msgs = detail
      .map((x) => (typeof x?.msg === "string" ? x.msg : null))
      .filter(Boolean);
    if (msgs.length) return msgs.join(" | ");
    return JSON.stringify(detail);
  }

  if (typeof data?.message === "string") return data.message;
  if (typeof data === "string") return data;
  if (data) return JSON.stringify(data);

  return e?.message || "Erro inesperado.";
}
