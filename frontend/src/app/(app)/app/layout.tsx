"use client";

import React from "react";
import { RequireAuth } from "@/app/auth/RequireAuth";
import { Topbar } from "@/app/components/Topbar";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <RequireAuth>
      <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
        <Topbar homeHref="/app" />
        <main className="flex-1">{children}</main>
      </div>
    </RequireAuth>
  );
}
