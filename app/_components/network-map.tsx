"use client";
import { useMemo, useState } from "react";
import Link from "next/link";

export type NetNode = { id: string; label: string; kind: "person" | "company" | "event"; score: number; sub: string; href?: string };
export type NetEdge = { a: string; b: string; weight: number };

export default function NetworkMap({ nodes, edges }: { nodes: NetNode[]; edges: NetEdge[] }) {
  const [selected, setSelected] = useState<NetNode | null>(null);
  const [filter, setFilter] = useState("");
  const [zoom, setZoom] = useState(1);

  const placed = useMemo(() => {
    const W = 1200, H = 760, cx = W / 2, cy = H / 2;
    const companies = nodes.filter((n) => n.kind === "company");
    const events = nodes.filter((n) => n.kind === "event");
    const people = nodes.filter((n) => n.kind === "person");
    const pos = new Map<string, { x: number; y: number }>();
    companies.forEach((n, i) => {
      const a = (i / Math.max(companies.length, 1)) * Math.PI * 2;
      pos.set(n.id, { x: cx + Math.cos(a) * 300, y: cy + Math.sin(a) * 210 });
    });
    events.forEach((n, i) => {
      const a = (i / Math.max(events.length, 1)) * Math.PI * 2 + 0.4;
      pos.set(n.id, { x: cx + Math.cos(a) * 500, y: cy + Math.sin(a) * 320 });
    });
    people.forEach((n, i) => {
      const linked = edges.filter((e) => e.a === n.id || e.b === n.id).map((e) => (e.a === n.id ? e.b : e.a));
      const anchors = linked.map((id) => pos.get(id)).filter(Boolean) as { x: number; y: number }[];
      if (anchors.length) {
        const ax = anchors.reduce((s, p) => s + p.x, 0) / anchors.length;
        const ay = anchors.reduce((s, p) => s + p.y, 0) / anchors.length;
        const jitter = ((i * 137) % 90) - 45;
        pos.set(n.id, { x: ax + jitter, y: ay + ((i * 89) % 90) - 45 });
      } else {
        const a = (i / Math.max(people.length, 1)) * Math.PI * 2;
        pos.set(n.id, { x: cx + Math.cos(a) * 420, y: cy + Math.sin(a) * 280 });
      }
    });
    return nodes.map((n) => ({ ...n, ...(pos.get(n.id) ?? { x: cx, y: cy }) }));
  }, [nodes, edges]);

  const byId = new Map(placed.map((n) => [n.id, n]));
  const q = filter.trim().toLowerCase();
  const visible = q ? new Set(placed.filter((n) => n.label.toLowerCase().includes(q)).map((n) => n.id)) : null;
  const color = (k: string) => (k === "person" ? "#0891b2" : k === "company" ? "#e11d48" : "#f59e0b");
  const radius = (n: NetNode) => (n.kind === "person" ? 7 + Math.min(n.score / 8, 9) : 10 + Math.min(n.score / 6, 12));

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <input value={filter} onChange={(e) => setFilter(e.target.value)} placeholder="이름·기관·행사 검색해서 강조" className="w-72 rounded-full border border-slate-300 px-4 py-2 text-sm" />
        <button onClick={() => setZoom((z) => Math.min(z + 0.2, 2.4))} className="rounded-full border border-slate-300 bg-white px-3 py-2 text-sm font-semibold">확대</button>
        <button onClick={() => setZoom((z) => Math.max(z - 0.2, 0.6))} className="rounded-full border border-slate-300 bg-white px-3 py-2 text-sm font-semibold">축소</button>
        <span className="text-xs text-slate-500"><span className="font-bold text-cyan-700">● 사람</span> <span className="font-bold text-rose-600">● 기관</span> <span className="font-bold text-amber-600">● 행사</span> · 점을 누르면 정보가 보여요</span>
      </div>
      <div className="overflow-auto rounded-2xl border border-slate-200 bg-slate-50">
        <svg viewBox="0 0 1200 760" style={{ width: `${1200 * zoom}px`, maxWidth: "none" }} className="block">
          {edges.map((e, i) => {
            const a = byId.get(e.a); const b = byId.get(e.b);
            if (!a || !b) return null;
            const dim = visible && !visible.has(e.a) && !visible.has(e.b);
            return <line key={i} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="#94a3b8" strokeWidth={Math.min(e.weight, 3)} opacity={dim ? 0.05 : 0.35} />;
          })}
          {placed.map((n) => {
            const dim = visible && !visible.has(n.id);
            return (
              <g key={n.id} opacity={dim ? 0.15 : 1} onClick={() => setSelected(n)} className="cursor-pointer">
                <circle cx={n.x} cy={n.y} r={radius(n)} fill={color(n.kind)} stroke="white" strokeWidth={2} />
                <text x={n.x} y={n.y - radius(n) - 4} textAnchor="middle" fontSize={n.kind === "person" ? 11 : 12} fontWeight={n.kind === "person" ? 500 : 700} fill="#0f172a">{n.label.length > 18 ? `${n.label.slice(0, 18)}…` : n.label}</text>
              </g>
            );
          })}
        </svg>
      </div>
      {selected ? (
        <div className="rounded-2xl border border-cyan-200 bg-cyan-50 p-4">
          <div className="font-bold">{selected.label}</div>
          <div className="mt-1 text-sm text-slate-700">{selected.sub}</div>
          {selected.href ? <Link href={selected.href} className="mt-2 inline-block rounded-full bg-cyan-600 px-4 py-2 text-sm font-semibold text-white">상세 보기</Link> : null}
        </div>
      ) : null}
    </div>
  );
}
