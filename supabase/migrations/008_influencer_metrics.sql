-- Influencer metrics: followers, handle, last refresh
alter table public.contacts add column if not exists instagram_handle text;
alter table public.contacts add column if not exists followers_count bigint;
alter table public.contacts add column if not exists followers_updated_at timestamptz;
alter table public.contacts add column if not exists engagement_notes text;

update public.contacts
set instagram_handle = lower(substring(website from 'instagram\.com/([A-Za-z0-9._]+)'))
where website ilike '%instagram.com%' and instagram_handle is null;

-- Parse "팔로워: 534K" style values imported into notes
with parsed as (
  select id,
    replace(substring(notes from '팔로워:\s*([0-9]+[.,]?[0-9]*\s*[KMkm]?)'), ',', '.') as raw
  from public.contacts
  where notes like '%팔로워:%' and followers_count is null
)
update public.contacts c
set followers_count = case
      when p.raw ilike '%m' then (replace(lower(p.raw), 'm', '')::numeric * 1000000)::bigint
      when p.raw ilike '%k' then (replace(lower(p.raw), 'k', '')::numeric * 1000)::bigint
      else p.raw::bigint
    end,
    followers_updated_at = now()
from parsed p
where c.id = p.id and p.raw ~ '^[0-9]+(\.[0-9]+)?\s*[KMkm]?$';

create index if not exists contacts_followers_idx
  on public.contacts (followers_count desc nulls last);

select
  count(*) filter (where is_influencer) as influencers,
  count(followers_count) as with_followers,
  count(instagram_handle) as with_handle
from public.contacts;
