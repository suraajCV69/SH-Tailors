-- Run this entire script in Supabase: SQL Editor -> New query -> Run.
create table if not exists public.fabrics (
  id text primary key,
  name text not null,
  category text not null check (category in ('suiting','shirting')),
  price_per_meter numeric(10,2) not null default 0 check (price_per_meter >= 0),
  stitching numeric(10,2) not null default 0 check (stitching >= 0),
  fabric_image_url text not null,
  garment_image_url text not null,
  description text default '',
  styles text[] not null default '{}',
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.fabrics enable row level security;
drop policy if exists "Public can view active fabrics" on public.fabrics;
create policy "Public can view active fabrics" on public.fabrics for select using (active = true or auth.uid() is not null);
drop policy if exists "Signed-in admin can insert fabrics" on public.fabrics;
create policy "Signed-in admin can insert fabrics" on public.fabrics for insert to authenticated with check (auth.uid() is not null);
drop policy if exists "Signed-in admin can update fabrics" on public.fabrics;
create policy "Signed-in admin can update fabrics" on public.fabrics for update to authenticated using (auth.uid() is not null) with check (auth.uid() is not null);
drop policy if exists "Signed-in admin can delete fabrics" on public.fabrics;
create policy "Signed-in admin can delete fabrics" on public.fabrics for delete to authenticated using (auth.uid() is not null);

-- Create a PUBLIC storage bucket for product photos. Public means visitors can view photos; only signed-in users can upload/change/delete.
insert into storage.buckets (id, name, public) values ('catalogue','catalogue',true) on conflict (id) do update set public = true;
drop policy if exists "Public can view catalogue photos" on storage.objects;
create policy "Public can view catalogue photos" on storage.objects for select using (bucket_id = 'catalogue');
drop policy if exists "Signed-in admin can upload catalogue photos" on storage.objects;
create policy "Signed-in admin can upload catalogue photos" on storage.objects for insert to authenticated with check (bucket_id = 'catalogue' and auth.uid() is not null);
drop policy if exists "Signed-in admin can update catalogue photos" on storage.objects;
create policy "Signed-in admin can update catalogue photos" on storage.objects for update to authenticated using (bucket_id = 'catalogue' and auth.uid() is not null) with check (bucket_id = 'catalogue' and auth.uid() is not null);
drop policy if exists "Signed-in admin can delete catalogue photos" on storage.objects;
create policy "Signed-in admin can delete catalogue photos" on storage.objects for delete to authenticated using (bucket_id = 'catalogue' and auth.uid() is not null);
