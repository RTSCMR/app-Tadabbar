-- Foundation: books, public circles, their discussion stations, and who joined.
-- Everything here is read and written through row level security (RLS) or the functions below.

-- Helpers that must not be callable through the API live here.
create schema if not exists private;
revoke all on schema private from public;

-- ---------------------------------------------------------------- tables

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  name text not null default '' check (char_length(name) <= 60),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.books (
  -- Same ids as the app's catalog ('atomic') and Google Books results ('g-…').
  id text primary key check (char_length(id) between 1 and 80),
  title text not null check (char_length(title) between 1 and 200),
  author text not null default '' check (char_length(author) <= 200),
  pages integer not null check (pages between 1 and 10000),
  cover text not null default '#2B4A7A' check (cover ~ '^#[0-9A-Fa-f]{6}$'),
  ink text not null default '#EEF2FA' check (ink ~ '^#[0-9A-Fa-f]{6}$'),
  isbn text,
  created_at timestamptz not null default now()
);

create table public.circles (
  id uuid primary key default gen_random_uuid(),
  book_id text not null references public.books (id),
  status text not null default 'draft' check (status in ('draft', 'published', 'cancelled')),
  starts_on date not null,
  ends_on date not null,
  capacity integer not null default 50 check (capacity between 2 and 1000),
  created_at timestamptz not null default now(),
  check (ends_on > starts_on)
);
comment on column public.circles.status is 'draft = hidden, published = everyone sees it, cancelled = hidden again';
create index circles_book_id_idx on public.circles (book_id);
create index circles_published_idx on public.circles (starts_on) where status = 'published';

create table public.circle_stations (
  id uuid primary key default gen_random_uuid(),
  circle_id uuid not null references public.circles (id) on delete cascade,
  page integer not null check (page > 0),
  title text not null check (char_length(title) between 1 and 120),
  -- Can spoil the book, so it is only sent to members who reached the page.
  question text not null check (char_length(question) between 1 and 600),
  unique (circle_id, page)
);

create table public.circle_members (
  circle_id uuid not null references public.circles (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  -- Set by the server only. Unlocking a station depends on it.
  page integer not null default 0 check (page >= 0),
  joined_at timestamptz not null default now(),
  primary key (circle_id, user_id)
);
create index circle_members_user_id_idx on public.circle_members (user_id);

-- ---------------------------------------------------------------- helpers

create function private.is_member(p_circle uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.circle_members m
    where m.circle_id = p_circle and m.user_id = (select auth.uid())
  );
$$;

create function private.shares_circle(p_user uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.circle_members mine
    join public.circle_members theirs on theirs.circle_id = mine.circle_id
    where mine.user_id = (select auth.uid()) and theirs.user_id = p_user
  );
$$;

create function private.today() returns date
language sql stable set search_path = '' as $$
  select (now() at time zone 'Asia/Riyadh')::date;
$$;

create function private.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id) values (new.id);
  return new;
end;
$$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function private.handle_new_user();

create function private.touch_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at = now();
  return new;
end;
$$;
create trigger profiles_touch before update on public.profiles
  for each row execute function private.touch_updated_at();

revoke all on all functions in schema private from public;
grant usage on schema private to anon, authenticated;
grant execute on function private.is_member(uuid), private.shares_circle(uuid) to authenticated;

-- ---------------------------------------------------------------- access

alter table public.profiles enable row level security;
alter table public.books enable row level security;
alter table public.circles enable row level security;
alter table public.circle_stations enable row level security;
alter table public.circle_members enable row level security;

-- Start from nothing, then open exactly what the app reads or writes.
revoke all on public.profiles, public.books, public.circles, public.circle_stations, public.circle_members
  from anon, authenticated;
grant select on public.books, public.circles to anon, authenticated;
grant select on public.profiles, public.circle_members to authenticated;
grant update (name) on public.profiles to authenticated;

create policy "Anyone reads books" on public.books for select to anon, authenticated using (true);

create policy "Anyone reads published circles" on public.circles for select to anon, authenticated
  using (status = 'published');

create policy "Read own profile and circle mates" on public.profiles for select to authenticated
  using (id = (select auth.uid()) or (select private.shares_circle(id)));
create policy "Rename yourself" on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

create policy "Members see each other" on public.circle_members for select to authenticated
  using ((select private.is_member(circle_id)));

-- circle_stations has no policy on purpose: it is only read through circle_stations_for().

-- ---------------------------------------------------------------- API functions

/** Published circles that have not ended, with counts only (no names), for people with or without an account. */
create function public.list_circles()
returns table (
  id uuid, book_id text, title text, author text, pages integer, cover text, ink text, isbn text,
  starts_on date, ends_on date, capacity integer, readers integer,
  -- Middle page of the readers. Null under 5 readers, so nobody's own progress shows.
  typical_page integer,
  joined boolean
)
language sql stable security definer set search_path = '' as $$
  select c.id, b.id, b.title, b.author, b.pages, b.cover, b.ink, b.isbn,
    c.starts_on, c.ends_on, c.capacity, coalesce(m.readers, 0)::integer,
    case when m.readers >= 5 then m.mid end,
    coalesce(m.joined, false)
  from public.circles c
  join public.books b on b.id = c.book_id
  left join lateral (
    select count(*) as readers,
      percentile_disc(0.5) within group (order by x.page) as mid,
      bool_or(x.user_id = (select auth.uid())) as joined
    from public.circle_members x where x.circle_id = c.id
  ) m on true
  where c.status = 'published' and c.ends_on >= private.today()
  order by c.starts_on, b.title;
$$;

/** Stations of a published circle. The question stays null until the reader is a member who reached its page. */
create function public.circle_stations_for(p_circle uuid)
returns table (id uuid, page integer, title text, question text, unlocked boolean)
language sql stable security definer set search_path = '' as $$
  select s.id, s.page, s.title, case when u.ok then s.question end, u.ok
  from public.circle_stations s
  join public.circles c on c.id = s.circle_id and c.status = 'published'
  cross join lateral (
    select exists (
      select 1 from public.circle_members m
      where m.circle_id = s.circle_id and m.user_id = (select auth.uid()) and m.page >= s.page
    ) as ok
  ) u
  where s.circle_id = p_circle
  order by s.page;
$$;

/** Joins the signed-in reader. Joining twice is fine. */
create function public.join_circle(p_circle uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := (select auth.uid());
  c public.circles;
begin
  if me is null then
    raise exception 'not_signed_in' using errcode = '42501';
  end if;
  -- The lock makes two people racing for the last place wait for each other.
  select * into c from public.circles where id = p_circle for update;
  if not found or c.status <> 'published' or c.ends_on < private.today() then
    raise exception 'circle_closed';
  end if;
  if exists (select 1 from public.circle_members where circle_id = p_circle and user_id = me) then
    return;
  end if;
  if (select count(*) from public.circle_members where circle_id = p_circle) >= c.capacity then
    raise exception 'circle_full';
  end if;
  insert into public.circle_members (circle_id, user_id) values (p_circle, me);
end;
$$;

create function public.leave_circle(p_circle uuid) returns void
language sql security definer set search_path = '' as $$
  delete from public.circle_members where circle_id = p_circle and user_id = (select auth.uid());
$$;

revoke all on function public.list_circles(), public.circle_stations_for(uuid),
  public.join_circle(uuid), public.leave_circle(uuid) from public, anon, authenticated;
grant execute on function public.list_circles(), public.circle_stations_for(uuid) to anon, authenticated;
grant execute on function public.join_circle(uuid), public.leave_circle(uuid) to authenticated;
