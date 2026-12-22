"use client";

import { useState } from "react";

export default function ImportEnrichPage() {
  const [status, setStatus] = useState("");
  async function onChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    setStatus("등록 중...");
    try {
      const items = JSON.parse(await file.text());
      const res = await fetch("/api/enrich/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(items),
      });
      const data = await res.json();
      setStatus(`완료: 성공 ${data.done ?? 0}명 · 실패 ${data.failed ?? 0}명`);
    } catch {
      setStatus("실패: 파일을 확인해 주세요.");
    }
  }
  return (
    <main className="flex w-full flex-col gap-4 px-4 py-4 xl:px-6">
      <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        <h1 className="text-2xl font-bold text-slate-950">약력 일괄 등록</h1>
        <p className="mt-2 text-sm text-slate-600">약력 JSON 파일을 올리면 연락처에 반영돼요.</p>
        <input type="file" accept=".json,application/json" onChange={onChange} className="mt-4 block text-sm" />
        {status ? <p className="mt-4 rounded-2xl bg-cyan-50 px-4 py-3 text-sm font-semibold text-cyan-900">{status}</p> : null}
      </section>
    </main>
  );
}
