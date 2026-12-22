"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireActorContext, type ActorContext } from "@/lib/auth/actor";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { normalizeCooperationLevel } from "@/lib/contacts/cooperation";
import { buildContactsCsv, buildContactsExportEmailSubject, buildContactsExportEmailText, buildContactsExportFileName } from "@/lib/contacts/export";
import { saveContactProfilePhoto } from "@/lib/contacts/photo";
import { extractInstagramHandle, fetchInstagramProfilePhoto } from "@/lib/contacts/instagram";
import { getDuplicateCandidates, getSearchableContacts } from "@/lib/contacts/queries";
import { buildContactSearchParams, normalizeContactSearchFilters } from "@/lib/contacts/search";
import { hasSmtpConfig, sendEmailWithAttachments } from "@/lib/email/smtp";
import { parseAudienceFilterJson } from "@/lib/ops/audience";

function isMissingTableError(error: unknown) {
  if (!error || typeof error !== "object") {
    return false;
  }

  const candidate = error as { code?: string; message?: string };
  return candidate.code === "PGRST205" || candidate.message?.includes("schema cache") === true;
}

function getText(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

function getNullableText(formData: FormData, key: string) {
  const value = getText(formData, key);
  return value || null;
}

function getBoolean(formData: FormData, key: string) {
  const value = formData.get(key);
  return value === "on" || value === "true" || value === "1";
}

function getContactSearchFiltersFromFormData(formData: FormData) {
  return normalizeContactSearchFilters({
    q: getText(formData, "q"),
    category: getText(formData, "category"),
    owner: getText(formData, "owner"),
    event: getText(formData, "event"),
    source: getText(formData, "source"),
    tag: getText(formData, "tag"),
    influencer: getText(formData, "influencer"),
    media: getText(formData, "media"),
    hasCard: getText(formData, "hasCard"),
    hasPhoto: getText(formData, "hasPhoto"),
    status: getText(formData, "status"),
    cooperation: getText(formData, "cooperation"),
  });
}

async function resolveAudienceFilters(formData: FormData) {
  const audienceListId = getText(formData, "audienceListId");

  if (!audienceListId) {
    return {
      audienceListId: "",
      filters: getContactSearchFiltersFromFormData(formData),
    };
  }

  const supabase = createSupabaseAdminClient();
  const audienceListResult = await supabase
    .from("audience_lists")
    .select("id, filter_json")
    .eq("id", audienceListId)
    .single();

  if (audienceListResult.error) {
    if (isMissingTableError(audienceListResult.error)) {
      return {
        audienceListId: "",
        filters: getContactSearchFiltersFromFormData(formData),
      };
    }

    throw audienceListResult.error;
  }

  return {
    audienceListId,
    filters: parseAudienceFilterJson(audienceListResult.data.filter_json),
  };
}

function getTagNames(rawValue: string) {
  return Array.from(
    new Set(
      rawValue
        .split(/[\n,]/)
        .map((value) => value.trim())
        .filter(Boolean),
    ),
  );
}

async function ensureTags(rawValue: string) {
  const names = getTagNames(rawValue);

  if (names.length === 0) {
    return [];
  }

  const supabase = createSupabaseAdminClient();
  const { data, error } = await supabase
    .from("tags")
    .upsert(
      names.map((name) => ({ name })),
      { onConflict: "name" },
    )
    .select("id, name");

  if (error) {
    if (isMissingTableError(error)) {
      return [];
    }
    throw error;
  }

  return data ?? [];
}

async function replaceContactTags(contactId: string, rawValue: string) {
  const supabase = createSupabaseAdminClient();
  const tags = await ensureTags(rawValue);

  const { error: deleteError } = await supabase
    .from("contact_tags")
    .delete()
    .eq("contact_id", contactId);

  if (deleteError) {
    if (isMissingTableError(deleteError)) {
      return;
    }
    throw deleteError;
  }

  if (tags.length === 0) {
    return;
  }

  const { error: insertError } = await supabase.from("contact_tags").insert(
    tags.map((tag) => ({
      contact_id: contactId,
      tag_id: tag.id,
    })),
  );

  if (insertError) {
    if (isMissingTableError(insertError)) {
      return;
    }
    throw insertError;
  }
}

async function replaceEventTags(eventId: string, rawValue: string) {
  const supabase = createSupabaseAdminClient();
  const tags = await ensureTags(rawValue);

  const { error: deleteError } = await supabase
    .from("event_tags")
    .delete()
    .eq("event_id", eventId);

  if (deleteError) {
    if (isMissingTableError(deleteError)) {
      return;
    }
    throw deleteError;
  }

  if (tags.length === 0) {
    return;
  }

  const { error: insertError } = await supabase.from("event_tags").insert(
    tags.map((tag) => ({
      event_id: eventId,
      tag_id: tag.id,
    })),
  );

  if (insertError) {
    if (isMissingTableError(insertError)) {
      return;
    }
    throw insertError;
  }
}

function appendActorSummary(notes: string, actor: ActorContext) {
  const prefix = `[${actor.displayName}${actor.teamName ? ` / ${actor.teamName}` : ""}] `;
  return `${prefix}${notes}`.trim();
}

async function createAuditLog(
  contactId: string,
  action: string,
  payload: Record<string, unknown>,
  actor: ActorContext,
) {
  const supabase = createSupabaseAdminClient();
  await supabase.from("contact_audit_logs").insert({
    contact_id: contactId,
    actor_id: actor.userId,
    action,
    payload: {
      ...payload,
      actorDisplayName: actor.displayName,
      actorTeamName: actor.teamName || null,
      actorEmail: actor.email || null,
    },
  });
}

export async function upsertContactAction(formData: FormData) {
  const actor = await requireActorContext();
  const supabase = createSupabaseAdminClient();
  const contactId = getText(formData, "contactId");
  const redirectTo = getText(formData, "redirectTo");
  const explicitOwnerStaffId = getNullableText(formData, "ownerStaffId");
  const profilePhoto = formData.get("profilePhoto");

  const payload = {
    name: getText(formData, "name") || "이름 미상",
    company: getNullableText(formData, "company"),
    job_title: getNullableText(formData, "jobTitle"),
    email: getNullableText(formData, "email"),
    phone: getNullableText(formData, "phone"),
    website: getNullableText(formData, "website"),
    address: getNullableText(formData, "address"),
    city: getNullableText(formData, "city"),
    country: getNullableText(formData, "country") ?? "Brazil",
    cooperation_level: normalizeCooperationLevel(getText(formData, "cooperationLevel")) || null,
    category_id: getNullableText(formData, "categoryId"),
    owner_staff_id: explicitOwnerStaffId ?? actor.staffMemberId,
    is_influencer: getBoolean(formData, "isInfluencer"),
    is_media: getBoolean(formData, "isMedia"),
    contact_status: getText(formData, "contactStatus") || "active",
    primary_source_type: getText(formData, "sourceType") || "manual",
    updated_at: new Date().toISOString(),
  };

  const result = contactId
    ? await supabase
        .from("contacts")
        .update(payload)
        .eq("id", contactId)
        .select("id")
        .single()
    : await supabase
        .from("contacts")
        .insert({
          ...payload,
          created_by: actor.userId,
          primary_source_type: payload.primary_source_type || "manual",
        })
        .select("id")
        .single();

  if (result.error) {
    throw result.error;
  }

  const savedContactId = result.data.id;
  await replaceContactTags(savedContactId, getText(formData, "tags"));

  if (profilePhoto instanceof File && profilePhoto.size > 0) {
    await saveContactProfilePhoto(supabase, savedContactId, profilePhoto);
  }

  await createAuditLog(savedContactId, contactId ? "manual-update" : "manual-create", {
    source: "contact-form",
    profilePhotoUploaded: profilePhoto instanceof File && profilePhoto.size > 0,
  }, actor);

  revalidatePath("/");
  revalidatePath("/cards");
  revalidatePath("/insights");
  revalidatePath(`/cards/${savedContactId}`);
  revalidatePath("/review");

  if (redirectTo) {
    redirect(redirectTo.replace(":id", savedContactId));
  }
}

export async function createEventAction(formData: FormData) {
  await requireActorContext();
  const supabase = createSupabaseAdminClient();
  const redirectTo = getText(formData, "redirectTo");

  const { data, error } = await supabase
    .from("events")
    .insert({
      name: getText(formData, "name") || "행사 미상",
      event_date: getNullableText(formData, "eventDate"),
      location: getNullableText(formData, "location"),
      source_sheet_name: getNullableText(formData, "sourceSheetName"),
    })
    .select("id")
    .single();

  if (error) {
    throw error;
  }

  await replaceEventTags(data.id, getText(formData, "tags"));

  revalidatePath("/events");
  revalidatePath("/cards");
  revalidatePath("/insights");

  if (redirectTo) {
    redirect(redirectTo);
  }
}

export async function addContactToEventAction(formData: FormData) {
  const actor = await requireActorContext();
  const supabase = createSupabaseAdminClient();
  const contactId = getText(formData, "contactId");
  const eventId = getText(formData, "eventId");
  const redirectTo = getText(formData, "redirectTo");

  if (!contactId || !eventId) {
    return;
  }

  const { error } = await supabase.from("contact_events").upsert(
    {
      contact_id: contactId,
      event_id: eventId,
      invite_status: getNullableText(formData, "inviteStatus"),
      attendance_status: getNullableText(formData, "attendanceStatus"),
      notes: getNullableText(formData, "notes"),
    },
    { onConflict: "contact_id,event_id" },
  );

  if (error) {
    throw error;
  }

  await createAuditLog(contactId, "event-link-update", { eventId }, actor);

  revalidatePath("/events");
  revalidatePath("/cards");
  revalidatePath(`/cards/${contactId}`);
  revalidatePath("/insights");

  if (redirectTo) {
    redirect(redirectTo);
  }
}

export async function setAttendanceAction(formData: FormData) {
  const actor = await requireActorContext();
  const supabase = createSupabaseAdminClient();
  const contactId = getText(formData, "contactId");
  const eventId = getText(formData, "eventId");
  const status = getText(formData, "status");
  const redirectTo = getText(formData, "redirectTo");
  if (!contactId || !eventId || !["attended", "no_show", "rsvp_yes", "rsvp_no", ""].includes(status)) return;
  const { error } = await supabase
    .from("contact_events")
    .update({ attendance_status: status || null })
    .eq("contact_id", contactId)
    .eq("event_id", eventId);
  if (error) throw error;
  await createAuditLog(contactId, "attendance-update", { eventId, status }, actor);
  revalidatePath("/events");
  revalidatePath("/cards");
  revalidatePath(`/cards/${contactId}`);
  if (redirectTo) redirect(redirectTo);
}

export async function removeContactEventAction(formData: FormData) {
  const actor = await requireActorContext();
  const supabase = createSupabaseAdminClient();
  const contactId = getText(formData, "contactId");
  const eventId = getText(formData, "eventId");
  const redirectTo = getText(formData, "redirectTo");

  if (!contactId || !eventId) {
    return;
  }

  const { error } = await supabase
    .from("contact_events")
    .delete()
    .eq("contact_id", contactId)
    .eq("event_id", eventId);

  if (error) {
    throw error;
  }

  await createAuditLog(contactId, "event-link-remove", { eventId }, actor);

  revalidatePath("/events");
  revalidatePath("/cards");
  revalidatePath(`/cards/${contactId}`);
  revalidatePath("/insights");

  if (redirectTo) {
    redirect(redirectTo);
  }
}

export async function updateBusinessCardReviewAction(formData: FormData) {
  const actor = await requireActorContext();
  const supabase = createSupabaseAdminClient();
  const cardId = getText(formData, "cardId");
  const reviewStatus = getText(formData, "reviewStatus") || "pending";
  const redirectTo = getText(formData, "redirectTo");

  if (!cardId) {
    return;
  }

  const { error } = await supabase
    .from("business_cards")
    .update({ review_status: reviewStatus })
    .eq("id", cardId);

  if (error) {
    throw error;
  }

  const cardResult = await supabase
    .from("business_cards")
    .select("contact_id")
    .eq("id", cardId)
    .maybeSingle();

  if (cardResult.error) {
    throw cardResult.error;
  }

  if (cardResult.data?.contact_id) {
    await createAuditLog(
      cardResult.data.contact_id,
      "business-card-review-update",
      { cardId, reviewStatus },
      actor,
    );
  }

  revalidatePath("/review");
  revalidatePath("/cards");
  revalidatePath("/insights");

  if (redirectTo) {
    redirect(redirectTo);
  }
}

export async function mergeContactsAction(formData: FormData) {
  const actor = await requireActorContext();
  const supabase = createSupabaseAdminClient();
  const primaryId = getText(formData, "primaryId");
  const secondaryId = getText(formData, "secondaryId");
  const redirectTo = getText(formData, "redirectTo");

  if (!primaryId || !secondaryId || primaryId === secondaryId) {
    return;
  }

  const [primaryResult, secondaryResult] = await Promise.all([
    supabase.from("contacts").select("*").eq("id", primaryId).single(),
    supabase.from("contacts").select("*").eq("id", secondaryId).single(),
  ]);

  if (primaryResult.error) {
    throw primaryResult.error;
  }

  if (secondaryResult.error) {
    throw secondaryResult.error;
  }

  const primary = primaryResult.data;
  const secondary = secondaryResult.data;

  const mergedPayload = {
    name: primary.name || secondary.name,
    company: primary.company || secondary.company,
    job_title: primary.job_title || secondary.job_title,
    email: primary.email || secondary.email,
    phone: primary.phone || secondary.phone,
    website: primary.website || secondary.website,
    address: primary.address || secondary.address,
    city: primary.city || secondary.city,
    country: primary.country || secondary.country,
    cooperation_level: primary.cooperation_level || secondary.cooperation_level,
    category_id: primary.category_id || secondary.category_id,
    owner_staff_id: primary.owner_staff_id || secondary.owner_staff_id,
    is_influencer: primary.is_influencer || secondary.is_influencer,
    is_media: primary.is_media || secondary.is_media,
    contact_status: primary.contact_status || secondary.contact_status,
    primary_source_type: primary.primary_source_type || secondary.primary_source_type,
    updated_at: new Date().toISOString(),
  };

  const { error: updatePrimaryError } = await supabase
    .from("contacts")
    .update(mergedPayload)
    .eq("id", primaryId);

  if (updatePrimaryError) {
    throw updatePrimaryError;
  }

  const [secondaryEvents, secondaryTags] = await Promise.all([
    supabase
      .from("contact_events")
      .select("event_id, invite_status, attendance_status, notes")
      .eq("contact_id", secondaryId),
    supabase.from("contact_tags").select("tag_id").eq("contact_id", secondaryId),
  ]);

  if (secondaryEvents.error) {
    throw secondaryEvents.error;
  }

  if (secondaryTags.error) {
    throw secondaryTags.error;
  }

  if ((secondaryEvents.data ?? []).length > 0) {
    const { error } = await supabase.from("contact_events").upsert(
      (secondaryEvents.data ?? []).map((row) => ({
        contact_id: primaryId,
        event_id: row.event_id,
        invite_status: row.invite_status,
        attendance_status: row.attendance_status,
        notes: row.notes,
      })),
      { onConflict: "contact_id,event_id" },
    );

    if (error) {
      throw error;
    }
  }

  if ((secondaryTags.data ?? []).length > 0) {
    const { error } = await supabase.from("contact_tags").upsert(
      (secondaryTags.data ?? []).map((row) => ({
        contact_id: primaryId,
        tag_id: row.tag_id,
      })),
      { onConflict: "contact_id,tag_id" },
    );

    if (error) {
      throw error;
    }
  }

  const relinkTasks = [
    supabase.from("business_cards").update({ contact_id: primaryId }).eq("contact_id", secondaryId),
    supabase.from("contact_images").update({ contact_id: primaryId }).eq("contact_id", secondaryId),
    supabase.from("legacy_rows").update({ mapped_contact_id: primaryId }).eq("mapped_contact_id", secondaryId),
    supabase.from("contact_comments").update({ contact_id: primaryId }).eq("contact_id", secondaryId),
    supabase.from("contact_followups").update({ contact_id: primaryId }).eq("contact_id", secondaryId),
    supabase.from("contact_audit_logs").update({ contact_id: primaryId }).eq("contact_id", secondaryId),
  ];

  const relinkResults = await Promise.all(relinkTasks);
  relinkResults.forEach((result) => {
    if (result.error && !isMissingTableError(result.error)) {
      throw result.error;
    }
  });

  await createAuditLog(primaryId, "contact-merge", {
    mergedFrom: secondaryId,
  }, actor);

  await supabase.from("contact_events").delete().eq("contact_id", secondaryId);
  await supabase.from("contact_tags").delete().eq("contact_id", secondaryId);

  const { error: deleteError } = await supabase
    .from("contacts")
    .delete()
    .eq("id", secondaryId);

  if (deleteError) {
    throw deleteError;
  }

  revalidatePath("/cards");
  revalidatePath(`/cards/${primaryId}`);
  revalidatePath("/review");
  revalidatePath("/events");
  revalidatePath("/insights");

  if (redirectTo) {
    redirect(redirectTo.replace(":id", primaryId));
  }
}

export async function sendContactExportEmailAction(formData: FormData) {
  await requireActorContext();
  const recipient = getText(formData, "recipient");
  const filters = getContactSearchFiltersFromFormData(formData);
  const params = buildContactSearchParams(filters);

  if (!recipient) {
    params.set("exportStatus", "missing-recipient");
    redirect(`/cards?${params.toString()}`);
  }

  if (!hasSmtpConfig()) {
    params.set("exportStatus", "smtp-missing");
    redirect(`/cards?${params.toString()}`);
  }

  const contacts = await getSearchableContacts(filters);
  const csv = buildContactsCsv(contacts);

  await sendEmailWithAttachments({
    to: recipient,
    subject: buildContactsExportEmailSubject(filters),
    text: buildContactsExportEmailText(contacts, filters),
    attachments: [
      {
        filename: buildContactsExportFileName(filters),
        content: csv,
        contentType: "text/csv; charset=utf-8",
      },
    ],
  });

  params.set("exportStatus", "sent");
  params.set("emailedTo", recipient);
  redirect(`/cards?${params.toString()}`);
}

export async function saveAudienceListAction(formData: FormData) {
  await requireActorContext();
  const supabase = createSupabaseAdminClient();
  const filters = getContactSearchFiltersFromFormData(formData);
  const contacts = await getSearchableContacts(filters);
  const name = getText(formData, "listName") || "새 대상 리스트";
  const description = getText(formData, "description");

  const insertResult = await supabase
    .from("audience_lists")
    .insert({
      name,
      description: description || null,
      filter_json: filters,
      result_count: contacts.length,
    })
    .select("id")
    .single();

  if (insertResult.error) {
    throw insertResult.error;
  }

  revalidatePath("/broadcasts");
  redirect(`/broadcasts?listId=${insertResult.data.id}&broadcastStatus=list-saved`);
}

export async function createContactFollowupAction(formData: FormData) {
  const actor = await requireActorContext();
  const supabase = createSupabaseAdminClient();
  const contactId = getText(formData, "contactId");
  const redirectTo = getText(formData, "redirectTo");

  if (!contactId) {
    return;
  }

  const insertResult = await supabase.from("contact_followups").insert({
    contact_id: contactId,
    channel: getText(formData, "channel") || "email",
    status: getText(formData, "status") || "planned",
    summary: getText(formData, "summary") || "팔로업",
    notes: getNullableText(formData, "notes"),
    owner_label: getNullableText(formData, "ownerLabel") || actor.displayName,
    next_follow_up_at: getNullableText(formData, "nextFollowUpAt"),
  });

  if (insertResult.error) {
    throw insertResult.error;
  }

  await createAuditLog(contactId, "followup-create", { summary: getText(formData, "summary") }, actor);

  revalidatePath(`/cards/${contactId}`);
  revalidatePath("/events");
  revalidatePath("/insights");
  revalidatePath("/broadcasts");

  if (redirectTo) {
    redirect(redirectTo);
  }
}

export async function completeContactFollowupAction(formData: FormData) {
  const actor = await requireActorContext();
  const supabase = createSupabaseAdminClient();
  const followupId = getText(formData, "followupId");
  const contactId = getText(formData, "contactId");
  const redirectTo = getText(formData, "redirectTo");

  if (!followupId) {
    return;
  }

  const updateResult = await supabase
    .from("contact_followups")
    .update({
      status: "done",
      completed_at: new Date().toISOString(),
    })
    .eq("id", followupId);

  if (updateResult.error) {
    throw updateResult.error;
  }

  if (contactId) {
    await createAuditLog(contactId, "followup-complete", { followupId }, actor);
  }

  if (contactId) {
    revalidatePath(`/cards/${contactId}`);
  }
  revalidatePath("/events");
  revalidatePath("/insights");
  revalidatePath("/broadcasts");

  if (redirectTo) {
    redirect(redirectTo);
  }
}

export async function sendBroadcastEmailAction(formData: FormData) {
  const actor = await requireActorContext();
  const supabase = createSupabaseAdminClient();
  const recipient = getText(formData, "recipient");
  const title = getText(formData, "title") || "CCCB 대표 메일 발송";
  const notes = getText(formData, "notes");
  const { audienceListId, filters } = await resolveAudienceFilters(formData);
  const params = buildContactSearchParams(filters);

  if (!recipient) {
    params.set("broadcastStatus", "missing-recipient");
    redirect(`/broadcasts?${params.toString()}`);
  }

  if (!hasSmtpConfig()) {
    params.set("broadcastStatus", "smtp-missing");
    redirect(`/broadcasts?${params.toString()}`);
  }

  const contacts = await getSearchableContacts(filters);
  const csv = buildContactsCsv(contacts);

  await sendEmailWithAttachments({
    to: recipient,
    subject: title || buildContactsExportEmailSubject(filters),
    text: buildContactsExportEmailText(contacts, filters),
    attachments: [
      {
        filename: buildContactsExportFileName(filters),
        content: csv,
        contentType: "text/csv; charset=utf-8",
      },
    ],
  });

  const insertResult = await supabase.from("outreach_campaigns").insert({
    title,
    channel: "email",
    audience_list_id: audienceListId || null,
    filter_json: filters,
    recipient_email: recipient,
    recipient_count: contacts.length,
    status: "sent",
    notes: appendActorSummary(notes || "대표 메일 발송", actor),
  });

  if (insertResult.error && !isMissingTableError(insertResult.error)) {
    throw insertResult.error;
  }

  revalidatePath("/broadcasts");
  params.set("broadcastStatus", "sent");
  params.set("emailedTo", recipient);
  redirect(`/broadcasts?${params.toString()}`);
}

export async function createWhatsAppTestAction(formData: FormData) {
  const actor = await requireActorContext();
  const supabase = createSupabaseAdminClient();
  const title = getText(formData, "title") || "WhatsApp 테스트 준비";
  const notes = getText(formData, "notes");
  const { audienceListId, filters } = await resolveAudienceFilters(formData);
  const contacts = await getSearchableContacts(filters);

  const insertResult = await supabase.from("outreach_campaigns").insert({
    title,
    channel: "whatsapp_test",
    audience_list_id: audienceListId || null,
    filter_json: filters,
    recipient_count: contacts.length,
    status: "prepared",
    notes: appendActorSummary(notes || "대표 메일 발송 전 WhatsApp 테스트 준비", actor),
  });

  if (insertResult.error && !isMissingTableError(insertResult.error)) {
    throw insertResult.error;
  }

  revalidatePath("/broadcasts");
  const params = buildContactSearchParams(filters);
  params.set("broadcastStatus", "whatsapp-prepared");
  redirect(`/broadcasts?${params.toString()}`);
}

export async function fetchInstagramPhotoAction(formData: FormData) {
  const actor = await requireActorContext();
  const contactId = getText(formData, "contactId");
  const supabase = createSupabaseAdminClient();
  const { data: contact, error } = await supabase
    .from("contacts")
    .select("id, website")
    .eq("id", contactId)
    .single();
  if (error || !contact) {
    redirect(`/cards/${contactId}?photoStatus=not-found`);
  }
  try {
    await fetchInstagramProfilePhoto(supabase, contactId, contact.website);
    await createAuditLog(contactId, "instagram-photo-fetch", { handle: extractInstagramHandle(contact.website) }, actor);
  } catch {
    redirect(`/cards/${contactId}?photoStatus=failed`);
  }
  revalidatePath(`/cards/${contactId}`);
  revalidatePath("/cards");
  redirect(`/cards/${contactId}?photoStatus=done`);
}

export async function bulkFetchInstagramPhotosAction() {
  const actor = await requireActorContext();
  const supabase = createSupabaseAdminClient();
  const { data: contacts } = await supabase
    .from("contacts")
    .select("id, website")
    .eq("is_influencer", true)
    .ilike("website", "%instagram.com%")
    .limit(500);
  const { data: images } = await supabase
    .from("contact_images")
    .select("contact_id")
    .eq("image_kind", "profile");
  const hasPhoto = new Set((images ?? []).map((row) => row.contact_id));
  const targets = (contacts ?? []).filter((c) => !hasPhoto.has(c.id)).slice(0, 25);
  let done = 0;
  let failed = 0;
  for (const target of targets) {
    try {
      await fetchInstagramProfilePhoto(supabase, target.id, target.website);
      await createAuditLog(target.id, "instagram-photo-fetch", { bulk: true }, actor);
      done += 1;
    } catch {
      failed += 1;
    }
    await new Promise((resolve) => setTimeout(resolve, 600));
  }
  revalidatePath("/cards");
  redirect(`/cards?influencer=yes&photoBulk=done-${done}-failed-${failed}`);
}

export async function addContactCommentAction(formData: FormData) {
  const actor = await requireActorContext();
  const contactId = getText(formData, "contactId");
  const body = getText(formData, "body");
  const ratingRaw = Number(getText(formData, "rating"));
  const eventId = getText(formData, "eventId");
  if (!contactId || !body) redirect(`/cards/${contactId}`);
  const supabase = createSupabaseAdminClient();
  const { error } = await supabase.from("contact_comments").insert({
    contact_id: contactId,
    event_id: eventId || null,
    author_id: actor.userId,
    author_name: actor.displayName,
    author_team: actor.teamName || null,
    rating: ratingRaw >= 1 && ratingRaw <= 5 ? ratingRaw : null,
    body,
  });
  if (error) throw error;
  await createAuditLog(contactId, "comment-add", { rating: ratingRaw || null }, actor);
  revalidatePath(`/cards/${contactId}`);
  redirect(`/cards/${contactId}#history`);
}

export async function createEventFollowupsAction(formData: FormData) {
  const actor = await requireActorContext();
  const eventId = getText(formData, "eventId");
  const supabase = createSupabaseAdminClient();
  const { data: event } = await supabase.from("events").select("name, event_date").eq("id", eventId).single();
  const { data: links } = await supabase.from("contact_events").select("contact_id").eq("event_id", eventId);
  const base = event?.event_date ? new Date(event.event_date) : new Date();
  const steps = [
    { days: 1, summary: "감사 인사 보내기" },
    { days: 7, summary: "행사 자료·사진 공유하기" },
    { days: 30, summary: "협업 제안 검토하기" },
  ];
  const rows = (links ?? []).flatMap((link) =>
    steps.map((step) => ({
      contact_id: link.contact_id,
      channel: "email",
      status: "planned",
      summary: `${event?.name ?? "행사"} 후속: ${step.summary}`,
      owner_label: actor.displayName,
      next_follow_up_at: new Date(base.getTime() + step.days * 86400000).toISOString(),
    })),
  );
  if (rows.length > 0) {
    const { error } = await supabase.from("contact_followups").insert(rows);
    if (error && !isMissingTableError(error)) throw error;
  }
  revalidatePath("/events");
  redirect(`/events?followups=${rows.length}`);
}

export async function bulkAssignOwnerAction(formData: FormData) {
  await requireActorContext();
  const staffId = getText(formData, "staffId");
  const ids = formData.getAll("contactId").filter((v): v is string => typeof v === "string" && Boolean(v));
  if (!staffId || ids.length === 0) redirect("/cards?missing=owner");
  const supabase = createSupabaseAdminClient();
  for (let i = 0; i < ids.length; i += 200) {
    const { error } = await supabase
      .from("contacts")
      .update({ owner_staff_id: staffId, updated_at: new Date().toISOString() })
      .in("id", ids.slice(i, i + 200));
    if (error) throw error;
  }
  revalidatePath("/cards");
  revalidatePath("/");
  redirect(`/cards?missing=owner&assigned=${ids.length}`);
}

export async function autoMergeDuplicatesAction() {
  await requireActorContext();
  const candidates = await getDuplicateCandidates();
  const used = new Set<string>();
  let merged = 0;
  for (const candidate of candidates) {
    if (merged >= 10) break;
    if (used.has(candidate.primary.id) || used.has(candidate.secondary.id)) continue;
    const formData = new FormData();
    formData.set("primaryId", candidate.primary.id);
    formData.set("secondaryId", candidate.secondary.id);
    await mergeContactsAction(formData);
    used.add(candidate.primary.id);
    used.add(candidate.secondary.id);
    merged += 1;
  }
  revalidatePath("/review");
  revalidatePath("/cards");
  revalidatePath("/");
  redirect(`/review?merged=${merged}`);
}

export async function addStaffAction(formData: FormData) {
  await requireActorContext();
  const supabase = createSupabaseAdminClient();
  const name = getText(formData, "name");
  const email = getNullableText(formData, "email");
  if (!name) return;
  const { data: existing } = await supabase
    .from("staff_members")
    .select("id")
    .ilike("name", name)
    .maybeSingle();
  if (!existing) {
    const { error } = await supabase.from("staff_members").insert({ name, email });
    if (error) throw error;
  }
  revalidatePath("/staff");
  revalidatePath("/cards");
  redirect("/staff?added=1");
}

export async function renameStaffAction(formData: FormData) {
  await requireActorContext();
  const supabase = createSupabaseAdminClient();
  const staffId = getText(formData, "staffId");
  const name = getText(formData, "name");
  const email = getNullableText(formData, "email");
  if (!staffId || !name) return;
  const { error } = await supabase.from("staff_members").update({ name, email }).eq("id", staffId);
  if (error) throw error;
  revalidatePath("/staff");
  revalidatePath("/cards");
  redirect("/staff?added=1");
}

export async function deleteStaffAction(formData: FormData) {
  await requireActorContext();
  const supabase = createSupabaseAdminClient();
  const staffId = getText(formData, "staffId");
  if (!staffId) return;
  await supabase.from("contacts").update({ owner_staff_id: null }).eq("owner_staff_id", staffId);
  const { error } = await supabase.from("staff_members").delete().eq("id", staffId);
  if (error) throw error;
  revalidatePath("/staff");
  revalidatePath("/cards");
  redirect("/staff?added=1");
}
