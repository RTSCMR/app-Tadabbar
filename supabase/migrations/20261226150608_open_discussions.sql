-- Open discussions: any member of a circle starts one, at any time, whatever page they are on.
-- They live in circle_replies beside the station replies, so agreeing, reporting, blocking, banning and the owner's alerts cover them.
-- Versions of the app before this one never see them: station_replies() returns station replies only.

-- ---------------------------------------------------------------- tables

alter table public.circle_replies
  alter column station_id drop not null,
  -- Set for an open discussion and what is written under it. A station reply finds its circle through the station.
  add column circle_id uuid references public.circles (id) on delete cascade,
  add column topic_id uuid references public.circle_replies (id) on delete cascade,
  add column spoils_page integer check (spoils_page > 0),
  add constraint circle_replies_place check (num_nonnulls(station_id, circle_id) = 1 and (circle_id is not null or num_nonnulls(topic_id, spoils_page) = 0));
comment on column public.circle_replies.topic_id is 'The discussion this was written under. Empty for the one that opened it';
comment on column public.circle_replies.spoils_page is 'The writer said it gives the book away: the app covers it for readers before this page';
create index circle_replies_circle_idx on public.circle_replies (circle_id, created_at) where circle_id is not null;
create index circle_replies_topic_idx on public.circle_replies (topic_id, created_at) where topic_id is not null;

-- ---------------------------------------------------------------- helpers

/** What the signed-in reader sees of the open discussions in their circles. Not reachable through the API. */
create view private.discussion_cards as
  select r.id, r.circle_id, r.topic_id, r.user_id, p.name, r.text, r.created_at,
    (select count(*) from public.reply_agrees a where a.reply_id = r.id)::integer as agrees,
    exists (select 1 from public.reply_agrees a where a.reply_id = r.id and a.user_id = m.user_id) as agreed,
    r.user_id = m.user_id as is_me,
    r.user_id <> m.user_id and coalesce(r.spoils_page > m.page, false) as covered
  from public.circle_replies r
  join public.profiles p on p.id = r.user_id
  join public.circles c on c.id = r.circle_id and c.status = 'published'
  join public.circle_members m on m.circle_id = c.id and m.user_id = (select auth.uid())
  where not r.hidden and not private.blocked(r.user_id)
    and not exists (select 1 from public.reply_reports x where x.reply_id = r.id and x.user_id = m.user_id);
revoke all on private.discussion_cards from public, anon, authenticated;

/** The checks every reply goes through, wherever it is written. The callers check that the reader may write there. */
create function private.add_reply(p_circle uuid, p_station uuid, p_topic uuid, p_text text, p_spoils boolean) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := (select auth.uid());
  body text := btrim(p_text, E' \t\r\n');
  v_id uuid;
begin
  if exists (select 1 from public.circles where id = p_circle and ends_on < private.today()) then
    raise exception 'circle_closed';
  end if;
  if not private.is_clean(body) then
    raise exception 'reply_refused';
  end if;
  -- One at a time per reader, so the limit cannot be raced.
  perform 1 from public.profiles where id = me for update;
  -- An open discussion goes back and forth, so it has room for more.
  if (
    select count(*) >= case when p_station is null then 30 else 10 end from public.circle_replies
    where user_id = me and created_at > now() - interval '1 hour' and (station_id is null) = (p_station is null)
  ) then
    raise exception 'too_many_replies';
  end if;
  insert into public.circle_replies (station_id, circle_id, topic_id, user_id, text, spoils_page)
  values (p_station, case when p_station is null then p_circle end, p_topic, me, body,
    case when p_spoils then (select greatest(m.page, 1) from public.circle_members m where m.circle_id = p_circle and m.user_id = me) end)
  returning id into v_id;
  return v_id;
end;
$$;

/** Stops the call unless the reader may act on someone else's reply. */
create or replace function private.check_reply(p_reply uuid) returns void
language plpgsql stable security definer set search_path = '' as $$
begin
  if not exists (
    select 1 from public.circle_replies r
    where r.id = p_reply and r.user_id <> (select auth.uid()) and (private.reached_station(r.station_id) or private.is_member(r.circle_id))
  ) then
    raise exception 'reply_not_found';
  end if;
end;
$$;

-- ---------------------------------------------------------------- what the app calls

/** The 50 discussions with the latest word in them. Empty for people outside the circle. */
create function public.circle_topics(p_circle uuid)
returns table (
  id uuid, user_id uuid, name text, text text, created_at timestamptz, agrees integer, agreed boolean, is_me boolean, covered boolean,
  replies integer, last_at timestamptz
)
language sql stable security definer set search_path = '' as $$
  select t.id, t.user_id, t.name, t.text, t.created_at, t.agrees, t.agreed, t.is_me, t.covered, u.n, coalesce(u.last_at, t.created_at)
  from private.discussion_cards t
  cross join lateral (
    select count(*)::integer as n, max(x.created_at) as last_at from private.discussion_cards x where x.topic_id = t.id
  ) u
  where t.circle_id = p_circle and t.topic_id is null
  order by coalesce(u.last_at, t.created_at) desc limit 50;
$$;

/** What opened the discussion, then its latest 200 replies, oldest first. Empty once the discussion is gone. */
create function public.topic_replies(p_topic uuid)
returns table (id uuid, user_id uuid, name text, text text, created_at timestamptz, agrees integer, agreed boolean, is_me boolean, covered boolean)
language sql stable security definer set search_path = '' as $$
  select x.id, x.user_id, x.name, x.text, x.created_at, x.agrees, x.agreed, x.is_me, x.covered from (
    select * from private.discussion_cards c
    where (c.id = p_topic or c.topic_id = p_topic)
      and exists (select 1 from private.discussion_cards t where t.id = p_topic and t.topic_id is null)
    order by c.id = p_topic desc, c.created_at desc limit 201
  ) x
  order by x.id = p_topic desc, x.created_at;
$$;

/** Opens a discussion and returns its id. */
create function public.post_topic(p_circle uuid, p_text text, p_spoils boolean default false) returns uuid
language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.circles where id = p_circle and status = 'published') or not private.is_member(p_circle) then
    raise exception 'not_a_member';
  end if;
  return private.add_reply(p_circle, null, null, p_text, p_spoils);
end;
$$;

create function public.post_topic_reply(p_topic uuid, p_text text, p_spoils boolean default false) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_circle uuid := (select t.circle_id from private.discussion_cards t where t.id = p_topic and t.topic_id is null);
begin
  if v_circle is null then
    raise exception 'topic_gone';
  end if;
  perform private.add_reply(v_circle, null, p_topic, p_text, p_spoils);
end;
$$;

-- ---------------------------------------------------------------- the same as before, now that a reply may have no station

create or replace function public.post_reply(p_station uuid, p_text text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not private.reached_station(p_station) then
    raise exception 'station_locked';
  end if;
  perform private.add_reply((select circle_id from public.circle_stations where id = p_station), p_station, null, p_text, false);
end;
$$;

create or replace function public.block_reader(p_user uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not private.shares_circle(p_user) and not exists (
    select 1 from public.circle_replies r where r.user_id = p_user and (private.reached_station(r.station_id) or private.is_member(r.circle_id))
  ) then
    raise exception 'reader_not_found';
  end if;
  insert into public.blocks (user_id, blocked_id) values ((select auth.uid()), p_user) on conflict do nothing;
end;
$$;

/** Only for a circle nobody joined. One with members is cancelled instead, so their replies are kept. */
create or replace function public.admin_delete_circle(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform private.require_admin();
  perform 1 from public.circles where id = p_id for update;
  if exists (select 1 from public.circle_members where circle_id = p_id)
    or exists (select 1 from public.circle_replies r left join public.circle_stations s on s.id = r.station_id where p_id in (r.circle_id, s.circle_id)) then
    raise exception 'circle_has_members';
  end if;
  delete from public.circles where id = p_id;
end;
$$;

/** Replies waiting for a decision first, then the latest ones. An open discussion has no page. */
create or replace function public.admin_replies(p_reported boolean default true) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.require_admin();
  return (
    select coalesce(jsonb_agg(to_jsonb(x) order by x.created_at desc), '[]'::jsonb) from (
      select r.id, r.text, r.hidden, r.created_at, r.user_id, p.name, b.title as book, coalesce(s.title, 'نقاش مفتوح') as station, s.page,
        (select coalesce(jsonb_object_agg(g.reason, g.n), '{}'::jsonb) from (
          select y.reason, count(*) as n from public.reply_reports y where y.reply_id = r.id and y.reviewed_at is null group by y.reason
        ) g) as reports
      from public.circle_replies r
      join public.profiles p on p.id = r.user_id
      left join public.circle_stations s on s.id = r.station_id
      join public.circles c on c.id = coalesce(r.circle_id, s.circle_id)
      join public.books b on b.id = c.book_id
      where not p_reported or exists (select 1 from public.reply_reports y where y.reply_id = r.id and y.reviewed_at is null)
      order by r.created_at desc limit 100
    ) x
  );
end;
$$;

-- ---------------------------------------------------------------- who may call what

revoke all on function private.add_reply(uuid, uuid, uuid, text, boolean) from public;
revoke all on function public.circle_topics(uuid), public.topic_replies(uuid), public.post_topic(uuid, text, boolean),
  public.post_topic_reply(uuid, text, boolean) from public, anon, authenticated;
grant execute on function public.circle_topics(uuid), public.topic_replies(uuid), public.post_topic(uuid, text, boolean),
  public.post_topic_reply(uuid, text, boolean) to authenticated;
