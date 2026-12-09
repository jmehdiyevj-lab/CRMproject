-- =====================================================================
--  Sadə CRM — Supabase verilənlər bazası strukturu
--  Supabase → SQL Editor → New query → bu faylı yapışdırın → Run
--  Faylı təkrar işə salmaq təhlükəsizdir (mövcud məlumatlar silinmir).
-- =====================================================================

-- ---------- 1. İstifadəçi profilləri ----------
create table if not exists public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  email       text not null,
  full_name   text not null default '',
  role        text not null default 'user' check (role in ('user', 'admin')),
  created_at  timestamptz not null default now()
);

-- Admin e-poçtları (yalnız SQL Editor-dən dəyişdirilə bilər)
create table if not exists public.admin_emails (
  email text primary key
);
insert into public.admin_emails (email) values ('jmehdiyevj@gmail.com')
  on conflict do nothing;

-- Yeni qeydiyyatda profil avtomatik yaradılır; rol admin siyahısına görə təyin olunur
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name, role)
  values (
    new.id,
    lower(new.email),
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    case when exists (select 1 from public.admin_emails a where a.email = lower(new.email))
         then 'admin' else 'user' end
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Cari istifadəçi admindirmi? (yalnız e-poçtu təsdiqlənmiş admin sayılır)
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles p
    join auth.users u on u.id = p.id
    where p.id = auth.uid()
      and p.role = 'admin'
      and u.email_confirmed_at is not null
  );
$$;
revoke all on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;

-- ---------- 2. Müştərilər ----------
create table if not exists public.customers (
  id          bigint generated always as identity primary key,
  owner_id    uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  name        text not null check (length(trim(name)) > 0),
  company     text not null default '',
  workplace   text not null default '',
  phone       text not null default '',
  email       text not null default '',
  amount      numeric(14, 2) not null default 0 check (amount >= 0),
  status      text not null default 'active'
              check (status in ('active', 'inprogress', 'pending', 'inactive')),
  deal_date   date,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index if not exists customers_owner_idx on public.customers (owner_id);

-- ---------- 3. Xərclər ----------
create table if not exists public.expenses (
  id            bigint generated always as identity primary key,
  owner_id      uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  description   text not null check (length(trim(description)) > 0),
  category      text not null default 'other'
                check (category in ('rent', 'salary', 'marketing', 'utilities', 'software', 'other')),
  amount        numeric(14, 2) not null default 0 check (amount >= 0),
  expense_date  date,
  created_at    timestamptz not null default now()
);
create index if not exists expenses_owner_idx on public.expenses (owner_id);

-- updated_at avtomatik yenilənsin
create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end;
$$;
drop trigger if exists customers_touch on public.customers;
create trigger customers_touch before update on public.customers
  for each row execute function public.touch_updated_at();

-- ---------- 4. Giriş qaydaları (Row Level Security) ----------
-- Hər istifadəçi yalnız öz məlumatını görür və dəyişir; admin hamısını.
alter table public.profiles     enable row level security;
alter table public.admin_emails enable row level security;  -- heç bir siyasət yoxdur = brauzerdən əlçatmazdır
alter table public.customers    enable row level security;
alter table public.expenses     enable row level security;

drop policy if exists "profiles: read own or admin" on public.profiles;
create policy "profiles: read own or admin" on public.profiles
  for select to authenticated
  using (id = auth.uid() or public.is_admin());
-- Profillər üçün update/insert siyasəti yoxdur: istifadəçi öz rolunu dəyişə bilməz.

drop policy if exists "customers: read" on public.customers;
create policy "customers: read" on public.customers
  for select to authenticated
  using (owner_id = auth.uid() or public.is_admin());

drop policy if exists "customers: insert own" on public.customers;
create policy "customers: insert own" on public.customers
  for insert to authenticated
  with check (owner_id = auth.uid());

drop policy if exists "customers: update" on public.customers;
create policy "customers: update" on public.customers
  for update to authenticated
  using (owner_id = auth.uid() or public.is_admin())
  with check (owner_id = auth.uid() or public.is_admin());

drop policy if exists "customers: delete" on public.customers;
create policy "customers: delete" on public.customers
  for delete to authenticated
  using (owner_id = auth.uid() or public.is_admin());

drop policy if exists "expenses: read" on public.expenses;
create policy "expenses: read" on public.expenses
  for select to authenticated
  using (owner_id = auth.uid() or public.is_admin());

drop policy if exists "expenses: insert own" on public.expenses;
create policy "expenses: insert own" on public.expenses
  for insert to authenticated
  with check (owner_id = auth.uid());

drop policy if exists "expenses: update" on public.expenses;
create policy "expenses: update" on public.expenses
  for update to authenticated
  using (owner_id = auth.uid() or public.is_admin())
  with check (owner_id = auth.uid() or public.is_admin());

drop policy if exists "expenses: delete" on public.expenses;
create policy "expenses: delete" on public.expenses
  for delete to authenticated
  using (owner_id = auth.uid() or public.is_admin());

-- Anonim (daxil olmamış) istifadəçilər heç nəyə toxuna bilməz
revoke all on public.customers, public.expenses, public.profiles, public.admin_emails from anon;
grant select on public.profiles to authenticated;
grant select, insert, update, delete on public.customers, public.expenses to authenticated;

-- ---------- 5. Admin hesabı artıq yaradılıbsa, rolunu yenilə ----------
update public.profiles p set role = 'admin'
  where p.email in (select email from public.admin_emails) and p.role <> 'admin';
