"use client";

import { useEffect, useState } from "react";
import { bulkAssignOwnerAction } from "@/app/actions";

type Selected = { id: string; email: string };

export function SelectionBar({ owners }: { owners: Array<{ id: string; name: string }> }) {
  const [selected, setSelected] = useState<Selected[]>([]);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const sync = () => {
      const boxes = document.querySelectorAll<HTMLInputElement>(
        'input[type="checkbox"][data-contact-select]:checked',
      );
      setSelected(
        Array.from(boxes).map((box) => ({
          id: box.value,
          email: box.dataset.email ?? "",
        })),
      );
    };
    document.addEventListener("change", sync);
    return () => document.removeEventListener("change", sync);
  }, []);

  if (selected.length === 0) return null;
  const emails = Array.from(
    new Set(selected.map((item) => item.email.trim().toLowerCase()).filter(Boolean)),
  );

  return (
    <div className="fixed bottom-20 left-1/2 z-50 flex max-w-[96vw] -translate-x-1/2 flex-wrap items-center justify-center gap-2 rounded-3xl bg-slate-950 px-4 py-3 text-white shadow-2xl lg:bottom-6">
      <span className="text-sm font-bold">{selected.length}명 선택</span>
      <button
        type="button"
        disabled={emails.length === 0}
        onClick={async () => {
          await navigator.clipboard.writeText(emails.join(", "));
          setCopied(true);
          setTimeout(() => setCopied(false), 1800);
        }}
        className="rounded-full bg-cyan-600 px-4 py-2 text-sm font-semibold disabled:opacity-40"
      >
        {copied ? "복사했어요" : `선택 이메일 ${emails.length}개 복사`}
      </button>
      <form action={bulkAssignOwnerAction} className="flex items-center gap-2">
        {selected.map((item) => (
          <input key={item.id} type="hidden" name="contactId" value={item.id} />
        ))}
        <select
          name="staffId"
          required
          className="rounded-full border border-white/30 bg-slate-900 px-3 py-2 text-sm"
          defaultValue=""
        >
          <option value="">담당자 선택</option>
          {owners.map((owner) => (
            <option key={owner.id} value={owner.id}>
              {owner.name}
            </option>
          ))}
        </select>
        <button type="submit" className="rounded-full bg-amber-600 px-4 py-2 text-sm font-semibold">
          담당 지정
        </button>
      </form>
      <button
        type="button"
        onClick={() => {
          document
            .querySelectorAll<HTMLInputElement>('input[type="checkbox"][data-contact-select]:checked')
            .forEach((box) => {
              box.checked = false;
            });
          setSelected([]);
        }}
        className="rounded-full bg-white/15 px-4 py-2 text-sm font-semibold"
      >
        선택 해제
      </button>
    </div>
  );
}
