import Link from "next/link";

const steps = [
  { n: "1", title: "명함은 찍기만", body: "앞면·뒷면 찍으면 이름·기관·직책·연락처가 자동으로 채워져요. 많이 모이면 압축해서 척척이에게 주세요. 한 번에 다 등록해요.", color: "bg-cyan-600" },
  { n: "2", title: "행사 후 한 줄", body: "누가 왔고, 뭘 좋아했고, 다음에 뭘 하면 좋은지 한 줄만 남기세요. 별점도 같이요. 이게 쌓이면 진짜 자산이 돼요.", color: "bg-rose-600" },
  { n: "3", title: "필요할 때 바로 찾기", body: "행사 초청, 협업, 언론 연락 때 핵심 인사 추천과 인맥 지도가 누구부터 연락할지 알려줘요.", color: "bg-amber-600" },
];

export default function HelpPage() {
  return (
    <main className="flex w-full flex-col gap-5 px-4 py-4 xl:px-6">
      <section className="overflow-hidden rounded-3xl bg-slate-950 p-6 text-white sm:p-10">
        <p className="text-sm font-bold text-cyan-300">문화원 통합 명함 DB</p>
        <h1 className="mt-2 max-w-3xl text-3xl font-black leading-tight sm:text-5xl">명함은 찍고,<br />관계는 쌓이고,<br />필요할 때 바로 써먹어요.</h1>
        <p className="mt-4 max-w-2xl text-base leading-7 text-slate-300">사진·약력·최근 기사·팔로워는 자동으로 채워져요. 여러분은 명함 찍기와 행사 후 한 줄 코멘트만 하면 돼요.</p>
        <div className="mt-6 flex flex-wrap gap-2">
          <Link href="/upload" className="rounded-full bg-cyan-500 px-5 py-3 font-bold">명함 등록하기</Link>
          <Link href="/network" style={{ color: "#0f172a" }} className="rounded-full bg-amber-400 px-5 py-3 font-bold">인맥 지도 보기</Link>
          <Link href="/cards" className="rounded-full border border-white/40 px-5 py-3 font-bold">연락처 보기</Link>
        </div>
      </section>

      <section className="grid gap-4 lg:grid-cols-3">
        {steps.map((s) => (
          <article key={s.n} className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className={`flex h-12 w-12 items-center justify-center rounded-2xl text-xl font-black text-white ${s.color}`}>{s.n}</div>
            <h2 className="mt-4 text-2xl font-black">{s.title}</h2>
            <p className="mt-2 leading-7 text-slate-600">{s.body}</p>
          </article>
        ))}
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        <article className="rounded-3xl bg-cyan-50 p-6">
          <h2 className="text-2xl font-black">명함이 많으면 척척이에게 한 번에</h2>
          <p className="mt-3 leading-7 text-slate-700">100장, 200장도 괜찮아요. 앞뒤 순서대로 찍어 압축 파일이나 드라이브 링크로 주면, 척척이가 읽고 중복을 합치고 담당자까지 지정해 등록해요. 여러분이 한 장씩 입력한 것처럼요.</p>
          <p className="mt-3 rounded-2xl bg-white p-4 font-semibold">급한 1~2장만 사이트에서 바로 찍으세요.</p>
        </article>
        <article className="rounded-3xl bg-rose-50 p-6">
          <h2 className="text-2xl font-black">한 줄 코멘트가 왜 중요한가요?</h2>
          <div className="mt-3 space-y-2">
            <p className="rounded-2xl bg-white p-4">“한식 행사에 가족과 참석, 김치에 관심 많음. 다음 쿠킹 클래스 초청” ★★★★★</p>
            <p className="leading-7 text-slate-700">이런 기록이 쌓이면 누가 진짜 핵심인지, 누구에게 뭘 제안하면 되는지, 담당자가 바뀌어도 관계가 끊기지 않아요.</p>
          </div>
        </article>
        <article className="rounded-3xl bg-violet-50 p-6">
          <h2 className="text-2xl font-black">인맥 지도, 이렇게 써요</h2>
          <ul className="mt-3 list-disc space-y-2 pl-5 leading-7 text-slate-700">
            <li>기관을 누르면 그 기관 핵심 인사가 보여요.</li>
            <li>연결 경로 찾기로 “누구를 통하면 닿는지” 확인해요.</li>
            <li>AI 분석이 소개하면 좋을 쌍과 챙길 사람을 알려줘요.</li>
            <li>약력·기사가 쌓일수록 연결선이 늘어나요.</li>
          </ul>
        </article>
        <article className="rounded-3xl bg-amber-50 p-6">
          <h2 className="text-2xl font-black">자동으로 채워지는 것들</h2>
          <ul className="mt-3 list-disc space-y-2 pl-5 leading-7 text-slate-700">
            <li>얼굴 사진, 현재 직책, 약력, 최근 기사·활동</li>
            <li>인플루언서 팔로워 수</li>
            <li>네트워킹 단서와 관심사</li>
            <li>중복 후보 정리와 핵심 인사 추천</li>
          </ul>
        </article>
      </section>

      <section className="rounded-3xl border border-slate-200 bg-white p-6">
        <h2 className="text-2xl font-black">자주 묻는 것</h2>
        <div className="mt-4 grid gap-3 md:grid-cols-2">
          {[
            ["로그인은요?", "@kccbrazil.com.br 이메일만 돼요. 처음이면 회원가입 후 메일 링크를 누르세요. 한 번 로그인하면 자동 로그인돼요."],
            ["내 담당자는요?", "왼쪽 담당자별 관리에서 내 이름을 누르면 내가 맡은 사람만 보여요. 명함을 등록하면 자동으로 내 담당이 돼요."],
            ["행사 참석 체크는요?", "행사 화면에서 참석·불참·예정을 눌러요. 현장에서 휴대폰으로 바로 돼요."],
            ["사진·약력이 없어요", "자동 수집으로 계속 채워져요. 급하면 상세 화면에서 직접 올릴 수도 있어요."],
          ].map(([q, a]) => (
            <div key={q} className="rounded-2xl bg-slate-50 p-4"><div className="font-bold">{q}</div><p className="mt-1 leading-6 text-slate-600">{a}</p></div>
          ))}
        </div>
      </section>
    </main>
  );
}
