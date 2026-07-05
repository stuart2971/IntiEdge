-- IntiEdge Insights: database schema + Row Level Security.
-- Run this once in the dedicated Supabase project (SQL Editor) after it exists.
-- Safe to re-run: every statement is idempotent.

create table if not exists public.posts (
  id          uuid primary key default gen_random_uuid(),
  title       text not null,
  excerpt     text,
  body        text not null default '',
  published   boolean not null default false,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index if not exists posts_published_created_idx
  on public.posts (published, created_at desc);

alter table public.posts enable row level security;

-- Anyone (anonymous visitors) may read published posts only.
drop policy if exists "Public can read published posts" on public.posts;
create policy "Public can read published posts"
  on public.posts for select
  using (published = true);

-- The single admin account may read drafts and create/update/delete posts.
-- If the admin email ever changes, update it BOTH here and in
-- site/insights-config.js (IE_ADMIN_EMAIL).
drop policy if exists "Admin can manage posts" on public.posts;
create policy "Admin can manage posts"
  on public.posts for all
  to authenticated
  using ((auth.jwt() ->> 'email') = 'shelly@intiedge.com')
  with check ((auth.jwt() ->> 'email') = 'shelly@intiedge.com');

-- ---------------------------------------------------------------------------
-- Image storage for post bodies (admin uploads via site/admin.html).
-- Public-read bucket so <img> src URLs work for visitors; only the admin email
-- may upload/replace/delete objects.
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public)
  values ('insights-images', 'insights-images', true)
  on conflict (id) do update set public = true;

drop policy if exists "Public can read insights images" on storage.objects;
create policy "Public can read insights images"
  on storage.objects for select
  using (bucket_id = 'insights-images');

drop policy if exists "Admin can upload insights images" on storage.objects;
create policy "Admin can upload insights images"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'insights-images' and (auth.jwt() ->> 'email') = 'shelly@intiedge.com');

drop policy if exists "Admin can change insights images" on storage.objects;
create policy "Admin can change insights images"
  on storage.objects for update
  to authenticated
  using (bucket_id = 'insights-images' and (auth.jwt() ->> 'email') = 'shelly@intiedge.com')
  with check (bucket_id = 'insights-images' and (auth.jwt() ->> 'email') = 'shelly@intiedge.com');

drop policy if exists "Admin can delete insights images" on storage.objects;
create policy "Admin can delete insights images"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'insights-images' and (auth.jwt() ->> 'email') = 'shelly@intiedge.com');
