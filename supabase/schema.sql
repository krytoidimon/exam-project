-- Выполнить целиком в Supabase: SQL Editor -> New query -> Run

-- 1. Профили пользователей (роль user / admin)
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text,
  role text not null default 'user' check (role in ('user', 'admin')),
  created_at timestamptz not null default now()
);

-- 2. Книги
create table if not exists public.books (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  author text not null,
  year integer,
  genre text,
  created_at timestamptz not null default now()
);

-- 3. Вспомогательные функции (security definer, чтобы политики не зацикливались)
create or replace function public.get_my_role()
returns text
language sql
security definer
set search_path = public
stable
as $$
  select role from public.profiles where id = auth.uid();
$$;

create or replace function public.is_admin()
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select coalesce((select role = 'admin' from public.profiles where id = auth.uid()), false);
$$;

-- 4. При регистрации автоматически создаём профиль с ролью user
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, role)
  values (new.id, new.email, 'user');
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 5. Row Level Security
alter table public.profiles enable row level security;
alter table public.books enable row level security;

-- profiles: читать свой профиль или любой, если admin
drop policy if exists "profiles_select" on public.profiles;
create policy "profiles_select" on public.profiles
  for select to authenticated
  using (id = auth.uid() or public.is_admin());

-- profiles: менять можно свой профиль, но не роль; admin может всё
drop policy if exists "profiles_update" on public.profiles;
create policy "profiles_update" on public.profiles
  for update to authenticated
  using (id = auth.uid() or public.is_admin())
  with check (public.is_admin() or (id = auth.uid() and role = public.get_my_role()));

-- profiles: удалять может только admin
drop policy if exists "profiles_delete" on public.profiles;
create policy "profiles_delete" on public.profiles
  for delete to authenticated
  using (public.is_admin());

-- books: полный доступ только admin
drop policy if exists "books_admin_all" on public.books;
create policy "books_admin_all" on public.books
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- 6. Сделать пользователя администратором (подставьте свой email после регистрации):
-- update public.profiles set role = 'admin' where email = 'ваш@email.com';
