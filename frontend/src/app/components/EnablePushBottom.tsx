"use client";

import { useState, useEffect } from "react";
import { getToken } from "firebase/messaging";
import { getMessagingIfSupported } from "@/app/lib/firebase";
import { registrarPushToken, reportarErroPush } from "@/app/api/push";

export function EnablePushButton() {
  const [loading, setLoading] = useState(false);
  const [enabled, setEnabled] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    if (
      typeof window !== "undefined" &&
      "Notification" in window &&
      Notification.permission === "granted"
    ) {
      setEnabled(true);
    }
  }, []);

  function showMsg(text: string, timeout = 3000) {
    setMsg(text);
    setTimeout(() => {
      setMsg(null);
    }, timeout);
  }

  async function handleEnable() {
    setMsg(null);
    setLoading(true);

    if (isIOS() && !isStandalone()) {
      showMsg(
        "No iPhone/iPad: abra no Safari → Compartilhar → Adicionar à Tela de Início. Depois abra pelo ícone e ative as notificações.",
        4000
      );
      setLoading(false);
      return;
    }

    try {
      if (!("Notification" in window)) {
        showMsg("Seu navegador não suporta notificações.", 4000);
        return;
      }

      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        showMsg("Permissão negada.", 4000);
        return;
      }

      const messaging = await getMessagingIfSupported();
      if (!messaging) {
        showMsg("Push não suportado neste navegador/dispositivo.", 4000);
        return;
      }

      const vapidKey = process.env.NEXT_PUBLIC_FIREBASE_VAPID_KEY!;
      let token: string;
      try {
        token = await getToken(messaging, { vapidKey });
      } catch (e) {
        await reportarErroPush("getToken", e, {
          userAgent: navigator.userAgent,
          permissao: Notification.permission,
        });
        showMsg("Não foi possível obter token do FCM.", 4000);
        return;
      }

      if (!token) {
        await reportarErroPush("getToken", "token vazio retornado pelo FCM", {
          userAgent: navigator.userAgent,
        });
        showMsg("Não foi possível obter token do FCM.", 4000);
        return;
      }

      if (!vapidKey) {
        alert("VAPID key não configurada (NEXT_PUBLIC_FIREBASE_VAPID_KEY).");
        return;
      }

      try {
        await registrarPushToken(token);
      } catch (e) {
        await reportarErroPush("registrarToken", e, {
          userAgent: navigator.userAgent,
        });
        showMsg("Erro ao registrar token no servidor.", 4000);
        return;
      }
      setEnabled(true);
      showMsg("Notificações ativadas ✅", 3000);
    } catch (e: unknown) {
      await reportarErroPush("handleEnable_catch_inesperado", e, {
        userAgent: navigator.userAgent,
        permissao: typeof Notification !== "undefined" ? Notification.permission : "desconhecido",
      });
      const msg = e instanceof Error ? e.message : String(e);
      showMsg(`Erro ao ativar notificações: ${msg}`, 5000);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="relative inline-flex items-center">
      <button
        type="button"
        onClick={handleEnable}
        disabled={loading || enabled}
        className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border transition-all ${
          enabled
            ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20 cursor-default"
            : loading
            ? "bg-slate-900/60 text-slate-400 border-white/10 animate-pulse cursor-wait"
            : "bg-slate-900/80 hover:bg-slate-800 text-slate-300 hover:text-white border-white/10 hover:border-emerald-500/40 cursor-pointer shadow-sm"
        }`}
      >
        {enabled && <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />}
        {enabled ? "Notificações ativas" : loading ? "Ativando..." : "Ativar notificações"}
      </button>

      {msg && (
        <div className="absolute right-0 top-full mt-2 z-50 px-3 py-1.5 text-xs font-medium text-slate-200 bg-slate-900 border border-white/10 rounded-lg shadow-xl whitespace-nowrap pointer-events-none">
          {msg}
        </div>
      )}
    </div>
  );
}

function isIOS(): boolean {
  return /iPad|iPhone|iPod/.test(navigator.userAgent);
}

function isStandalone(): boolean {
  // iOS antigo:
  // @ts-expect-error
  const navStandalone = typeof navigator !== "undefined" && navigator.standalone === true;
  // padrão moderno:
  const mql = typeof window !== "undefined" && window.matchMedia?.("(display-mode: standalone)").matches;
  return Boolean(navStandalone || mql);
}
