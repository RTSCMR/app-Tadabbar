-- Readers' notes: shared by choice after a session, covered until you reach their page. Everything is rolled back.
\set ON_ERROR_STOP on
begin;
\ir helpers.sql

insert into auth.users (id) select ('00000000-0000-0000-0000-00000000000' || n)::uuid from generate_series(1, 4) n;
update public.profiles set name = 'قارئ ' || right(id::text, 1);
insert into public.circles (id, book_id, status, starts_on, ends_on, capacity) values
  ('c0000000-0000-0000-0000-000000000001', 'atomic', 'published', current_date - 2, current_date + 20, 9),
  ('c0000000-0000-0000-0000-000000000002', 'atomic', 'published', current_date - 9, current_date - 2, 9);
insert into public.circle_members (circle_id, user_id, page)
  select 'c0000000-0000-0000-0000-000000000001', ('00000000-0000-0000-0000-00000000000' || n)::uuid, p from (values (1, 90), (2, 30), (3, 200)) v (n, p);
insert into public.circle_members (circle_id, user_id) values ('c0000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-000000000001');
insert into public.notes (user_id, id, book_id, page, text, created_ms)
  select ('00000000-0000-0000-0000-00000000000' || u)::uuid, i, 'atomic', 5, 'نص', 1 from generate_series(1, 4) u, unnest('{n1,n2,n3}'::text[]) i;
create temp table made (id uuid);
grant all on made to anon, authenticated;
create temp table size as select pages from public.books where id = 'atomic';
grant all on size to authenticated;

select pg_temp.act_as('00000000-0000-0000-0000-000000000001');
-- The reader's edition has twice the pages
insert into made select share_note('c0000000-0000-0000-0000-000000000001', 'n1', 160, (select pages * 2 from size), ' فكرة حلوة ');
select pg_temp.ok((select text = 'فكرة حلوة' and page = 80 and is_me and not covered and replies = 0 from circle_notes('c0000000-0000-0000-0000-000000000001')), 'a note is shared at its page in the circle''s edition');
select pg_temp.ok(share_note('c0000000-0000-0000-0000-000000000001', 'n1', 160, (select pages * 2 from size), 'فكرة حلوة') = (select id from made) and (select count(*) = 1 from circle_notes('c0000000-0000-0000-0000-000000000001')), 'sending it again does not post it twice');
select pg_temp.ok((select count(*) = 0 from circle_topics('c0000000-0000-0000-0000-000000000001')), 'notes do not crowd the discussions');
select pg_temp.ok((select replies = 0 from circle_ranking('c0000000-0000-0000-0000-000000000001') where is_me), 'notes earn no points');
select pg_temp.fails($$select share_note('c0000000-0000-0000-0000-000000000001', 'n2', 5, 320, 'شوف www.x.com')$$, 'reply_refused', 'links refused here too');
select pg_temp.fails($$select share_note('c0000000-0000-0000-0000-000000000001', 'n2', 0, 320, 'هلا')$$, 'bad_note', 'a note needs a page');
select pg_temp.fails($$select share_note('c0000000-0000-0000-0000-000000000002', 'n2', 5, 320, 'هلا')$$, 'circle_closed', 'a circle that ended is closed');

select pg_temp.fails($$select share_note('c0000000-0000-0000-0000-000000000001', 'n9', 5, 320, 'هلا')$$, 'note_gone', 'a note the account does not have is refused');

select pg_temp.act_as(null);
select pg_temp.fails($$select * from circle_notes('c0000000-0000-0000-0000-000000000001')$$, 'permission denied', 'visitor cannot read them');
select pg_temp.act_as('00000000-0000-0000-0000-000000000004');
select pg_temp.ok((select count(*) = 0 from circle_notes('c0000000-0000-0000-0000-000000000001')), 'an outsider sees none');
select pg_temp.fails($$select share_note('c0000000-0000-0000-0000-000000000001', 'n1', 5, 320, 'هلا')$$, 'not_a_member', 'nor shares one');

select pg_temp.act_as('00000000-0000-0000-0000-000000000002');
select pg_temp.ok((select covered from circle_notes('c0000000-0000-0000-0000-000000000001')), 'covered for a reader who has not reached its page');
select pg_temp.act_as('00000000-0000-0000-0000-000000000003');
select post_topic_reply((select id from made), 'صح');
select agree_reply((select id from made), true);
select pg_temp.ok((select not covered and replies = 1 and agrees = 1 and agreed from circle_notes('c0000000-0000-0000-0000-000000000001')), 'open for a reader ahead, who replies and agrees');
select report_reply((select id from made), 'spam');
select pg_temp.ok((select count(*) = 0 from circle_notes('c0000000-0000-0000-0000-000000000001')), 'a reported note goes for the reporter');

reset role;
insert into auth.users (id, email, email_confirmed_at) values ('00000000-0000-0000-0000-000000000020', 'owner@example.com', now());
insert into private.admins (email) values ('owner@example.com');
select pg_temp.act_as('00000000-0000-0000-0000-000000000020');
select pg_temp.ok((select r ->> 'station' = 'ملاحظة قارئ' and r ->> 'page' = '80' from jsonb_array_elements(admin_replies()) r), 'the panel shows its reports');

select pg_temp.act_as('00000000-0000-0000-0000-000000000002');
select block_reader('00000000-0000-0000-0000-000000000001');
select pg_temp.ok((select count(*) = 0 from circle_notes('c0000000-0000-0000-0000-000000000001')), 'a blocked reader''s notes are gone');
select pg_temp.act_as('00000000-0000-0000-0000-000000000001');
select delete_reply((select id from made));
select pg_temp.ok((select count(*) = 0 from circle_notes('c0000000-0000-0000-0000-000000000001')), 'its writer deletes it');

-- Deleting the note itself, as a sync does
select share_note('c0000000-0000-0000-0000-000000000001', n, 5, 320, n) from unnest('{n1,n3}'::text[]) n;
select pg_temp.act_as('00000000-0000-0000-0000-000000000003');
select share_note('c0000000-0000-0000-0000-000000000001', 'n1', 5, 320, 'هلا');
select pg_temp.act_as('00000000-0000-0000-0000-000000000001');
update public.notes set deleted = true, text = '' where id = 'n1';
select pg_temp.ok((select count(*) = 1 and bool_and(text = 'n3') from circle_notes('c0000000-0000-0000-0000-000000000001') where is_me), 'deleting a note deletes its shared copy only');
select pg_temp.ok((select count(*) = 1 from circle_notes('c0000000-0000-0000-0000-000000000001') where not is_me), 'and nobody else''s');
select pg_temp.fails($$select share_note('c0000000-0000-0000-0000-000000000001', 'n1', 5, 320, 'هلا')$$, 'note_gone', 'a deleted note is not shared again');

rollback;
