"use client";

import { useState } from "react";

export default function ImportPhotosPage() {
  const [result, setResult] = useState("");
  const [busy, setBusy] = useState(false);

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-6 py-10">
      <h1 className="text-3xl font-semibold text-slate-950">인플루언서 사진 일괄 등록</h1>
      <p className="text-sm leading-6 text-slate-600">
        파일 이름이 인스타그램 계정명인 사진 파일들을 선택하세요. 예: 계정명이
        coreia.exemplo 이면 파일 이름은 coreia.exemplo.jpg 입니다. 계정이 일치하는
        연락처에 프로필 사진으로 등록됩니다.
      </p>
      <form
        className="space-y-4 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm"
        onSubmit={async (event) => {
          event.preventDefault();
          setBusy(true);
          setResult("");
          const form = event.currentTarget;
          const input = form.querySelector<HTMLInputElement>('input[name="photos"]');
          const files = Array.from(input?.files ?? []);
          let done = 0;
          let failed = 0;
          for (let i = 0; i < files.length; i += 20) {
            const body = new FormData();
            files.slice(i, i + 20).forEach((file) => body.append("photos", file));
            const response = await fetch("/api/photos/import", { method: "POST", body });
            const data = await response.json().catch(() => ({}));
            done += data.done ?? 0;
            failed += data.failed ?? files.slice(i, i + 20).length;
            setResult(`등록 중… 성공 ${done}명 · 실패 ${failed}명`);
          }
          setResult(`완료: 성공 ${done}명 · 실패 ${failed}명`);
          setBusy(false);
        }}
      >
        <input name="photos" type="file" accept="image/*,.zip" multiple required className="block w-full text-sm" />
        <button
          type="submit"
          disabled={busy}
          className="rounded-full bg-fuchsia-600 px-5 py-3 text-sm font-semibold text-white disabled:opacity-50"
        >
          {busy ? "등록 중…" : "사진 일괄 등록"}
        </button>
        {result ? <p className="text-sm font-medium text-slate-800">{result}</p> : null}
      </form>
    </main>
  );
}
