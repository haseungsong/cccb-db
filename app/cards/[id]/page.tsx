import Image from "next/image";
import { AttendanceButtons } from "@/app/_components/attendance-buttons";
import { CopyTextButton, PhotoLightbox } from "@/app/_components/photo-lightbox";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  addContactToEventAction,
  completeContactFollowupAction,
  createContactFollowupAction,
  addContactCommentAction,
  fetchInstagramPhotoAction,
  removeContactEventAction,
} from "@/app/actions";
import { ContactForm } from "@/app/cards/_components/contact-form";
import { getContactDetail, getContactFormOptions } from "@/lib/contacts/queries";
import { getContactActivity, getContactComments, getContactFollowups } from "@/lib/ops/queries";
import { formatFollowers } from "@/lib/contacts/instagram";

export default async function CardDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams?: Promise<{ photoStatus?: string }>;
}) {
  const { id } = await params;
  const photoStatus = (await searchParams)?.photoStatus;
  const [contact, options, followups, activity, comments] = await Promise.all([
    getContactDetail(id),
    getContactFormOptions(),
    getContactFollowups(id),
    getContactActivity(id),
    getContactComments(id),
  ]);

  if (!contact) {
    notFound();
  }

  return (
    <main className="flex w-full flex-col gap-3 px-4 py-3 xl:px-6">
      <Link
        href="/cards"
        className="text-sm font-semibold text-cyan-700 hover:text-cyan-800"
      >
        ← 목록으로 돌아가기
      </Link>

      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex flex-col gap-4 md:flex-row md:items-center">
          {contact.profileImages[0]?.signedUrl ? (
            <PhotoLightbox
              src={contact.profileImages[0].signedUrl}
              alt={contact.name}
              className="h-24 w-24 rounded-2xl object-cover"
            />
          ) : (
            <div className="flex h-24 w-24 shrink-0 items-center justify-center rounded-2xl bg-slate-200 text-sm font-semibold text-slate-600">
              사진 없음
            </div>
          )}

          <div className="space-y-3">
            <div>
              <h1 className="text-2xl font-bold text-slate-950">
                {contact.name}
              </h1>
              <p className="mt-2 text-base text-slate-600">
                {contact.company || "기관 미상"}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {contact.category ? (
                <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
                  {contact.category}
                </span>
              ) : null}
              {contact.isInfluencer ? (
                <span className="rounded-full bg-violet-100 px-3 py-1 text-xs font-semibold text-violet-700">
                  인플루언서
                </span>
              ) : null}
              {contact.isMedia ? (
                <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-700">
                  언론
                </span>
              ) : null}
            </div>
            <div className="flex flex-wrap gap-2 pt-1">
              {contact.phone ? (
                <a
                  href={`https://wa.me/${contact.phone.replace(/\D/g, "").replace(/^(?!55)/, "55")}`}
                  target="_blank"
                  rel="noreferrer"
                  className="rounded-full bg-emerald-600 px-4 py-2 text-sm font-semibold text-white"
                >
                  WhatsApp
                </a>
              ) : null}
              {contact.email ? (
                <a
                  href={`mailto:${contact.email}`}
                  className="rounded-full bg-cyan-600 px-4 py-2 text-sm font-semibold text-white"
                >
                  이메일 보내기
                </a>
              ) : null}
              {contact.email ? <CopyTextButton text={contact.email} label="이메일 복사" /> : null}
              <a href={`/api/contacts/${contact.id}/vcard`} className="rounded-full border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50">
                휴대폰에 저장
              </a>
              {contact.phone ? <CopyTextButton text={contact.phone} label="전화 복사" /> : null}
              {contact.website?.includes("instagram.com") ? (
                <>
                  <a
                    href={contact.website}
                    target="_blank"
                    rel="noreferrer"
                    className="rounded-full bg-fuchsia-600 px-4 py-2 text-sm font-semibold text-white"
                  >
                    인스타그램
                  </a>
                  <form action={fetchInstagramPhotoAction}>
                    <input type="hidden" name="contactId" value={contact.id} />
                    <button
                      type="submit"
                      className="rounded-full border border-fuchsia-300 bg-fuchsia-50 px-4 py-2 text-sm font-semibold text-fuchsia-900"
                    >
                      인스타 프로필 사진 가져오기
                    </button>
                  </form>
                </>
              ) : null}
            </div>
            {photoStatus === "done" ? (
              <p className="text-sm font-medium text-emerald-700">프로필 사진을 가져왔어요.</p>
            ) : photoStatus === "failed" ? (
              <p className="text-sm font-medium text-rose-700">사진을 가져오지 못했어요. 인스타 주소를 확인해주세요.</p>
            ) : null}
          </div>
        </div>
      </section>

      {contact.isInfluencer || contact.instagramHandle ? (
        <section className="rounded-2xl border border-violet-200 bg-violet-50 p-4 shadow-sm">
          <h2 className="text-base font-bold text-slate-950">인플루언서 정보</h2>
          <div className="mt-3 grid gap-3 sm:grid-cols-3 text-sm">
            <div className="rounded-xl bg-white px-3 py-2">
              <div className="text-xs font-semibold text-slate-500">인스타그램</div>
              <div className="mt-1 font-semibold text-slate-950">{contact.instagramHandle ? `@${contact.instagramHandle}` : "미등록"}</div>
            </div>
            <div className="rounded-xl bg-white px-3 py-2">
              <div className="text-xs font-semibold text-slate-500">팔로워</div>
              <div className="mt-1 text-xl font-bold text-violet-700">{contact.followersCount ? formatFollowers(contact.followersCount) : "미확인"}</div>
              {contact.followersCount ? <div className="text-xs text-slate-500">{contact.followersCount.toLocaleString()}명</div> : null}
            </div>
            <div className="rounded-xl bg-white px-3 py-2">
              <div className="text-xs font-semibold text-slate-500">마지막 갱신</div>
              <div className="mt-1 font-semibold text-slate-950">{contact.followersUpdatedAt ? new Date(contact.followersUpdatedAt).toLocaleDateString("ko-KR") : "-"}</div>
              <div className="text-xs text-slate-500">사진 가져오기를 누르면 팔로워도 함께 갱신돼요</div>
            </div>
          </div>
        </section>
      ) : null}

      {true ? (
        <section className="rounded-2xl border border-cyan-200 bg-cyan-50 p-4 shadow-sm">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-base font-bold text-slate-950">프로필 · 약력</h2>
            {contact.enrichedAt ? (
              <span className="text-xs text-slate-500">{new Date(contact.enrichedAt).toLocaleDateString("ko-KR")} 기준 업데이트</span>
            ) : null}
          </div>
          <div className="mt-4 space-y-3 text-sm leading-6 text-slate-800">
            {contact.currentRole ? <p><strong>현재:</strong> {contact.currentRole}</p> : null}
            {contact.profileSummary ? <p>{contact.profileSummary}</p> : null}
            {contact.recentActivity ? <p><strong>최근 활동:</strong> {contact.recentActivity}</p> : null}
            {contact.collaborationNotes ? <p><strong>협업 포인트:</strong> {contact.collaborationNotes}</p> : null}
            {contact.networkClues ? <p><strong>네트워킹 단서:</strong> {contact.networkClues}</p> : null}
            {contact.interests ? <p><strong>관심사·키워드:</strong> {contact.interests}</p> : null}
            {contact.enrichmentSources ? <p className="text-xs text-slate-500">출처: {contact.enrichmentSources}</p> : null}
            {!contact.profileSummary && !contact.currentRole && !contact.recentActivity ? (
              <p className="text-slate-500">아직 약력이 없어요. 매주 자동 갱신 때 링크드인·기관 홈페이지·언론 출처로 채워져요.</p>
            ) : null}
          </div>
        </section>
      ) : null}

      <section className="grid gap-3 xl:grid-cols-[0.9fr_1.1fr] 2xl:grid-cols-[0.8fr_1.2fr]">
        <article className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <h2 className="text-base font-bold text-slate-950">연락처 정보</h2>
          <dl className="mt-3 grid gap-3 sm:grid-cols-2 2xl:grid-cols-3">
            <div className="rounded-xl bg-slate-50 px-3 py-2">
              <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                이메일
              </dt>
              <dd className="mt-0.5 break-words text-sm text-slate-900">
                {contact.email}
              </dd>
            </div>
            <div className="rounded-xl bg-slate-50 px-3 py-2">
              <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                전화번호
              </dt>
              <dd className="mt-0.5 text-sm text-slate-900">{contact.phone}</dd>
            </div>
            <div className="rounded-xl bg-slate-50 px-3 py-2">
              <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                도시
              </dt>
              <dd className="mt-0.5 text-sm text-slate-900">{contact.city}</dd>
            </div>
            <div className="rounded-xl bg-slate-50 px-3 py-2">
              <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                담당자
              </dt>
              <dd className="mt-0.5 text-sm text-slate-900">
                {contact.ownerStaff || "미지정"}
              </dd>
            </div>
            <div className="rounded-xl bg-slate-50 px-3 py-2">
              <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                직책
              </dt>
              <dd className="mt-0.5 text-sm text-slate-900">
                {contact.jobTitle || "-"}
              </dd>
            </div>
            <div className="rounded-xl bg-slate-50 px-3 py-2">
              <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                웹/소셜
              </dt>
              <dd className="mt-0.5 break-words text-sm text-slate-900">
                {contact.website || "-"}
              </dd>
            </div>
            <div className="rounded-xl bg-slate-50 px-3 py-2 sm:col-span-2">
              <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                주소
              </dt>
              <dd className="mt-0.5 break-words text-sm text-slate-900">
                {contact.address || "-"}
              </dd>
            </div>
            <div className="rounded-xl bg-slate-50 px-3 py-2">
              <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                원본 시트
              </dt>
              <dd className="mt-0.5 text-sm text-slate-900">
                {contact.sourceSheets.join(", ") || "-"}
              </dd>
            </div>
            <div className="rounded-xl bg-slate-50 px-3 py-2">
              <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                데이터 출처
              </dt>
              <dd className="mt-0.5 text-sm text-slate-900">
                {contact.sourceType}
              </dd>
            </div>
            <div className="rounded-xl bg-slate-50 px-3 py-2">
              <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                협력 수위
              </dt>
              <dd className="mt-0.5">
                {contact.cooperationLevel ? (
                  <span className="inline-flex rounded-full bg-rose-100 px-3 py-1 text-sm font-semibold text-rose-800">
                    문화원 협력 {contact.cooperationLevel}
                  </span>
                ) : (
                  <span className="text-sm text-slate-900">-</span>
                )}
              </dd>
            </div>
            <div className="rounded-xl bg-slate-50 px-3 py-2 sm:col-span-2">
              <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                태그
              </dt>
              <dd className="mt-0.5 flex flex-wrap gap-2 text-sm text-slate-900">
                {contact.tags.length > 0
                  ? contact.tags.map((tag) => (
                      <span
                        key={tag}
                        className="rounded-full bg-fuchsia-50 px-3 py-1 text-xs font-semibold text-fuchsia-700"
                      >
                        #{tag}
                      </span>
                    ))
                  : "-"}
              </dd>
            </div>
          </dl>
        </article>

        <article id="history" className="order-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 shadow-sm xl:col-span-2">
          <h2 className="text-base font-bold text-slate-950">관계 히스토리 · 담당자 코멘트</h2>
          <p className="mt-1 text-sm text-slate-600">
            관계 점수 {contact.relationshipScore} · 행사 참석 {contact.eventLinks.length}회 · 코멘트 {comments.length}개 · 다음 액션: {contact.nextAction}
            {comments.some((c) => c.rating)
              ? ` · 평균 별점 ${(comments.filter((c) => c.rating).reduce((sum, c) => sum + (c.rating ?? 0), 0) / comments.filter((c) => c.rating).length).toFixed(1)}`
              : ""}
          </p>
          <form action={addContactCommentAction} className="mt-4 space-y-3 rounded-xl bg-white px-3 py-2">
            <input type="hidden" name="contactId" value={contact.id} />
            <div className="grid gap-3 md:grid-cols-[1fr_140px]">
              <select name="eventId" className="w-full rounded-2xl border border-slate-300 bg-white px-4 py-3 text-sm">
                <option value="">행사 선택 (선택 사항)</option>
                {options.events.map((event) => (
                  <option key={event.id} value={event.id}>{event.name}</option>
                ))}
              </select>
              <select name="rating" className="w-full rounded-2xl border border-slate-300 bg-white px-4 py-3 text-sm">
                <option value="">별점 없음</option>
                <option value="5">★★★★★</option>
                <option value="4">★★★★</option>
                <option value="3">★★★</option>
                <option value="2">★★</option>
                <option value="1">★</option>
              </select>
            </div>
            <textarea
              name="body"
              required
              rows={3}
              placeholder="예: 개막식 참석, 한국 음식에 관심 많음. 다음 한식 행사 초청 우선. 홍보실 담당자와 친분 있음."
              className="w-full rounded-2xl border border-slate-300 px-4 py-3 text-sm"
            />
            <button type="submit" className="rounded-full bg-rose-600 px-5 py-2.5 text-sm font-semibold text-white">
              코멘트 남기기
            </button>
          </form>
          {comments.length === 0 ? (
            <p className="mt-4 text-sm text-slate-500">아직 코멘트가 없어요. 행사 후 한 줄 리뷰를 남겨보세요.</p>
          ) : (
            <ul className="mt-4 space-y-3">
              {comments.map((comment) => (
                <li key={comment.id} className="rounded-2xl bg-white px-4 py-3 text-sm shadow-sm">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <span className="font-semibold text-slate-800">{comment.authorName || "담당자"}</span>
                    {comment.authorTeam ? <span>{comment.authorTeam}</span> : null}
                    <span>{comment.createdAt ? new Date(comment.createdAt).toLocaleDateString("ko-KR") : ""}</span>
                    {comment.eventName ? <span className="rounded-full bg-slate-100 px-2 py-0.5">{comment.eventName}</span> : null}
                    {comment.rating ? <span className="text-rose-600">{"★".repeat(comment.rating)}</span> : null}
                  </div>
                  <p className="mt-2 leading-6 text-slate-800">{comment.body}</p>
                </li>
              ))}
            </ul>
          )}
        </article>

        <article className="order-2 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <h2 className="text-base font-bold text-slate-950">행사 이력</h2>
          {contact.eventLinks.length === 0 ? (
            <div className="mt-3 rounded-xl bg-slate-50 px-3 py-2 text-sm text-slate-500">
              연결된 행사가 없습니다.
            </div>
          ) : (
            <ul className="mt-3 space-y-3">
              {contact.eventLinks.map((eventLink) => (
                <li
                  key={eventLink.id}
                  className="rounded-2xl border border-slate-200 px-4 py-3 text-sm text-slate-700"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <div className="font-semibold text-slate-900">{eventLink.name}</div>
                      <div className="mt-1 text-xs text-slate-500">
                        {eventLink.eventDate || "날짜 미정"} · {eventLink.location || "장소 미정"}
                      </div>
                      <div className="mt-2">
                        <AttendanceButtons
                          contactId={contact.id}
                          eventId={eventLink.id}
                          status={eventLink.attendanceStatus}
                          redirectTo={`/cards/${contact.id}`}
                        />
                      </div>
                      {eventLink.notes ? (
                        <div className="mt-2 text-xs text-slate-500">{eventLink.notes}</div>
                      ) : null}
                    </div>
                    <form action={removeContactEventAction}>
                      <input type="hidden" name="contactId" value={contact.id} />
                      <input type="hidden" name="eventId" value={eventLink.id} />
                      <input type="hidden" name="redirectTo" value={`/cards/${contact.id}`} />
                      <button
                        type="submit"
                        className="rounded-full border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-700"
                      >
                        연결 해제
                      </button>
                    </form>
                  </div>
                </li>
              ))}
            </ul>
          )}

          <form action={addContactToEventAction} className="mt-3 space-y-3 rounded-xl bg-slate-50 px-3 py-2">
            <input type="hidden" name="contactId" value={contact.id} />
            <input type="hidden" name="redirectTo" value={`/cards/${contact.id}`} />
            <h3 className="font-semibold text-slate-900">행사 연결 추가</h3>
            <select
              name="eventId"
              className="w-full rounded-2xl border border-slate-300 bg-white px-4 py-3 text-sm"
            >
              <option value="">행사 선택</option>
              {options.events.map((event) => (
                <option key={event.id} value={event.id}>
                  {event.name}
                </option>
              ))}
            </select>
            <div className="grid gap-3 md:grid-cols-2">
              <input
                name="inviteStatus"
                placeholder="초청 상태"
                className="rounded-2xl border border-slate-300 bg-white px-4 py-3 text-sm"
              />
              <input
                name="attendanceStatus"
                placeholder="참석 상태"
                className="rounded-2xl border border-slate-300 bg-white px-4 py-3 text-sm"
              />
            </div>
            <textarea
              name="notes"
              rows={3}
              placeholder="메모"
              className="w-full rounded-2xl border border-slate-300 bg-white px-4 py-3 text-sm"
            />
            <button
              type="submit"
              className="rounded-full bg-slate-950 px-4 py-3 text-sm font-semibold text-white"
            >
              행사 연결 저장
            </button>
          </form>
        </article>
      </section>

      <details className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <summary className="cursor-pointer text-base font-bold text-slate-950">최근 변경 이력</summary>
        <p className="mt-2 text-sm leading-6 text-slate-600">
          어떤 담당자가 언제 수정하거나 OCR/검수/팔로업을 처리했는지 확인할 수 있습니다.
        </p>
        <div className="mt-3 space-y-3">
          {activity.map((item) => (
            <div key={item.id} className="rounded-2xl bg-slate-50 px-4 py-4 text-sm">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="font-semibold text-slate-950">{item.summary}</div>
                <div className="text-xs text-slate-500">
                  {new Date(item.createdAt).toLocaleString("ko-KR")}
                </div>
              </div>
              <div className="mt-2 text-slate-600">
                담당자 {item.actorName}
                {item.actorEmail ? ` · ${item.actorEmail}` : ""}
              </div>
            </div>
          ))}
          {activity.length === 0 ? (
            <div className="rounded-xl bg-slate-50 px-3 py-2 text-sm text-slate-500">
              아직 저장된 변경 이력이 없습니다.
            </div>
          ) : null}
        </div>
      </details>

      <details className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <summary className="cursor-pointer text-base font-bold text-slate-950">연락처 정보 수정</summary>
        <p className="mt-2 text-sm leading-6 text-slate-600">
          OCR 결과나 엑셀 매핑이 완벽하지 않은 경우 여기서 직접 보정하면 됩니다.
        </p>
        <div className="mt-5">
          <ContactForm
            mode="edit"
            options={options}
            initialValues={{
              id: contact.id,
              name: contact.name,
              company: contact.company,
              jobTitle: contact.jobTitle,
              email: contact.email,
              phone: contact.phone,
              website: contact.website,
              address: contact.address,
              city: contact.city,
              country: contact.country,
              cooperationLevel: contact.cooperationLevel,
              categoryId: contact.categoryId,
              ownerStaffId: contact.ownerStaffId,
              isInfluencer: contact.isInfluencer,
              isMedia: contact.isMedia,
              contactStatus: contact.contactStatus,
              sourceType: contact.sourceType,
              tags: contact.tags,
            }}
          />
        </div>
      </details>

      <section className="grid gap-3 xl:grid-cols-[0.9fr_1.1fr] 2xl:grid-cols-[0.8fr_1.2fr]">
        <article className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <h2 className="text-base font-bold text-slate-950">접촉 이력 / 팔로업</h2>
          <p className="mt-2 text-sm leading-6 text-slate-600">
            마지막 연락 내용과 다음 후속 일정을 기록해 두면 다음 행사 준비 때 우선순위 추천에도 반영됩니다.
          </p>

          <div className="mt-3 space-y-3">
            {followups.map((followup) => (
              <div key={followup.id} className="rounded-2xl border border-slate-200 p-4 text-sm">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="font-semibold text-slate-900">{followup.summary}</div>
                    <div className="mt-1 text-slate-600">
                      {followup.channel} · {followup.status}
                      {followup.ownerLabel ? ` · ${followup.ownerLabel}` : ""}
                    </div>
                    {followup.notes ? (
                      <div className="mt-2 text-slate-500">{followup.notes}</div>
                    ) : null}
                    <div className="mt-2 text-xs text-slate-500">
                      다음 일정{" "}
                      {followup.nextFollowUpAt
                        ? new Date(followup.nextFollowUpAt).toLocaleString("ko-KR")
                        : "-"}
                    </div>
                  </div>
                  {followup.status !== "done" ? (
                    <form action={completeContactFollowupAction}>
                      <input type="hidden" name="followupId" value={followup.id} />
                      <input type="hidden" name="contactId" value={contact.id} />
                      <input type="hidden" name="redirectTo" value={`/cards/${contact.id}`} />
                      <button
                        type="submit"
                        className="rounded-full border border-emerald-200 px-3 py-2 text-xs font-semibold text-emerald-700"
                      >
                        완료 처리
                      </button>
                    </form>
                  ) : null}
                </div>
              </div>
            ))}
            {followups.length === 0 ? (
              <div className="rounded-xl bg-slate-50 px-3 py-2 text-sm text-slate-500">
                아직 접촉 이력이 없습니다.
              </div>
            ) : null}
          </div>
        </article>

        <article className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <h2 className="text-base font-bold text-slate-950">새 팔로업 추가</h2>
          <form action={createContactFollowupAction} className="mt-3 space-y-3">
            <input type="hidden" name="contactId" value={contact.id} />
            <input type="hidden" name="redirectTo" value={`/cards/${contact.id}`} />
            <div className="grid gap-3 md:grid-cols-2">
              <input
                name="summary"
                placeholder="요약"
                className="rounded-2xl border border-slate-300 bg-slate-50 px-4 py-3 text-sm"
              />
              <input
                name="ownerLabel"
                placeholder="담당자 메모 작성자"
                className="rounded-2xl border border-slate-300 bg-slate-50 px-4 py-3 text-sm"
              />
            </div>
            <div className="grid gap-3 md:grid-cols-2">
              <select
                name="channel"
                className="rounded-2xl border border-slate-300 bg-slate-50 px-4 py-3 text-sm"
              >
                <option value="email">email</option>
                <option value="phone">phone</option>
                <option value="meeting">meeting</option>
                <option value="event">event</option>
              </select>
              <select
                name="status"
                className="rounded-2xl border border-slate-300 bg-slate-50 px-4 py-3 text-sm"
              >
                <option value="planned">planned</option>
                <option value="in_progress">in_progress</option>
                <option value="done">done</option>
              </select>
            </div>
            <input
              name="nextFollowUpAt"
              type="datetime-local"
              className="w-full rounded-2xl border border-slate-300 bg-slate-50 px-4 py-3 text-sm"
            />
            <textarea
              name="notes"
              rows={4}
              placeholder="상세 메모"
              className="w-full rounded-2xl border border-slate-300 bg-slate-50 px-4 py-3 text-sm"
            />
            <button
              type="submit"
              className="rounded-full bg-slate-950 px-5 py-3 text-sm font-semibold text-white"
            >
              팔로업 저장
            </button>
          </form>
        </article>
      </section>

      <section className="grid gap-3 xl:grid-cols-2">
        <article className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <h2 className="text-base font-bold text-slate-950">명함 OCR 데이터</h2>

          {contact.businessCards.length === 0 ? (
            <div className="mt-3 rounded-xl bg-slate-50 px-3 py-2 text-sm text-slate-500">
              연결된 명함 OCR 데이터가 없습니다.
            </div>
          ) : (
            <div className="mt-3 space-y-4">
              {contact.businessCards.map((card) => (
                <div
                  key={card.id}
                  className="rounded-2xl border border-slate-200 p-4"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-cyan-50 px-3 py-1 text-xs font-semibold text-cyan-700">
                      {card.reviewStatus}
                    </span>
                    <span className="text-xs text-slate-500">
                      {new Date(card.createdAt).toLocaleString("ko-KR")}
                    </span>
                    {card.uploadedByLabel ? (
                      <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
                        업로더 {card.uploadedByLabel}
                      </span>
                    ) : null}
                    {card.uploadBatchLabel ? (
                      <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                        묶음 {card.uploadBatchLabel}
                      </span>
                    ) : null}
                  </div>

                  <div className="mt-3 space-y-1 text-xs text-slate-500">
                    {card.sourceFileName ? <div>원본 파일명 {card.sourceFileName}</div> : null}
                    {card.uploadBatchKey ? <div>업로드 키 {card.uploadBatchKey}</div> : null}
                  </div>

                  <div className="mt-4 flex flex-wrap gap-3">
                    {card.previewUrl ? (
                      <PhotoLightbox src={card.previewUrl} alt="명함 미리보기" label="명함 사진 확대" />
                    ) : null}
                    {card.originalUrl ? (
                      <PhotoLightbox src={card.originalUrl} alt="명함 원본" label="원본 사진 확대" />
                    ) : null}
                  </div>

                  <div className="mt-3 grid gap-3">
                    {card.extractedEntries.map((entry) => (
                      <div
                        key={`${card.id}-${entry.key}`}
                        className="rounded-2xl bg-slate-50 px-4 py-3 text-sm"
                      >
                        <div className="font-medium text-slate-500">
                          {entry.key}
                        </div>
                        <div className="mt-1 break-words text-slate-900">
                          {entry.value}
                        </div>
                      </div>
                    ))}
                  </div>

                  {card.rawText ? (
                    <pre className="mt-4 whitespace-pre-wrap rounded-2xl bg-slate-950 p-4 text-xs leading-6 text-slate-100">
                      {card.rawText}
                    </pre>
                  ) : null}
                </div>
              ))}
            </div>
          )}
        </article>

        <article className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <h2 className="text-base font-bold text-slate-950">원본 엑셀 행</h2>
          <p className="mt-2 text-sm leading-6 text-slate-600">
            정제 결과가 완벽하지 않아도, 원본 행을 그대로 확인할 수 있게
            남겨두었습니다. 검색과 검수에 활용하면 좋습니다.
          </p>

          {contact.rawLegacyRows.length === 0 ? (
            <div className="mt-3 rounded-xl bg-slate-50 px-3 py-2 text-sm text-slate-500">
              연결된 원본 행이 없습니다.
            </div>
          ) : (
            <div className="mt-3 space-y-4">
              {contact.rawLegacyRows.map((row) => (
                <div
                  key={row.id}
                  className="rounded-2xl border border-slate-200 p-4"
                >
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-700">
                      {row.sheetName}
                    </span>
                    <span className="text-xs text-slate-500">
                      행 {row.rowNumber}
                    </span>
                  </div>

                  <div className="mt-3 grid gap-3">
                    {row.rawEntries.map((entry) => (
                      <div
                        key={`${row.id}-${entry.key}`}
                        className="rounded-2xl bg-slate-50 px-4 py-3 text-sm"
                      >
                        <div className="font-medium text-slate-500">
                          {entry.key}
                        </div>
                        <div className="mt-1 break-words text-slate-900">
                          {entry.value}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </article>
      </section>
    </main>
  );
}
