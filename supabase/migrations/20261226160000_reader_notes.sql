-- Readers' notes: what a reader wrote after a session and chose to share with their circle.
-- A note is an open discussion with a page, so replies, agreeing, reporting, blocking and the owner's panel cover it.
-- It is covered for readers who have not reached its page.

alter table public.circle_replies
  add column note_page integer check (note_page > 0),
  -- The note's id on the reader's phone. Sending it again, after an answer that got lost, does not post it twice.
  add column note_id text check (char_length(note_id) between 1 and 64),
  add constraint circle_replies_note check (num_nonnulls(note_page, note_id) = 0 or (num_nonnulls(note_page, note_id, circle_id) = 3 and topic_id is null));
comment on column public.circle_replies.note_page is 'Set for a note shared after a reading session: its page in the circle''s edition';
create unique index circle_replies_note_idx on public.circle_replies (circle_id, user_id, note_id) where note_id is not null;

create or replace view private.discussion_cards as
  select r.id, r.circle_id, r.topic_id, r.user_id, p.name, r.text, r.created_at,
    (select count(*) from public.reply_agrees a where a.reply_id = r.id)::integer as agrees,
    exists (select 1 from public.reply_agrees a where a.reply_id = r.id and a.user_id = m.user_id) as agreed,
    r.user_id = m.user_id as is_me,
    r.user_id <> m.user_id and coalesce(r.spoils_page > m.page, false) as covered,
    r.note_page
  from public.circle_replies r
  join public.profiles p on p.id = r.user_id
  join public.circles c on c.id = r.circle_id and c.status = 'published'
  join public.circle_members m on m.circle_id = c.id and m.user_id = (select auth.uid())
  where not r.hidden and not private.blocked(r.user_id)
    and not exists (select 1 from public.reply_reports x where x.reply_id = r.id and x.user_id = m.user_id);

/** The 50 discussions with the latest word in them, without the notes. Empty for people outside the circle. */
create or replace function public.circle_topics(p_circle uuid)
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
  where t.circle_id = p_circle and t.topic_id is null and t.note_page is null
  order by coalesce(u.last_at, t.created_at) desc limit 50;
$$;

/** The latest 100 notes shared in a circle. topic_replies() and post_topic_reply() work on them as on any discussion. */
create function public.circle_notes(p_circle uuid)
returns table (
  id uuid, user_id uuid, name text, text text, created_at timestamptz, agrees integer, agreed boolean, is_me boolean, covered boolean,
  page integer, replies integer
)
language sql stable security definer set search_path = '' as $$
  select t.id, t.user_id, t.name, t.text, t.created_at, t.agrees, t.agreed, t.is_me, t.covered, t.note_page,
    (select count(*)::integer from private.discussion_cards x where x.topic_id = t.id)
  from private.discussion_cards t
  where t.circle_id = p_circle and t.note_page is not null
  order by t.created_at desc limit 100;
$$;

/** Shares one note, which must have reached the account already, so that deleting it later reaches this copy too. p_page is in the reader's own edition, which has p_pages pages. */
create function public.share_note(p_circle uuid, p_note text, p_page integer, p_pages integer, p_text text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := (select auth.uid());
  v_pages integer := (select b.pages from public.circles c join public.books b on b.id = c.book_id where c.id = p_circle and c.status = 'published');
  v_page integer;
  v_id uuid;
begin
  if v_pages is null or not private.is_member(p_circle) then
    raise exception 'not_a_member';
  end if;
  if p_note is null or p_page is null or p_pages is null or p_page < 1 or p_pages < 1 then
    raise exception 'bad_note';
  end if;
  -- Held until the end, so a delete from another phone waits and then finds the copy.
  perform 1 from public.notes n where n.user_id = me and n.id = p_note and not n.deleted for share;
  if not found then
    raise exception 'note_gone';
  end if;
  select r.id into v_id from public.circle_replies r where r.circle_id = p_circle and r.user_id = me and r.note_id = p_note;
  if v_id is not null then
    return v_id;
  end if;
  v_page := greatest(1, least(v_pages, round(p_page::numeric * v_pages / p_pages)));
  v_id := private.add_reply(p_circle, null, null, p_text, false);
  update public.circle_replies set note_id = p_note, note_page = v_page, spoils_page = v_page where id = v_id;
  return v_id;
end;
$$;

/** Deleting a note, from any phone, deletes its shared copy and the replies under it. */
create function private.delete_shared_note() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  delete from public.circle_replies where user_id = new.user_id and note_id = new.id;
  return null;
end;
$$;
revoke all on function private.delete_shared_note() from public;
create trigger notes_delete_shared after update of deleted on public.notes
  for each row when (new.deleted and not old.deleted) execute function private.delete_shared_note();

/** Replies waiting for a decision first, then the latest ones. An open discussion has no page, a note has its own. */
create or replace function public.admin_replies(p_reported boolean default true) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.require_admin();
  return (
    select coalesce(jsonb_agg(to_jsonb(x) order by x.created_at desc), '[]'::jsonb) from (
      select r.id, r.text, r.hidden, r.created_at, r.user_id, p.name, b.title as book,
        coalesce(s.title, case when r.note_page is null then 'نقاش مفتوح' else 'ملاحظة قارئ' end) as station, coalesce(s.page, r.note_page) as page,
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

revoke all on function public.circle_notes(uuid), public.share_note(uuid, text, integer, integer, text) from public, anon, authenticated;
grant execute on function public.circle_notes(uuid), public.share_note(uuid, text, integer, integer, text) to authenticated;
