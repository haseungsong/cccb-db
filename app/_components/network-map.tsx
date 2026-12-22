"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";

export type NetNode = { id: string; label: string; kind: "person" | "company" | "event"; score: number; sub: string; href?: string; photoUrl?: string | null; detail?: string; meta?: string };
export type NetEdge = { a: string; b: string; weight: number };

type Placed = NetNode & { x: number; y: number; vx: number; vy: number; degree: number };

const W = 1280, H = 800;
const color = (k: string) => (k === "person" ? "#0891b2" : k === "company" ? "#e11d48" : "#d97706");
const kindLabel = (k: string) => (k === "person" ? "사람" : k === "company" ? "기관" : "행사");

export default function NetworkMap({ nodes, edges }: { nodes: NetNode[]; edges: NetEdge[] }) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [hoverId, setHoverId] = useState<string | null>(null);
  const [filter, setFilter] = useState("");
  const [show, setShow] = useState({ person: true, company: true, event: true });
  const [view, setView] = useState({ x: 0, y: 0, k: 1 });
  const [tick, setTick] = useState(0);
  const [pathFrom, setPathFrom] = useState("");
  const [pathTo, setPathTo] = useState("");
  const [minDegree, setMinDegree] = useState(0);
  const [labels, setLabels] = useState(true);
  const [preset, setPreset] = useState("전체");
  const dragRef = useRef<{ id: string | null; pan: boolean; sx: number; sy: number; vx: number; vy: number }>({ id: null, pan: false, sx: 0, sy: 0, vx: 0, vy: 0 });
  const svgRef = useRef<SVGSVGElement | null>(null);

  const placedRef = useRef<Placed[]>([]);
  if (!placedRef.current.length) {
    const degree = new Map<string, number>();
    edges.forEach((e) => { degree.set(e.a, (degree.get(e.a) ?? 0) + 1); degree.set(e.b, (degree.get(e.b) ?? 0) + 1); });
    placedRef.current = nodes.map((n, i) => {
      const a = (i / nodes.length) * Math.PI * 2;
      const r = n.kind === "company" ? 230 : n.kind === "event" ? 340 : 300 + ((i * 53) % 120);
      return { ...n, x: W / 2 + Math.cos(a) * r, y: H / 2 + Math.sin(a) * r * 0.68, vx: 0, vy: 0, degree: degree.get(n.id) ?? 0 };
    });
  }
  const placed = placedRef.current;
  const byId = useMemo(() => new Map(placed.map((n) => [n.id, n])), [placed]);

  useEffect(() => {
    let raf = 0; let steps = 0;
    const step = () => {
      const ps = placedRef.current;
      for (let i = 0; i < ps.length; i++) {
        for (let j = i + 1; j < ps.length; j++) {
          const a = ps[i], b = ps[j];
          let dx = a.x - b.x, dy = a.y - b.y;
          let d2 = dx * dx + dy * dy;
          if (d2 < 1) { dx = Math.random() - 0.5; dy = Math.random() - 0.5; d2 = 1; }
          const f = Math.min(2600 / d2, 2.2);
          const d = Math.sqrt(d2);
          a.vx += (dx / d) * f; a.vy += (dy / d) * f;
          b.vx -= (dx / d) * f; b.vy -= (dy / d) * f;
        }
      }
      edges.forEach((e) => {
        const a = byId.get(e.a), b = byId.get(e.b);
        if (!a || !b) return;
        const dx = b.x - a.x, dy = b.y - a.y;
        const d = Math.max(Math.hypot(dx, dy), 1);
        const target = a.kind === "person" && b.kind === "company" ? 130 : 190;
        const f = ((d - target) / d) * 0.018 * e.weight;
        a.vx += dx * f; a.vy += dy * f; b.vx -= dx * f; b.vy -= dy * f;
      });
      ps.forEach((p) => {
        p.vx += (W / 2 - p.x) * 0.0016; p.vy += (H / 2 - p.y) * 0.0016;
        p.vx *= 0.82; p.vy *= 0.82;
        if (dragRef.current.id !== p.id) { p.x += p.vx; p.y += p.vy; }
        p.x = Math.max(50, Math.min(W - 50, p.x));
        p.y = Math.max(45, Math.min(H - 45, p.y));
      });
      setTick((t) => t + 1);
      steps += 1;
      if (steps < 260) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [edges, byId]);

  const focusId = hoverId ?? selectedId;
  const neighbors = useMemo(() => {
    if (!focusId) return null;
    const set = new Set<string>([focusId]);
    edges.forEach((e) => { if (e.a === focusId) set.add(e.b); if (e.b === focusId) set.add(e.a); });
    return set;
  }, [focusId, edges]);

  const q = filter.trim().toLowerCase();
  const matches = q ? placed.filter((n) => n.label.toLowerCase().includes(q)).slice(0, 8) : [];
  const selected = selectedId ? byId.get(selectedId) : null;
  const selectedLinks = selected ? edges.filter((e) => e.a === selected.id || e.b === selected.id).map((e) => byId.get(e.a === selected.id ? e.b : e.a)).filter(Boolean) as Placed[] : [];
  const findNode = (text: string) => placed.find((n) => n.label.toLowerCase() === text.trim().toLowerCase()) ?? placed.find((n) => n.label.toLowerCase().includes(text.trim().toLowerCase()));
  const path = useMemo(() => {
    if (!pathFrom.trim() || !pathTo.trim()) return null;
    const start = findNode(pathFrom); const goal = findNode(pathTo);
    if (!start || !goal) return null;
    const prev = new Map<string, string | null>([[start.id, null]]);
    const queue = [start.id];
    while (queue.length) {
      const cur = queue.shift() as string;
      if (cur === goal.id) break;
      edges.forEach((e) => {
        const next = e.a === cur ? e.b : e.b === cur ? e.a : null;
        if (next && !prev.has(next)) { prev.set(next, cur); queue.push(next); }
      });
    }
    if (!prev.has(goal.id)) return [];
    const route: string[] = [];
    let cur: string | null = goal.id;
    while (cur) { route.unshift(cur); cur = prev.get(cur) ?? null; }
    return route;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathFrom, pathTo, edges]);
  const pathSet = path && path.length ? new Set(path) : null;
  const suggestions = useMemo(() => {
    const people = [...placed].filter((n) => n.kind === "person").sort((a, b) => b.degree - a.degree);
    const companies = [...placed].filter((n) => n.kind === "company").sort((a, b) => b.degree - a.degree);
    const events = [...placed].filter((n) => n.kind === "event").sort((a, b) => b.degree - a.degree);
    const out: { label: string; from: string; to: string }[] = [];
    if (people[0] && companies[0]) out.push({ label: `다리 역할 → 최대 기관`, from: people[0].label, to: companies[0].label });
    if (people[1] && companies[1]) out.push({ label: `핵심 인사 → 주요 기관`, from: people[1].label, to: companies[1].label });
    if (people[0] && events[0]) out.push({ label: `다리 역할 → 큰 행사`, from: people[0].label, to: events[0].label });
    const weak = [...people].reverse().find((n) => n.degree >= 1);
    if (weak && companies[0]) out.push({ label: `연결 약한 사람 → 최대 기관`, from: weak.label, to: companies[0].label });
    return out;
  }, [placed]);
  const bridges = [...placed].filter((n) => n.kind === "person").sort((a, b) => b.degree - a.degree).slice(0, 8);

  const toSvg = (ev: React.PointerEvent) => {
    const rect = svgRef.current?.getBoundingClientRect();
    if (!rect) return { x: 0, y: 0 };
    return { x: ((ev.clientX - rect.left) / rect.width) * W, y: ((ev.clientY - rect.top) / rect.height) * H };
  };

  const radius = (n: Placed) => (n.kind === "person" ? 8 + Math.min(n.score / 7, 10) : 12 + Math.min(n.score / 5, 13));

  return (
    <div className="grid gap-3 xl:grid-cols-[1fr_320px]">
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <input value={filter} onChange={(e) => setFilter(e.target.value)} placeholder="이름·기관·행사 검색" className="w-72 rounded-full border border-slate-300 bg-white px-4 py-2 text-sm shadow-sm" />
            {matches.length ? (
              <div className="absolute z-10 mt-1 w-72 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-lg">
                {matches.map((m) => (
                  <button key={m.id} onClick={() => { setSelectedId(m.id); setFilter(""); }} className="block w-full px-3 py-2 text-left text-sm hover:bg-cyan-50">
                    <span className="font-semibold">{m.label}</span> <span className="text-xs text-slate-500">{kindLabel(m.kind)}</span>
                  </button>
                ))}
              </div>
            ) : null}
          </div>
          {(["person", "company", "event"] as const).map((k) => (
            <button key={k} onClick={() => setShow((s) => ({ ...s, [k]: !s[k] }))} className={`rounded-full px-3 py-2 text-sm font-semibold ${show[k] ? "text-white" : "bg-white text-slate-400 border border-slate-200"}`} style={show[k] ? { background: color(k) } : undefined}>
              ● {kindLabel(k)}
            </button>
          ))}
          <button onClick={() => setView((v) => ({ ...v, k: Math.min(v.k + 0.25, 3) }))} className="rounded-full border border-slate-300 bg-white px-3 py-2 text-sm font-semibold">확대</button>
          <button onClick={() => setView((v) => ({ ...v, k: Math.max(v.k - 0.25, 0.6) }))} className="rounded-full border border-slate-300 bg-white px-3 py-2 text-sm font-semibold">축소</button>
          <button onClick={() => { setView({ x: 0, y: 0, k: 1 }); setSelectedId(null); }} className="rounded-full border border-slate-300 bg-white px-3 py-2 text-sm font-semibold">초기화</button>
          <button onClick={() => {
            const svg = svgRef.current; if (!svg) return;
            const blob = new Blob([new XMLSerializer().serializeToString(svg)], { type: "image/svg+xml" });
            const url = URL.createObjectURL(blob);
            const a = document.createElement("a"); a.href = url; a.download = "인맥지도.svg"; a.click();
            URL.revokeObjectURL(url);
          }} className="rounded-full border border-slate-300 bg-white px-3 py-2 text-sm font-semibold">지도 저장</button>
          <span className="text-xs text-slate-500">드래그로 이동 · 점 끌어보기 · 누르면 연결만 강조</span>
          <div className="flex gap-1.5">
            {["전체", "기관 중심", "행사 중심", "핵심만"].map((name) => (
              <button key={name} onClick={() => {
                setPreset(name);
                if (name === "전체") { setShow({ person: true, company: true, event: true }); setMinDegree(0); }
                if (name === "기관 중심") { setShow({ person: true, company: true, event: false }); setMinDegree(1); }
                if (name === "행사 중심") { setShow({ person: true, company: false, event: true }); setMinDegree(1); }
                if (name === "핵심만") { setShow({ person: true, company: true, event: true }); setMinDegree(3); }
              }} className={`rounded-full px-3 py-1.5 text-xs font-bold ${preset === name ? "bg-slate-950 text-white" : "bg-white text-slate-600 border border-slate-200"}`}>{name}</button>
            ))}
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-rose-200 bg-rose-50 p-3">
          <span className="text-sm font-bold text-rose-800">연결 경로 찾기</span>
          <input value={pathFrom} onChange={(e) => setPathFrom(e.target.value)} placeholder="출발 사람·기관" className="w-44 rounded-full border border-rose-200 bg-white px-3 py-1.5 text-sm" />
          <span className="text-rose-400">→</span>
          <input value={pathTo} onChange={(e) => setPathTo(e.target.value)} placeholder="도착 사람·기관" className="w-44 rounded-full border border-rose-200 bg-white px-3 py-1.5 text-sm" />
          <div className="flex w-full flex-wrap gap-1.5">
            <span className="text-xs font-bold text-rose-700">추천 예시:</span>
            {suggestions.map((sug) => <button key={sug.label} onClick={() => { setPathFrom(sug.from); setPathTo(sug.to); }} className="rounded-full bg-white px-2.5 py-1 text-xs font-semibold text-rose-800 shadow-sm">{sug.label}: {sug.from} → {sug.to}</button>)}
          </div>
          {path && path.length ? <span className="text-sm font-semibold text-rose-900">{path.map((id) => byId.get(id)?.label).join(" → ")}</span> : path && !path.length ? <span className="text-sm text-rose-700">아직 연결 경로가 없어요. 약력 단서가 쌓이면 생겨요.</span> : <span className="text-xs text-rose-700">누구를 통하면 닿는지 최단 경로를 보여줘요</span>}
        </div>
        <div className="flex flex-wrap items-center gap-3 text-sm">
          <label className="flex items-center gap-2">연결 {minDegree}개 이상만
            <input type="range" min={0} max={8} value={minDegree} onChange={(e) => setMinDegree(Number(e.target.value))} />
          </label>
          <label className="flex items-center gap-2"><input type="checkbox" checked={labels} onChange={(e) => setLabels(e.target.checked)} /> 이름 표시</label>
        </div>
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-[radial-gradient(circle_at_50%_40%,#ffffff,#eef6f9)] shadow-sm">
          <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} className="block h-[72vh] w-full touch-none select-none"
            onPointerDown={(ev) => { const p = toSvg(ev); dragRef.current = { id: null, pan: true, sx: p.x, sy: p.y, vx: view.x, vy: view.y }; }}
            onPointerMove={(ev) => {
              const p = toSvg(ev);
              if (dragRef.current.id) {
                const node = byId.get(dragRef.current.id);
                if (node) { node.x = (p.x - view.x) / view.k; node.y = (p.y - view.y) / view.k; setTick((t) => t + 1); }
              } else if (dragRef.current.pan) {
                setView((v) => ({ ...v, x: dragRef.current.vx + (p.x - dragRef.current.sx), y: dragRef.current.vy + (p.y - dragRef.current.sy) }));
              }
            }}
            onPointerUp={() => { dragRef.current = { id: null, pan: false, sx: 0, sy: 0, vx: 0, vy: 0 }; }}
            onWheel={(ev) => setView((v) => ({ ...v, k: Math.max(0.6, Math.min(3, v.k - ev.deltaY * 0.001)) }))}>
            <g transform={`translate(${view.x} ${view.y}) scale(${view.k})`}>
              {edges.map((e, i) => {
                const a = byId.get(e.a), b = byId.get(e.b);
                if (!a || !b || !show[a.kind] || !show[b.kind]) return null;
                const active = pathSet ? pathSet.has(e.a) && pathSet.has(e.b) : !neighbors || (neighbors.has(e.a) && neighbors.has(e.b));
                return <line key={i} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={active && (neighbors || pathSet) ? "#e11d48" : "#94a3b8"} strokeWidth={active && (neighbors || pathSet) ? 2.6 : Math.min(e.weight, 2)} opacity={active ? (neighbors || pathSet ? 0.9 : 0.32) : 0.05} />;
              })}
              {placed.filter((n) => show[n.kind]).map((n) => {
                const dim = (pathSet && !pathSet.has(n.id)) || (neighbors && !neighbors.has(n.id)) || n.degree < minDegree;
                const r = radius(n);
                return (
                  <g key={n.id} opacity={dim ? 0.14 : 1} className="cursor-pointer"
                    onPointerDown={(ev) => { ev.stopPropagation(); dragRef.current = { id: n.id, pan: false, sx: 0, sy: 0, vx: 0, vy: 0 }; }}
                    onClick={() => setSelectedId(n.id)}
                    onMouseEnter={() => setHoverId(n.id)} onMouseLeave={() => setHoverId(null)}>
                    {n.photoUrl ? (
                      <>
                        <defs><clipPath id={`clip-${n.id}`}><circle cx={n.x} cy={n.y} r={r} /></clipPath></defs>
                        <image href={n.photoUrl} x={n.x - r} y={n.y - r} width={r * 2} height={r * 2} clipPath={`url(#clip-${n.id})`} preserveAspectRatio="xMidYMid slice" />
                        <circle cx={n.x} cy={n.y} r={r} fill="none" stroke={color(n.kind)} strokeWidth={selectedId === n.id ? 4 : 2.5} />
                      </>
                    ) : (
                      <circle cx={n.x} cy={n.y} r={r} fill={color(n.kind)} stroke="white" strokeWidth={selectedId === n.id ? 4 : 2} />
                    )}
                    {labels || n.kind !== "person" || focusId === n.id ? <text x={n.x} y={n.y + r + 13} textAnchor="middle" fontSize={n.kind === "person" ? 11 : 12.5} fontWeight={n.kind === "person" ? 600 : 800} fill="#0f172a" stroke="white" strokeWidth={3} paintOrder="stroke">
                      {n.label.length > 20 ? `${n.label.slice(0, 20)}…` : n.label}
                    </text> : null}
                  </g>
                );
              })}
            </g>
          </svg>
        </div>
      </div>
      <aside className="flex flex-col gap-3">
        {selected ? (
          <div className="rounded-2xl border border-cyan-200 bg-cyan-50 p-4 shadow-sm">
            <div className="text-xs font-bold" style={{ color: color(selected.kind) }}>{kindLabel(selected.kind)} · 연결 {selected.degree}개 · 중심성 {Math.round((selected.degree / Math.max(placed.length - 1, 1)) * 100)}점</div>
            <div className="mt-1 text-lg font-bold text-slate-950">{selected.label}</div>
            <div className="mt-1 text-sm leading-6 text-slate-700">{selected.sub}</div>
            {selected.href ? <Link href={selected.href} className="mt-3 inline-block rounded-full bg-cyan-600 px-4 py-2 text-sm font-semibold text-white">상세 보기</Link> : null}
            <div className="mt-4 text-sm font-bold">연결된 곳</div>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {selectedLinks.slice(0, 24).map((l) => (
                <button key={l.id} onClick={() => setSelectedId(l.id)} className="rounded-full bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 shadow-sm hover:bg-cyan-100">{l.label}</button>
              ))}
              {!selectedLinks.length ? <span className="text-sm text-slate-500">연결이 없어요</span> : null}
            </div>
          </div>
        ) : (
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="font-bold">이렇게 쓰세요</div>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-sm leading-6 text-slate-700">
              <li>기관을 누르면 그 기관과 연결된 핵심 인사가 보여요.</li>
              <li>사람을 누르면 소속 기관과 함께한 행사가 강조돼요.</li>
              <li>선이 많이 모인 사람이 다리 역할이에요.</li>
            </ul>
          </div>
        )}
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="font-bold">다리 역할 핵심 인사</div>
          <div className="mt-2 space-y-1.5">
            {bridges.map((b, i) => (
              <button key={b.id} onClick={() => setSelectedId(b.id)} className="flex w-full items-center justify-between rounded-xl bg-slate-50 px-3 py-2 text-left text-sm hover:bg-cyan-50">
                <span><span className="font-bold text-cyan-700">{i + 1}</span> {b.label}</span>
                <span className="text-xs font-semibold text-slate-500">연결 {b.degree}</span>
              </button>
            ))}
          </div>
        </div>
      </aside>
      {selected && selected.kind === "person" ? (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/50 p-3 sm:items-center" onClick={() => setSelectedId(null)}>
          <div className="max-h-[88vh] w-full max-w-lg overflow-y-auto rounded-3xl bg-white p-5 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start gap-4">
              {selected.photoUrl ? <img src={selected.photoUrl} alt="" className="h-20 w-20 rounded-2xl object-cover" /> : <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-cyan-100 text-2xl font-black text-cyan-800">{selected.label.slice(0, 1)}</div>}
              <div className="min-w-0 flex-1">
                <div className="text-xs font-bold text-cyan-700">사람 · 연결 {selected.degree}개</div>
                <h3 className="truncate text-2xl font-black text-slate-950">{selected.label}</h3>
                <p className="text-sm text-slate-600">{selected.sub}</p>
                {selected.meta ? <p className="mt-1 text-xs font-semibold text-slate-500">{selected.meta}</p> : null}
              </div>
              <button onClick={() => setSelectedId(null)} className="rounded-full bg-slate-100 px-3 py-1 font-bold">×</button>
            </div>
            {selected.detail ? <div className="mt-4 whitespace-pre-line rounded-2xl bg-slate-50 p-4 text-sm leading-6 text-slate-700">{selected.detail}</div> : <p className="mt-4 rounded-2xl bg-slate-50 p-4 text-sm text-slate-500">아직 약력이 없어요. 자동 수집으로 채워지는 중이에요.</p>}
            <div className="mt-4 flex flex-wrap gap-1.5">
              {selectedLinks.map((n) => <button key={n.id} onClick={() => setSelectedId(n.id)} className="rounded-full border border-slate-200 px-2.5 py-1 text-xs font-semibold">{n.label}</button>)}
            </div>
            {selected.href ? <a href={selected.href} className="mt-5 block rounded-full bg-cyan-700 py-3 text-center font-bold text-white">연락처 상세 열기</a> : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}
