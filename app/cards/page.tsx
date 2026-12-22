import Link from "next/link";
import { SearchAutocomplete } from "@/app/_components/search-autocomplete";
import { bulkAssignOwnerAction, sendContactExportEmailAction } from "@/app/actions";
import { ContactAvatar } from "@/app/_components/contact-avatar";
import { SelectionBar } from "@/app/_components/selection-bar";
import PersonQuickView from "@/app/_components/person-quick-view";
import { formatFollowers } from "@/lib/contacts/instagram";
import { getContactFormOptions, getSearchableContacts, getSearchFacets, signContactPhotos } from "@/lib/contacts/queries";
import { buildContactSearchParams, normalizeContactSearchFilters } from "@/lib/contacts/search";

type SelectFilterConfig = {
  name: "category" | "owner" | "event" | "source" | "tag" | "status" | "cooperation";
  label: string;
  options: string[];
};

export default async function CardsPage({
  searchParams,
}: {
  searchParams?: Promise<Record<string, string | undefined>>;
}) {
  const params = (await searchParams) ?? {};
  const filters = normalizeContactSearchFilters(params);
  const [allContacts, facets, formOptions] = await Promise.all([
    getSearchableContacts(filters, { signPhotos: false }),
    getSearchFacets(),
    getContactFormOptions(),
  ]);
  const contacts = [...allContacts].sort((a, b) => b.coreScore - a.coreScore);
  const pageSize = 100;
  const totalPages = Math.max(1, Math.ceil(contacts.length / pageSize));
  const page = Math.min(totalPages, Math.max(1, Number(params.page ?? "1") || 1));
  const visible = await signContactPhotos(contacts.slice((page - 1) * pageSize, page * pageSize));
  const pageHref = (target: number) => {
    const next = new URLSearchParams();
    for (const [key, value] of Object.entries(params)) {
      if (value && key !== "page" && key !== "show") next.set(key, value);
    }
    if (target > 1) next.set("page", String(target));
    const query = next.toString();
    return query ? `/cards?${query}` : "/cards";
  };
  const pageNumbers = Array.from({ length: totalPages }, (_, i) => i + 1).filter(
    (n) => n === 1 || n === totalPages || Math.abs(n - page) <= 2,
  );
  const exportParams = buildContactSearchParams(filters);
  const exportHref = `/api/export/contacts?${exportParams.toString()}`;
  const selectFilters: SelectFilterConfig[] = [
    { name: "category", label: "카테고리", options: ["all", ...facets.categories] },
    { name: "owner", label: "담당자", options: ["all", ...facets.owners] },
    { name: "event", label: "행사", options: ["all", ...facets.events] },
    { name: "source", label: "원본 시트", options: ["all", ...facets.sources] },
    { name: "tag", label: "태그", options: ["all", ...facets.tags] },
    { name: "status", label: "상태", options: ["all", ...facets.statuses] },
    { name: "cooperation", label: "협력 수위", options: ["all", ...(facets.cooperationLevels ?? [])] },
  ];
  const quickChips: Array<[string, string, boolean]> = [
    ["전체", "/cards", !params.influencer && !params.media && !params.missing && !params.hasPhoto],
    ["인플루언서", "/cards?influencer=yes", params.influencer === "yes"],
    ["언론", "/cards?media=yes", params.media === "yes"],
    ["사진 있음", "/cards?hasPhoto=yes", params.hasPhoto === "yes"],
    ["담당자 없음", "/cards?missing=owner", params.missing === "owner"],
    ["이메일 없음", "/cards?missing=email", params.missing === "email"],
    ["사진 없음", "/cards?missing=photo", params.missing === "photo"],
  ];

  return (
    <main className="flex w-full flex-col gap-3 px-4 py-4 xl:px-6">
      <section className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-bold text-slate-950">연락처</h1>
          <span className="rounded-full bg-cyan-50 px-3 py-1 text-sm font-bold text-cyan-800">
            {contacts.length.toLocaleString()}명
          </span>
          <span className="text-xs text-slate-500">핵심 인사 순으로 정렬 · 카드 오른쪽 위 체크해서 선택 작업</span>
          <div className="ml-auto flex flex-wrap gap-2">
            <Link href="/cards/new" className="rounded-full border border-cyan-300 bg-cyan-50 px-4 py-2 text-sm font-semibold text-cyan-900">
              연락처 추가
            </Link>
            <a href={exportHref} className="rounded-full border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-900">
              CSV 다운로드
            </a>
          </div>
        </div>

        <form className="mt-4">
          <SearchAutocomplete
            defaultValue={filters.query}
            placeholder="이름, 기관, 이메일, 행사명으로 검색"
            inputClassName="w-full rounded-2xl border border-slate-300 bg-slate-50 px-4 py-3.5 text-base text-slate-900 outline-none placeholder:text-slate-500 focus:border-cyan-500 focus:bg-white"
            resultHintClassName="mt-2 text-xs text-slate-500"
          />
          <details className="mt-3 rounded-2xl bg-slate-50 p-3">
            <summary className="cursor-pointer text-sm font-semibold text-slate-700">
              상세 필터 (카테고리 · 담당자 · 행사 · 태그 등)
            </summary>
            <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4 2xl:grid-cols-6">
              {selectFilters.map(({ name, label, options }) => (
                <label key={name} className="space-y-1 text-xs">
                  <span className="font-medium text-slate-600">{label}</span>
                  <select
                    name={name}
                    defaultValue={String(filters[name as keyof typeof filters] ?? "all")}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm font-medium text-slate-900"
                  >
                    {options.map((option) => (
                      <option key={option} value={option}>
                        {option === "all" ? "전체" : option}
                      </option>
                    ))}
                  </select>
                </label>
              ))}
              {[
                ["influencer", "인플루언서"],
                ["media", "언론"],
                ["hasCard", "명함 있음"],
                ["hasPhoto", "사진 있음"],
              ].map(([name, label]) => (
                <label key={name} className="space-y-1 text-xs">
                  <span className="font-medium text-slate-600">{label}</span>
                  <select
                    name={name}
                    defaultValue={String(filters[name as keyof typeof filters] ?? "all")}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm font-medium text-slate-900"
                  >
                    <option value="all">전체</option>
                    <option value="yes">예</option>
                    <option value="no">아니오</option>
                  </select>
                </label>
              ))}
              <div className="flex items-end gap-2">
                <button type="submit" className="rounded-full bg-slate-950 px-5 py-2.5 text-sm font-semibold text-white">
                  필터 적용
                </button>
                <Link href="/cards" className="rounded-full border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800">
                  초기화
                </Link>
              </div>
            </div>
          </details>
        </form>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          {quickChips.map(([label, href, active]) => (
            <Link
              key={label}
              href={href}
              className={
                active
                  ? "rounded-full bg-cyan-600 px-3.5 py-1.5 text-sm font-semibold text-white"
                  : "rounded-full bg-slate-100 px-3.5 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-200"
              }
            >
              {label}
            </Link>
          ))}
          <span className="mx-1 hidden h-5 w-px bg-slate-200 sm:block" />
          <Link
            href={`/broadcasts?${exportParams.toString()}`}
            className="rounded-full bg-slate-100 px-3.5 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-200"
          >
            발송 센터
          </Link>
        </div>

        {params.missing === "owner" ? (
          <form action={bulkAssignOwnerAction} className="mt-4 rounded-2xl border border-amber-300 bg-amber-50 p-4">
            <h2 className="text-base font-bold text-slate-950">담당자 일괄 지정</h2>
            <p className="mt-1 text-sm text-slate-600">
              위 필터로 범위를 좁힌 뒤 담당자를 고르면, 지금 결과 {contacts.length}명에게 한 번에 지정돼요.
              {params.assigned ? ` 방금 ${params.assigned}명 지정 완료.` : ""}
            </p>
            {contacts.map((contact) => (
              <input key={contact.id} type="hidden" name="contactId" value={contact.id} />
            ))}
            <div className="mt-3 flex flex-wrap gap-2">
              <select name="staffId" required className="rounded-full border border-slate-300 bg-white px-4 py-2.5 text-sm">
                <option value="">담당자 선택</option>
                {formOptions.owners.map((owner) => (
                  <option key={owner.id} value={owner.id}>{owner.name}</option>
                ))}
              </select>
              <button type="submit" className="rounded-full bg-amber-600 px-5 py-2.5 text-sm font-semibold text-white">
                결과 {contacts.length}명 모두 지정
              </button>
            </div>
          </form>
        ) : null}

        {params.exportStatus ? (
          <div className="mt-3 rounded-2xl bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
            {params.exportStatus === "sent"
              ? `CSV 첨부 메일을 ${params.emailedTo || "지정한 주소"}로 전송했습니다.`
              : params.exportStatus === "smtp-missing"
                ? "메일 발송 설정이 아직 없습니다. CSV 다운로드는 바로 사용할 수 있습니다."
                : "메일 수신 주소를 입력해 주세요."}
          </div>
        ) : null}

        <details className="mt-3">
          <summary className="cursor-pointer text-xs font-medium text-slate-500">결과를 이메일로 보내기</summary>
          <form action={sendContactExportEmailAction} className="mt-2 grid max-w-xl gap-2 sm:grid-cols-[1fr_auto]">
            <input type="hidden" name="q" value={filters.query ?? ""} />
            <input type="hidden" name="category" value={filters.category ?? "all"} />
            <input type="hidden" name="owner" value={filters.owner ?? "all"} />
            <input type="hidden" name="event" value={filters.event ?? "all"} />
            <input type="hidden" name="source" value={filters.source ?? "all"} />
            <input type="hidden" name="tag" value={filters.tag ?? "all"} />
            <input type="hidden" name="influencer" value={filters.influencer ?? "all"} />
            <input type="hidden" name="media" value={filters.media ?? "all"} />
            <input type="hidden" name="hasCard" value={filters.hasCard ?? "all"} />
            <input type="hidden" name="hasPhoto" value={filters.hasPhoto ?? "all"} />
            <input type="hidden" name="status" value={filters.status ?? "all"} />
            <input type="hidden" name="cooperation" value={filters.cooperation ?? "all"} />
            <input
              type="email"
              name="recipient"
              placeholder="example@domain.com"
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-800"
            />
            <button type="submit" className="rounded-full border border-cyan-300 bg-cyan-50 px-4 py-2.5 text-sm font-semibold text-cyan-900">
              첨부 전송
            </button>
          </form>
        </details>
      </section>

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
        {visible.map((contact) => (
          <div key={contact.id} className="relative">
            <label className="absolute right-3 top-3 z-10 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-white/90 shadow ring-1 ring-slate-200">
              <input
                type="checkbox"
                data-contact-select
                data-email={contact.email}
                value={contact.id}
                aria-label={`${contact.name} 선택`}
                className="h-4 w-4 accent-cyan-700"
              />
            </label>
            <PersonQuickView id={contact.id} name={contact.name} company={[contact.company, contact.currentRole].filter(Boolean).join(" · ")} summary={contact.profileSummary} photoUrl={contact.photoUrl} email={contact.email} phone={contact.phone} />
          <Link
            href={`/cards/${contact.id}`}
            className="group block h-full rounded-3xl border border-slate-200 bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:border-cyan-300 hover:shadow-md"
          >
            <div className="flex items-start gap-3 pr-9">
              <ContactAvatar name={contact.name} photoUrl={contact.photoUrl} />
              <div className="min-w-0 flex-1">
                <h2 className="truncate text-lg font-bold text-slate-950 group-hover:text-cyan-800">
                  {contact.name}
                </h2>
                <p className="truncate text-sm text-slate-600">
                  {[contact.company, contact.currentRole].filter(Boolean).join(" · ") || "기관 미상"}
                </p>
                <p className="mt-0.5 truncate text-xs text-slate-500">
                  {[contact.city, contact.ownerStaff ? `담당 ${contact.ownerStaff}` : "담당 미지정"]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
              </div>
              {contact.coreScore >= 40 ? (
                <span className="shrink-0 rounded-full bg-rose-600 px-2.5 py-1 text-xs font-bold text-white">
                  핵심 {contact.coreScore}
                </span>
              ) : contact.relationshipScore >= 30 ? (
                <span className="shrink-0 rounded-full bg-rose-100 px-2.5 py-1 text-xs font-bold text-rose-700">
                  관계 {contact.relationshipScore}
                </span>
              ) : null}
            </div>

            <div className="mt-3 flex flex-wrap gap-1.5">
              {contact.isInfluencer ? (
                <span className="rounded-full bg-violet-100 px-2.5 py-1 text-xs font-semibold text-violet-700">
                  인플루언서{contact.followersCount ? ` · ${formatFollowers(contact.followersCount)}` : ""}
                </span>
              ) : null}
              {contact.isMedia ? (
                <span className="rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-semibold text-emerald-700">언론</span>
              ) : null}
              {contact.cooperationLevel ? (
                <span className="rounded-full bg-amber-100 px-2.5 py-1 text-xs font-semibold text-amber-800">
                  협력 {contact.cooperationLevel}
                </span>
              ) : null}
              {contact.category ? (
                <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600">
                  {contact.category}
                </span>
              ) : null}
              {contact.events.length > 0 ? (
                <span className="rounded-full bg-cyan-50 px-2.5 py-1 text-xs font-semibold text-cyan-700">
                  행사 {contact.events.length}회
                </span>
              ) : null}
            </div>

            <div className="mt-3 flex items-center gap-3 border-t border-slate-100 pt-3 text-xs text-slate-500">
              <span className={contact.email ? "font-semibold text-slate-700" : ""}>
                {contact.email ? "이메일 있음" : "이메일 없음"}
              </span>
              <span className={contact.phone ? "font-semibold text-slate-700" : ""}>
                {contact.phone ? "전화 있음" : "전화 없음"}
              </span>
              {contact.commentCount > 0 ? (
                <span className="ml-auto font-semibold text-rose-600">
                  코멘트 {contact.commentCount}
                  {contact.averageRating ? ` · ★${contact.averageRating.toFixed(1)}` : ""}
                </span>
              ) : null}
            </div>
          </Link>
          </div>
        ))}
      </section>
      <SelectionBar owners={formOptions.owners} />

      {contacts.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
          검색 결과가 없습니다.
        </div>
      ) : null}

      {totalPages > 1 ? (
        <nav className="flex flex-wrap items-center justify-center gap-1.5 py-2" aria-label="페이지">
          {page > 1 ? (
            <Link href={pageHref(page - 1)} className="rounded-full bg-white px-4 py-2 text-sm font-semibold text-slate-700 ring-1 ring-slate-200 hover:bg-slate-100">
              이전
            </Link>
          ) : null}
          {pageNumbers.map((n, index) => (
            <span key={n} className="flex items-center gap-1.5">
              {index > 0 && n - pageNumbers[index - 1] > 1 ? <span className="px-1 text-slate-400">…</span> : null}
              <Link
                href={pageHref(n)}
                aria-current={n === page ? "page" : undefined}
                className={
                  n === page
                    ? "rounded-full bg-cyan-600 px-4 py-2 text-sm font-bold text-white"
                    : "rounded-full bg-white px-4 py-2 text-sm font-semibold text-slate-700 ring-1 ring-slate-200 hover:bg-slate-100"
                }
              >
                {n}
              </Link>
            </span>
          ))}
          {page < totalPages ? (
            <Link href={pageHref(page + 1)} className="rounded-full bg-white px-4 py-2 text-sm font-semibold text-slate-700 ring-1 ring-slate-200 hover:bg-slate-100">
              다음
            </Link>
          ) : null}
          <span className="ml-2 text-xs text-slate-500">
            {page} / {totalPages} 페이지 · {(page - 1) * pageSize + 1}–{Math.min(page * pageSize, contacts.length)}명
          </span>
        </nav>
      ) : null}
    </main>
  );
}
