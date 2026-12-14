"use client";

import { useRouter } from "next/navigation";

type Props = {
  /** Para onde ir se não houver página anterior no histórico (ex.: link aberto direto). */
  fallbackHref?: string;
  label?: string;
  className?: string;
};

export default function BackButton({ fallbackHref = "/app", label = "Voltar", className = "" }: Props) {
  const router = useRouter();

  function handleClick() {
    if (typeof window !== "undefined" && window.history.length > 1) {
      router.back();
    } else {
      router.push(fallbackHref);
    }
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-label={label}
      className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-900/80 border border-white/10 hover:border-emerald-500/40 hover:bg-slate-800 text-sm font-semibold transition-colors ${className}`}
      style={{ color: "#cbd5e1" }}
    >
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M15 18l-6-6 6-6" />
      </svg>
      {label}
    </button>
  );
}
