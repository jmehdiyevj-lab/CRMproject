-- BizFlow: qeydiyyatdan keçən adi istifadəçilər yalnız baxa bilər; əlavə/dəyişiklik/silmə yalnız admin üçündür.
-- Supabase -> SQL Editor -> bu faylı yapışdırın -> Run. Təkrar işə salmaq təhlükəsizdir.
drop policy if exists "customers: read" on public.customers;
drop policy if exists "customers: insert own" on public.customers;
drop policy if exists "customers: insert admin" on public.customers;
drop policy if exists "customers: update" on public.customers;
drop policy if exists "customers: delete" on public.customers;
create policy "customers: read" on public.customers for select to authenticated using (true);
create policy "customers: insert admin" on public.customers for insert to authenticated with check (public.is_admin() and owner_id = auth.uid());
create policy "customers: update" on public.customers for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "customers: delete" on public.customers for delete to authenticated using (public.is_admin());
drop policy if exists "expenses: read" on public.expenses;
drop policy if exists "expenses: insert own" on public.expenses;
drop policy if exists "expenses: insert admin" on public.expenses;
drop policy if exists "expenses: update" on public.expenses;
drop policy if exists "expenses: delete" on public.expenses;
create policy "expenses: read" on public.expenses for select to authenticated using (true);
create policy "expenses: insert admin" on public.expenses for insert to authenticated with check (public.is_admin() and owner_id = auth.uid());
create policy "expenses: update" on public.expenses for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "expenses: delete" on public.expenses for delete to authenticated using (public.is_admin());
select tablename, policyname, cmd from pg_policies where schemaname = 'public' and tablename in ('customers','expenses') order by tablename, cmd;
