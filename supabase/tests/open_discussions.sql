-- Open discussions: members talk at any page, and everyone else is kept out. Everything is rolled back.
\set ON_ERROR_STOP on
begin;
\ir helpers.sql

insert into auth.users (id) select ('00000000-0000-0000-0000-00000000000' || n)::uuid from generate_series(1, 6) n;
update public.profiles set name = 'قارئ ' || right(id::text, 1);
insert into public.circles (id, book_id, status, starts_on, ends_on, capacity) values
  ('c0000000-0000-0000-0000-000000000001', 'atomic', 'published', current_date + 2, current_date + 20, 9),
  ('c0000000-0000-0000-0000-000000000002', 'atomic', 'published', current_date - 9, current_date - 2, 9);
insert into public.circle_stations (id, circle_id, page, title, question) values
  ('50000000-0000-0000-0000-000000000001', 'c0000000-0000-0000-0000-000000000001', 100, 'الأولى', 'سؤال');
insert into public.circle_members (circle_id, user_id, page)
  select 'c0000000-0000-0000-0000-000000000001', ('00000000-0000-0000-0000-00000000000' || n)::uuid, p
  from (values (1, 0), (2, 120), (3, 40), (4, 130), (5, 0)) v (n, p);
insert into public.circle_members (circle_id, user_id) values ('c0000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-000000000001');
create temp table made (n integer, id uuid);
grant all on made to anon, authenticated;

-- A member who has not read a page, in a circle that has not started
select pg_temp.act_as('00000000-0000-0000-0000-000000000001');
insert into made select 1, post_topic('c0000000-0000-0000-0000-000000000001', '  مين متحمس للكتاب؟ ');
select pg_temp.ok((select text = 'مين متحمس للكتاب؟' and is_me and replies = 0 and not covered from circle_topics('c0000000-0000-0000-0000-000000000001')), 'a member starts a discussion before reading a page');
select pg_temp.fails($$select post_topic('c0000000-0000-0000-0000-000000000001', 'شوف www.x.com')$$, 'reply_refused', 'links refused here too');
select pg_temp.fails($$select post_topic('c0000000-0000-0000-0000-000000000002', 'هلا')$$, 'circle_closed', 'a circle that ended is closed');
select pg_temp.ok((select points = 0 and replies = 0 from circle_ranking('c0000000-0000-0000-0000-000000000001') where is_me), 'open discussions earn no points');

-- Outsiders
select pg_temp.act_as(null);
select pg_temp.fails($$select * from circle_topics('c0000000-0000-0000-0000-000000000001')$$, 'permission denied', 'visitor cannot read them');
select pg_temp.act_as('00000000-0000-0000-0000-000000000006');
select pg_temp.ok((select count(*) = 0 from circle_topics('c0000000-0000-0000-0000-000000000001')) and (select count(*) = 0 from topic_replies((select id from made))), 'an outsider sees none');
select pg_temp.fails($$select post_topic('c0000000-0000-0000-0000-000000000001', 'هلا')$$, 'not_a_member', 'an outsider cannot start one');
select pg_temp.fails($$select post_topic_reply((select id from made), 'هلا')$$, 'topic_gone', 'nor reply');
select pg_temp.fails($$select agree_reply((select id from made), true)$$, 'reply_not_found', 'nor agree');
select pg_temp.fails($$select report_reply((select id from made), 'spam')$$, 'reply_not_found', 'nor report');

-- Replies, and what gives the book away
select pg_temp.act_as('00000000-0000-0000-0000-000000000002');
select post_topic_reply((select id from made), 'أنا');
select post_topic_reply((select id from made), 'النهاية غريبة', true);
select agree_reply((select id from made), true);
insert into made select 2, post_topic('c0000000-0000-0000-0000-000000000001', 'نقاش ثاني');
select pg_temp.fails($$select post_topic_reply((select id from topic_replies((select id from made where n = 1)) where text = 'أنا'), 'هلا')$$, 'topic_gone', 'replies go under the discussion, not under each other');
select pg_temp.ok((select array_agg(text) = '{مين متحمس للكتاب؟,أنا,النهاية غريبة}' from topic_replies((select id from made where n = 1))), 'the discussion comes first, then its replies');
select pg_temp.ok((select not covered from topic_replies((select id from made where n = 1)) where text = 'النهاية غريبة'), 'your own words are not covered');
select pg_temp.act_as('00000000-0000-0000-0000-000000000003');
select pg_temp.ok((select array_agg(covered) = '{f,f,t}' from topic_replies((select id from made where n = 1))), 'a spoiler is covered for a reader behind its writer');
select pg_temp.ok((select replies = 2 and agrees = 1 and not agreed from circle_topics('c0000000-0000-0000-0000-000000000001') where id = (select id from made where n = 1)), 'the list counts replies');
select pg_temp.act_as('00000000-0000-0000-0000-000000000004');
select pg_temp.ok((select not bool_or(covered) from topic_replies((select id from made where n = 1))), 'and open for a reader ahead');
select pg_temp.ok((select count(*) = 0 from station_replies('50000000-0000-0000-0000-000000000001')) and (select replies = 0 from circle_stations_for('c0000000-0000-0000-0000-000000000001')), 'stations do not mix with them');

-- Reports and blocks
select report_reply((select id from made where n = 1), 'spam');
select pg_temp.ok((select count(*) = 0 from topic_replies((select id from made where n = 1))) and (select count(*) = 1 from circle_topics('c0000000-0000-0000-0000-000000000001')), 'a reported discussion goes for the reporter, replies and all');
select pg_temp.fails($$select post_topic_reply((select id from made where n = 1), 'هلا')$$, 'topic_gone', 'who cannot reply to it any more');
select pg_temp.act_as('00000000-0000-0000-0000-000000000003');
select report_reply((select id from made where n = 1), 'hurtful');
select pg_temp.act_as('00000000-0000-0000-0000-000000000005');
select report_reply((select id from made where n = 1), 'hurtful');
select pg_temp.act_as('00000000-0000-0000-0000-000000000001');
select pg_temp.ok((select array_agg(id) = array(select id from made where n = 2) from circle_topics('c0000000-0000-0000-0000-000000000001')), 'three reports hide it from everyone');
reset role;
delete from public.circle_members where user_id = '00000000-0000-0000-0000-000000000002';
select pg_temp.act_as('00000000-0000-0000-0000-000000000001');
select block_reader('00000000-0000-0000-0000-000000000002');
select pg_temp.ok((select count(*) = 0 from circle_topics('c0000000-0000-0000-0000-000000000001')), 'a writer who left the circle can still be blocked');

-- The owner's panel
reset role;
insert into auth.users (id, email, email_confirmed_at) values ('00000000-0000-0000-0000-000000000020', 'owner@example.com', now());
insert into private.admins (email) values ('owner@example.com');
select pg_temp.act_as('00000000-0000-0000-0000-000000000020');
select pg_temp.ok((select r ->> 'station' = 'نقاش مفتوح' and r ->> 'hidden' = 'true' and r #>> '{reports,hurtful}' = '2' from jsonb_array_elements(admin_replies()) r), 'the panel shows its reports');
reset role;
delete from public.circle_members where circle_id = 'c0000000-0000-0000-0000-000000000001';
select pg_temp.act_as('00000000-0000-0000-0000-000000000020');
select pg_temp.fails($$select admin_delete_circle('c0000000-0000-0000-0000-000000000001')$$, 'circle_has_members', 'a circle people talked in is not deleted');

-- Limit, and deleting
reset role;
insert into public.circle_members (circle_id, user_id) values ('c0000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000003'), ('c0000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000004');
select pg_temp.act_as('00000000-0000-0000-0000-000000000003');
insert into made select 3, post_topic('c0000000-0000-0000-0000-000000000001', 'نقاش ثالث');
select post_topic_reply((select id from made where n = 3), 'رد ' || n) from generate_series(1, 29) n;
select pg_temp.fails($$select post_topic_reply((select id from made where n = 3), 'زيادة')$$, 'too_many_replies', 'thirty an hour at most');
select pg_temp.act_as('00000000-0000-0000-0000-000000000004');
select delete_reply((select id from made where n = 3));
select pg_temp.ok((select count(*) = 30 from topic_replies((select id from made where n = 3))), 'nobody deletes another reader''s discussion');
select pg_temp.act_as('00000000-0000-0000-0000-000000000003');
select delete_reply((select id from made where n = 3));
reset role;
select pg_temp.ok((select count(*) = 0 from public.circle_replies where (select id from made where n = 3) in (id, topic_id)), 'its writer does, and its replies go with it');

rollback;
