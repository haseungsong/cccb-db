"use client";

import { useState } from "react";

export function CopyEmailsButton({ emails }: { emails: string[] }) {
  const [state, setState] = useState<"idle" | "done" | "failed">("idle");
  const unique = Array.from(new Set(emails.map((e) => e.trim().toLowerCase()).filter(Boolean)));
  if (unique.length === 0) return null;
  return (
    <button
      type="button"
      className="rounded-full border border-violet-300 bg-violet-100 px-5 py-3 text-sm font-semibold text-violet-900"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(unique.join(", "));
          setState("done");
        } catch {
          setState("failed");
        }
        setTimeout(() => setState("idle"), 2500);
      }}
    >
      {state === "done"
        ? `이메일 ${unique.length}개 복사됨`
        : state === "failed"
          ? "복사 실패"
          : `이메일 ${unique.length}개 한 번에 복사`}
    </button>
  );
}
