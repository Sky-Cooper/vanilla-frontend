"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";

/* Categorical palette – validated (validate_palette.js): wine, copper, blue, green. Always in this order. */
export const SERIES = ["#8e2f45", "#b8741a", "#2f6fcb", "#2e8b57"];
export const OTHER = "#b6a898";

const nf = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 0 });
export const fmt = (n: number) => nf.format(n);

/* ───────── KPI ───────── */
export function Kpi({ label, value, suffix, change, hint, accent }: { label: string; value: string; suffix?: string; change?: number | null; hint?: string; accent?: boolean }) {
  return (
    <div className={`d-card ${accent ? "!border-wine/30 !bg-wine !text-ivory" : ""}`}>
      <p className={`text-xs font-medium uppercase tracking-wider ${accent ? "text-gold-soft" : "text-muted"}`}>{label}</p>
      <p className="mt-2 flex items-baseline gap-1.5">
        <span className="font-display text-[2.4rem] font-semibold leading-none tabular-nums">{value}</span>
        {suffix && <span className={`text-sm ${accent ? "text-ivory/70" : "text-muted"}`}>{suffix}</span>}
      </p>
      <div className="mt-3 flex min-h-[22px] items-center gap-2 text-xs">
        {change != null && (
          <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-semibold ${change >= 0 ? (accent ? "bg-ivory/15 text-ivory" : "bg-ok/10 text-ok") : accent ? "bg-ivory/15 text-ivory" : "bg-bad/10 text-bad"}`}>
            <span aria-hidden>{change >= 0 ? "▲" : "▼"}</span>
            {change >= 0 ? "+" : ""}{change}%
            <span className="sr-only">{change >= 0 ? "en hausse" : "en baisse"}</span>
          </span>
        )}
        {(hint || change != null) && <span className={accent ? "text-ivory/60" : "text-muted"}>{hint ?? "vs période précédente"}</span>}
      </div>
    </div>
  );
}

/* ───────── Area / line chart with crosshair tooltip ───────── */
export type Point = { date: string; value: number };

export function AreaChart({ data, color = SERIES[0], format = fmt, unit = "", height = 280 }: { data: Point[]; color?: string; format?: (n: number) => string; unit?: string; height?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(720);
  const [hover, setHover] = useState<number | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setW(Math.max(280, e.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const m = { t: 16, r: 12, b: 28, l: 44 };
  const iw = w - m.l - m.r;
  const ih = height - m.t - m.b;

  const { max, ticks, pts } = useMemo(() => {
    const raw = Math.max(1, ...data.map((d) => d.value));
    const mag = Math.pow(10, Math.floor(Math.log10(raw)));
    const norm = raw / mag;
    const max = (norm <= 1 ? 1 : norm <= 2 ? 2 : norm <= 4 ? 4 : norm <= 5 ? 5 : 10) * mag;
    const ticks = [0, 0.25, 0.5, 0.75, 1].map((t) => t * max);
    const pts = data.map((d, i) => [m.l + (data.length === 1 ? iw / 2 : (i / (data.length - 1)) * iw), m.t + ih - (d.value / max) * ih] as const);
    return { max, ticks, pts };
  }, [data, iw, ih, m.l, m.t]);

  const line = pts.map((p, i) => `${i ? "L" : "M"}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(" ");
  const area = pts.length ? `${line} L${pts[pts.length - 1][0]},${m.t + ih} L${pts[0][0]},${m.t + ih} Z` : "";
  const gid = `g${useId().replace(/:/g, "")}`;

  function onMove(e: React.PointerEvent<SVGSVGElement>) {
    const r = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - r.left - m.l;
    const i = Math.round((x / iw) * (data.length - 1));
    setHover(Math.min(data.length - 1, Math.max(0, i)));
  }
  const labelEvery = Math.ceil(data.length / Math.max(2, Math.floor(iw / 80)));
  const d = (iso: string, long = false) =>
    new Intl.DateTimeFormat("fr-FR", long ? { weekday: "short", day: "numeric", month: "long" } : { day: "numeric", month: "short" }).format(new Date(iso + "T12:00:00"));
  const h = hover != null ? data[hover] : null;
  const hp = hover != null ? pts[hover] : null;
  void max;

  return (
    <div ref={ref} className="relative w-full">
      <svg width={w} height={height} onPointerMove={onMove} onPointerLeave={() => setHover(null)} role="img" aria-label={`Évolution sur ${data.length} jours`} className="touch-pan-y select-none">
        <defs>
          <linearGradient id={gid} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity=".22" />
            <stop offset="100%" stopColor={color} stopOpacity="0" />
          </linearGradient>
        </defs>
        {ticks.map((t, i) => {
          const y = m.t + ih - (t / (ticks[ticks.length - 1] || 1)) * ih;
          return (
            <g key={i}>
              <line x1={m.l} x2={w - m.r} y1={y} y2={y} stroke="#e4d8c6" strokeDasharray={i === 0 ? "" : "3 4"} strokeWidth="1" />
              <text x={m.l - 8} y={y + 4} textAnchor="end" fontSize="11" fill="#7a6a5f">{t >= 1000 ? `${fmt(t / 1000)}k` : fmt(t)}</text>
            </g>
          );
        })}
        {data.map((p, i) => i % labelEvery === 0 && (
          <text key={p.date} x={pts[i][0]} y={height - 8} textAnchor="middle" fontSize="11" fill="#7a6a5f">{d(p.date)}</text>
        ))}
        <path d={area} fill={`url(#${gid})`} />
        <path d={line} fill="none" stroke={color} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        {h && hp && (
          <g>
            <line x1={hp[0]} x2={hp[0]} y1={m.t} y2={m.t + ih} stroke="#2a1c17" strokeOpacity=".25" strokeDasharray="3 3" />
            <circle cx={hp[0]} cy={hp[1]} r="5" fill={color} stroke="#fff" strokeWidth="2" />
          </g>
        )}
      </svg>
      {h && hp && (
        <div className="pointer-events-none absolute z-10 -translate-x-1/2 rounded-xl bg-cocoa px-3 py-2 text-xs text-ivory shadow-xl" style={{ left: Math.min(Math.max(hp[0], 70), w - 70), top: Math.max(0, hp[1] - 62) }}>
          <p className="text-ivory/60">{d(h.date, true)}</p>
          <p className="mt-0.5 font-semibold tabular-nums">{format(h.value)} {unit}</p>
        </div>
      )}
    </div>
  );
}

/* ───────── Horizontal bar list (labels in text ink, bar carries identity) ───────── */
export function BarList({ rows, color = SERIES[0], format = fmt, unit = "" }: { rows: { id?: number | string; label: string; value: number; sub?: string }[]; color?: string; format?: (n: number) => string; unit?: string }) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  if (!rows.length) return <p className="py-8 text-center text-sm text-muted">Pas encore de données sur la période.</p>;
  return (
    <ul className="space-y-3.5">
      {rows.map((r, i) => (
        <li key={r.id ?? r.label} className="group" title={`${r.label} : ${format(r.value)} ${unit}`}>
          <div className="mb-1.5 flex items-baseline justify-between gap-3 text-sm">
            <span className="min-w-0 truncate text-ink"><span className="mr-2 text-xs tabular-nums text-muted">{i + 1}</span>{r.label}</span>
            <span className="shrink-0 font-medium tabular-nums text-ink">{format(r.value)} <span className="text-xs font-normal text-muted">{unit}</span></span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-sand/50">
            <div className="h-full rounded-full transition-all duration-700 group-hover:brightness-110" style={{ width: `${(r.value / max) * 100}%`, background: color }} />
          </div>
          {r.sub && <p className="mt-1 text-xs text-muted">{r.sub}</p>}
        </li>
      ))}
    </ul>
  );
}

/* ───────── Donut with legend (≤4 + Autres) ───────── */
export function Donut({ rows, unit = "DH" }: { rows: { label: string; value: number }[]; unit?: string }) {
  const [hover, setHover] = useState<number | null>(null);
  const sorted = [...rows].sort((a, b) => b.value - a.value);
  const top = sorted.slice(0, 4);
  const rest = sorted.slice(4).reduce((s, r) => s + r.value, 0);
  const items = rest > 0 ? [...top, { label: "Autres", value: rest }] : top;
  const total = items.reduce((s, r) => s + r.value, 0);
  if (!total) return <p className="py-8 text-center text-sm text-muted">Pas encore de ventes sur la période.</p>;

  const R = 62, r = 42, c = 80;
  const starts = items.map((_, i) => items.slice(0, i).reduce((sum, r) => sum + r.value, 0));
  const arcs = items.map((it, i) => {
    const a0 = (starts[i] / total) * Math.PI * 2 - Math.PI / 2;
    const a1 = ((starts[i] + it.value) / total) * Math.PI * 2 - Math.PI / 2 - 0.02;
    const large = a1 - a0 > Math.PI ? 1 : 0;
    const p = (rad: number, a: number) => `${(c + rad * Math.cos(a)).toFixed(2)},${(c + rad * Math.sin(a)).toFixed(2)}`;
    const dd = items.length === 1 ? "" : `M${p(R, a0)} A${R},${R} 0 ${large} 1 ${p(R, a1)} L${p(r, a1)} A${r},${r} 0 ${large} 0 ${p(r, a0)} Z`;
    return { dd, color: it.label === "Autres" ? OTHER : SERIES[i] };
  });
  const active = hover != null ? items[hover] : null;

  return (
    <div className="flex flex-wrap items-center gap-6">
      <svg viewBox="0 0 160 160" className="h-40 w-40 shrink-0" role="img" aria-label="Répartition du chiffre d'affaires par catégorie">
        {items.length === 1 ? (
          <circle cx={c} cy={c} r={(R + r) / 2} fill="none" stroke={arcs[0].color} strokeWidth={R - r} />
        ) : (
          arcs.map((a, i) => (
            <path key={i} d={a.dd} fill={a.color} opacity={hover == null || hover === i ? 1 : 0.35} onPointerEnter={() => setHover(i)} onPointerLeave={() => setHover(null)} className="transition-opacity" />
          ))
        )}
        <text x={c} y={c - 2} textAnchor="middle" fontSize="15" fontWeight="600" fill="#2a1c17" fontFamily="var(--font-cormorant)">{active ? `${Math.round((active.value / total) * 100)}%` : fmt(total)}</text>
        <text x={c} y={c + 14} textAnchor="middle" fontSize="9" fill="#7a6a5f">{active ? active.label.slice(0, 16) : unit}</text>
      </svg>
      <ul className="min-w-[160px] flex-1 space-y-2.5 text-sm">
        {items.map((it, i) => (
          <li key={it.label} className="flex items-center justify-between gap-3" onPointerEnter={() => setHover(i)} onPointerLeave={() => setHover(null)}>
            <span className="flex min-w-0 items-center gap-2"><span className="h-2.5 w-2.5 shrink-0 rounded-sm" style={{ background: it.label === "Autres" ? OTHER : SERIES[i] }} /><span className="truncate">{it.label}</span></span>
            <span className="tabular-nums text-muted">{Math.round((it.value / total) * 100)}%</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/* ───────── Funnel ───────── */
export function Funnel({ steps }: { steps: { label: string; value: number }[] }) {
  const max = Math.max(1, steps[0]?.value ?? 1);
  return (
    <ol className="space-y-3">
      {steps.map((s, i) => {
        const prev = i ? steps[i - 1].value : null;
        const rate = prev ? Math.round((s.value / prev) * 100) : null;
        return (
          <li key={s.label} title={`${s.label} : ${fmt(s.value)}`}>
            <div className="mb-1.5 flex items-baseline justify-between text-sm">
              <span>{s.label}</span>
              <span className="tabular-nums"><b>{fmt(s.value)}</b>{rate != null && <span className="ml-2 text-xs text-muted">{rate}% de l&apos;étape précédente</span>}</span>
            </div>
            <div className="h-7 overflow-hidden rounded-lg bg-sand/40">
              <div className="h-full rounded-lg transition-all duration-700" style={{ width: `${Math.max(2, (s.value / max) * 100)}%`, background: SERIES[0], opacity: 1 - i * 0.2 }} />
            </div>
          </li>
        );
      })}
    </ol>
  );
}
