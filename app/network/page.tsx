import NetworkMap, { NetEdge, NetNode } from "@/app/_components/network-map";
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
    ...topPeople.map((c) => ({ id: c.id, label: c.name, kind: "person" as const, score: c.coreScore, sub: `${c.company || "기관 없음"} · 핵심 점수 ${c.coreScore} · 행사 ${c.events.length}회 · 담당 ${c.ownerStaff || "미지정"}`, href: `/cards/${c.id}`, photoUrl: c.photoUrl })),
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

  return (
    <main className="flex w-full flex-col gap-4 px-4 py-4 xl:px-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-950">인맥 지도</h1>
        <p className="mt-1 text-sm text-slate-600">핵심 인사 60명, 주요 기관 25곳, 큰 행사 15개를 연결했어요. 기관을 누르면 연결된 사람이, 사람을 누르면 소속과 행사가 강조돼요.</p>
      </div>
      <NetworkMap nodes={nodes} edges={edges} />
    </main>
  );
}
