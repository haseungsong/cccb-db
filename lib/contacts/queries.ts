import { cache } from "react";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { extractCooperationLevelFromRecord, normalizeCooperationLevel } from "@/lib/contacts/cooperation";
import { normalizePhone, normalizeText } from "@/lib/contacts/mergeContact";
import { normalizeStaffName } from "@/lib/staff/normalize";

function isMissingTableError(error: unknown) {
  if (!error || typeof error !== "object") {
    return false;
  }

  const candidate = error as { code?: string; message?: string };
  return candidate.code === "PGRST205" || candidate.message?.includes("schema cache") === true;
}

function isMissingColumnError(error: unknown, columnName: string) {
  if (!error || typeof error !== "object") {
    return false;
  }

  const candidate = error as { code?: string; message?: string };
  return (
    candidate.code === "42703" &&
    candidate.message?.toLowerCase().includes(columnName.toLowerCase()) === true
  );
}

type ContactRow = {
  id: string;
  name: string;
  company: string | null;
  job_title: string | null;
  email: string | null;
  phone: string | null;
  website: string | null;
  address: string | null;
  city: string | null;
  country: string | null;
  cooperation_level: string | null;
  category_id: string | null;
  owner_staff_id: string | null;
  is_influencer: boolean;
  is_media: boolean;
  instagram_handle: string | null;
  followers_count: number | null;
  followers_updated_at: string | null;
  profile_summary: string | null;
  current_role: string | null;
  recent_activity: string | null;
  collaboration_notes: string | null;
  enrichment_sources: string | null;
  network_clues: string | null;
  interests: string | null;
  enriched_at: string | null;
  contact_status: string;
  primary_source_type: string;
  created_at: string;
  updated_at: string;
};

type CategoryRow = {
  id: string;
  name: string;
};

type StaffRow = {
  id: string;
  name: string;
};

type EventRow = {
  id: string;
  name: string;
  event_date: string | null;
  location: string | null;
  source_sheet_name: string | null;
  created_at: string;
};

type ContactEventRow = {
  contact_id: string;
  event_id: string;
  invite_status: string | null;
  attendance_status: string | null;
  notes: string | null;
};

type LegacyRow = {
  id: string;
  mapped_contact_id: string | null;
  sheet_name: string;
  row_number: number;
  raw_json: Record<string, unknown>;
};

type BusinessCardRow = {
  id: string;
  contact_id: string | null;
  image_original_path: string;
  image_preview_path: string;
  ocr_raw_text: string | null;
  extracted_json: Record<string, unknown>;
  review_status: string;
  created_at: string;
};

type ContactImageRow = {
  id: string;
  contact_id: string;
  storage_path: string;
  image_kind: string;
  is_primary: boolean;
};

type TagRow = {
  id: string;
  name: string;
  color: string | null;
};

type ContactTagRow = {
  contact_id: string;
  tag_id: string;
};

type EventTagRow = {
  event_id: string;
  tag_id: string;
};

type Dataset = Awaited<ReturnType<typeof loadContactDataset>>;

export type ContactSearchFilters = {
  query?: string;
  category?: string;
  owner?: string;
  event?: string;
  source?: string;
  tag?: string;
  influencer?: string;
  media?: string;
  hasCard?: string;
  hasPhoto?: string;
  hasPhone?: string;
  status?: string;
  cooperation?: string;
  missing?: string;
};

export type ContactListItem = {
  id: string;
  name: string;
  company: string;
  category: string;
  categoryId: string;
  ownerStaff: string;
  ownerStaffId: string;
  email: string;
  phone: string;
  city: string;
  website: string;
  cooperationLevel: string;
  isInfluencer: boolean;
  isMedia: boolean;
  instagramHandle: string;
  followersCount: number | null;
  followersUpdatedAt: string;
  profileSummary: string;
  currentRole: string;
  recentActivity: string;
  collaborationNotes: string;
  enrichmentSources: string;
  networkClues: string;
  interests: string;
  enrichedAt: string;
  relationshipScore: number;
  commentCount: number;
  averageRating: number | null;
  lastTouchAt: string;
  nextAction: string;
  coreScore: number;
  coreReasons: string[];
  sourceType: string;
  contactStatus: string;
  events: string[];
  eventIds: string[];
  sourceSheets: string[];
  tags: string[];
  businessCardCount: number;
  profileImageCount: number;
  legacyRowCount: number;
  hasBusinessCard: boolean;
  hasProfileImage: boolean;
  photoUrl: string | null;
  searchableText: string;
};

export type ContactDetail = ContactListItem & {
  jobTitle: string;
  address: string;
  country: string;
  rawLegacyRows: Array<{
    id: string;
    sheetName: string;
    rowNumber: number;
    rawEntries: Array<{ key: string; value: string }>;
  }>;
  businessCards: Array<{
    id: string;
    reviewStatus: string;
    createdAt: string;
    previewUrl: string | null;
    originalUrl: string | null;
    rawText: string;
    uploadBatchKey: string;
    uploadBatchLabel: string;
    uploadedByLabel: string;
    sourceFileName: string;
    extractedEntries: Array<{ key: string; value: string }>;
  }>;
  profileImages: Array<{
    id: string;
    imageKind: string;
    signedUrl: string | null;
  }>;
  eventLinks: Array<{
    id: string;
    name: string;
    eventDate: string;
    location: string;
    sourceSheetName: string;
    inviteStatus: string;
    attendanceStatus: string;
    notes: string;
  }>;
};

export type EventOverview = {
  id: string;
  name: string;
  eventDate: string;
  location: string;
  sourceSheetName: string;
  attendeeCount: number;
  attendedCount: number;
  invitePendingCount: number;
  tags: string[];
  attendees: Array<{
    contactId: string;
    name: string;
    company: string;
    attendanceStatus: string;
    inviteStatus: string;
  }>;
};

export type DuplicateCandidate = {
  pairKey: string;
  reason: string;
  score: number;
  primary: ContactListItem;
  secondary: ContactListItem;
};

export type DashboardInsights = {
  totals: {
    contacts: number;
    events: number;
    tags: number;
    influencers: number;
    media: number;
    pendingCards: number;
    noOwner: number;
    noCategory: number;
    noEmail: number;
    noPhone: number;
    noPhoto: number;
    withPhoto: number;
    influencerNoPhoto: number;
  };
  topCategories: Array<{ label: string; count: number }>;
  topOwners: Array<{ label: string; count: number }>;
  topSources: Array<{ label: string; count: number }>;
  topTags: Array<{ label: string; count: number }>;
  recentContacts: ContactListItem[];
  coreContacts: ContactListItem[];
  staleCoreContacts: ContactListItem[];
};

export type ContactSearchSuggestion = {
  id: string;
  name: string;
  company: string;
  category: string;
  ownerStaff: string;
  cooperationLevel: string;
  matchedOn: string;
};

async function createSignedUrl(
  bucket: string,
  path: string | null,
  expiresIn = 60 * 60,
) {
  if (!path) {
    return null;
  }

  const supabase = createSupabaseAdminClient();
  const { data, error } = await supabase.storage
    .from(bucket)
    .createSignedUrl(path, expiresIn);

  if (error) {
    return null;
  }

  return data.signedUrl;
}

function flattenRawJson(record: Record<string, unknown>) {
  return Object.entries(record)
    .filter(
      ([key, value]) =>
        !key.startsWith("_") && value !== null && value !== undefined && String(value).trim(),
    )
    .map(([key, value]) => ({
      key,
      value: String(value),
    }));
}

function readBusinessCardUploadMeta(record: Record<string, unknown>) {
  return {
    uploadBatchKey: String(record._uploadBatchKey ?? ""),
    uploadBatchLabel: String(record._uploadBatchLabel ?? ""),
    uploadedByLabel: String(record._uploadedByLabel ?? ""),
    sourceFileName: String(record._sourceFileName ?? ""),
  };
}

function buildSearchableText(parts: Array<string | string[] | null | undefined>) {
  return parts
    .flatMap((part) => {
      if (!part) {
        return [];
      }

      return Array.isArray(part) ? part : [part];
    })
    .join(" \n ");
}

function includesSearch(haystack: string, query: string) {
  return normalizeText(haystack).includes(normalizeText(query));
}

function countByLabel(values: string[]) {
  const counts = new Map<string, number>();

  values.filter(Boolean).forEach((value) => {
    counts.set(value, (counts.get(value) ?? 0) + 1);
  });

  return Array.from(counts.entries())
    .map(([label, count]) => ({ label, count }))
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label))
    .slice(0, 8);
}

function getSuggestionMatchInfo(contact: ContactListItem, query: string) {
  const normalizedQuery = normalizeText(query);
  const candidates = [
    { label: "이름", value: contact.name, score: 120 },
    { label: "기관", value: contact.company, score: 95 },
    { label: "이메일", value: contact.email, score: 90 },
    { label: "전화번호", value: contact.phone, score: 88 },
    { label: "행사", value: contact.events.join(" "), score: 84 },
    { label: "태그", value: contact.tags.join(" "), score: 80 },
    { label: "원본 시트", value: contact.sourceSheets.join(" "), score: 76 },
    { label: "협력 수위", value: contact.cooperationLevel, score: 74 },
  ];

  for (const candidate of candidates) {
    const normalizedValue = normalizeText(candidate.value);
    if (!normalizedValue) {
      continue;
    }

    if (normalizedValue === normalizedQuery) {
      return { matchedOn: candidate.label, score: candidate.score + 20 };
    }

    if (normalizedValue.startsWith(normalizedQuery)) {
      return { matchedOn: candidate.label, score: candidate.score + 10 };
    }

    if (normalizedValue.includes(normalizedQuery)) {
      return { matchedOn: candidate.label, score: candidate.score };
    }
  }

  if (includesSearch(contact.searchableText, query)) {
    return { matchedOn: "통합 검색", score: 40 };
  }

  return null;
}

async function fetchAllRows<T>(
  buildQuery: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: unknown }>,
): Promise<{ data: T[]; error: unknown }> {
  const pageSize = 1000;
  const rows: T[] = [];
  for (let from = 0; ; from += pageSize) {
    const { data, error } = await buildQuery(from, from + pageSize - 1);
    if (error) return { data: rows, error };
    rows.push(...(data ?? []));
    if (!data || data.length < pageSize) return { data: rows, error: null };
  }
}

const loadContactDataset = cache(async () => {
  const supabase = createSupabaseAdminClient();
  const contactsWithCooperation = await fetchAllRows((from, to) =>
    supabase
      .from("contacts")
      .select(
        "id, name, company, job_title, email, phone, website, address, city, country, cooperation_level, category_id, owner_staff_id, is_influencer, is_media, instagram_handle, followers_count, followers_updated_at, profile_summary, current_role, recent_activity, collaboration_notes, enrichment_sources, network_clues, interests, enriched_at, contact_status, primary_source_type, created_at, updated_at",
      )
      .order("updated_at", { ascending: false })
      .range(from, to),
  );

  const contactsResult = isMissingColumnError(
    contactsWithCooperation.error,
    "cooperation_level",
  )
    ? await fetchAllRows((from, to) =>
        supabase
          .from("contacts")
          .select(
            "id, name, company, job_title, email, phone, website, address, city, country, category_id, owner_staff_id, is_influencer, is_media, instagram_handle, followers_count, followers_updated_at, profile_summary, current_role, recent_activity, collaboration_notes, enrichment_sources, network_clues, interests, enriched_at, contact_status, primary_source_type, created_at, updated_at",
          )
          .order("updated_at", { ascending: false })
          .range(from, to),
      )
    : contactsWithCooperation;

  const [
    categoriesResult,
    staffResult,
    eventsResult,
    contactEventsResult,
    legacyRowsResult,
    businessCardsResult,
    contactImagesResult,
    tagsResult,
    contactTagsResult,
    eventTagsResult,
    commentsResult,
  ] = await Promise.all([
    supabase.from("categories").select("id, name").order("sort_order", { ascending: true }),
    supabase.from("staff_members").select("id, name, email").order("name", { ascending: true }),
    supabase
      .from("events")
      .select("id, name, event_date, location, source_sheet_name, created_at")
      .order("event_date", { ascending: false, nullsFirst: false }),
    fetchAllRows((from, to) =>
      supabase
        .from("contact_events")
        .select("contact_id, event_id, invite_status, attendance_status, notes")
        .range(from, to),
    ),
    fetchAllRows((from, to) =>
      supabase
        .from("legacy_rows")
        .select("id, mapped_contact_id, sheet_name, row_number, raw_json")
        .order("row_number", { ascending: true })
        .range(from, to),
    ),
    supabase
      .from("business_cards")
      .select(
        "id, contact_id, image_original_path, image_preview_path, ocr_raw_text, extracted_json, review_status, created_at",
      )
      .order("created_at", { ascending: false }),
    supabase
      .from("contact_images")
      .select("id, contact_id, storage_path, image_kind, is_primary"),
    supabase.from("tags").select("id, name, color").order("name", { ascending: true }),
    fetchAllRows((from, to) =>
      supabase.from("contact_tags").select("contact_id, tag_id").range(from, to),
    ),
    supabase.from("event_tags").select("event_id, tag_id"),
    supabase
      .from("contact_comments")
      .select("contact_id, rating, created_at")
      .order("created_at", { ascending: false }),
  ]);

  if (contactsResult.error) throw contactsResult.error;
  if (categoriesResult.error) throw categoriesResult.error;
  if (staffResult.error) throw staffResult.error;
  if (eventsResult.error) throw eventsResult.error;
  if (contactEventsResult.error) throw contactEventsResult.error;
  if (legacyRowsResult.error) throw legacyRowsResult.error;
  if (businessCardsResult.error) throw businessCardsResult.error;
  if (contactImagesResult.error) throw contactImagesResult.error;
  if (tagsResult.error && !isMissingTableError(tagsResult.error)) throw tagsResult.error;
  if (contactTagsResult.error && !isMissingTableError(contactTagsResult.error)) {
    throw contactTagsResult.error;
  }
  if (eventTagsResult.error && !isMissingTableError(eventTagsResult.error)) {
    throw eventTagsResult.error;
  }

  return {
    contacts: (contactsResult.data ?? []).map((row) => ({
      cooperation_level: null,
      ...row,
    })) as ContactRow[],
    categories: (categoriesResult.data ?? []) as CategoryRow[],
    staffMembers: (staffResult.data ?? []) as StaffRow[],
    events: (eventsResult.data ?? []) as EventRow[],
    contactEvents: (contactEventsResult.data ?? []) as ContactEventRow[],
    legacyRows: (legacyRowsResult.data ?? []) as LegacyRow[],
    businessCards: (businessCardsResult.data ?? []) as BusinessCardRow[],
    contactImages: (contactImagesResult.data ?? []) as ContactImageRow[],
    tags: (isMissingTableError(tagsResult.error) ? [] : (tagsResult.data ?? [])) as TagRow[],
    contactTags: (
      isMissingTableError(contactTagsResult.error) ? [] : (contactTagsResult.data ?? [])
    ) as ContactTagRow[],
    eventTags: (
      isMissingTableError(eventTagsResult.error) ? [] : (eventTagsResult.data ?? [])
    ) as EventTagRow[],
    comments: (commentsResult.error ? [] : (commentsResult.data ?? [])) as Array<{
      contact_id: string;
      rating: number | null;
      created_at: string;
    }>,
  };
});

function buildContactListItems(dataset: Dataset) {
  const categoryMap = new Map(dataset.categories.map((row) => [row.id, row.name]));
  const staffMap = new Map(dataset.staffMembers.map((row) => [row.id, normalizeStaffName(row.name)]));
  const eventMap = new Map(dataset.events.map((row) => [row.id, row]));
  const tagMap = new Map(dataset.tags.map((row) => [row.id, row.name]));
  const contactEventsMap = new Map<string, ContactEventRow[]>();
  const legacyRowsMap = new Map<string, LegacyRow[]>();
  const businessCardsMap = new Map<string, BusinessCardRow[]>();
  const contactImagesMap = new Map<string, ContactImageRow[]>();
  const contactTagsMap = new Map<string, string[]>();
  const commentsMap = new Map<string, Array<{ rating: number | null; created_at: string }>>();
  dataset.comments.forEach((row) => {
    commentsMap.set(row.contact_id, [...(commentsMap.get(row.contact_id) ?? []), row]);
  });

  dataset.contactEvents.forEach((row) => {
    contactEventsMap.set(row.contact_id, [...(contactEventsMap.get(row.contact_id) ?? []), row]);
  });

  dataset.legacyRows.forEach((row) => {
    if (!row.mapped_contact_id) {
      return;
    }

    legacyRowsMap.set(row.mapped_contact_id, [
      ...(legacyRowsMap.get(row.mapped_contact_id) ?? []),
      row,
    ]);
  });

  dataset.businessCards.forEach((row) => {
    if (!row.contact_id) {
      return;
    }

    businessCardsMap.set(row.contact_id, [
      ...(businessCardsMap.get(row.contact_id) ?? []),
      row,
    ]);
  });

  dataset.contactImages.forEach((row) => {
    contactImagesMap.set(row.contact_id, [
      ...(contactImagesMap.get(row.contact_id) ?? []),
      row,
    ]);
  });

  dataset.contactTags.forEach((row) => {
    const tagName = tagMap.get(row.tag_id);
    if (!tagName) {
      return;
    }

    contactTagsMap.set(row.contact_id, [
      ...(contactTagsMap.get(row.contact_id) ?? []),
      tagName,
    ]);
  });

  return dataset.contacts.map((contact) => {
    const category = contact.category_id ? categoryMap.get(contact.category_id) ?? "" : "";
    const ownerStaff = contact.owner_staff_id ? normalizeStaffName(staffMap.get(contact.owner_staff_id) ?? "") : "";
    const eventLinks = contactEventsMap.get(contact.id) ?? [];
    const events = eventLinks
      .map((row) => eventMap.get(row.event_id)?.name ?? "")
      .filter(Boolean);
    const eventIds = eventLinks.map((row) => row.event_id);
    const legacyRows = legacyRowsMap.get(contact.id) ?? [];
    const sourceSheets = Array.from(new Set(legacyRows.map((row) => row.sheet_name)));
    const businessCards = businessCardsMap.get(contact.id) ?? [];
    const profileImages = contactImagesMap.get(contact.id) ?? [];
    const tags = Array.from(new Set(contactTagsMap.get(contact.id) ?? [])).sort();
    const cooperationLevel =
      normalizeCooperationLevel(contact.cooperation_level) ||
      legacyRows.map((row) => extractCooperationLevelFromRecord(row.raw_json)).find(Boolean) ||
      "";
    const legacyText = legacyRows.flatMap((row) =>
      flattenRawJson(row.raw_json).map(({ key, value }) => `${key}: ${value}`),
    );
    const businessCardText = businessCards.flatMap((row) => {
      const uploadMeta = readBusinessCardUploadMeta(row.extracted_json);
      return [
        ...(row.ocr_raw_text ? [row.ocr_raw_text] : []),
        ...flattenRawJson(row.extracted_json).map(({ key, value }) => `${key}: ${value}`),
        uploadMeta.uploadBatchKey,
        uploadMeta.uploadBatchLabel,
        uploadMeta.uploadedByLabel,
        uploadMeta.sourceFileName,
      ].filter(Boolean);
    });

    return {
      id: contact.id,
      name: contact.name || "이름 미상",
      company: contact.company ?? "",
      category,
      categoryId: contact.category_id ?? "",
      ownerStaff,
      ownerStaffId: contact.owner_staff_id ?? "",
      email: contact.email ?? "",
      phone: contact.phone ?? "",
      city: contact.city ?? "",
      website: contact.website ?? "",
      cooperationLevel,
      isInfluencer: contact.is_influencer,
      isMedia: contact.is_media,
      instagramHandle: contact.instagram_handle ?? "",
      followersCount: contact.followers_count,
      followersUpdatedAt: contact.followers_updated_at ?? "",
      profileSummary: contact.profile_summary ?? "",
      currentRole: contact.current_role ?? "",
      recentActivity: contact.recent_activity ?? "",
      collaborationNotes: contact.collaboration_notes ?? "",
      enrichmentSources: contact.enrichment_sources ?? "",
      networkClues: contact.network_clues ?? "",
      interests: contact.interests ?? "",
      enrichedAt: contact.enriched_at ?? "",
      ...(() => {
        const comments = commentsMap.get(contact.id) ?? [];
        const ratings = comments.filter((c) => c.rating).map((c) => c.rating as number);
        const averageRating = ratings.length
          ? ratings.reduce((a, b) => a + b, 0) / ratings.length
          : null;
        const eventDates = (contactEventsMap.get(contact.id) ?? [])
          .map((row) => eventMap.get(row.event_id)?.event_date ?? "")
          .filter(Boolean)
          .sort();
        const lastTouchAt =
          [comments[0]?.created_at ?? "", eventDates[eventDates.length - 1] ?? ""]
            .filter(Boolean)
            .sort()
            .pop() ?? "";
        const daysSinceTouch = lastTouchAt
          ? Math.floor((Date.now() - new Date(lastTouchAt).getTime()) / 86400000)
          : 9999;
        const relationshipScore = Math.min(
          100,
          Math.round(
            (contact.cooperation_level === "★★★" ? 30 : contact.cooperation_level === "★★" ? 20 : contact.cooperation_level === "★" ? 10 : 0) +
              Math.min(30, (contactEventsMap.get(contact.id) ?? []).length * 6) +
              Math.min(20, comments.length * 5) +
              (averageRating ? averageRating * 4 : 0) +
              (daysSinceTouch <= 90 ? 10 : daysSinceTouch <= 365 ? 5 : 0),
          ),
        );
        const nextAction = !contact.email && !contact.phone
          ? "연락처 정보 먼저 채우기"
          : daysSinceTouch > 365 && relationshipScore >= 30
            ? "오래된 핵심 관계 — 안부 연락하기"
            : comments.length === 0 && (contactEventsMap.get(contact.id) ?? []).length > 0
              ? "행사 후 코멘트·별점 남기기"
              : !contact.owner_staff_id
                ? "담당자 지정하기"
                : "다음 행사 초청 후보로 검토";
        const coreReasons: string[] = [];
        let coreScore = relationshipScore;
        if (contact.cooperation_level) coreReasons.push(`협력도 ${contact.cooperation_level}`);
        if ((contactEventsMap.get(contact.id) ?? []).length) coreReasons.push(`행사 ${(contactEventsMap.get(contact.id) ?? []).length}회`);
        if (comments.length) coreReasons.push(`코멘트 ${comments.length}개`);
        if (averageRating) coreReasons.push(`평균 별점 ${averageRating.toFixed(1)}`);
        if (contact.is_media) { coreScore += 8; coreReasons.push("언론"); }
        if (contact.is_influencer) { coreScore += 8; coreReasons.push("인플루언서"); }
        if ((contact.followers_count ?? 0) >= 100000) { coreScore += 10; coreReasons.push("팔로워 10만+"); }
        else if ((contact.followers_count ?? 0) >= 10000) { coreScore += 5; coreReasons.push("팔로워 1만+"); }
        if (contact.email) coreScore += 3;
        if (contact.phone) coreScore += 3;
        return {
          coreScore,
          coreReasons,
          relationshipScore,
          commentCount: comments.length,
          averageRating,
          lastTouchAt,
          nextAction,
        };
      })(),
      sourceType: contact.primary_source_type,
      contactStatus: contact.contact_status,
      events: Array.from(new Set(events)),
      eventIds: Array.from(new Set(eventIds)),
      sourceSheets,
      tags,
      businessCardCount: businessCards.length,
      profileImageCount: profileImages.length,
      legacyRowCount: legacyRows.length,
      hasBusinessCard: businessCards.length > 0,
      hasProfileImage: profileImages.length > 0,
      photoUrl: null,
      searchableText: buildSearchableText([
        contact.name,
        contact.company,
        contact.job_title,
        contact.email,
        contact.phone,
        contact.website,
        contact.address,
        contact.city,
        category,
        ownerStaff,
        cooperationLevel,
        events,
        sourceSheets,
        tags,
        legacyText,
        businessCardText,
      ]),
    } satisfies ContactListItem;
  });
}

function matchesToggle(value: boolean, filter?: string) {
  if (!filter || filter === "all") {
    return true;
  }

  if (filter === "yes") {
    return value;
  }

  if (filter === "no") {
    return !value;
  }

  return true;
}

function applyContactFilters(
  contacts: ContactListItem[],
  filters: ContactSearchFilters = {},
) {
  return contacts.filter((contact) => {
    if (filters.query?.trim() && !includesSearch(contact.searchableText, filters.query)) {
      return false;
    }

    if (filters.category && filters.category !== "all" && contact.category !== filters.category) {
      return false;
    }

    if (filters.owner && filters.owner !== "all" && contact.ownerStaff !== filters.owner) {
      return false;
    }

    if (filters.event && filters.event !== "all" && !contact.events.includes(filters.event)) {
      return false;
    }

    if (
      filters.source &&
      filters.source !== "all" &&
      !contact.sourceSheets.includes(filters.source)
    ) {
      return false;
    }

    if (filters.tag && filters.tag !== "all" && !contact.tags.includes(filters.tag)) {
      return false;
    }

    if (
      filters.status &&
      filters.status !== "all" &&
      contact.contactStatus !== filters.status
    ) {
      return false;
    }

    if (
      filters.cooperation &&
      filters.cooperation !== "all" &&
      contact.cooperationLevel !== filters.cooperation
    ) {
      return false;
    }

    if (!matchesToggle(contact.isInfluencer, filters.influencer)) {
      return false;
    }

    if (!matchesToggle(contact.isMedia, filters.media)) {
      return false;
    }

    if (!matchesToggle(contact.hasBusinessCard, filters.hasCard)) {
      return false;
    }

    if (!matchesToggle(Boolean(contact.phone), filters.hasPhone)) {
      return false;
    }

    if (!matchesToggle(contact.hasProfileImage, filters.hasPhoto)) {
      return false;
    }

    if (filters.missing === "email" && contact.email) return false;
    if (filters.missing === "phone" && contact.phone) return false;
    if (filters.missing === "company" && contact.company) return false;
    if (filters.missing === "owner" && contact.ownerStaff) return false;
    if (filters.missing === "photo" && contact.hasProfileImage) return false;

    return true;
  });
}

async function attachPhotoUrls(contacts: ContactListItem[], dataset: Dataset) {
  const primaryByContact = new Map<string, string>();
  dataset.contactImages.forEach((row) => {
    if (row.image_kind === "profile" && (row.is_primary || !primaryByContact.has(row.contact_id))) {
      primaryByContact.set(row.contact_id, row.storage_path);
    }
  });
  const wanted = contacts.filter((c) => primaryByContact.has(c.id));
  if (wanted.length === 0) return contacts;
  const supabase = createSupabaseAdminClient();
  const paths = wanted.map((c) => primaryByContact.get(c.id) as string);
  const { data } = await supabase.storage.from("contact-photos").createSignedUrls(paths, 60 * 60);
  const urlByPath = new Map((data ?? []).map((d) => [d.path, d.signedUrl]));
  wanted.forEach((c) => {
    c.photoUrl = urlByPath.get(primaryByContact.get(c.id) as string) ?? null;
  });
  return contacts;
}

const getAllContactItems = cache(async () => {
  const dataset = await loadContactDataset();
  return { dataset, contacts: buildContactListItems(dataset) };
});

export async function signContactPhotos(contacts: ContactListItem[]) {
  const dataset = await loadContactDataset();
  return attachPhotoUrls(contacts, dataset);
}

export async function getSearchableContacts(
  filters: ContactSearchFilters = {},
  options: { signPhotos?: boolean } = {},
) {
  const { dataset, contacts } = await getAllContactItems();
  const filtered = applyContactFilters(contacts, filters);
  if (filters.influencer === "yes") {
    filtered.sort((a, b) => (b.followersCount ?? 0) - (a.followersCount ?? 0));
  }
  if (options.signPhotos === false) return filtered;
  return attachPhotoUrls(filtered, dataset);
}

export async function getContactSearchSuggestions(query: string, limit = 8) {
  const trimmedQuery = query.trim();

  if (!trimmedQuery) {
    return [] as ContactSearchSuggestion[];
  }

  const contacts = await getSearchableContacts({ query: trimmedQuery });

  return contacts
    .map((contact) => {
      const matchInfo = getSuggestionMatchInfo(contact, trimmedQuery);
      if (!matchInfo) {
        return null;
      }

      return {
        id: contact.id,
        name: contact.name,
        company: contact.company,
        category: contact.category,
        ownerStaff: contact.ownerStaff,
        cooperationLevel: contact.cooperationLevel,
        matchedOn: matchInfo.matchedOn,
        score: matchInfo.score,
      };
    })
    .filter(Boolean)
    .sort((left, right) => (right?.score ?? 0) - (left?.score ?? 0))
    .slice(0, limit)
    .map((item) => ({
      id: item!.id,
      name: item!.name,
      company: item!.company,
      category: item!.category,
      ownerStaff: item!.ownerStaff,
      cooperationLevel: item!.cooperationLevel,
      matchedOn: item!.matchedOn,
    }));
}

export async function getContactDetail(contactId: string) {
  const dataset = await loadContactDataset();
  const contacts = buildContactListItems(dataset);
  const base = contacts.find((contact) => contact.id === contactId);

  if (!base) {
    return null;
  }

  const contact = dataset.contacts.find((row) => row.id === contactId);
  if (!contact) {
    return null;
  }

  const eventMap = new Map(dataset.events.map((event) => [event.id, event]));

  const rawLegacyRows = dataset.legacyRows
    .filter((row) => row.mapped_contact_id === contactId)
    .map((row) => ({
      id: row.id,
      sheetName: row.sheet_name,
      rowNumber: row.row_number,
      rawEntries: flattenRawJson(row.raw_json),
    }));

  const businessCards = await Promise.all(
    dataset.businessCards
      .filter((row) => row.contact_id === contactId)
      .map(async (row) => {
        const uploadMeta = readBusinessCardUploadMeta(row.extracted_json);
        return {
          id: row.id,
          reviewStatus: row.review_status,
          createdAt: row.created_at,
          previewUrl: await createSignedUrl("cards-preview", row.image_preview_path),
          originalUrl: await createSignedUrl("cards-original", row.image_original_path),
          rawText: row.ocr_raw_text ?? "",
          uploadBatchKey: uploadMeta.uploadBatchKey,
          uploadBatchLabel: uploadMeta.uploadBatchLabel,
          uploadedByLabel: uploadMeta.uploadedByLabel,
          sourceFileName: uploadMeta.sourceFileName,
          extractedEntries: flattenRawJson(row.extracted_json),
        };
      }),
  );

  const profileImages = await Promise.all(
    dataset.contactImages
      .filter((row) => row.contact_id === contactId)
      .sort((left, right) => Number(right.is_primary) - Number(left.is_primary))
      .map(async (row) => ({
        id: row.id,
        imageKind: row.image_kind,
        signedUrl: await createSignedUrl("contact-photos", row.storage_path),
      })),
  );

  const eventLinks = dataset.contactEvents
    .filter((row) => row.contact_id === contactId)
    .map((row) => {
      const event = eventMap.get(row.event_id);
      return {
        id: row.event_id,
        name: event?.name ?? "행사 미상",
        eventDate: event?.event_date ?? "",
        location: event?.location ?? "",
        sourceSheetName: event?.source_sheet_name ?? "",
        inviteStatus: row.invite_status ?? "",
        attendanceStatus: row.attendance_status ?? "",
        notes: row.notes ?? "",
      };
    });

  return {
    ...base,
    jobTitle: contact.job_title ?? "",
    address: contact.address ?? "",
    country: contact.country ?? "",
    rawLegacyRows,
    businessCards,
    profileImages,
    eventLinks,
  } satisfies ContactDetail;
}

export async function getSearchFacets() {
  const contacts = await getSearchableContacts({}, { signPhotos: false });

  return {
    categories: Array.from(new Set(contacts.map((contact) => contact.category).filter(Boolean))).sort(),
    cooperationLevels: Array.from(
      new Set(contacts.map((contact) => contact.cooperationLevel).filter(Boolean)),
    ).sort(),
    owners: Array.from(new Set(contacts.map((contact) => contact.ownerStaff).filter(Boolean))).sort(),
    events: Array.from(new Set(contacts.flatMap((contact) => contact.events).filter(Boolean))).sort(),
    sources: Array.from(new Set(contacts.flatMap((contact) => contact.sourceSheets).filter(Boolean))).sort(),
    tags: Array.from(new Set(contacts.flatMap((contact) => contact.tags).filter(Boolean))).sort(),
    statuses: Array.from(
      new Set(contacts.map((contact) => contact.contactStatus).filter(Boolean)),
    ).sort(),
  };
}

export async function getContactFormOptions() {
  const dataset = await loadContactDataset();
  const ownerMap = new Map<string, { id: string; name: string }>();
  dataset.staffMembers.forEach((row) => {
    const canonicalName = normalizeStaffName(row.name);
    if (!canonicalName || ownerMap.has(canonicalName)) {
      return;
    }
    ownerMap.set(canonicalName, { id: row.id, name: canonicalName });
  });

  return {
    categories: dataset.categories.map((row) => ({ id: row.id, name: row.name })),
    owners: Array.from(ownerMap.values()).sort((left, right) => left.name.localeCompare(right.name, "ko")),
    events: dataset.events.map((row) => ({ id: row.id, name: row.name })),
    tags: dataset.tags.map((row) => ({ id: row.id, name: row.name, color: row.color ?? "" })),
  };
}

export async function getStaffOverview() {
  const { dataset, contacts } = await getAllContactItems();
  const counts = new Map<string, number>();
  let unassigned = 0;
  for (const contact of contacts) {
    if (contact.ownerStaff) counts.set(contact.ownerStaff, (counts.get(contact.ownerStaff) ?? 0) + 1);
    else unassigned += 1;
  }
  const byName = new Map<string, { id: string; name: string; email: string; count: number }>();
  for (const row of dataset.staffMembers) {
    const name = normalizeStaffName(row.name);
    if (!name || byName.has(name)) continue;
    byName.set(name, { id: row.id, name, email: (row as { email?: string | null }).email ?? "", count: counts.get(name) ?? 0 });
  }
  for (const [name, count] of counts) {
    if (!byName.has(name)) byName.set(name, { id: "", name, email: "", count });
  }
  return {
    staff: Array.from(byName.values()).sort((a, b) => b.count - a.count),
    unassigned,
  };
}

export async function getEventsOverview() {
  const dataset = await loadContactDataset();
  const contacts = buildContactListItems(dataset);
  const contactMap = new Map(contacts.map((contact) => [contact.id, contact]));
  const tagMap = new Map(dataset.tags.map((row) => [row.id, row.name]));

  return dataset.events.map((event) => {
    const links = dataset.contactEvents.filter((row) => row.event_id === event.id);
    const attendees = links
      .map((row) => {
        const contact = contactMap.get(row.contact_id);
        if (!contact) {
          return null;
        }

        return {
          contactId: contact.id,
          name: contact.name,
          company: contact.company,
          attendanceStatus: row.attendance_status ?? "",
          inviteStatus: row.invite_status ?? "",
        };
      })
      .filter(Boolean) as EventOverview["attendees"];
    const tags = dataset.eventTags
      .filter((row) => row.event_id === event.id)
      .map((row) => tagMap.get(row.tag_id) ?? "")
      .filter(Boolean);

    return {
      id: event.id,
      name: event.name,
      eventDate: event.event_date ?? "",
      location: event.location ?? "",
      sourceSheetName: event.source_sheet_name ?? "",
      attendeeCount: attendees.length,
      attendedCount: attendees.filter((row) => row.attendanceStatus === "attended").length,
      invitePendingCount: attendees.filter((row) => !row.inviteStatus).length,
      tags: Array.from(new Set(tags)),
      attendees,
    } satisfies EventOverview;
  });
}

export async function getDuplicateCandidates() {
  const contacts = await getSearchableContacts();
  const pairs = new Map<string, DuplicateCandidate>();

  function register(
    primary: ContactListItem,
    secondary: ContactListItem,
    reason: string,
    score: number,
  ) {
    const sorted = [primary, secondary].sort((a, b) => a.id.localeCompare(b.id));
    const pairKey = `${sorted[0].id}:${sorted[1].id}`;
    if (pairs.has(pairKey)) {
      return;
    }

    const ordered =
      sorted[0].legacyRowCount + sorted[0].businessCardCount >=
      sorted[1].legacyRowCount + sorted[1].businessCardCount
        ? { primary: sorted[0], secondary: sorted[1] }
        : { primary: sorted[1], secondary: sorted[0] };

    pairs.set(pairKey, {
      pairKey,
      reason,
      score,
      primary: ordered.primary,
      secondary: ordered.secondary,
    });
  }

  for (let index = 0; index < contacts.length; index += 1) {
    const current = contacts[index];

    for (let inner = index + 1; inner < contacts.length; inner += 1) {
      const candidate = contacts[inner];

      if (
        current.email &&
        candidate.email &&
        normalizeText(current.email) === normalizeText(candidate.email)
      ) {
        register(current, candidate, "이메일 완전 일치", 100);
        continue;
      }

      if (
        current.phone &&
        candidate.phone &&
        current.name &&
        candidate.name &&
        normalizePhone(current.phone) === normalizePhone(candidate.phone) &&
        normalizeText(current.name) === normalizeText(candidate.name)
      ) {
        register(current, candidate, "전화번호 + 이름 일치", 92);
        continue;
      }

      if (
        current.name &&
        candidate.name &&
        current.company &&
        candidate.company &&
        normalizeText(current.name) === normalizeText(candidate.name) &&
        normalizeText(current.company) === normalizeText(candidate.company)
      ) {
        register(current, candidate, "이름 + 기관명 일치", 72);
      }
    }
  }

  return Array.from(pairs.values()).sort((a, b) => b.score - a.score).slice(0, 50);
}

export async function getPendingBusinessCardReviews() {
  const dataset = await loadContactDataset();
  const contacts = buildContactListItems(dataset);
  const contactMap = new Map(contacts.map((contact) => [contact.id, contact]));

  return Promise.all(
    dataset.businessCards
      .filter((row) => row.review_status !== "approved")
      .map(async (row) => {
        const uploadMeta = readBusinessCardUploadMeta(row.extracted_json);
        return {
          id: row.id,
          reviewStatus: row.review_status,
          createdAt: row.created_at,
          contactId: row.contact_id ?? "",
          contactName: row.contact_id ? contactMap.get(row.contact_id)?.name ?? "" : "",
          previewUrl: await createSignedUrl("cards-preview", row.image_preview_path),
          originalUrl: await createSignedUrl("cards-original", row.image_original_path),
          rawText: row.ocr_raw_text ?? "",
          uploadBatchKey: uploadMeta.uploadBatchKey,
          uploadBatchLabel: uploadMeta.uploadBatchLabel,
          uploadedByLabel: uploadMeta.uploadedByLabel,
          sourceFileName: uploadMeta.sourceFileName,
          extractedEntries: flattenRawJson(row.extracted_json),
        };
      }),
  );
}

export async function getDashboardInsights() {
  const [contacts, events, duplicates, pendingCards] = await Promise.all([
    getSearchableContacts(),
    getEventsOverview(),
    getDuplicateCandidates(),
    getPendingBusinessCardReviews(),
  ]);

  return {
    totals: {
      contacts: contacts.length,
      events: events.length,
      tags: Array.from(new Set(contacts.flatMap((contact) => contact.tags))).length,
      influencers: contacts.filter((contact) => contact.isInfluencer).length,
      media: contacts.filter((contact) => contact.isMedia).length,
      pendingCards: pendingCards.length,
      noOwner: contacts.filter((contact) => !contact.ownerStaff).length,
      noCategory: contacts.filter((contact) => !contact.category).length,
      noEmail: contacts.filter((contact) => !contact.email).length,
      noPhone: contacts.filter((contact) => !contact.phone).length,
      noPhoto: contacts.filter((contact) => !contact.hasProfileImage).length,
      withPhoto: contacts.filter((contact) => contact.hasProfileImage).length,
      influencerNoPhoto: contacts.filter((contact) => contact.isInfluencer && !contact.hasProfileImage).length,
    },
    topCategories: countByLabel(contacts.map((contact) => contact.category)),
    topOwners: countByLabel(contacts.map((contact) => contact.ownerStaff)),
    topSources: countByLabel(contacts.flatMap((contact) => contact.sourceSheets)),
    topTags: countByLabel(contacts.flatMap((contact) => contact.tags)),
    recentContacts: contacts.slice(0, 8),
    staleCoreContacts: contacts
      .filter(
        (c) =>
          c.relationshipScore >= 30 &&
          (!c.lastTouchAt || Date.now() - new Date(c.lastTouchAt).getTime() > 90 * 86400000),
      )
      .sort((a, b) => b.relationshipScore - a.relationshipScore)
      .slice(0, 6),
    coreContacts: [...contacts]
      .sort((a, b) => b.coreScore - a.coreScore)
      .slice(0, 10),
    duplicateCount: duplicates.length,
  } as DashboardInsights & { duplicateCount: number };
}
