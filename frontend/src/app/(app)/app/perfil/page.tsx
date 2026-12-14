"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { getToken } from "firebase/messaging";
import { api } from "@/app/api/clients";
import { useAuth } from "@/app/auth/AuthContext";
import type { User } from "@/app/types/user";
import BackButton from "@/app/components/BackButton";
import { getMessagingIfSupported } from "@/app/lib/firebase";
import { registrarPushToken, removerPushToken, reportarErroPush } from "@/app/api/push";

type Feedback = { type: "success" | "error" | "info"; text: string } | null;
type PushStatus = "unknown" | "active" | "inactive" | "blocked" | "unsupported";

export default function PerfilPage() {
  const router = useRouter();
  const { user, logout, reloadUser } = useAuth();

  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<Feedback>(null);

  // Dados da conta
  const [nome, setNome] = useState("");
  const [emailLogin, setEmailLogin] = useState("");
  const [original, setOriginal] = useState({ nome: "", emailLogin: "" });
  const [savingDados, setSavingDados] = useState(false);

  // Senha
  const [senha, setSenha] = useState("");
  const [senhaConfirm, setSenhaConfirm] = useState("");
  const [savingSenha, setSavingSenha] = useState(false);

  // Notificações
  const [pushStatus, setPushStatus] = useState<PushStatus>("unknown");
  const [pushLoading, setPushLoading] = useState(false);

  // Exclusão
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState("");
  const [deleting, setDeleting] = useState(false);

  const showFeedback = useCallback((type: "success" | "error" | "info", text: string) => {
    setFeedback({ type, text });
  }, []);

  useEffect(() => {
    if (!feedback) return;
    const t = setTimeout(() => setFeedback(null), 4000);
    return () => clearTimeout(t);
  }, [feedback]);

  // Estado inicial das notificações
  useEffect(() => {
    if (typeof window === "undefined" || !("Notification" in window)) {
      setPushStatus("unsupported");
      return;
    }
    if (Notification.permission === "denied") setPushStatus("blocked");
    else if (Notification.permission === "granted") setPushStatus("active");
    else setPushStatus("inactive");
  }, []);

  // Dados do usuário
  useEffect(() => {
    let mounted = true;

    function preencher(u: User) {
      setNome(u.nome ?? "");
      setEmailLogin(u.email_login ?? "");
      setOriginal({ nome: u.nome ?? "", emailLogin: u.email_login ?? "" });
    }

    async function init() {
      try {
        if (user) {
          preencher(user);
          return;
        }
        const res = await api.get<User>("/usuarios/me");
        if (mounted) preencher(res.data);
      } catch {
        if (mounted) showFeedback("error", "Não foi possível carregar seus dados.");
      } finally {
        if (mounted) setLoading(false);
      }
    }

    init();
    return () => {
      mounted = false;
    };
  }, [user, showFeedback]);

  const dadosAlterados =
    nome.trim() !== original.nome.trim() || emailLogin.trim() !== original.emailLogin.trim();

  async function handleSalvarDados(e: React.FormEvent) {
    e.preventDefault();
    if (!nome.trim() || !emailLogin.trim()) {
      showFeedback("error", "Nome e login não podem ficar vazios.");
      return;
    }
    if (!dadosAlterados) return;

    setSavingDados(true);
    try {
      const payload: { nome?: string; email_login?: string } = {};
      if (nome.trim() !== original.nome.trim()) payload.nome = nome.trim();
      if (emailLogin.trim() !== original.emailLogin.trim()) payload.email_login = emailLogin.trim();

      await api.put("/usuarios/me", payload);
      await reloadUser();
      setOriginal({ nome: nome.trim(), emailLogin: emailLogin.trim() });
      showFeedback("success", "Dados atualizados com sucesso.");
    } catch (err) {
      showFeedback("error", extractApiErrorMessage(err, "Não foi possível atualizar seus dados. Esse login pode já estar em uso."));
    } finally {
      setSavingDados(false);
    }
  }

  async function handleSalvarSenha(e: React.FormEvent) {
    e.preventDefault();
    if (senha.length < 6) {
      showFeedback("error", "A nova senha precisa ter pelo menos 6 caracteres.");
      return;
    }
    if (senha.length > 72) {
      showFeedback("error", "A nova senha pode ter no máximo 72 caracteres.");
      return;
    }
    if (senha !== senhaConfirm) {
      showFeedback("error", "As senhas não conferem.");
      return;
    }

    setSavingSenha(true);
    try {
      await api.put("/usuarios/me", { senha });
      setSenha("");
      setSenhaConfirm("");
      showFeedback("success", "Senha alterada com sucesso.");
    } catch (err) {
      showFeedback("error", extractApiErrorMessage(err, "Não foi possível alterar a senha."));
    } finally {
      setSavingSenha(false);
    }
  }

  async function handleAtivarNotificacoes() {
    setPushLoading(true);
    try {
      if (!("Notification" in window)) {
        setPushStatus("unsupported");
        showFeedback("error", "Seu navegador não suporta notificações.");
        return;
      }

      if (isIOS() && !isStandalone()) {
        showFeedback(
          "info",
          "No iPhone/iPad, abra no Safari, toque em Compartilhar e em Adicionar à Tela de Início. Depois abra pelo ícone e ative as notificações."
        );
        return;
      }

      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        setPushStatus(permission === "denied" ? "blocked" : "inactive");
        showFeedback("error", "Permissão negada. Libere as notificações nas configurações do navegador.");
        return;
      }

      const messaging = await getMessagingIfSupported();
      if (!messaging) {
        setPushStatus("unsupported");
        showFeedback("error", "Notificações push não são suportadas neste navegador ou dispositivo.");
        return;
      }

      const vapidKey = process.env.NEXT_PUBLIC_FIREBASE_VAPID_KEY!;
      let token: string;
      try {
        token = await getToken(messaging, { vapidKey });
      } catch (err) {
        await reportarErroPush("getToken", err, { userAgent: navigator.userAgent, permissao: Notification.permission });
        showFeedback("error", "Não foi possível obter o token de notificação.");
        return;
      }

      if (!token) {
        await reportarErroPush("getToken", "token vazio", { userAgent: navigator.userAgent });
        showFeedback("error", "Não foi possível obter o token de notificação.");
        return;
      }

      try {
        await registrarPushToken(token);
      } catch (err) {
        await reportarErroPush("registrarToken", err, { userAgent: navigator.userAgent });
        showFeedback("error", "Não foi possível registrar o dispositivo. Tente novamente.");
        return;
      }

      setPushStatus("active");
      showFeedback("success", "Notificações ativadas neste dispositivo.");
    } catch (err: unknown) {
      await reportarErroPush("perfil_ativarNotificacoes", err, { userAgent: navigator.userAgent });
      showFeedback("error", err instanceof Error ? err.message : String(err));
    } finally {
      setPushLoading(false);
    }
  }

  async function handleDesativarNotificacoes() {
    setPushLoading(true);
    try {
      const messaging = await getMessagingIfSupported();
      if (messaging) {
        const vapidKey = process.env.NEXT_PUBLIC_FIREBASE_VAPID_KEY!;
        try {
          const token = await getToken(messaging, { vapidKey });
          if (token) await removerPushToken(token);
        } catch {
          // token pode já estar inválido
        }
      }
      setPushStatus("inactive");
      showFeedback("info", "Notificações desativadas neste dispositivo.");
    } catch {
      showFeedback("error", "Não foi possível desativar as notificações.");
    } finally {
      setPushLoading(false);
    }
  }

  async function handleExcluirConta() {
    setDeleting(true);
    try {
      await api.delete("/usuarios/me");
      logout();
      router.replace("/login");
    } catch (err) {
      showFeedback("error", extractApiErrorMessage(err, "Erro ao excluir sua conta."));
      setDeleting(false);
    }
  }

  const pushAtivo = pushStatus === "active";
  const pushIndisponivel = pushStatus === "blocked" || pushStatus === "unsupported";
  const confirmWord = "EXCLUIR";
  const inicial = (nome || user?.nome || "?").trim().charAt(0).toUpperCase();

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 pb-16">
      {/* Cabeçalho */}
      <section className="relative overflow-hidden border-b border-white/5 bg-gradient-to-b from-slate-900 via-slate-900/80 to-slate-950 pt-8 pb-10 px-4 sm:px-6 lg:px-8">
        <div className="absolute top-0 right-1/4 w-96 h-96 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-10 left-10 w-72 h-72 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="max-w-5xl mx-auto relative z-10">
          <div className="mb-4">
            <BackButton fallbackHref="/app" />
          </div>

          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-emerald-500 to-emerald-700 flex items-center justify-center text-2xl font-extrabold text-white shadow-lg shadow-emerald-500/20">
              {loading ? "" : inicial}
            </div>
            <div>
              <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight text-white">Meu Perfil</h1>
              <p className="text-sm text-slate-400 mt-1">
                {loading ? "Carregando seus dados..." : "Gerencie seus dados de acesso, notificações e sua conta."}
              </p>
            </div>
          </div>
        </div>
      </section>

      <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 mt-8 space-y-6">
        {feedback ? (
          <div
            role="status"
            aria-live="polite"
            className={`rounded-xl border px-4 py-3 text-sm ${
              feedback.type === "success"
                ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                : feedback.type === "error"
                ? "border-rose-500/30 bg-rose-500/10 text-rose-300"
                : "border-sky-500/30 bg-sky-500/10 text-sky-300"
            }`}
          >
            {feedback.text}
          </div>
        ) : null}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-5">
          {/* Dados da conta */}
          <section className={cardCls}>
            <h2 className="text-lg font-bold text-white">Dados da conta</h2>
            <p className="text-sm text-slate-400">
              Seu nome aparece para os outros membros das ligas. O login é o que você usa para entrar no FutBolão.
            </p>

            <form onSubmit={handleSalvarDados} className="mt-3 space-y-4">
              <label className="block">
                <span className={labelCls}>Nome</span>
                <input
                  value={nome}
                  onChange={(e) => setNome(e.target.value)}
                  placeholder="Seu nome"
                  className={inputCls}
                  disabled={loading}
                  autoComplete="name"
                />
              </label>

              <label className="block">
                <span className={labelCls}>Login</span>
                <input
                  value={emailLogin}
                  onChange={(e) => setEmailLogin(e.target.value)}
                  placeholder="seu_login"
                  className={inputCls}
                  disabled={loading}
                  autoComplete="username"
                />
              </label>

              <div className="flex flex-wrap gap-3">
                <button
                  type="submit"
                  disabled={loading || savingDados || !dadosAlterados}
                  className={`${primaryBtnCls} disabled:opacity-50 disabled:cursor-not-allowed`}
                  style={{ color: "#020617" }}
                >
                  {savingDados ? "Salvando..." : "Salvar dados"}
                </button>
                {dadosAlterados ? (
                  <button
                    type="button"
                    onClick={() => {
                      setNome(original.nome);
                      setEmailLogin(original.emailLogin);
                    }}
                    className={ghostBtnCls}
                    style={{ color: "#cbd5e1" }}
                  >
                    Desfazer
                  </button>
                ) : null}
              </div>
            </form>
          </section>

          {/* Senha */}
          <section className={cardCls}>
            <h2 className="text-lg font-bold text-white">Alterar senha</h2>
            <p className="text-sm text-slate-400">
              Escolha uma senha com pelo menos 6 caracteres. Você continua conectado depois de alterar.
            </p>

            <form onSubmit={handleSalvarSenha} className="mt-3 space-y-4">
              <label className="block">
                <span className={labelCls}>Nova senha</span>
                <input
                  type="password"
                  value={senha}
                  onChange={(e) => setSenha(e.target.value)}
                  placeholder="Nova senha"
                  className={inputCls}
                  autoComplete="new-password"
                />
              </label>

              <label className="block">
                <span className={labelCls}>Confirmar nova senha</span>
                <input
                  type="password"
                  value={senhaConfirm}
                  onChange={(e) => setSenhaConfirm(e.target.value)}
                  placeholder="Repita a nova senha"
                  className={inputCls}
                  autoComplete="new-password"
                />
                {senhaConfirm && senha !== senhaConfirm ? (
                  <span className="mt-1.5 block text-xs text-rose-400">As senhas não conferem.</span>
                ) : null}
              </label>

              <button
                type="submit"
                disabled={savingSenha || !senha || !senhaConfirm}
                className={`${primaryBtnCls} disabled:opacity-50 disabled:cursor-not-allowed`}
                style={{ color: "#020617" }}
              >
                {savingSenha ? "Salvando..." : "Alterar senha"}
              </button>
            </form>
          </section>

          {/* Notificações */}
          <section className={cardCls}>
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-lg font-bold text-white">Notificações</h2>
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold rounded-full border ${
                  pushAtivo
                    ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"
                    : pushIndisponivel
                    ? "bg-rose-500/10 text-rose-400 border-rose-500/20"
                    : "bg-slate-800 text-slate-400 border-white/10"
                }`}
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    pushAtivo ? "bg-emerald-400" : pushIndisponivel ? "bg-rose-400" : "bg-slate-500"
                  }`}
                />
                {pushAtivo
                  ? "Ativas"
                  : pushStatus === "blocked"
                  ? "Bloqueadas"
                  : pushStatus === "unsupported"
                  ? "Indisponíveis"
                  : "Desativadas"}
              </span>
            </div>
            <p className="text-sm text-slate-400 flex-1">
              {pushStatus === "blocked"
                ? "As notificações estão bloqueadas neste navegador. Libere nas configurações do site e volte aqui para ativar."
                : pushStatus === "unsupported"
                ? "Este navegador ou dispositivo não suporta notificações push."
                : "Receba alertas de palpites pendentes antes do início de cada jogo. A configuração vale para este dispositivo."}
            </p>

            <div className="mt-2">
              {pushAtivo ? (
                <button
                  type="button"
                  onClick={handleDesativarNotificacoes}
                  disabled={pushLoading}
                  className={`${ghostBtnCls} disabled:opacity-50`}
                  style={{ color: "#cbd5e1" }}
                >
                  {pushLoading ? "Desativando..." : "Desativar notificações"}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleAtivarNotificacoes}
                  disabled={pushLoading || pushIndisponivel}
                  className={`${primaryBtnCls} disabled:opacity-50 disabled:cursor-not-allowed`}
                  style={{ color: "#020617" }}
                >
                  {pushLoading ? "Ativando..." : "Ativar notificações"}
                </button>
              )}
            </div>
          </section>

          {/* Excluir conta */}
          <section className={`${cardCls} border-rose-500/20`}>
            <h2 className="text-lg font-bold text-white">Excluir conta</h2>
            <p className="text-sm text-slate-400 flex-1">
              Remove sua conta, seus palpites e sua participação em todas as ligas. Essa ação é irreversível.
            </p>

            {!deleteOpen ? (
              <div className="mt-2">
                <button
                  type="button"
                  onClick={() => setDeleteOpen(true)}
                  className={dangerBtnCls}
                  style={{ color: "#fb7185" }}
                >
                  Excluir minha conta
                </button>
              </div>
            ) : (
              <div className="mt-2 rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 space-y-3">
                <p className="text-sm text-rose-200">
                  Para confirmar, digite <strong>{confirmWord}</strong> abaixo.
                </p>
                <input
                  value={deleteConfirmText}
                  onChange={(e) => setDeleteConfirmText(e.target.value)}
                  placeholder={confirmWord}
                  className={inputCls}
                  autoFocus
                />
                <div className="flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={handleExcluirConta}
                    disabled={deleting || deleteConfirmText.trim().toUpperCase() !== confirmWord}
                    className="h-10 px-4 rounded-xl bg-rose-500 hover:bg-rose-400 text-sm font-bold transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    style={{ color: "#020617" }}
                  >
                    {deleting ? "Excluindo..." : "Confirmar exclusão"}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setDeleteOpen(false);
                      setDeleteConfirmText("");
                    }}
                    className={ghostBtnCls}
                    style={{ color: "#cbd5e1" }}
                  >
                    Cancelar
                  </button>
                </div>
              </div>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}

function isIOS(): boolean {
  return /iPad|iPhone|iPod/.test(navigator.userAgent);
}

function isStandalone(): boolean {
  // @ts-expect-error navigator.standalone existe apenas no Safari iOS
  const navSA = typeof navigator !== "undefined" && navigator.standalone === true;
  const mql = typeof window !== "undefined" && window.matchMedia?.("(display-mode: standalone)").matches;
  return Boolean(navSA || mql);
}

const cardCls = "bg-slate-900/80 border border-white/5 rounded-2xl p-5 sm:p-6 flex flex-col gap-2";

const labelCls = "block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5";

const inputCls =
  "w-full h-10 px-3.5 rounded-xl border border-white/10 bg-slate-950 text-slate-100 placeholder:text-slate-500 outline-none focus:ring-2 focus:ring-emerald-500/40 transition disabled:opacity-60";

const primaryBtnCls =
  "h-10 px-4 rounded-xl bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-400 hover:to-emerald-500 text-sm font-bold transition-all";

const ghostBtnCls =
  "h-10 px-4 rounded-xl bg-slate-900/80 border border-white/10 hover:border-white/20 hover:bg-slate-800 text-sm font-semibold transition-colors";

const dangerBtnCls =
  "h-10 px-4 rounded-xl bg-rose-500/10 border border-rose-500/30 hover:bg-rose-500/20 text-sm font-semibold transition-colors";

/** Evita "[object Object]" com erros do FastAPI */
type ApiError = { response?: { data?: { detail?: unknown; message?: unknown } } };

function extractApiErrorMessage(e: unknown, fallback: string): string {
  const data = (e as ApiError)?.response?.data;
  const detail = data?.detail;
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail)) {
    const msgs = detail.map((x: { msg?: unknown }) => (typeof x?.msg === "string" ? x.msg : null)).filter(Boolean);
    if (msgs.length) return msgs.join(" | ");
  }
  if (typeof data?.message === "string") return data.message;
  return fallback;
}
