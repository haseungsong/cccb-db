"use client";
import { useState } from "react";
export type CorePerson = { id: string; name: string; company: string; score: number; photoUrl?: string | null };
export default function CoreListPopup({ label, people }: { label: string; people: CorePerson[] }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button onClick={() => setOpen(true)} className="font-bold text-cyan-800 underline">{label}</button>
      {open ? (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/50 p-3 sm:items-center" onClick={() => setOpen(false)}>
          <div className="max-h-[88vh] w-full max-w-lg overflow-y-auto rounded-3xl bg-white p-5 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between"><h3 className="text-xl font-black">{label}</h3><button onClick={() => setOpen(false)} className="rounded-full bg-slate-100 px-3 py-1 font-bold">×</button></div>
            <div className="mt-4 space-y-2">
              {people.map((p) => (
                <a key={p.id} href={`/cards/${p.id}`} className="flex items-center gap-3 rounded-2xl bg-slate-50 p-3 hover:bg-cyan-50">
                  {p.photoUrl ? <img src={p.photoUrl} alt="" className="h-11 w-11 rounded-full object-cover" /> : <div className="flex h-11 w-11 items-center justify-center rounded-full bg-cyan-100 font-black text-cyan-800">{p.name.slice(0, 1)}</div>}
                  <div className="min-w-0 flex-1"><div className="truncate font-bold">{p.name}</div><div className="truncate text-sm text-slate-500">{p.company || "기관 없음"}</div></div>
                  <span className="text-sm font-bold text-rose-600">핵심 {p.score}</span>
                </a>
              ))}
              {!people.length ? <p className="text-slate-500">없어요</p> : null}
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
