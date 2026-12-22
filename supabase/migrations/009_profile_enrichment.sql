alter table public.contacts add column if not exists profile_summary text;
alter table public.contacts add column if not exists current_role text;
alter table public.contacts add column if not exists recent_activity text;
alter table public.contacts add column if not exists collaboration_notes text;
alter table public.contacts add column if not exists enrichment_sources text;
alter table public.contacts add column if not exists enriched_at timestamptz;
