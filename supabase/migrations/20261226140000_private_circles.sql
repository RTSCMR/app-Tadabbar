-- Private circles: a reader starts one on a book from their library and sends friends a link that opens it.
-- Versions of the app before this one never see them: list_circles() keeps returning public circles only.

-- ---------------------------------------------------------------- tables

-- A private circle brings its own copy of the book, which can be one the reader typed by hand.
alter table public.books add column private boolean not null default false;

alter table public.circles
  -- The reader who started it. Empty for public circles, and once that reader deletes their account.
  add column owner_id uuid references public.profiles (id) on delete set null,
  add column invite_code text unique check (invite_code ~ '^[0-9A-HJKMNP-TV-Z]{8}$');
comment on column public.circles.invite_code is 'Set = private circle: only its members see it, and only this code lets a reader in';
create index circles_owner_idx on public.circles (owner_id);

alter policy "Anyone reads books" on public.books using (not private);
alter policy "Anyone reads published circles" on public.circles using (status = 'published' and invite_code is null);

-- ---------------------------------------------------------------- reading them

/** Every open circle as the app shows it. Not reachable through the API: each function below decides who sees which rows. */
create view private.circle_cards as
  select c.id, b.id as book_id, b.title, b.author, b.pages, b.cover, b.ink, b.isbn,
    c.starts_on, c.ends_on, c.capacity, coalesce(m.readers, 0)::integer as readers,
    -- Middle page of the readers. Null under 5 readers, so nobody's own progress shows.
    case when m.readers >= 5 then m.mid end as typical_page,
    coalesce(m.joined, false) as joined, c.invite_code, o.name as owner_name
  from public.circles c
  join public.books b on b.id = c.book_id
  left join public.profiles o on o.id = c.owner_id
  left join lateral (
    select count(*) as readers,
      percentile_disc(0.5) within group (order by x.page) as mid,
      bool_or(x.user_id = (select auth.uid())) as joined
    from public.circle_members x where x.circle_id = c.id
  ) m on true
  where c.status = 'published' and c.ends_on >= private.today();
revoke all on private.circle_cards from public, anon, authenticated;

/** Public circles. App 1.1 calls this one. */
create or replace function public.list_circles()
returns table (
  id uuid, book_id text, title text, author text, pages integer, cover text, ink text, isbn text,
  starts_on date, ends_on date, capacity integer, readers integer, typical_page integer, joined boolean
)
language sql stable security definer set search_path = '' as $$
  select c.id, c.book_id, c.title, c.author, c.pages, c.cover, c.ink, c.isbn,
    c.starts_on, c.ends_on, c.capacity, c.readers, c.typical_page, c.joined
  from private.circle_cards c where c.invite_code is null
  order by c.starts_on, c.title;
$$;

/** Public circles, and the private ones the reader is in. */
create function public.app_circles()
returns table (
  id uuid, book_id text, title text, author text, pages integer, cover text, ink text, isbn text,
  starts_on date, ends_on date, capacity integer, readers integer, typical_page integer, joined boolean,
  invite_code text, owner_name text
)
language sql stable security definer set search_path = '' as $$
  select * from private.circle_cards c where c.invite_code is null or c.joined
  order by c.starts_on, c.title;
$$;

/** What a friend sees before joining, with or without an account. No row when the code is wrong or the circle ended. */
create function public.circle_invite(p_code text)
returns table (
  id uuid, book_id text, title text, author text, pages integer, cover text, ink text, isbn text,
  starts_on date, ends_on date, capacity integer, readers integer, typical_page integer, joined boolean,
  invite_code text, owner_name text
)
language sql stable security definer set search_path = '' as $$
  select * from private.circle_cards c where c.invite_code = p_code;
$$;

create or replace function public.circle_stations_for(p_circle uuid)
returns table (id uuid, page integer, title text, question text, unlocked boolean, reached integer, replies integer)
language sql stable security definer set search_path = '' as $$
  select s.id, s.page, s.title, case when u.ok then s.question end, u.ok,
    case when u.member then (select count(*) from public.circle_members m where m.circle_id = s.circle_id and m.page >= s.page)::integer end,
    case when u.member then (
      select count(*) from public.circle_replies r where r.station_id = s.id and not r.hidden and not private.blocked(r.user_id)
    )::integer end
  from public.circle_stations s
  join public.circles c on c.id = s.circle_id and c.status = 'published'
  cross join lateral (select private.reached_station(s.id) as ok, private.is_member(s.circle_id) as member) u
  where s.circle_id = p_circle and (c.invite_code is null or u.member)
  order by s.page;
$$;

-- ---------------------------------------------------------------- joining

/** Puts the signed-in reader in a circle. The callers check that they may enter it. Joining twice is fine. */
create function private.enter_circle(p_circle uuid, p_shelf_book text) returns void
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

/** Joins a public circle. p_shelf_book is the book's id on the reader's own shelf. */
create or replace function public.join_circle(p_circle uuid, p_shelf_book text default null) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from public.circles where id = p_circle and invite_code is not null) then
    raise exception 'circle_closed';
  end if;
  perform private.enter_circle(p_circle, p_shelf_book);
end;
$$;

/** Joins a private circle with the code from its link. */
create function public.join_private_circle(p_code text, p_shelf_book text default null) returns void
language plpgsql security definer set search_path = '' as $$
begin
  -- A wrong code finds no circle, and enter_circle answers circle_closed.
  perform private.enter_circle((select id from public.circles where invite_code = p_code), p_shelf_book);
end;
$$;

-- ---------------------------------------------------------------- starting one

/** 40 random bits, without the letters that look like digits (I, L, O) and U. */
create function private.new_invite_code() returns text
language sql volatile set search_path = '' as $$
  select string_agg(substr('0123456789ABCDEFGHJKMNPQRSTVWXYZ', get_byte(r.b, i) % 32 + 1, 1), '')
  from (select uuid_send(gen_random_uuid()) as b) r,
    -- Bytes 6 and 8 of a random uuid are partly fixed.
    unnest(array[0, 1, 2, 3, 4, 5, 9, 10]) i;
$$;

/**
 * Starts a private circle today on a book from the reader's shelf, with the reader in it. Returns its id.
 * p: shelf_book, title, author, pages, cover, ink, isbn, days.
 */
create function public.create_private_circle(p jsonb) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := (select auth.uid());
  v_book text;
  v_pages integer := (p ->> 'pages')::integer;
  v_days integer := (p ->> 'days')::integer;
  v_id uuid;
begin
  if me is null then
    raise exception 'not_signed_in' using errcode = '42501';
  end if;
  if v_days is null or v_days not between 7 and 180 then
    raise exception 'bad_days';
  end if;
  -- One at a time per reader, so the limit cannot be raced.
  perform 1 from public.profiles where id = me for update;
  if (select count(*) from public.circles where owner_id = me and status = 'published' and ends_on >= private.today()) >= 5 then
    raise exception 'too_many_circles';
  end if;

  v_book := 'p-' || replace(gen_random_uuid()::text, '-', '');
  insert into public.books (id, title, author, pages, cover, ink, isbn, private)
  values (v_book, left(btrim(p ->> 'title'), 200), left(btrim(coalesce(p ->> 'author', '')), 200), v_pages,
    p ->> 'cover', p ->> 'ink', left(nullif(btrim(p ->> 'isbn'), ''), 40), true);
  insert into public.circles (book_id, status, starts_on, ends_on, capacity, owner_id, invite_code)
  values (v_book, 'published', private.today(), private.today() + v_days, 10, me, private.new_invite_code())
  returning id into v_id;
  -- Questions that suit any book. A very short book keeps the ones that land on different pages.
  insert into public.circle_stations (circle_id, page, title, question)
  select v_id, ceil(v_pages * s.at)::integer, s.title, s.question
  from (values
    (0.25, 'ربع الكتاب', 'وش أكثر شي علق معك لين هنا؟'),
    (0.5, 'نص الكتاب', 'وش تغيّر في رأيك بالكتاب عن أول ما بديته؟'),
    (0.75, 'ثلاث أرباع الكتاب', 'وش الفكرة اللي ودّك تناقشها قبل ما يخلص الكتاب؟'),
    (1, 'نهاية الكتاب', 'وش بتاخذ معك من هالكتاب؟ ولمين تنصح فيه؟')
  ) s (at, title, question)
  order by s.at
  on conflict do nothing;
  perform private.enter_circle(v_id, p ->> 'shelf_book');
  return v_id;
end;
$$;

/** A private circle goes when its last reader leaves or deletes their account, and its copy of the book with it. */
create function private.drop_empty_private_circle() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_book text;
begin
  -- The same lock joining takes, so a friend entering now is counted.
  select book_id into v_book from public.circles where id = old.circle_id and invite_code is not null for update;
  if found and not exists (select 1 from public.circle_members where circle_id = old.circle_id) then
    delete from public.circles where id = old.circle_id;
    delete from public.books where id = v_book and private;
  end if;
  return null;
end;
$$;
create trigger circle_members_drop_empty after delete on public.circle_members
  for each row execute function private.drop_empty_private_circle();

-- ---------------------------------------------------------------- the admin panel leaves them alone
-- Same functions as in 20261225033946_admin_panel.sql, without private circles and their books. Reported replies still show.

create or replace function public.admin_books() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.require_admin();
  return (select coalesce(jsonb_agg(to_jsonb(b) || jsonb_build_object('circles', (select count(*) from public.circles c where c.book_id = b.id)) order by b.title), '[]'::jsonb) from public.books b where not b.private);
end;
$$;

create or replace function public.admin_circles() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.require_admin();
  return (
    select coalesce(jsonb_agg(to_jsonb(c) || jsonb_build_object(
      'title', b.title, 'author', b.author, 'pages', b.pages, 'cover', b.cover, 'ink', b.ink,
      'members', (select count(*) from public.circle_members m where m.circle_id = c.id),
      'stations', (
        select coalesce(jsonb_agg(jsonb_build_object('id', s.id, 'page', s.page, 'title', s.title, 'question', s.question,
          'replies', (select count(*) from public.circle_replies r where r.station_id = s.id)) order by s.page), '[]'::jsonb)
        from public.circle_stations s where s.circle_id = c.id
      )
    ) order by c.starts_on desc, c.created_at desc), '[]'::jsonb)
    from public.circles c join public.books b on b.id = c.book_id
    where c.invite_code is null
  );
end;
$$;

/** Accounts with activity numbers only: no book titles, reviews or note texts. */
create or replace function public.admin_users(p_search text default '', p_limit integer default 50, p_offset integer default 0) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  q text := lower(btrim(coalesce(p_search, '')));
begin
  perform private.require_admin();
  return (
    with found as (
      select p.id, p.name, u.email, p.created_at, u.last_sign_in_at, coalesce(u.raw_app_meta_data ->> 'provider', 'email') as provider,
        coalesce(u.banned_until > now(), false) as banned
      from public.profiles p join auth.users u on u.id = p.id
      where q = '' or strpos(lower(p.name), q) > 0 or strpos(lower(coalesce(u.email, '')), q) > 0
    ), page as (
      select * from found order by created_at desc, id limit least(greatest(p_limit, 1), 100) offset greatest(p_offset, 0)
    )
    select jsonb_build_object(
      'total', (select count(*) from found),
      'rows', coalesce((
        select jsonb_agg(to_jsonb(f) || jsonb_build_object(
          'books', (select count(*) from public.shelf s where s.user_id = f.id),
          'books_done', (select count(*) from public.shelf s where s.user_id = f.id and s.status = 'done'),
          'sessions', (select count(*) from public.sessions s where s.user_id = f.id),
          'minutes', (select coalesce(sum(s.minutes), 0) from public.sessions s where s.user_id = f.id),
          'pages', (select coalesce(sum(s.counted_pages), 0) from public.sessions s where s.user_id = f.id),
          'notes', (select count(*) from public.notes n where n.user_id = f.id and not n.deleted),
          'last_read', (select max(s.day) from public.sessions s where s.user_id = f.id),
          'replies', (select count(*) from public.circle_replies r where r.user_id = f.id),
          'reported', (select count(distinct x.reply_id) from public.reply_reports x join public.circle_replies r on r.id = x.reply_id where r.user_id = f.id),
          'circles', (
            select coalesce(jsonb_agg(jsonb_build_object('title', b.title, 'page', m.page, 'pages', b.pages) order by m.joined_at desc), '[]'::jsonb)
            from public.circle_members m join public.circles c on c.id = m.circle_id join public.books b on b.id = c.book_id
            where m.user_id = f.id and c.invite_code is null
          )
        ) order by f.created_at desc, f.id) from page f
      ), '[]'::jsonb)
    )
  );
end;
$$;

-- ---------------------------------------------------------------- who may call what

revoke all on function private.enter_circle(uuid, text), private.new_invite_code(), private.drop_empty_private_circle() from public;
revoke all on function public.app_circles(), public.circle_invite(text), public.join_private_circle(text, text),
  public.create_private_circle(jsonb) from public, anon, authenticated;
grant execute on function public.app_circles(), public.circle_invite(text) to anon, authenticated;
grant execute on function public.join_private_circle(text, text), public.create_private_circle(jsonb) to authenticated;
