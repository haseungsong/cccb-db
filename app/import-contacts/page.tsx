"use client";
import { useState } from "react";
export default function ImportContactsPage() {
  const [status, setStatus] = useState("");
  async function onFile(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    setStatus("등록 중...");
    const items = JSON.parse(await file.text());
    const response = await fetch("/api/contacts/import", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(items) });
    const result = await response.json();
    setStatus(`신규 ${result.done ?? 0}명 · 기존 업데이트 ${result.updated ?? 0}명 · 실패 ${result.failed ?? 0}명`);
  }
  return (
    <main className="flex w-full flex-col gap-4 px-4 py-4 xl:px-6">
      <h1 className="text-2xl font-bold">명함 일괄 등록</h1>
      <p className="text-sm text-slate-600">정리된 명함 JSON 파일을 올리면 등록돼요. 같은 이메일이 있으면 기존 연락처를 업데이트해요.</p>
      <input type="file" accept=".json" onChange={onFile} />
      {status ? <p className="font-semibold">{status}</p> : null}
    </main>
  );
}
