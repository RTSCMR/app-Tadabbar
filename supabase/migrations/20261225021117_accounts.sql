-- Accounts: a reader's own library, sessions and notes, kept in their account.
-- Times ending in _ms are the phone's clock in milliseconds, as the app saves them.

create table public.reader_settings (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  name text not null default '' check (char_length(name) <= 60),
  weekly_days smallint not null check (weekly_days between 1 and 7),
  session_minutes smallint not null check (session_minutes between 1 and 600),
  year_goal smallint not null check (year_goal between 1 and 1000),
  joined_on date not null,
  updated_ms bigint not null
);

create table public.shelf (
  user_id uuid not null references public.profiles (id) on delete cascade,
  -- The app's own book id. It may be a book only this reader has, so it does not point at public.books.
  book_id text not null check (char_length(book_id) between 1 and 200),
  title text not null check (char_length(title) between 1 and 500),
  author text not null default '' check (char_length(author) <= 500),
  isbn text check (char_length(isbn) <= 40),
  book_pages integer not null check (book_pages between 0 and 100000),
  status text not null check (status in ('reading', 'paused', 'done')),
  page integer not null check (page between 0 and 100000),
  pages integer not null check (pages between 1 and 100000),
  started_on date not null,
  paused_on date,
  finished_on date,
  rating smallint check (rating between 0 and 5),
  review text check (char_length(review) <= 20000),
  updated_ms bigint not null,
  primary key (user_id, book_id)
);

create table public.sessions (
  user_id uuid not null references public.profiles (id) on delete cascade,
  id text not null check (char_length(id) between 1 and 80),
  book_id text not null check (char_length(book_id) between 1 and 200),
  day date not null,
  minutes integer not null check (minutes between 0 and 10000),
  from_page integer not null check (from_page >= 0),
  to_page integer not null check (to_page >= from_page),
  counted_pages integer not null check (counted_pages >= 0),
  timed boolean not null,
  boosted boolean not null,
  created_ms bigint not null,
  primary key (user_id, id)
);

create table public.notes (
  user_id uuid not null references public.profiles (id) on delete cascade,
  id text not null check (char_length(id) between 1 and 80),
  book_id text not null check (char_length(book_id) between 1 and 200),
  session_id text check (char_length(session_id) <= 80),
  page integer not null check (page >= 0),
  -- Emptied when the note is deleted. The row stays so the reader's other phones delete it too.
  text text not null check (char_length(text) <= 20000),
  deleted boolean not null default false,
  created_ms bigint not null,
  primary key (user_id, id),
  check (not deleted or text = '')
);

-- ---------------------------------------------------------------- access: each reader, their own rows only

alter table public.reader_settings enable row level security;
alter table public.shelf enable row level security;
alter table public.sessions enable row level security;
alter table public.notes enable row level security;
revoke all on public.reader_settings, public.shelf, public.sessions, public.notes from anon, authenticated;
grant select, insert, update on public.reader_settings, public.shelf, public.sessions, public.notes to authenticated;

create policy "Own settings" on public.reader_settings for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "Own shelf" on public.shelf for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "Own sessions" on public.sessions for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "Own notes" on public.notes for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- ---------------------------------------------------------------- keeping the newest copy

/** An older phone that syncs late must not undo a newer change. */
create function private.keep_newest() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.updated_ms < old.updated_ms then return null; end if;
  return new;
end;
$$;
create trigger shelf_keep_newest before update on public.shelf
  for each row execute function private.keep_newest();
create trigger settings_keep_newest before update on public.reader_settings
  for each row execute function private.keep_newest();

/** A deleted note stays deleted. */
create function private.keep_deleted() returns trigger
language plpgsql set search_path = '' as $$
begin
  if old.deleted then return null; end if;
  return new;
end;
$$;
create trigger notes_keep_deleted before update on public.notes
  for each row execute function private.keep_deleted();

/** The name circle mates see follows the one in the app. */
create function private.copy_name() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update public.profiles set name = new.name where id = new.user_id and name <> new.name;
  return null;
end;
$$;
create trigger settings_copy_name after insert or update of name on public.reader_settings
  for each row execute function private.copy_name();

-- ---------------------------------------------------------------- progress in circles

-- The same book can sit on a reader's shelf under another id (from search, or typed by hand).
alter table public.circle_members add column shelf_book_id text;

/** The reader's place in the circle's edition, worked out from their own edition. */
create function private.circle_page(p_user uuid, p_shelf_book text, p_circle uuid) returns integer
language sql stable security definer set search_path = '' as $$
  select coalesce((
    select least(b.pages, round(s.page::numeric * b.pages / s.pages))::integer
    from public.shelf s, public.circles c join public.books b on b.id = c.book_id
    where s.user_id = p_user and s.book_id = p_shelf_book and c.id = p_circle
  ), 0);
$$;

create function private.shelf_to_circles() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update public.circle_members m set page = private.circle_page(m.user_id, m.shelf_book_id, m.circle_id)
  where m.user_id = new.user_id and m.shelf_book_id = new.book_id;
  return null;
end;
$$;
create trigger shelf_moves_circles after insert or update of page, pages on public.shelf
  for each row execute function private.shelf_to_circles();

/** Joins the signed-in reader. Joining twice is fine. p_shelf_book is the book's id on their own shelf. */
drop function public.join_circle(uuid);
create function public.join_circle(p_circle uuid, p_shelf_book text default null) returns void
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := (select auth.uid());
  c public.circles;
  mine text;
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
  mine := coalesce(p_shelf_book, c.book_id);
  insert into public.circle_members (circle_id, user_id, shelf_book_id, page)
  values (p_circle, me, mine, private.circle_page(me, mine, p_circle));
end;
$$;

/** Deletes the account and everything in it, right away. */
create function public.delete_my_account() returns void
language plpgsql security definer set search_path = '' as $$
begin
  if (select auth.uid()) is null then
    raise exception 'not_signed_in' using errcode = '42501';
  end if;
  delete from auth.users where id = (select auth.uid());
end;
$$;

revoke all on function private.keep_newest(), private.keep_deleted(), private.copy_name(),
  private.shelf_to_circles(), private.circle_page(uuid, text, uuid) from public;
revoke all on function public.join_circle(uuid, text), public.delete_my_account() from public, anon, authenticated;
grant execute on function public.join_circle(uuid, text), public.delete_my_account() to authenticated;
