-- The owner's admin panel (admin/), announcements, and featured circles.
-- Every admin_* function starts with private.require_admin(). Private note texts are never returned to the panel.

-- ---------------------------------------------------------------- tables

/** Who may open the panel. Rows are added by hand in the SQL editor, never from the API or this public repo. */
create table private.admins (
  email text primary key check (email = lower(btrim(email))),
  created_at timestamptz not null default now()
);
alter table private.admins enable row level security;

alter table public.circles add column featured boolean not null default false;
comment on column public.circles.featured is 'Shown first in the app';

create table public.announcements (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 1 and 80),
  body text not null default '' check (char_length(body) <= 300),
  -- Tapping the announcement opens this circle.
  circle_id uuid references public.circles (id) on delete set null,
  active boolean not null default false,
  ends_on date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index announcements_circle_idx on public.announcements (circle_id);
create trigger announcements_touch before update on public.announcements
  for each row execute function private.touch_updated_at();
-- No policies on purpose: the app reads app_home(), the panel uses the functions below.
alter table public.announcements enable row level security;
revoke all on public.announcements from anon, authenticated;

-- A report leaves the review list once the owner decides, and stays as a record.
alter table public.reply_reports add column reviewed_at timestamptz;
create index reply_reports_open_idx on public.reply_reports (reply_id) where reviewed_at is null;

-- ---------------------------------------------------------------- what the app reads

/** The current announcement (or null) and the featured circles, for everyone. */
create function public.app_home() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'announcement', (
      select jsonb_build_object('id', a.id, 'title', a.title, 'body', a.body, 'circle_id', c.id)
      from public.announcements a
      left join public.circles c on c.id = a.circle_id and c.status = 'published' and c.ends_on >= private.today()
      where a.active and (a.ends_on is null or a.ends_on >= private.today())
      order by a.updated_at desc limit 1
    ),
    'featured', coalesce((
      select jsonb_agg(c.id order by c.starts_on) from public.circles c
      where c.featured and c.status = 'published' and c.ends_on >= private.today()
    ), '[]'::jsonb)
  );
$$;

-- ---------------------------------------------------------------- the guard

create function private.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from auth.users u join private.admins a on a.email = lower(u.email)
    where u.id = (select auth.uid()) and u.email_confirmed_at is not null
      and (u.banned_until is null or u.banned_until < now())
  );
$$;

create function private.require_admin() returns void
language plpgsql stable security definer set search_path = '' as $$
begin
  if not private.is_admin() then
    raise exception 'not_admin' using errcode = '42501';
  end if;
end;
$$;

/** Lets the panel tell a signed-in reader that this place is not for them. */
create function public.admin_check() returns boolean
language sql stable security definer set search_path = '' as $$
  select private.is_admin();
$$;

-- ---------------------------------------------------------------- overview

create function public.admin_overview() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  today date := private.today();
begin
  perform private.require_admin();
  return jsonb_build_object(
    'today', today,
    'users', (select count(*) from public.profiles),
    'users_7d', (select count(*) from public.profiles where (created_at at time zone 'Asia/Riyadh')::date > today - 7),
    'active_7d', (select count(distinct user_id) from public.sessions where day between today - 6 and today),
    'active_prev', (select count(distinct user_id) from public.sessions where day between today - 13 and today - 7),
    'minutes_7d', (select coalesce(sum(minutes), 0) from public.sessions where day between today - 6 and today),
    'minutes_prev', (select coalesce(sum(minutes), 0) from public.sessions where day between today - 13 and today - 7),
    'pages_7d', (select coalesce(sum(counted_pages), 0) from public.sessions where day between today - 6 and today),
    'circles_running', (select count(*) from public.circles where status = 'published' and today between starts_on and ends_on),
    'circles_soon', (select count(*) from public.circles where status = 'published' and starts_on > today),
    'members', (select count(*) from public.circle_members m join public.circles c on c.id = m.circle_id where c.status = 'published' and c.ends_on >= today),
    'open_reports', (select count(distinct reply_id) from public.reply_reports where reviewed_at is null),
    'days', (
      select jsonb_agg(jsonb_build_object(
        'day', d::date,
        'joined', (select count(*) from public.profiles p where (p.created_at at time zone 'Asia/Riyadh')::date = d::date),
        'active', (select count(distinct s.user_id) from public.sessions s where s.day = d::date),
        'minutes', (select coalesce(sum(s.minutes), 0) from public.sessions s where s.day = d::date)
      ) order by d)
      from generate_series(today - 13, today, interval '1 day') d
    ),
    -- Only books on three shelves or more, so the list never tells what one reader is reading.
    'top_books', (
      select coalesce(jsonb_agg(jsonb_build_object('title', x.title, 'readers', x.readers) order by x.readers desc, x.title), '[]'::jsonb)
      from (
        select min(btrim(title)) as title, count(distinct user_id) as readers from public.shelf
        group by private.fold(btrim(title)) having count(distinct user_id) >= 3
        order by 2 desc limit 8
      ) x
    )
  );
end;
$$;

-- ---------------------------------------------------------------- books

create function public.admin_books() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.require_admin();
  return (select coalesce(jsonb_agg(to_jsonb(b) || jsonb_build_object('circles', (select count(*) from public.circles c where c.book_id = b.id)) order by b.title), '[]'::jsonb) from public.books b);
end;
$$;

/** Adds a book when p has no id, otherwise changes it. Returns the id. */
create function public.admin_save_book(p jsonb) returns text
language plpgsql security definer set search_path = '' as $$
declare
  v_id text := nullif(p ->> 'id', '');
begin
  perform private.require_admin();
  if v_id is null then
    v_id := 'b-' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 12);
    insert into public.books (id, title, author, pages, cover, ink, isbn)
    values (v_id, btrim(p ->> 'title'), btrim(coalesce(p ->> 'author', '')), (p ->> 'pages')::integer, p ->> 'cover', p ->> 'ink', nullif(btrim(p ->> 'isbn'), ''));
  else
    if exists (select 1 from public.circle_stations s join public.circles c on c.id = s.circle_id where c.book_id = v_id and s.page > (p ->> 'pages')::integer) then
      raise exception 'station_past_end';
    end if;
    update public.books set title = btrim(p ->> 'title'), author = btrim(coalesce(p ->> 'author', '')), pages = (p ->> 'pages')::integer,
      cover = p ->> 'cover', ink = p ->> 'ink', isbn = nullif(btrim(p ->> 'isbn'), '')
    where id = v_id;
    if not found then raise exception 'not_found'; end if;
    -- Places in circles are scaled to the book's pages.
    update public.circle_members m set page = private.circle_page(m.user_id, m.shelf_book_id, m.circle_id)
    from public.circles c where c.id = m.circle_id and c.book_id = v_id;
  end if;
  return v_id;
end;
$$;

create function public.admin_delete_book(p_id text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform private.require_admin();
  if exists (select 1 from public.circles where book_id = p_id) then raise exception 'book_has_circles'; end if;
  delete from public.books where id = p_id;
end;
$$;

-- ---------------------------------------------------------------- circles

create function public.admin_circles() returns jsonb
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
  );
end;
$$;

/** Saves a circle with its stations in one go. Stations missing from p are deleted, unless readers replied there. */
create function public.admin_save_circle(p jsonb) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_id uuid := nullif(p ->> 'id', '')::uuid;
  v_stations jsonb := coalesce(p -> 'stations', '[]'::jsonb);
  v_keep uuid[];
  v_pages integer;
  old public.circles;
begin
  perform private.require_admin();
  select pages into v_pages from public.books where id = p ->> 'book_id';
  if not found then raise exception 'not_found'; end if;
  if exists (select 1 from jsonb_array_elements(v_stations) s where (s ->> 'page')::integer > v_pages) then
    raise exception 'station_past_end';
  end if;

  if v_id is null then
    insert into public.circles (book_id, status, starts_on, ends_on, capacity, featured)
    values (p ->> 'book_id', p ->> 'status', (p ->> 'starts_on')::date, (p ->> 'ends_on')::date, (p ->> 'capacity')::integer, coalesce((p ->> 'featured')::boolean, false))
    returning id into v_id;
  else
    -- The same lock join_circle takes, so nobody joins halfway through.
    select * into old from public.circles where id = v_id for update;
    if not found then raise exception 'not_found'; end if;
    if old.book_id <> p ->> 'book_id' and exists (select 1 from public.circle_members where circle_id = v_id) then
      raise exception 'circle_has_members';
    end if;
    update public.circles set book_id = p ->> 'book_id', status = p ->> 'status', starts_on = (p ->> 'starts_on')::date,
      ends_on = (p ->> 'ends_on')::date, capacity = (p ->> 'capacity')::integer, featured = coalesce((p ->> 'featured')::boolean, false)
    where id = v_id;
  end if;

  select coalesce(array_agg((s ->> 'id')::uuid), '{}') into v_keep
  from jsonb_array_elements(v_stations) s where nullif(s ->> 'id', '') is not null;
  if exists (
    select 1 from public.circle_stations s join public.circle_replies r on r.station_id = s.id
    where s.circle_id = v_id and s.id <> all (v_keep)
  ) then
    raise exception 'station_has_replies';
  end if;
  delete from public.circle_stations where circle_id = v_id and id <> all (v_keep);
  -- Out of the way first, so two stations can swap pages.
  update public.circle_stations set page = page + 1000000 where circle_id = v_id;
  update public.circle_stations t set page = (s ->> 'page')::integer, title = btrim(s ->> 'title'), question = btrim(s ->> 'question')
  from jsonb_array_elements(v_stations) s
  where t.circle_id = v_id and t.id = nullif(s ->> 'id', '')::uuid;
  insert into public.circle_stations (circle_id, page, title, question)
  select v_id, (s ->> 'page')::integer, btrim(s ->> 'title'), btrim(s ->> 'question')
  from jsonb_array_elements(v_stations) s where nullif(s ->> 'id', '') is null;
  return v_id;
end;
$$;

/** Only for a circle nobody joined. One with members is cancelled instead, so their replies are kept. */
create function public.admin_delete_circle(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform private.require_admin();
  perform 1 from public.circles where id = p_id for update;
  if exists (select 1 from public.circle_members where circle_id = p_id)
    or exists (select 1 from public.circle_replies r join public.circle_stations s on s.id = r.station_id where s.circle_id = p_id) then
    raise exception 'circle_has_members';
  end if;
  delete from public.circles where id = p_id;
end;
$$;

-- ---------------------------------------------------------------- announcements

create function public.admin_announcements() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.require_admin();
  return (select coalesce(jsonb_agg(to_jsonb(a) || jsonb_build_object(
    'live', a.id::text = public.app_home() #>> '{announcement,id}') order by a.updated_at desc), '[]'::jsonb) from public.announcements a);
end;
$$;

/** One announcement shows at a time, so turning one on turns the others off. */
create function public.admin_save_announcement(p jsonb) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_id uuid := nullif(p ->> 'id', '')::uuid;
  v_active boolean := coalesce((p ->> 'active')::boolean, false);
begin
  perform private.require_admin();
  if v_active then
    update public.announcements set active = false where active and id is distinct from v_id;
  end if;
  if v_id is null then
    insert into public.announcements (title, body, circle_id, active, ends_on)
    values (btrim(p ->> 'title'), btrim(coalesce(p ->> 'body', '')), nullif(p ->> 'circle_id', '')::uuid, v_active, nullif(p ->> 'ends_on', '')::date)
    returning id into v_id;
  else
    update public.announcements set title = btrim(p ->> 'title'), body = btrim(coalesce(p ->> 'body', '')),
      circle_id = nullif(p ->> 'circle_id', '')::uuid, active = v_active, ends_on = nullif(p ->> 'ends_on', '')::date
    where id = v_id;
    if not found then raise exception 'not_found'; end if;
  end if;
  return v_id;
end;
$$;

create function public.admin_delete_announcement(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform private.require_admin();
  delete from public.announcements where id = p_id;
end;
$$;

-- ---------------------------------------------------------------- readers

/** Accounts with activity numbers only: no book titles, reviews or note texts. */
create function public.admin_users(p_search text default '', p_limit integer default 50, p_offset integer default 0) returns jsonb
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
            where m.user_id = f.id
          )
        ) order by f.created_at desc, f.id) from page f
      ), '[]'::jsonb)
    )
  );
end;
$$;

/** Banning signs the reader out everywhere and hides their replies. A phone already signed in stops within the hour. */
create function public.admin_ban_user(p_user uuid, p_on boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform private.require_admin();
  if exists (select 1 from auth.users u join private.admins a on a.email = lower(u.email) where u.id = p_user) then
    raise exception 'is_admin';
  end if;
  update auth.users set banned_until = case when p_on then now() + interval '100 years' end where id = p_user;
  if not found then raise exception 'not_found'; end if;
  if p_on then
    delete from auth.sessions where user_id = p_user;
    update public.circle_replies set hidden = true where user_id = p_user;
    update public.reply_reports x set reviewed_at = now() from public.circle_replies r
      where r.id = x.reply_id and r.user_id = p_user and x.reviewed_at is null;
  end if;
end;
$$;

-- ---------------------------------------------------------------- discussion and reports

/** Replies waiting for a decision first, then the latest ones. */
create function public.admin_replies(p_reported boolean default true) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.require_admin();
  return (
    select coalesce(jsonb_agg(to_jsonb(x) order by x.created_at desc), '[]'::jsonb) from (
      select r.id, r.text, r.hidden, r.created_at, r.user_id, p.name, b.title as book, s.title as station, s.page,
        (select coalesce(jsonb_object_agg(g.reason, g.n), '{}'::jsonb) from (
          select y.reason, count(*) as n from public.reply_reports y where y.reply_id = r.id and y.reviewed_at is null group by y.reason
        ) g) as reports
      from public.circle_replies r
      join public.profiles p on p.id = r.user_id
      join public.circle_stations s on s.id = r.station_id
      join public.circles c on c.id = s.circle_id
      join public.books b on b.id = c.book_id
      where not p_reported or exists (select 1 from public.reply_reports y where y.reply_id = r.id and y.reviewed_at is null)
      order by r.created_at desc limit 100
    ) x
  );
end;
$$;

/** 'keep' shows the reply again, 'hide' hides it from everyone, 'delete' removes it for good. */
create function public.admin_review_reply(p_reply uuid, p_action text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform private.require_admin();
  if p_action = 'delete' then
    delete from public.circle_replies where id = p_reply;
  elsif p_action in ('keep', 'hide') then
    update public.circle_replies set hidden = (p_action = 'hide') where id = p_reply;
    update public.reply_reports set reviewed_at = now() where reply_id = p_reply and reviewed_at is null;
  else
    raise exception 'unknown_action';
  end if;
end;
$$;

create function public.admin_words() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.require_admin();
  return (select coalesce(jsonb_agg(word order by word), '[]'::jsonb) from private.banned_words);
end;
$$;

/** Stored folded, the way private.is_clean() compares. One word at a time. */
create function public.admin_set_word(p_word text, p_on boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare
  w text := private.fold(btrim(p_word));
begin
  perform private.require_admin();
  if w !~ '^[[:alnum:]ء-ي]{2,40}$' then raise exception 'one_word'; end if;
  if p_on then
    insert into private.banned_words (word) values (w) on conflict do nothing;
  else
    delete from private.banned_words where word in (w, p_word);
  end if;
end;
$$;

-- ---------------------------------------------------------------- who may call what

revoke all on function private.is_admin(), private.require_admin() from public;
revoke all on function public.app_home(), public.admin_check(), public.admin_overview(), public.admin_books(), public.admin_save_book(jsonb),
  public.admin_delete_book(text), public.admin_circles(), public.admin_save_circle(jsonb), public.admin_delete_circle(uuid),
  public.admin_announcements(), public.admin_save_announcement(jsonb), public.admin_delete_announcement(uuid),
  public.admin_users(text, integer, integer), public.admin_ban_user(uuid, boolean), public.admin_replies(boolean),
  public.admin_review_reply(uuid, text), public.admin_words(), public.admin_set_word(text, boolean) from public, anon, authenticated;
grant execute on function public.app_home() to anon, authenticated;
grant execute on function public.admin_check(), public.admin_overview(), public.admin_books(), public.admin_save_book(jsonb),
  public.admin_delete_book(text), public.admin_circles(), public.admin_save_circle(jsonb), public.admin_delete_circle(uuid),
  public.admin_announcements(), public.admin_save_announcement(jsonb), public.admin_delete_announcement(uuid),
  public.admin_users(text, integer, integer), public.admin_ban_user(uuid, boolean), public.admin_replies(boolean),
  public.admin_review_reply(uuid, text), public.admin_words(), public.admin_set_word(text, boolean) to authenticated;
