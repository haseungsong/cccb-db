import Link from "next/link";
import { addStaffAction, deleteStaffAction, renameStaffAction } from "@/app/actions";
import { getStaffOverview } from "@/lib/contacts/queries";

export default async function StaffPage({
  searchParams,
}: {
  searchParams?: Promise<Record<string, string | undefined>>;
}) {
  const params = (await searchParams) ?? {};
  const { staff, unassigned } = await getStaffOverview();
  return (
    <main className="flex w-full flex-col gap-4 px-4 py-4 xl:px-6">
      <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        <h1 className="text-2xl font-bold text-slate-950">담당자 관리</h1>
        <p className="mt-2 text-sm text-slate-600">
          담당자를 추가·변경·삭제하면 왼쪽 메뉴와 담당 지정 목록에 바로 반영돼요.
          삭제하면 그 담당자의 연락처는 담당 미지정으로 돌아가요.
          로그인 계정은 본인이 @kccbrazil.com.br 이메일로 회원가입하면 돼요.
        </p>
        {params.added ? (
          <p className="mt-3 rounded-2xl bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-800">반영했어요.</p>
        ) : null}
        <form action={addStaffAction} className="mt-5 flex flex-wrap gap-2">
          <input name="name" required placeholder="이름 (예: 김민지)" className="rounded-full border border-slate-300 bg-slate-50 px-4 py-2.5 text-sm" />
          <input name="email" type="email" placeholder="이메일 (선택)" className="rounded-full border border-slate-300 bg-slate-50 px-4 py-2.5 text-sm" />
          <button type="submit" className="rounded-full bg-cyan-600 px-5 py-2.5 text-sm font-semibold text-white">+ 담당자 추가</button>
        </form>
      </section>
      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {staff.map((member) => (
          <article key={member.id || member.name} className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
            <Link href={`/cards?owner=${encodeURIComponent(member.name)}`} className="text-lg font-bold text-slate-950 hover:text-cyan-800">
              {member.name}
            </Link>
            <div className="mt-1 text-sm text-slate-600">담당 연락처 {member.count}명</div>
            {member.id ? (
              <>
                <form action={renameStaffAction} className="mt-3 flex flex-wrap gap-2">
                  <input type="hidden" name="staffId" value={member.id} />
                  <input name="name" defaultValue={member.name} required className="w-28 rounded-full border border-slate-300 bg-slate-50 px-3 py-1.5 text-sm" />
                  <input name="email" type="email" defaultValue={member.email} placeholder="이메일" className="w-40 rounded-full border border-slate-300 bg-slate-50 px-3 py-1.5 text-sm" />
                  <button type="submit" className="rounded-full bg-slate-900 px-4 py-1.5 text-sm font-semibold text-white">변경</button>
                </form>
                <form action={deleteStaffAction} className="mt-2">
                  <input type="hidden" name="staffId" value={member.id} />
                  <button type="submit" className="rounded-full border border-rose-200 px-4 py-1.5 text-sm font-semibold text-rose-700 hover:bg-rose-50">삭제</button>
                </form>
              </>
            ) : null}
          </article>
        ))}
        <Link href="/cards?missing=owner" className="rounded-3xl border border-amber-300 bg-amber-50 p-5 shadow-sm">
          <div className="text-lg font-bold text-amber-900">담당 미지정</div>
          <div className="mt-1 text-sm text-amber-800">{unassigned}명 · 눌러서 지정하기</div>
        </Link>
      </section>
    </main>
  );
}
