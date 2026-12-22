import NetworkMap, { NetEdge, NetNode } from "@/app/_components/network-map";
import CoreListPopup from "@/app/_components/core-list-popup";
import { getEventsOverview, getSearchableContacts } from "@/lib/contacts/queries";

export default async function NetworkPage() {
  const contacts = await getSearchableContacts({});
  const events = await getEventsOverview();
  const topPeople = [...contacts].sort((a, b) => b.coreScore - a.coreScore).slice(0, 60);
  const peopleIds = new Set(topPeople.map((c) => c.id));

  const companyCount = new Map<string, number>();
  contacts.forEach((c) => { if (c.company) companyCount.set(c.company, (companyCount.get(c.company) ?? 0) + 1); });
  const topCompanies = [...companyCount.entries()].sort((a, b) => b[1] - a[1]).slice(0, 25);
  const companyIds = new Set(topCompanies.map(([name]) => `company:${name}`));

  const topEvents = [...events].sort((a, b) => b.attendeeCount - a.attendeeCount).slice(0, 15);

  const nodes: NetNode[] = [
    ...topPeople.map((c) => ({ id: c.id, label: c.name, kind: "person" as const, score: c.coreScore, sub: `${c.company || "기관 없음"} · 핵심 점수 ${c.coreScore} · 행사 ${c.events.length}회 · 담당 ${c.ownerStaff || "미지정"}`, href: `/cards/${c.id}`, photoUrl: c.photoUrl, detail: [c.profileSummary, c.networkClues ? `네트워킹 단서: ${c.networkClues}` : "", c.interests ? `관심사: ${c.interests}` : ""].filter(Boolean).join("\n"), meta: `관계 점수 ${c.relationshipScore} · 담당 ${c.ownerStaff || "미지정"}${c.email ? " · 이메일 있음" : ""}${c.phone ? " · 전화 있음" : ""}` })),
    ...topCompanies.map(([name, count]) => ({ id: `company:${name}`, label: name, kind: "company" as const, score: count, sub: `연락처 ${count}명`, href: `/cards?query=${encodeURIComponent(name)}` })),
    ...topEvents.map((e) => ({ id: `event:${e.id}`, label: e.name, kind: "event" as const, score: e.attendeeCount, sub: `참가자 ${e.attendeeCount}명 · 참석 확인 ${e.attendedCount}명`, href: "/events" })),
  ];

  const edges: NetEdge[] = [];
  topPeople.forEach((c) => {
    if (c.company && companyIds.has(`company:${c.company}`)) edges.push({ a: c.id, b: `company:${c.company}`, weight: 2 });
  });
  topEvents.forEach((e) => {
    e.attendees.forEach((a) => {
      if (peopleIds.has(a.contactId)) edges.push({ a: a.contactId, b: `event:${e.id}`, weight: 1 });
    });
  });

  // 약력·기사에서 수집한 네트워킹 단서를 연결선으로 변환
  topPeople.forEach((c) => {
    const clue = `${c.networkClues} ${c.recentActivity} ${c.collaborationNotes}`.toLowerCase();
    if (!clue.trim()) return;
    topCompanies.forEach(([name]) => {
      if (name !== c.company && clue.includes(name.toLowerCase())) {
        edges.push({ a: c.id, b: `company:${name}`, weight: 1 });
      }
    });
    topPeople.forEach((other) => {
      if (other.id !== c.id && other.name.length > 3 && clue.includes(other.name.toLowerCase())) {
        edges.push({ a: c.id, b: other.id, weight: 1 });
      }
    });
  });

  const degree = new Map<string, number>();
  edges.forEach((e) => { degree.set(e.a, (degree.get(e.a) ?? 0) + 1); degree.set(e.b, (degree.get(e.b) ?? 0) + 1); });
  const bridges = [...topPeople].sort((a, b) => (degree.get(b.id) ?? 0) - (degree.get(a.id) ?? 0)).slice(0, 5);
  const isolated = topPeople.filter((c) => (degree.get(c.id) ?? 0) <= 1).slice(0, 5);
  const companyCore = topCompanies.map(([name, count]) => ({
    name, count,
    core: contacts.filter((c) => c.company === name && c.coreScore >= 40).length,
  })).sort((a, b) => b.core - a.core || b.count - a.count).slice(0, 5);
  const noOwnerCoreList = contacts.filter((c) => c.coreScore >= 40 && !c.ownerStaff).sort((a, b) => b.coreScore - a.coreScore);
  const staleCoreList = contacts.filter((c) => c.coreScore >= 40 && (!c.lastTouchAt || Date.now() - new Date(c.lastTouchAt).getTime() > 90 * 86400000)).sort((a, b) => b.coreScore - a.coreScore);
  const noOwnerCore = noOwnerCoreList.length;
  const staleCore = staleCoreList.length;
  const toCore = (list: typeof contacts) => list.slice(0, 50).map((c) => ({ id: c.id, name: c.name, company: c.company, score: c.coreScore, photoUrl: c.photoUrl }));

  return (
    <main className="flex w-full flex-col gap-4 px-4 py-4 xl:px-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-950">인맥 지도</h1>
        <p className="mt-1 text-sm text-slate-600">핵심 인사 60명, 주요 기관 25곳, 큰 행사 15개를 연결했어요. 기관을 누르면 연결된 사람이, 사람을 누르면 소속과 행사가 강조돼요.</p>
      </div>
      <section className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl border border-cyan-200 bg-cyan-50 p-4">
          <div className="font-bold">다리 역할 핵심 인사</div>
          <p className="mt-1 text-xs text-slate-600">기관·행사와 가장 많이 연결된 사람. 협업·초청 때 먼저 연락할 사람이에요.</p>
          <ul className="mt-2 space-y-1 text-sm">{bridges.map((c) => <li key={c.id}><a className="font-semibold text-cyan-800" href={`#person-${c.id}`}>{c.name}</a> <span className="text-slate-500">연결 {degree.get(c.id) ?? 0} · {c.company || "기관 없음"}</span></li>)}</ul>
        </div>
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4">
          <div className="font-bold">연결 약한 핵심 인사</div>
          <p className="mt-1 text-xs text-slate-600">핵심 점수는 높은데 기관·행사 연결이 약해요. 행사 초청으로 관계를 붙여야 해요.</p>
          <ul className="mt-2 space-y-1 text-sm">{isolated.length ? isolated.map((c) => <li key={c.id}><a className="font-semibold text-rose-800" href={`#person-${c.id}`}>{c.name}</a> <span className="text-slate-500">핵심 {c.coreScore}</span></li>) : <li className="text-slate-500">없어요</li>}</ul>
        </div>
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4">
          <div className="font-bold">핵심 인사가 모인 기관</div>
          <p className="mt-1 text-xs text-slate-600">이 기관을 잡으면 핵심 인사 여러 명에 닿아요. 기관 단위 협업 후보예요.</p>
          <ul className="mt-2 space-y-1 text-sm">{companyCore.map((c) => <li key={c.name}><span className="font-semibold">{c.name}</span> <span className="text-slate-500">핵심 {c.core}명 · 전체 {c.count}명</span></li>)}</ul>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <div className="font-bold">지금 챙길 것</div>
          <ul className="mt-2 space-y-2 text-sm leading-6">
            <li>담당자 없는 핵심 인사 <CoreListPopup label={`${noOwnerCore}명`} people={toCore(noOwnerCoreList)} /> — 담당부터 정하세요.</li>
            <li>90일 넘게 접촉 없는 핵심 인사 <CoreListPopup label={`${staleCore}명`} people={toCore(staleCoreList)} /> — 안부·초청이 필요해요.</li>
            <li>기관을 검색해 누르면 그 기관 사람만 강조돼요.</li>
          </ul>
        </div>
      </section>
      <NetworkMap nodes={nodes} edges={edges} />
    </main>
  );
}
