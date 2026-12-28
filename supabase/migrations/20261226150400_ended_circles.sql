-- Ended circles stay with their members, with the discussions still open to read.
-- app_circles() and list_circles() keep returning open circles only: older versions of the app would show an ended one as open.

/** Every published circle as the app shows it, open or ended. Not reachable through the API, like circle_cards. */
create view private.all_circle_cards as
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
  where c.status = 'published';
revoke all on private.all_circle_cards from public, anon, authenticated;

create or replace view private.circle_cards as
  select * from private.all_circle_cards c where c.ends_on >= private.today();

/** Circles the reader was in when they ended, latest first. Empty without an account. */
create function public.my_ended_circles()
returns table (
  id uuid, book_id text, title text, author text, pages integer, cover text, ink text, isbn text,
  starts_on date, ends_on date, capacity integer, readers integer, typical_page integer, joined boolean,
  invite_code text, owner_name text
)
language sql stable security definer set search_path = '' as $$
  select * from private.all_circle_cards c
  where c.ends_on < private.today()
    and c.id in (select m.circle_id from public.circle_members m where m.user_id = (select auth.uid()))
  order by c.ends_on desc, c.title;
$$;
revoke all on function public.my_ended_circles() from public, anon, authenticated;
grant execute on function public.my_ended_circles() to anon, authenticated;

/** A reader who finished the book keeps their place, so reading it again from page 0 does not lock the stations. */
create or replace function private.shelf_to_circles() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update public.circle_members m set page = private.circle_page(m.user_id, m.shelf_book_id, m.circle_id)
  where m.user_id = new.user_id and m.shelf_book_id = new.book_id
    and m.page < (select b.pages from public.circles c join public.books b on b.id = c.book_id where c.id = m.circle_id);
  return null;
end;
$$;
