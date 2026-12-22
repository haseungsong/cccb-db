"use client";
import { useState } from "react";
export default function PersonQuickView({ id, name, company, summary, photoUrl, email, phone }: { id: string; name: string; company: string; summary: string; photoUrl?: string | null; email: string; phone: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button onClick={() => setOpen(true)} className="absolute bottom-3 right-3 z-10 rounded-full bg-cyan-700 px-3 py-1.5 text-xs font-bold text-white shadow lg:hidden">빠른 보기</button>
      {open ? (
        <div className="fixed inset-0 z-50 flex items-end bg-slate-950/50" onClick={() => setOpen(false)}>
          <div className="max-h-[88vh] w-full overflow-y-auto rounded-t-[2rem] bg-white p-5 pb-24" onClick={(e) => e.stopPropagation()}>
            <div className="mx-auto mb-4 h-1.5 w-12 rounded-full bg-slate-200" />
            <div className="flex items-center gap-4">
              {photoUrl ? <img src={photoUrl} alt="" className="h-16 w-16 rounded-2xl object-cover" /> : <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-cyan-100 text-2xl font-black text-cyan-800">{name.slice(0, 1)}</div>}
              <div><h3 className="text-xl font-black">{name}</h3><p className="text-sm text-slate-500">{company || "기관 미상"}</p></div>
            </div>
            <p className="mt-4 leading-7 text-slate-700">{summary || "아직 약력이 없어요. 자동으로 채워지는 중이에요."}</p>
            <div className="mt-5 grid grid-cols-2 gap-2">
              {phone ? <a href={`tel:${phone}`} className="rounded-2xl bg-emerald-600 py-3 text-center font-bold text-white">전화</a> : null}
              {email ? <a href={`mailto:${email}`} className="rounded-2xl bg-slate-950 py-3 text-center font-bold text-white">메일</a> : null}
              <a href={`/cards/${id}`} className="col-span-2 rounded-2xl bg-cyan-700 py-3 text-center font-bold text-white">상세 열기</a>
              <button onClick={() => setOpen(false)} className="col-span-2 rounded-2xl bg-slate-100 py-3 font-bold">닫기</button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
