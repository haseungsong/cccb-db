import { sendCodeAction, verifyCodeAction } from "@/app/auth/actions";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export default async function AuthPage({ searchParams }: { searchParams?: Promise<{ mode?: string; error?: string; email?: string; name?: string }> }) {
  const params = (await searchParams) ?? {};
  const mode = params.mode === "code" ? "code" : "login";
  let staffNames: string[] = [];
  try {
    const supabase = createSupabaseAdminClient();
    const { data } = await supabase.from("staff_members").select("name,email").order("name");
    staffNames = (data ?? []).filter((s) => !s.email).map((s) => s.name);
  } catch {}
  const input = "mt-2 w-full rounded-2xl border border-slate-300 bg-slate-50 px-4 py-3 text-sm";
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-5xl items-center px-4 py-8 sm:px-6">
      <section className="grid w-full gap-6 lg:grid-cols-[1.05fr_0.95fr]">
        <article className="rounded-[2rem] bg-slate-950 p-8 text-white shadow-xl sm:p-10">
          <p className="text-sm font-semibold uppercase tracking-[0.24em] text-cyan-300">CCCB Contact Hub</p>
          <h1 className="mt-4 text-3xl font-semibold sm:text-4xl">문화원 이메일로<br />인증번호만 받으면 돼요</h1>
          <p className="mt-4 leading-7 text-slate-200">비밀번호를 만들 필요 없어요. 본인 이름을 고르고 문화원 이메일을 넣으면 인증번호가 메일로 가요. 그 번호를 넣으면 바로 들어와요.</p>
          <div className="mt-8 grid gap-3">
            {["@kccbrazil.com.br 이메일만 가능해요.", "이름 목록에서 본인을 고르면 기존 담당 연락처와 바로 연결돼요.", "한 번 로그인하면 자동 로그인이 유지돼요."].map((t) => <div key={t} className="rounded-2xl bg-white/10 px-4 py-3 text-sm">{t}</div>)}
          </div>
        </article>
        <article className="rounded-[2rem] border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <h2 className="text-2xl font-black">{mode === "code" ? "인증번호 입력" : "로그인 · 회원가입"}</h2>
          {params.error ? <div className="mt-5 rounded-2xl bg-rose-50 px-4 py-3 text-sm text-rose-900">{params.error}</div> : null}
          {mode === "code" ? (
            <form action={verifyCodeAction} className="mt-6 space-y-4">
              <p className="rounded-2xl bg-cyan-50 p-4 text-sm leading-6">{params.email} 로 인증번호를 보냈어요. 메일에서 6자리 번호를 확인해 넣어주세요.</p>
              <input type="hidden" name="email" value={params.email ?? ""} />
              <input type="hidden" name="displayName" value={params.name ?? ""} />
              <div><label className="text-sm font-medium">인증번호</label><input name="token" required inputMode="numeric" autoComplete="one-time-code" placeholder="123456" className={`${input} text-center text-2xl font-black tracking-[0.4em]`} /></div>
              <button className="w-full rounded-2xl bg-cyan-700 px-5 py-3 font-bold text-white">확인하고 들어가기</button>
              <a href="/auth" className="block text-center text-sm font-semibold text-slate-500">인증번호 다시 받기</a>
            </form>
          ) : (
            <form action={sendCodeAction} className="mt-6 space-y-4">
              <div><label className="text-sm font-medium">본인 이름 선택</label>
                <select name="displayName" required className={input} defaultValue="">
                  <option value="" disabled>이름을 고르세요</option>
                  {staffNames.map((n) => <option key={n} value={n}>{n}</option>)}
                </select>
                <p className="mt-1 text-xs text-slate-500">이미 연결된 사람은 목록에 안 보여요.</p>
              </div>
              <div><label className="text-sm font-medium">문화원 이메일</label>
                <input name="email" type="email" required placeholder="name@kccbrazil.com.br" pattern="^[^@\s]+@kccbrazil\.com\.br$" title="@kccbrazil.com.br 이메일만 사용할 수 있습니다." className={input} />
              </div>
              <button className="w-full rounded-2xl bg-cyan-700 px-5 py-3 font-bold text-white">인증번호 받기</button>
            </form>
          )}
        </article>
      </section>
    </main>
  );
}
