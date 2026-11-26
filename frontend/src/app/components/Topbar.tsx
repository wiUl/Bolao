"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/app/auth/AuthContext";
import { isAdmin } from "@/app/auth/isAdmin";
import { EnablePushButton } from "@/app/components/EnablePushBottom";
import { useState } from "react";

export function Topbar({ homeHref = "/app" }: { homeHref?: string }) {
  const { user, logout } = useAuth();
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navLinks = [
    { href: "/app", label: "Dashboard" },
    { href: "/app/ligas", label: "Minhas Ligas" },
    { href: "/app/perfil", label: "Meu Perfil" },
  ];

  if (isAdmin(user)) {
    navLinks.push({ href: "/admin/jogos", label: "Admin" });
  }

  return (
    <header
      className="sticky top-0 z-50 border-b backdrop-blur-md"
      style={{
        background: "rgba(11, 19, 32, 0.92)",
        borderColor: "rgba(255, 255, 255, 0.08)",
        color: "#ffffff",
      }}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2.5">
        <div className="flex items-center justify-between">
          {/* Logo & Marca */}
          <Link
            href={homeHref}
            className="flex items-center gap-3 transition-opacity hover:opacity-90 group"
          >
            <div className="relative w-9 h-9 flex items-center justify-center rounded-lg bg-slate-900 border border-emerald-500/30 shadow-sm shadow-emerald-500/10 group-hover:border-emerald-500/60 transition-colors overflow-hidden">
              <img
                src="/icons/futbolao-logo-icone-app.png"
                alt="Escudo FutBolão"
                className="w-7 h-7 object-contain"
              />
            </div>
            <div className="flex flex-col leading-tight">
              <span className="text-lg sm:text-xl font-extrabold tracking-tight text-white">
                Fut<span className="text-emerald-400">Bolão</span>
              </span>
              <span className="text-[10px] text-emerald-400/80 uppercase font-semibold tracking-wider hidden sm:block">
                Ligas & Palpites
              </span>
            </div>
          </Link>

          {/* Desktop Navigation Links */}
          <nav className="hidden md:flex items-center gap-1 bg-slate-900/60 border border-white/5 rounded-xl px-2 py-1">
            {navLinks.map((link) => {
              const active = pathname === link.href || (link.href !== "/app" && pathname.startsWith(link.href));
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`px-3.5 py-1.5 rounded-lg text-sm font-medium transition-all ${
                    active
                      ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30"
                      : "text-slate-300 hover:text-white hover:bg-white/5"
                  }`}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>

          {/* Desktop User Actions */}
          <div className="hidden md:flex items-center gap-3">
            <EnablePushButton />

            {user?.nome && (
              <div className="flex items-center gap-2 pl-2 border-l border-white/10 text-xs text-slate-300">
                <div className="w-7 h-7 rounded-full bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-emerald-400 font-bold">
                  {user.nome.charAt(0).toUpperCase()}
                </div>
                <span className="font-medium max-w-[120px] truncate">{user.nome}</span>
              </div>
            )}

            <button
              onClick={logout}
              className="px-3 py-1.5 text-xs font-semibold text-rose-300 hover:text-white bg-rose-500/10 hover:bg-rose-600 border border-rose-500/20 rounded-lg transition-all"
            >
              Sair
            </button>
          </div>

          {/* Mobile Menu Button */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="md:hidden p-2 rounded-lg text-slate-300 hover:text-white hover:bg-white/5 border border-white/10 transition-colors"
            aria-label="Abrir Menu"
          >
            {mobileMenuOpen ? (
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            ) : (
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            )}
          </button>
        </div>

        {/* Mobile Navigation Dropdown */}
        {mobileMenuOpen && (
          <div className="md:hidden mt-3 pt-3 border-t border-white/10 space-y-2 pb-2">
            {user?.nome && (
              <div className="flex items-center gap-2 px-3 py-2 bg-slate-900/90 border border-white/10 rounded-lg text-xs text-slate-300">
                <div className="w-6 h-6 rounded-full bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-emerald-400 font-bold">
                  {user.nome.charAt(0).toUpperCase()}
                </div>
                <span className="font-medium truncate">Conectado como {user.nome}</span>
              </div>
            )}

            <div className="grid grid-cols-2 gap-1.5 pt-1">
              {navLinks.map((link) => {
                const active = pathname === link.href || (link.href !== "/app" && pathname.startsWith(link.href));
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`px-3 py-2 rounded-lg text-xs font-semibold text-center transition-all ${
                      active
                        ? "bg-emerald-500 text-slate-950 font-bold"
                        : "bg-slate-900/70 text-slate-200 border border-white/5 hover:bg-white/10"
                    }`}
                  >
                    {link.label}
                  </Link>
                );
              })}
            </div>

            <div className="pt-2 flex items-center justify-between gap-2">
              <EnablePushButton />
              <button
                onClick={() => {
                  setMobileMenuOpen(false);
                  logout();
                }}
                className="px-3 py-2 text-xs font-semibold text-rose-300 bg-rose-500/10 border border-rose-500/20 rounded-lg hover:bg-rose-600 hover:text-white transition-all"
              >
                Sair
              </button>
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
