create table if not exists public.contact_comments (
  id uuid primary key default gen_random_uuid(),
  contact_id uuid not null references public.contacts(id) on delete cascade,
  event_id uuid references public.events(id) on delete set null,
  author_id uuid,
  author_name text,
  author_team text,
  rating int check (rating between 1 and 5),
  body text not null,
  created_at timestamptz not null default now()
);
create index if not exists contact_comments_contact_idx on public.contact_comments(contact_id, created_at desc);
alter table public.contact_comments enable row level security;
drop policy if exists contact_comments_staff on public.contact_comments;
create policy contact_comments_staff on public.contact_comments
  for all to authenticated
  using ((auth.jwt() ->> 'email') like '%@kccbrazil.com.br')
  with check ((auth.jwt() ->> 'email') like '%@kccbrazil.com.br');
