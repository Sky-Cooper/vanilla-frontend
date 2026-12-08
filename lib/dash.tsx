"use client";

import { usePathname, useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

const ACCESS = "vv_dash_access";
const REFRESH = "vv_dash_refresh";

export class ApiError extends Error {
  status: number;
  fields: Record<string, string>;
  constructor(message: string, status: number, fields: Record<string, string> = {}) {
    super(message);
    this.status = status;
    this.fields = fields;
  }
}

function parseErr(status: number, data: unknown): ApiError {
  const fields: Record<string, string> = {};
  let message = "Une erreur est survenue.";
  if (data && typeof data === "object") {
    const d = data as Record<string, unknown>;
    if (typeof d.detail === "string") message = d.detail;
    else {
      for (const [k, v] of Object.entries(d)) {
        const txt = Array.isArray(v) ? String(v[0]) : typeof v === "string" ? v : JSON.stringify(v);
        fields[k] = txt;
      }
      const first = Object.entries(fields)[0];
      if (first) message = `${first[0]} : ${first[1]}`;
    }
  }
  if (status === 413) message = "Fichier trop volumineux.";
  return new ApiError(message, status, fields);
}

async function refreshAccess(): Promise<string | null> {
  const refresh = localStorage.getItem(REFRESH);
  if (!refresh) return null;
  const r = await fetch("/api/auth/refresh/", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ refresh }) });
  if (!r.ok) return null;
  const d = await r.json();
  localStorage.setItem(ACCESS, d.access);
  if (d.refresh) localStorage.setItem(REFRESH, d.refresh);
  return d.access as string;
}

export async function api<T = unknown>(path: string, init: RequestInit & { json?: unknown } = {}): Promise<T> {
  const doFetch = async (token: string | null) => {
    const headers = new Headers(init.headers);
    if (token) headers.set("Authorization", `Bearer ${token}`);
    let body = init.body;
    if (init.json !== undefined) {
      headers.set("Content-Type", "application/json");
      body = JSON.stringify(init.json);
    }
    return fetch(`/api${path}`, { ...init, headers, body });
  };
  let res = await doFetch(localStorage.getItem(ACCESS));
  if (res.status === 401) {
    const t = await refreshAccess();
    if (t) res = await doFetch(t);
    else {
      localStorage.removeItem(ACCESS);
      localStorage.removeItem(REFRESH);
      window.dispatchEvent(new Event("vv-logout"));
    }
  }
  const method = (init.method ?? "GET").toUpperCase();
  if (res.ok && method !== "GET" && path.startsWith("/dashboard/")) refreshSite();
  if (res.status === 204) return undefined as T;
  const data = await res.json().catch(() => null);
  if (!res.ok) throw parseErr(res.status, data);
  return data as T;
}

/** Ask Next.js to rebuild the public pages now, so the chef's change is live immediately (debounced). */
let refreshTimer: ReturnType<typeof setTimeout> | undefined;
function refreshSite() {
  clearTimeout(refreshTimer);
  refreshTimer = setTimeout(() => {
    const token = localStorage.getItem(ACCESS);
    if (!token) return;
    fetch("/internal/revalidate", { method: "POST", headers: { Authorization: `Bearer ${token}` } }).catch(() => {});
  }, 400);
}

/* ───────── auth context ───────── */
type User = { username: string; email: string };
type Ctx = { user: User | null; login: (u: string, p: string) => Promise<void>; logout: () => void };
const AuthCtx = createContext<Ctx | null>(null);
export const useAuth = () => {
  const c = useContext(AuthCtx);
  if (!c) throw new Error("no auth");
  return c;
};

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);
  const router = useRouter();
  const pathname = usePathname();
  const isLogin = pathname === "/dashboard/login";

  useEffect(() => {
    let alive = true;
    (async () => {
      if (!localStorage.getItem(ACCESS) && !localStorage.getItem(REFRESH)) {
        setReady(true);
        return;
      }
      try {
        const me = await api<User>("/auth/me/");
        if (alive) setUser(me);
      } catch {
        /* token invalid */
      }
      if (alive) setReady(true);
    })();
    const out = () => setUser(null);
    window.addEventListener("vv-logout", out);
    return () => {
      alive = false;
      window.removeEventListener("vv-logout", out);
    };
  }, []);

  useEffect(() => {
    if (!ready) return;
    if (!user && !isLogin) router.replace("/dashboard/login");
    if (user && isLogin) router.replace("/dashboard");
  }, [ready, user, isLogin, router]);

  const login = useCallback(async (username: string, password: string) => {
    const r = await fetch("/api/auth/login/", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ username, password }) });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(r.status === 429 ? "Trop de tentatives. Patientez une minute." : d.detail ?? "Connexion impossible.");
    localStorage.setItem(ACCESS, d.access);
    localStorage.setItem(REFRESH, d.refresh);
    setUser(d.user);
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem(ACCESS);
    localStorage.removeItem(REFRESH);
    setUser(null);
    router.replace("/dashboard/login");
  }, [router]);

  const value = useMemo(() => ({ user, login, logout }), [user, login, logout]);
  if (!ready || (!user && !isLogin) || (user && isLogin)) {
    return <div className="flex min-h-dvh items-center justify-center bg-cream"><div className="h-8 w-8 animate-spin rounded-full border-2 border-wine border-t-transparent" role="status" aria-label="Chargement" /></div>;
  }
  return <AuthCtx.Provider value={value}>{children}</AuthCtx.Provider>;
}

/* ───────── data hook ───────── */
/**
 * Fetches `path` (null = don't fetch). `loading` is derived — true until the result for the
 * current request key has arrived — so no state is set synchronously inside the effect.
 * Previous data stays visible while a reload is in flight.
 */
export function useApi<T>(path: string | null, deps: unknown[] = []) {
  const [tick, setTick] = useState(0);
  const key = path === null ? null : `${path}#${tick}#${JSON.stringify(deps)}`;
  const [res, setRes] = useState<{ key: string | null; data: T | null; error: string | null }>({ key: null, data: null, error: null });

  useEffect(() => {
    if (path === null || key === null) return;
    let alive = true;
    api<T>(path)
      .then((d) => alive && setRes({ key, data: d, error: null }))
      .catch((e: Error) => alive && setRes((r) => ({ key, data: r.data, error: e.message })));
    return () => {
      alive = false;
    };
  }, [path, key]);

  return {
    data: res.data,
    loading: key !== null && res.key !== key,
    error: res.key === key ? res.error : null,
    reload: () => setTick((t) => t + 1),
  };
}

/* ───────── toasts ───────── */
type Toast = { id: number; msg: string; kind: "ok" | "err" };
const ToastCtx = createContext<(msg: string, kind?: "ok" | "err") => void>(() => {});
export const useToast = () => useContext(ToastCtx);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [list, setList] = useState<Toast[]>([]);
  const push = useCallback((msg: string, kind: "ok" | "err" = "ok") => {
    const id = Date.now() + Math.random();
    setList((l) => [...l, { id, msg, kind }]);
    setTimeout(() => setList((l) => l.filter((t) => t.id !== id)), 4200);
  }, []);
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div className="pointer-events-none fixed bottom-24 left-1/2 z-[100] lg:bottom-5 flex -translate-x-1/2 flex-col items-center gap-2" aria-live="polite">
        {list.map((t) => (
          <div key={t.id} className={`pointer-events-auto rounded-xl px-5 py-3 text-sm font-medium text-white shadow-xl ${t.kind === "ok" ? "bg-cocoa" : "bg-bad"}`}>
            {t.kind === "ok" ? "✓ " : "⚠ "}{t.msg}
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}
