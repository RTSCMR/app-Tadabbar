-- Life inside a circle: ranking, discussion at the stations, and the tools that keep it decent.

-- ---------------------------------------------------------------- tables

create table public.circle_replies (
  id uuid primary key default gen_random_uuid(),
  station_id uuid not null references public.circle_stations (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  text text not null check (char_length(text) between 1 and 1000),
  -- Set by three reports, or by hand from the dashboard.
  hidden boolean not null default false,
  created_at timestamptz not null default now()
);
create index circle_replies_station_idx on public.circle_replies (station_id, created_at);
create index circle_replies_user_idx on public.circle_replies (user_id, created_at);

create table public.reply_agrees (
  reply_id uuid not null references public.circle_replies (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  primary key (reply_id, user_id)
);
create index reply_agrees_user_idx on public.reply_agrees (user_id);

create table public.reply_reports (
  reply_id uuid not null references public.circle_replies (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  reason text not null check (reason in ('hurtful', 'spoiler', 'spam')),
  created_at timestamptz not null default now(),
  primary key (reply_id, user_id)
);
create index reply_reports_user_idx on public.reply_reports (user_id);

create table public.blocks (
  user_id uuid not null references public.profiles (id) on delete cascade,
  blocked_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, blocked_id),
  check (user_id <> blocked_id)
);
create index blocks_blocked_idx on public.blocks (blocked_id);

/** Words a reply may not contain, written as private.fold() returns them. Add rows any time. */
create table private.banned_words (word text primary key);

-- No policies on purpose: all of it is reached through the functions below.
alter table public.circle_replies enable row level security;
alter table public.reply_agrees enable row level security;
alter table public.reply_reports enable row level security;
alter table public.blocks enable row level security;
alter table private.banned_words enable row level security;
revoke all on public.circle_replies, public.reply_agrees, public.reply_reports, public.blocks from anon, authenticated;

-- ---------------------------------------------------------------- helpers

/** Folds spelling so a word cannot slip through with other hamzas, vowel marks or stretched letters. */
create function private.fold(p text) returns text
language sql immutable set search_path = '' as $$
  select regexp_replace(
    translate(regexp_replace(lower(p), '[\u064B-\u0652\u0640\u200B-\u200F]', '', 'g'), 'أإآةى', 'اااهي'),
    '(.)\1{2,}', '\1', 'g');
$$;

insert into private.banned_words (word) values
  ('كسمك'), ('كس'), ('كسك'), ('زب'), ('زبي'), ('طيز'), ('طيزك'), ('نيك'), ('انيك'), ('انيكك'), ('منيوك'), ('منيوكه'),
  ('شرموطه'), ('شرموط'), ('شراميط'), ('قحبه'), ('قحاب'), ('ديوث'), ('خنيث'), ('مخنث'), ('عرص'), ('منيك'), ('متناك'), ('متناكه'),
  ('fuck'), ('fucking'), ('fucker'), ('motherfucker'), ('bitch'), ('cunt'), ('nigger'), ('faggot'), ('whore'), ('slut'), ('porn');

create function private.is_clean(p text) returns boolean
language sql stable security definer set search_path = '' as $$
  select p !~* '(https?://|www\.|[a-z0-9-]+\.(com|net|org|me|io|ly|sa)\M)'
    and not exists (
      select 1 from regexp_split_to_table(private.fold(p), '[^[:alnum:]ء-ي]+') w
      join private.banned_words b on b.word in (w, regexp_replace(w, '^(ال|يا|و)', ''))
    );
$$;

/** The signed-in reader is a member who reached this station. */
create function private.reached_station(p_station uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.circle_stations s
    join public.circles c on c.id = s.circle_id and c.status = 'published'
    join public.circle_members m on m.circle_id = c.id and m.user_id = (select auth.uid()) and m.page >= s.page
    where s.id = p_station
  );
$$;

/** Either of the two blocked the other. */
create function private.blocked(p_other uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.blocks b
    where (b.user_id = (select auth.uid()) and b.blocked_id = p_other)
       or (b.user_id = p_other and b.blocked_id = (select auth.uid()))
  );
$$;

/** Stops the call unless the reader may act on someone else's reply. */
create function private.check_reply(p_reply uuid) returns void
language plpgsql stable security definer set search_path = '' as $$
begin
  if not exists (
    select 1 from public.circle_replies r
    where r.id = p_reply and r.user_id <> (select auth.uid()) and private.reached_station(r.station_id)
  ) then
    raise exception 'reply_not_found';
  end if;
end;
$$;

-- ---------------------------------------------------------------- ranking

/**
 * Members of a circle by points. A page read during the circle is 1 (1.5 in a returner's boosted sessions), and the
 * first reply at each station is 5. The page limits are checked again here, so a phone cannot send its own points.
 * Pages are scaled to the circle's edition, so a bigger print earns nothing extra.
 */
create function public.circle_ranking(p_circle uuid)
returns table (user_id uuid, name text, page integer, replies integer, points integer, rank integer, is_me boolean)
language sql stable security definer set search_path = '' as $$
  with scored as (
    select m.user_id, p.name, m.page, m.joined_at, coalesce(r.n, 0) as replies,
      (least(coalesce(s.pages, 0) * b.pages / coalesce(sh.pages, b.pages), b.pages * 1.5))::integer + 5 * coalesce(r.n, 0) as points
    from public.circle_members m
    join public.circles c on c.id = m.circle_id and c.status = 'published'
    join public.books b on b.id = c.book_id
    join public.profiles p on p.id = m.user_id
    left join public.shelf sh on sh.user_id = m.user_id and sh.book_id = m.shelf_book_id
    left join lateral (
      select sum(least(x.counted_pages, x.to_page - x.from_page, x.minutes * 2 + 5) * case when x.boosted then 1.5 else 1 end) as pages
      from public.sessions x
      where x.user_id = m.user_id and x.book_id = m.shelf_book_id and x.day between c.starts_on and c.ends_on
    ) s on true
    left join lateral (
      select count(distinct y.station_id)::integer as n
      from public.circle_replies y join public.circle_stations st on st.id = y.station_id
      where st.circle_id = m.circle_id and y.user_id = m.user_id and not y.hidden
    ) r on true
    where m.circle_id = p_circle and private.is_member(p_circle)
  )
  select x.user_id, case when private.blocked(x.user_id) then '' else x.name end, x.page, x.replies, x.points,
    (rank() over (order by x.points desc, x.page desc))::integer, x.user_id = (select auth.uid())
  from scored x
  order by x.points desc, x.page desc, x.joined_at;
$$;

-- ---------------------------------------------------------------- stations and their discussion

drop function public.circle_stations_for(uuid);
/** Stations of a published circle. The question stays null until the reader is a member who reached its page. The counts are for members only. */
create function public.circle_stations_for(p_circle uuid)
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
  where s.circle_id = p_circle
  order by s.page;
$$;

/** The latest 200 replies, oldest first. Empty until the reader reaches the station. */
create function public.station_replies(p_station uuid)
returns table (id uuid, user_id uuid, name text, text text, created_at timestamptz, agrees integer, agreed boolean, is_me boolean)
language sql stable security definer set search_path = '' as $$
  select * from (
    select r.id, r.user_id, p.name, r.text, r.created_at,
      (select count(*) from public.reply_agrees a where a.reply_id = r.id)::integer,
      exists (select 1 from public.reply_agrees a where a.reply_id = r.id and a.user_id = (select auth.uid())),
      r.user_id = (select auth.uid())
    from public.circle_replies r join public.profiles p on p.id = r.user_id
    where r.station_id = p_station and not r.hidden and (select private.reached_station(p_station))
      and not private.blocked(r.user_id)
      and not exists (select 1 from public.reply_reports x where x.reply_id = r.id and x.user_id = (select auth.uid()))
    order by r.created_at desc limit 200
  ) latest
  order by created_at;
$$;

create function public.post_reply(p_station uuid, p_text text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := (select auth.uid());
  body text := btrim(p_text, E' \t\r\n');
begin
  if not private.reached_station(p_station) then
    raise exception 'station_locked';
  end if;
  if exists (
    select 1 from public.circle_stations s join public.circles c on c.id = s.circle_id
    where s.id = p_station and c.ends_on < private.today()
  ) then
    raise exception 'circle_closed';
  end if;
  if not private.is_clean(body) then
    raise exception 'reply_refused';
  end if;
  -- One at a time per reader, so the limit cannot be raced.
  perform 1 from public.profiles where id = me for update;
  if (select count(*) from public.circle_replies where user_id = me and created_at > now() - interval '1 hour') >= 10 then
    raise exception 'too_many_replies';
  end if;
  insert into public.circle_replies (station_id, user_id, text) values (p_station, me, body);
end;
$$;

create function public.delete_reply(p_reply uuid) returns void
language sql security definer set search_path = '' as $$
  delete from public.circle_replies where id = p_reply and user_id = (select auth.uid());
$$;

create function public.agree_reply(p_reply uuid, p_on boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform private.check_reply(p_reply);
  if p_on then
    insert into public.reply_agrees (reply_id, user_id) values (p_reply, (select auth.uid())) on conflict do nothing;
  else
    delete from public.reply_agrees where reply_id = p_reply and user_id = (select auth.uid());
  end if;
end;
$$;

/** The reporter stops seeing the reply at once. Three different reporters hide it from everyone until someone looks at it. */
create function public.report_reply(p_reply uuid, p_reason text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform private.check_reply(p_reply);
  insert into public.reply_reports (reply_id, user_id, reason) values (p_reply, (select auth.uid()), p_reason) on conflict do nothing;
  if found then
    update public.circle_replies set hidden = true
    where id = p_reply and (select count(*) from public.reply_reports where reply_id = p_reply) = 3;
  end if;
end;
$$;

-- ---------------------------------------------------------------- blocking

create function public.block_reader(p_user uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not private.shares_circle(p_user) and not exists (select 1 from public.circle_replies r where r.user_id = p_user and private.reached_station(r.station_id)) then
    raise exception 'reader_not_found';
  end if;
  insert into public.blocks (user_id, blocked_id) values ((select auth.uid()), p_user) on conflict do nothing;
end;
$$;

create function public.unblock_reader(p_user uuid) returns void
language sql security definer set search_path = '' as $$
  delete from public.blocks where user_id = (select auth.uid()) and blocked_id = p_user;
$$;

create function public.my_blocks() returns table (user_id uuid, name text)
language sql stable security definer set search_path = '' as $$
  select b.blocked_id, p.name from public.blocks b join public.profiles p on p.id = b.blocked_id
  where b.user_id = (select auth.uid()) order by b.created_at desc;
$$;

-- ---------------------------------------------------------------- who may call what

revoke all on function private.fold(text), private.is_clean(text), private.reached_station(uuid), private.blocked(uuid), private.check_reply(uuid) from public;
revoke all on function public.circle_ranking(uuid), public.circle_stations_for(uuid), public.station_replies(uuid), public.post_reply(uuid, text),
  public.delete_reply(uuid), public.agree_reply(uuid, boolean), public.report_reply(uuid, text), public.block_reader(uuid),
  public.unblock_reader(uuid), public.my_blocks() from public, anon, authenticated;
grant execute on function public.circle_stations_for(uuid) to anon, authenticated;
grant execute on function public.circle_ranking(uuid), public.station_replies(uuid), public.post_reply(uuid, text), public.delete_reply(uuid),
  public.agree_reply(uuid, boolean), public.report_reply(uuid, text), public.block_reader(uuid), public.unblock_reader(uuid),
  public.my_blocks() to authenticated;
