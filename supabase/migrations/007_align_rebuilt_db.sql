-- Align the rebuilt database (imported 2026-12-23) with the app schema.
-- Additive only: no imported rows are deleted.
create extension if not exists pg_trgm;

create or replace function public.normalize_search_text(input text)
returns text
language sql
immutable
parallel safe
as $$
  select trim(
    translate(
      lower(coalesce(input, '')),
      'áàâãäéèêëíìîïóòôõöúùûüçñ',
      'aaaaaeeeeiiiiooooouuuucn'
    )
  );
$$;

-- profiles / staff
alter table public.profiles drop constraint if exists profiles_role_check;
alter table public.profiles alter column role set default 'editor';
update public.profiles set role = 'editor' where role = 'staff';
alter table public.staff_members add column if not exists role text not null default 'editor';

-- contacts
alter table public.contacts add column if not exists is_influencer boolean not null default false;
alter table public.contacts add column if not exists is_media boolean not null default false;
alter table public.contacts add column if not exists contact_status text not null default 'active';
alter table public.contacts add column if not exists primary_source_type text not null default 'legacy';
update public.contacts set contact_status = coalesce(status, 'active');
update public.contacts set primary_source_type = coalesce(source, 'legacy');
update public.contacts c set is_influencer = true
where exists (
  select 1 from public.contact_tags ct join public.tags t on t.id = ct.tag_id
  where ct.contact_id = c.id and t.name ilike '%인플루언서%'
);
update public.contacts c set is_media = true
where exists (
  select 1 from public.contact_tags ct join public.tags t on t.id = ct.tag_id
  where ct.contact_id = c.id and (t.name ilike '%언론%' or t.name ilike '%기자%')
);
-- cooperation levels are stars in the app
alter table public.contacts drop constraint if exists contacts_cooperation_level_check;
alter table public.contacts alter column cooperation_level drop not null;
alter table public.contacts alter column cooperation_level drop default;
update public.contacts set cooperation_level = case cooperation_level
  when 'partner' then '★★★'
  when 'high' then '★★'
  when 'medium' then '★'
  when 'low' then '★'
  when 'unknown' then null
  else cooperation_level
end;

-- images / events
alter table public.contact_images add column if not exists image_kind text not null default 'profile';
alter table public.events add column if not exists source_sheet_name text;
alter table public.events add column if not exists location text;
alter table public.contact_events add column if not exists invite_status text;
alter table public.contact_events add column if not exists attendance_status text;

-- business cards (OCR)
alter table public.business_cards add column if not exists image_original_path text;
alter table public.business_cards add column if not exists image_preview_path text;
alter table public.business_cards add column if not exists ocr_raw_text text;
alter table public.business_cards add column if not exists language_hint text not null default 'pt-BR';
update public.business_cards
set image_original_path = coalesce(image_original_path, original_path),
    image_preview_path = coalesce(image_preview_path, preview_path),
    ocr_raw_text = coalesce(ocr_raw_text, ocr_text);

-- import history
alter table public.import_batches add column if not exists source_file_name text;
alter table public.import_batches add column if not exists imported_by uuid references auth.users (id) on delete set null;
alter table public.import_batches add column if not exists status text not null default 'pending';
alter table public.import_batches add column if not exists imported_at timestamptz not null default now();
update public.import_batches
set source_file_name = coalesce(source_file_name, file_name),
    status = 'completed'
where source_file_name is null or status = 'pending';

alter table public.legacy_rows add column if not exists sheet_name text;
alter table public.legacy_rows add column if not exists row_number integer;
alter table public.legacy_rows add column if not exists raw_json jsonb not null default '{}'::jsonb;
alter table public.legacy_rows add column if not exists mapped_contact_id uuid references public.contacts (id) on delete set null;
update public.legacy_rows set raw_json = raw_data where raw_json = '{}'::jsonb;

-- audit logs
alter table public.contact_audit_logs add column if not exists payload jsonb not null default '{}'::jsonb;
update public.contact_audit_logs
set payload = jsonb_build_object(
  'summary', summary,
  'actor_name', actor_name,
  'actor_email', actor_email
)
where payload = '{}'::jsonb;

-- audience / outreach / followups
alter table public.audience_lists add column if not exists result_count integer not null default 0;

alter table public.outreach_campaigns add column if not exists title text;
alter table public.outreach_campaigns add column if not exists filter_json jsonb not null default '{}'::jsonb;
alter table public.outreach_campaigns add column if not exists recipient_email text;
alter table public.outreach_campaigns add column if not exists recipient_count integer not null default 0;
alter table public.outreach_campaigns add column if not exists notes text;
alter table public.outreach_campaigns alter column subject drop not null;
alter table public.outreach_campaigns drop constraint if exists outreach_campaigns_channel_check;
alter table public.outreach_campaigns drop constraint if exists outreach_campaigns_status_check;
update public.outreach_campaigns set title = coalesce(title, subject);

alter table public.contact_followups add column if not exists channel text not null default 'email';
alter table public.contact_followups add column if not exists summary text;
alter table public.contact_followups add column if not exists owner_label text;
alter table public.contact_followups add column if not exists next_follow_up_at timestamptz;
alter table public.contact_followups alter column title drop not null;
alter table public.contact_followups drop constraint if exists contact_followups_status_check;
update public.contact_followups
set summary = coalesce(summary, title),
    next_follow_up_at = coalesce(next_follow_up_at, due_date::timestamptz),
    status = case when status = 'open' then 'planned' else status end;

create index if not exists contacts_name_trgm_idx
  on public.contacts using gin (public.normalize_search_text(name) gin_trgm_ops);
create index if not exists contacts_company_trgm_idx
  on public.contacts using gin (public.normalize_search_text(company) gin_trgm_ops);

select
  (select count(*) from public.contacts) as contacts,
  (select count(*) from public.contacts where is_influencer) as influencers,
  (select count(*) from public.contacts where is_media) as media,
  (select count(*) from public.contact_events) as contact_events,
  (select count(*) from public.legacy_rows) as legacy_rows;
