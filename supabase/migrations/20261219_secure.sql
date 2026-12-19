-- Өгөгдлийн санг хаах: үүнээс хойш зөвхөн сайтын сервер (service_role / secret түлхүүр) уншиж, бичнэ.
-- Supabase → SQL Editor дээр бүхэлд нь хуулж нэг удаа ажиллуулна. Дахин ажиллуулахад аюулгүй.

-- 1. Линктэй хүн бүр уншиж, бичдэг байсан дүрмүүдийг устгана
drop policy if exists "classroom read app_state" on public.app_state;
drop policy if exists "classroom write app_state" on public.app_state;
drop policy if exists "classroom update app_state" on public.app_state;
alter table public.app_state enable row level security;
revoke all on public.app_state from anon, authenticated;

-- Физик лабораторийн «шууд самбар» (id нь flr_-ээр эхэлдэг мөр) л нээлттэй үлдэнэ: нэмэх, сүүлийн 2 өдрийнхийг харах.
grant select, insert on public.app_state to anon, authenticated;
drop policy if exists "lab board read" on public.app_state;
drop policy if exists "lab board add" on public.app_state;
create policy "lab board read" on public.app_state for select to anon, authenticated
  using (id ~ '^flr_[0-9]{8}_' and updated_at > now() - interval '2 days');
create policy "lab board add" on public.app_state for insert to anon, authenticated
  with check (id ~ '^flr_[0-9]{8}_' and length(id) < 80 and length(data::text) < 2000);
grant select, insert, update on public.app_state to service_role;

-- 2. Сурагчийн 4 оронтой нууц код
create table if not exists public.app_pin (
  student_id text primary key,
  pin text not null
);
alter table public.app_pin enable row level security;
revoke all on public.app_pin from anon, authenticated;
grant select, insert, update, delete on public.app_pin to service_role;

-- 3. Буруу оролдлогын тоолуур (код таахаас хамгаална)
create table if not exists public.app_try (
  key text primary key,
  n integer not null,
  until timestamptz not null
);
alter table public.app_try enable row level security;
revoke all on public.app_try from anon, authenticated;
grant select, insert, update, delete on public.app_try to service_role;

create or replace function public.take_try(k text, mins integer)
returns integer
language sql
set search_path = ''
as $$
  insert into public.app_try as t (key, n, until)
  values (k, 1, now() + make_interval(mins => mins))
  on conflict (key) do update set
    n = case when t.until < now() then 1 else t.n + 1 end,
    until = case when t.until < now() then now() + make_interval(mins => mins) else t.until end
  returning n;
$$;
revoke all on function public.take_try(text, integer) from public, anon, authenticated;
grant execute on function public.take_try(text, integer) to service_role;
