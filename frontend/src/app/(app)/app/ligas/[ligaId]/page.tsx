"use client";

import Link from "next/link";
import BackButton from "@/app/components/BackButton";
import { getInfoRodadas } from "@/app/api/jogos";
import { useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";

import { listarMinhasLigas, excluirLiga } from "@/app/api/ligas";
import { listarMembrosLiga, alterarPapelMembro, removerMembroLiga, sairDaLiga } from "@/app/api/membroLigas";

import { useAuth } from "@/app/auth/AuthContext";

import { atualizarLiga } from "@/app/api/ligas";

import type { Liga } from "@/app/types/liga";
import type { LigaMembroComUsuario, LigaRole } from "@/app/types/ligaMembro";

export default function LigaPage() {
  const router = useRouter();
  const params = useParams();
  const { user } = useAuth();

  const ligaId = Number(params?.ligaId);
  const [loading, setLoading] = useState(true);

  const [liga, setLiga] = useState<Liga | null>(null);
  const [membros, setMembros] = useState<LigaMembroComUsuario[]>([]);

  const [err, setErr] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  const [editNomeOpen, setEditNomeOpen] = useState(false);
  const [nomeEdit, setNomeEdit] = useState(""); 
  const [savingNome, setSavingNome] = useState(false);


  // modal/confirm de sair
  const [leaveOpen, setLeaveOpen] = useState(false);
  const [novoDonoId, setNovoDonoId] = useState<number | "">("");

  // auto-hide do sucesso
  useEffect(() => {
    if (!msg) return;
    const t = setTimeout(() => setMsg(null), 3000);
    return () => clearTimeout(t);
  }, [msg]);

  const meuMembro = useMemo(() => {
    if (!user) return null;
    return membros.find((m) => m.usuario_id === user.id) ?? null;
  }, [membros, user]);

  const meuPapel: LigaRole | null = meuMembro?.papel ?? null;

  const canManage = meuPapel === "dono" || meuPapel === "admin_liga";

  // dono pode alterar membro/admin; admin só altera membro (backend bloqueia mexer em admin/dono)
  const canChangeRoles = meuPapel === "dono" || meuPapel === "admin_liga";

  const [deleteOpen, setDeleteOpen] = useState(false);
  const [membrosOpen, setMembrosOpen] = useState(false);
  const [rodadaAtual, setRodadaAtual] = useState(1);

  async function carregar() {
    setErr(null);
    setLoading(true);

    try {
      if (!Number.isFinite(ligaId)) {
        setErr("ligaId inválido.");
        return;
      }

      // 1) Carrega liga (não existe GET /ligas/{id}, então buscamos nas minhas ligas)
      const minhas = await listarMinhasLigas();
      const found = minhas.find((l) => l.id === ligaId) ?? null;

      if (!found) {
        setErr("Liga não encontrada ou você não participa dela.");
        setLiga(null);
        return;
      }

      setLiga(found);
      setNomeEdit(found.nome);


      // 2) Carrega membros e rodada atual (para o atalho de palpites da rodada)
      const [lista, info] = await Promise.all([
        listarMembrosLiga(ligaId),
        found.temporada_id ? getInfoRodadas(found.temporada_id).catch(() => null) : Promise.resolve(null),
      ]);
      setMembros(lista);
      setRodadaAtual(info?.rodada_atual || info?.default_rodada || 1);
    } catch (e: any) {
      setErr(extractApiErrorMessage(e));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    carregar();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ligaId]);

  async function handleAlterarPapel(usuarioId: number, papel: Exclude<LigaRole, "dono">) {
    setErr(null);
    setMsg(null);

    try {
      await alterarPapelMembro(ligaId, usuarioId, { papel });
      setMsg("Papel atualizado.");
      await carregar();
    } catch (e: any) {
      setErr(extractApiErrorMessage(e));
    }
  }

  async function handleRemover(usuarioId: number) {
    setErr(null);
    setMsg(null);

    try {
      await removerMembroLiga(ligaId, usuarioId);
      setMsg("Membro removido da liga.");
      await carregar();
    } catch (e: any) {
      setErr(extractApiErrorMessage(e));
    }
  }

  async function handleSair() {
    setErr(null);
    setMsg(null);

    try {
      // Se você NÃO é dono: pode sair direto (backend remove e retorna 200)
      if (meuPapel !== "dono") {
        await sairDaLiga(ligaId);
        router.replace("/app/ligas");
        return;
      }

      // Se você É dono: backend exige novo_dono_usuario_id
      if (novoDonoId === "") {
        setErr("Escolha um novo dono para poder sair da liga.");
        return;
      }

      await sairDaLiga(ligaId, { novo_dono_usuario_id: novoDonoId });
      router.replace("/app/ligas");
    } catch (e: any) {
      setErr(extractApiErrorMessage(e));
    }
  }

  async function handleExcluirLiga() {
    setErr(null);
    try {
      await excluirLiga(ligaId); // DELETE /ligas/:id
      router.push("/app/ligas"); // volta para lista
    } catch (e: any) {
      setErr(extractApiErrorMessage(e));
    }
  }

  async function handleSalvarNome() {
    setErr(null);
    setMsg(null);

    if (!Number.isInteger(ligaId)) {
      setErr("ligaId inválido.");
      return;
    } 

    const novoNome = nomeEdit.trim();
    if (novoNome.length < 3) {
      setErr("O nome da liga precisa ter pelo menos 3 caracteres.");
      return;
    }

    setSavingNome(true);
    try {
      await atualizarLiga(ligaId, { nome: novoNome });
      setMsg("Nome da liga atualizado.");
      setEditNomeOpen(false);
      await carregar(); // recarrega liga + membros
    } catch (e: any) {
      setErr(extractApiErrorMessage(e));
    } finally {
      setSavingNome(false);
    }
}


  const candidatosNovoDono = useMemo(() => {
    if (!user) return [];
    return membros.filter((m) => m.usuario_id !== user.id);
  }, [membros, user]);

  // dono primeiro, depois admins, depois membros (ordem alfabética dentro de cada grupo)
  const membrosOrdenados = useMemo(() => {
    const ordem: Record<LigaRole, number> = { dono: 0, admin_liga: 1, membro: 2 };
    return [...membros].sort((a, b) => ordem[a.papel] - ordem[b.papel] || a.nome.localeCompare(b.nome));
  }, [membros]);

  // dono altera admin_liga e membro; admin_liga altera apenas membros
  function podeAlterar(m: LigaMembroComUsuario) {
    if (!canChangeRoles || m.usuario_id === user?.id || m.papel === "dono") return false;
    if (meuPapel === "admin_liga") return m.papel === "membro";
    return true;
  }

  const blocos: { href: string; titulo: string; descricao: string; acao: string; destaque: string; visivel: boolean }[] = [
    {
      href: `/app/ligas/${ligaId}/palpites`,
      titulo: "Meus palpites",
      descricao: "Crie, edite e acompanhe seus palpites por rodada.",
      acao: "Palpitar",
      destaque: "text-emerald-400",
      visivel: true,
    },
    {
      href: `/app/ligas/${ligaId}/rodadas/${rodadaAtual}`,
      titulo: "Palpites da rodada",
      descricao: "Compare os palpites dos adversários e a pontuação por jogo.",
      acao: `Ver rodada ${rodadaAtual}`,
      destaque: "text-sky-400",
      visivel: true,
    },
    {
      href: `/app/ligas/${ligaId}/ranking`,
      titulo: "Ranking",
      descricao: "Classificação geral e por rodada da liga.",
      acao: "Ver ranking",
      destaque: "text-amber-400",
      visivel: true,
    },
    {
      href: `/app/ligas/${ligaId}/graficos`,
      titulo: "Gráficos",
      descricao: "Sua evolução e comparações com os outros membros.",
      acao: "Ver gráficos",
      destaque: "text-violet-400",
      visivel: true,
    },
    {
      href: `/app/ligas/${ligaId}/pagamentos`,
      titulo: "Pagamentos",
      descricao: "Controle de mensalidades dos membros da liga.",
      acao: "Abrir pagamentos",
      destaque: "text-rose-400",
      visivel: canManage,
    },
  ];

  const encerrada = liga?.temporada_status === "finalizada";

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 pb-16">
      {/* Cabeçalho */}
      <section className="relative overflow-hidden border-b border-white/5 bg-gradient-to-b from-slate-900 via-slate-900/80 to-slate-950 pt-8 pb-10 px-4 sm:px-6 lg:px-8">
        <div className="absolute top-0 right-1/4 w-96 h-96 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-10 left-10 w-72 h-72 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="max-w-7xl mx-auto relative z-10">
          <div className="mb-4">
            <BackButton fallbackHref="/app/ligas" />
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {!editNomeOpen ? (
              <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight text-white">
                {liga ? liga.nome : loading ? "Carregando..." : "Liga"}
              </h1>
            ) : (
              <form
                className="flex flex-wrap items-center gap-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  handleSalvarNome();
                }}
              >
                <input
                  value={nomeEdit}
                  onChange={(e) => setNomeEdit(e.target.value)}
                  className={`${inputCls} max-w-xs`}
                  placeholder="Nome da liga"
                  autoFocus
                />
                <button type="submit" disabled={savingNome} className={primaryBtnCls} style={{ color: "#020617" }}>
                  {savingNome ? "Salvando..." : "Salvar"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEditNomeOpen(false);
                    setNomeEdit(liga?.nome ?? "");
                  }}
                  className={ghostBtnCls}
                  style={{ color: "#cbd5e1" }}
                >
                  Cancelar
                </button>
              </form>
            )}

            {liga && !editNomeOpen ? (
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
                  encerrada ? "bg-slate-800 text-slate-400 border-white/10" : "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"
                }`}
              >
                {!encerrada ? <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" /> : null}
                {encerrada ? "Encerrada" : "Ativa"}
              </span>
            ) : null}

            {meuPapel === "dono" && !editNomeOpen && liga ? (
              <button type="button" onClick={() => setEditNomeOpen(true)} className={ghostBtnCls} style={{ color: "#cbd5e1" }}>
                Editar nome
              </button>
            ) : null}
          </div>

          {liga ? (
            <div className="flex flex-wrap gap-x-6 gap-y-2 mt-3 text-sm text-slate-400">
              <span>
                {liga.competicao_nome ?? "Competição"} · {liga.temporada_ano ?? liga.temporada_id}
              </span>
              <span>
                Código de convite <code className="font-mono text-slate-200">{liga.codigo_convite}</code>
              </span>
              <span>
                Seu papel <strong className="text-slate-200">{papelLabel(meuPapel)}</strong>
              </span>
            </div>
          ) : null}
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

        {loading ? (
          <div className="grid gap-4 sm:grid-cols-2">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="h-36 rounded-2xl bg-slate-800/50 animate-pulse" />
            ))}
          </div>
        ) : null}

        {!loading && liga ? (
          <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px] items-start">
            {/* Coluna principal */}
            <div className="space-y-6">
              <div className="grid gap-4 sm:grid-cols-2">
                {blocos
                  .filter((b) => b.visivel)
                  .map((b) => (
                    <Link
                      key={b.titulo}
                      href={b.href}
                      className="group bg-slate-900/80 border border-white/5 rounded-2xl p-5 sm:p-6 flex flex-col gap-2 transition-all hover:border-emerald-500/40 hover:-translate-y-0.5"
                    >
                      <h2 className="text-lg font-bold text-white group-hover:text-emerald-300 transition-colors">{b.titulo}</h2>
                      <p className="text-sm text-slate-400 flex-1">{b.descricao}</p>
                      <span className={`mt-2 text-sm font-bold ${b.destaque}`}>{b.acao} &rarr;</span>
                    </Link>
                  ))}

              {/* Ações da liga (bloco no mesmo padrão dos demais) */}
              <section
                className={`bg-slate-900/80 border border-white/5 rounded-2xl p-5 sm:p-6 flex flex-col gap-2 ${
                  leaveOpen || deleteOpen ? "sm:col-span-2" : ""
                }`}
              >
                <h2 className="text-lg font-bold text-white">Ações da liga</h2>
                <p className="text-sm text-slate-400 flex-1">
                  {meuPapel === "dono"
                    ? "Saia da liga passando a posse para outro membro ou exclua a liga e todos os seus dados."
                    : "Deixe de participar desta liga. Para voltar depois, basta entrar de novo com o código de convite."}
                </p>

                {!leaveOpen && !deleteOpen ? (
                  <div className="flex flex-wrap gap-3 mt-2">
                    <button type="button" onClick={() => setLeaveOpen(true)} className={warnBtnCls} style={{ color: "#fbbf24" }}>
                      Sair da liga
                    </button>
                    {meuPapel === "dono" ? (
                      <button type="button" onClick={() => setDeleteOpen(true)} className={dangerBtnCls} style={{ color: "#fb7185" }}>
                        Excluir liga
                      </button>
                    ) : null}
                  </div>
                ) : null}

                {leaveOpen ? (
                  <div className="mt-4 rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 space-y-3">
                    <p className="text-sm text-amber-200">
                      {meuPapel === "dono"
                        ? "Como você é o dono, escolha um novo dono antes de sair."
                        : "Tem certeza que deseja sair desta liga?"}
                    </p>

                    {meuPapel === "dono" ? (
                      candidatosNovoDono.length > 0 ? (
                        <label className="block max-w-sm">
                          <span className={labelCls}>Novo dono</span>
                          <select
                            value={novoDonoId}
                            onChange={(e) => setNovoDonoId(e.target.value ? Number(e.target.value) : "")}
                            className={inputCls}
                          >
                            <option value="">Selecione</option>
                            {candidatosNovoDono.map((m) => (
                              <option key={m.usuario_id} value={m.usuario_id}>
                                {m.nome} ({papelLabel(m.papel)})
                              </option>
                            ))}
                          </select>
                        </label>
                      ) : (
                        <p className="text-sm text-slate-300">
                          Você é o único membro. Para encerrar a liga, use a opção Excluir liga.
                        </p>
                      )
                    ) : null}

                    <div className="flex flex-wrap gap-3">
                      <button
                        type="button"
                        onClick={handleSair}
                        disabled={meuPapel === "dono" && candidatosNovoDono.length === 0}
                        className="h-10 px-4 rounded-xl bg-amber-400 hover:bg-amber-300 text-sm font-bold transition-colors"
                        style={{ color: "#020617" }}
                      >
                        Confirmar saída
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setLeaveOpen(false);
                          setNovoDonoId("");
                        }}
                        className={ghostBtnCls}
                        style={{ color: "#cbd5e1" }}
                      >
                        Cancelar
                      </button>
                    </div>
                  </div>
                ) : null}

                {deleteOpen && meuPapel === "dono" ? (
                  <div className="mt-4 rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 space-y-3">
                    <p className="text-sm text-rose-200">
                      Esta ação é <strong>irreversível</strong>. Todos os dados da liga, palpites e rankings serão apagados.
                    </p>
                    <div className="flex flex-wrap gap-3">
                      <button
                        type="button"
                        onClick={handleExcluirLiga}
                        className="h-10 px-4 rounded-xl bg-rose-600 hover:bg-rose-500 text-sm font-bold transition-colors"
                        style={{ color: "#ffffff" }}
                      >
                        Confirmar exclusão
                      </button>
                      <button type="button" onClick={() => setDeleteOpen(false)} className={ghostBtnCls} style={{ color: "#cbd5e1" }}>
                        Cancelar
                      </button>
                    </div>
                  </div>
                ) : null}
              </section>
              </div>
            </div>

            {/* Lateral direita: membros (recolhível) */}
            <aside className="lg:sticky lg:top-24">
              <section className="bg-slate-900/60 border border-white/5 rounded-2xl overflow-hidden">
                <button
                  type="button"
                  onClick={() => setMembrosOpen(!membrosOpen)}
                  aria-expanded={membrosOpen}
                  className="w-full px-5 py-4 flex items-center justify-between text-left hover:bg-white/5 transition-colors"
                >
                  <div>
                    <h3 className="text-sm font-bold text-white">Membros</h3>
                    <p className="text-xs text-slate-400">
                      {membros.length} {membros.length === 1 ? "participante" : "participantes"}
                    </p>
                  </div>
                  <span className="text-xs font-bold text-emerald-400">{membrosOpen ? "Recolher" : "Visualizar"}</span>
                </button>

                {membrosOpen ? (
                  <ul className="border-t border-white/5 divide-y divide-white/5 max-h-[60vh] overflow-y-auto">
                    {membrosOrdenados.length === 0 ? (
                      <li className="px-5 py-4 text-sm text-slate-400">Nenhum membro encontrado.</li>
                    ) : null}

                    {membrosOrdenados.map((m) => {
                      const isMe = user?.id === m.usuario_id;
                      const editavel = podeAlterar(m);
                      const removivel = canManage && !isMe && m.papel !== "dono" && (meuPapel === "dono" || m.papel === "membro");

                      return (
                        <li key={m.id} className="px-5 py-3 space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-sm font-semibold text-slate-100 truncate">
                              {m.nome}
                              {isMe ? <span className="text-slate-500 font-normal"> (você)</span> : null}
                            </span>
                            {!editavel ? <span className={papelBadgeCls(m.papel)}>{papelLabel(m.papel)}</span> : null}
                          </div>

                          {editavel || removivel ? (
                            <div className="flex items-center gap-2">
                              {editavel ? (
                                <select
                                  value={m.papel}
                                  onChange={(e) => handleAlterarPapel(m.usuario_id, e.target.value as Exclude<LigaRole, "dono">)}
                                  className="flex-1 h-8 px-2 rounded-lg border border-white/10 text-xs outline-none focus:ring-2 focus:ring-emerald-500/40"
                                  aria-label={`Papel de ${m.nome}`}
                                >
                                  <option value="membro">Membro</option>
                                  <option value="admin_liga">Admin da liga</option>
                                </select>
                              ) : null}
                              {removivel ? (
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (window.confirm(`Remover ${m.nome} da liga?`)) handleRemover(m.usuario_id);
                                  }}
                                  className="h-8 px-2.5 rounded-lg border border-rose-500/30 hover:bg-rose-500/10 text-xs font-semibold transition-colors"
                                  style={{ color: "#fb7185" }}
                                >
                                  Remover
                                </button>
                              ) : null}
                            </div>
                          ) : null}
                        </li>
                      );
                    })}
                  </ul>
                ) : null}
              </section>
            </aside>
          </div>
        ) : null}
      </div>
    </div>
  );
}

function papelLabel(papel: LigaRole | null): string {
  if (papel === "dono") return "Dono";
  if (papel === "admin_liga") return "Admin da liga";
  if (papel === "membro") return "Membro";
  return "-";
}

function papelBadgeCls(papel: LigaRole): string {
  const base = "shrink-0 px-2 py-0.5 rounded-full text-[11px] font-semibold border";
  if (papel === "dono") return `${base} bg-amber-500/10 text-amber-400 border-amber-500/20`;
  if (papel === "admin_liga") return `${base} bg-sky-500/10 text-sky-400 border-sky-500/20`;
  return `${base} bg-slate-800 text-slate-400 border-white/10`;
}

const labelCls = "block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5";

const inputCls =
  "w-full h-10 px-3.5 rounded-xl border border-white/10 bg-slate-950 text-slate-100 placeholder:text-slate-500 outline-none focus:ring-2 focus:ring-emerald-500/40 transition";

const primaryBtnCls =
  "h-10 px-4 rounded-xl bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-400 hover:to-emerald-500 text-sm font-bold transition-all";

const ghostBtnCls =
  "h-10 px-4 rounded-xl bg-slate-900/80 border border-white/10 hover:border-white/20 hover:bg-slate-800 text-sm font-semibold transition-colors";

const warnBtnCls =
  "h-10 px-4 rounded-xl bg-amber-500/10 border border-amber-500/30 hover:bg-amber-500/20 text-sm font-semibold transition-colors";

const dangerBtnCls =
  "h-10 px-4 rounded-xl bg-rose-500/10 border border-rose-500/30 hover:bg-rose-500/20 text-sm font-semibold transition-colors";

/** Evita "[object Object]" com FastAPI */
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
