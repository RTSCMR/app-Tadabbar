-- Ranking, discussion and moderation rules. Any failed check stops the script. Everything is rolled back.
\set ON_ERROR_STOP on
begin;
\ir helpers.sql

insert into auth.users (id) select ('00000000-0000-0000-0000-00000000000' || n)::uuid from generate_series(1, 6) n;
insert into public.circles (id, book_id, status, starts_on, ends_on, capacity) values
  ('c0000000-0000-0000-0000-000000000001', 'atomic', 'published', current_date - 2, current_date + 20, 9);
insert into public.circle_stations (id, circle_id, page, title, question) values
  ('50000000-0000-0000-0000-000000000001', 'c0000000-0000-0000-0000-000000000001', 100, 'الأولى', 'سؤال');
insert into public.shelf (user_id, book_id, title, book_pages, status, page, pages, started_on, updated_ms)
  select ('00000000-0000-0000-0000-00000000000' || n)::uuid, 'atomic', 'العادات الذرية', b.pages * k, 'reading', p * k, b.pages * k, current_date, 1
  from public.books b, (values (1, 120, 2), (2, 110, 1), (3, 40, 1), (4, 105, 1), (5, 105, 1)) v (n, p, k) where b.id = 'atomic';
insert into public.circle_members (circle_id, user_id, shelf_book_id, page)
  select 'c0000000-0000-0000-0000-000000000001', ('00000000-0000-0000-0000-00000000000' || n)::uuid, 'atomic', p
  from (values (1, 120), (2, 110), (3, 40), (4, 105), (5, 105)) v (n, p);
update public.profiles set name = 'قارئ ' || right(id::text, 1);
insert into public.sessions (user_id, id, book_id, day, minutes, from_page, to_page, counted_pages, timed, boosted, created_ms) values
  -- 40 pages of a double-size edition: 20 points
  ('00000000-0000-0000-0000-000000000001', 'a', 'atomic', current_date, 60, 200, 240, 40, true, false, 1),
  ('00000000-0000-0000-0000-000000000001', 'old', 'atomic', current_date - 9, 60, 0, 50, 50, true, false, 1),
  -- claims 100 pages in 5 minutes: 15 count
  ('00000000-0000-0000-0000-000000000002', 'a', 'atomic', current_date, 5, 10, 110, 100, false, false, 1),
  -- 10 boosted pages: 15 points
  ('00000000-0000-0000-0000-000000000003', 'a', 'atomic', current_date, 30, 30, 40, 10, true, true, 1);

-- Closed to outsiders
select pg_temp.act_as(null);
select pg_temp.fails($$select * from circle_ranking('c0000000-0000-0000-0000-000000000001')$$, 'permission denied', 'visitor cannot see the ranking');
select pg_temp.fails($$select * from station_replies('50000000-0000-0000-0000-000000000001')$$, 'permission denied', 'visitor cannot read a discussion');
select pg_temp.ok((select reached is null and replies is null from circle_stations_for('c0000000-0000-0000-0000-000000000001')), 'visitor gets no counts');
select pg_temp.act_as('00000000-0000-0000-0000-000000000006');
select pg_temp.ok((select count(*) = 0 from circle_ranking('c0000000-0000-0000-0000-000000000001')), 'outsider gets an empty ranking');
select pg_temp.fails($$select post_reply('50000000-0000-0000-0000-000000000001', 'هلا')$$, 'station_locked', 'outsider cannot reply');

-- Points
select pg_temp.act_as('00000000-0000-0000-0000-000000000003');
select pg_temp.ok((select points = 20 and rank = 1 from circle_ranking('c0000000-0000-0000-0000-000000000001') where name = 'قارئ 1'), 'pages scale to the edition, and only count during the circle');
select pg_temp.ok((select points = 15 from circle_ranking('c0000000-0000-0000-0000-000000000001') where name = 'قارئ 2'), 'implausible pages do not count');
select pg_temp.ok((select points = 15 and is_me from circle_ranking('c0000000-0000-0000-0000-000000000001') where name = 'قارئ 3'), 'boosted pages count one and a half');
select pg_temp.fails($$select post_reply('50000000-0000-0000-0000-000000000001', 'هلا')$$, 'station_locked', 'no reply before reaching the page');
select pg_temp.ok((select count(*) = 0 from station_replies('50000000-0000-0000-0000-000000000001')), 'no reading before reaching the page');

-- Replies
select pg_temp.act_as('00000000-0000-0000-0000-000000000002');
select post_reply('50000000-0000-0000-0000-000000000001', '  رأيي إن البيئة أقوى  ');
select post_reply('50000000-0000-0000-0000-000000000001', 'وفكرة ثانية');
select pg_temp.ok((select points = 20 and replies = 1 from circle_ranking('c0000000-0000-0000-0000-000000000001') where is_me), 'only the first reply at a station earns points');
select pg_temp.fails($$select post_reply('50000000-0000-0000-0000-000000000001', '   ')$$, 'check constraint', 'empty reply refused');
select pg_temp.fails($$select post_reply('50000000-0000-0000-0000-000000000001', 'شوف www.x.com')$$, 'reply_refused', 'links refused');
select pg_temp.fails($$select post_reply('50000000-0000-0000-0000-000000000001', 'يا قَحْبة')$$, 'reply_refused', 'insults refused, whatever the spelling');
select pg_temp.ok((select not private_ok from (select has_table_privilege('authenticated', 'public.circle_replies', 'select') as private_ok) x), 'replies are not readable from the table');
select pg_temp.fails($$select agree_reply((select id from station_replies('50000000-0000-0000-0000-000000000001') limit 1), true)$$, 'reply_not_found', 'cannot agree with yourself');

select pg_temp.act_as('00000000-0000-0000-0000-000000000001');
select pg_temp.ok((select array_agg(text) = array['رأيي إن البيئة أقوى', 'وفكرة ثانية'] from station_replies('50000000-0000-0000-0000-000000000001')), 'readers who arrived see the replies');
select post_reply('50000000-0000-0000-0000-000000000001', 'أتفق معك في هذا الكتاب، والكلب صديق');
select agree_reply(id, true), agree_reply(id, true) from station_replies('50000000-0000-0000-0000-000000000001') where text = 'وفكرة ثانية';
select pg_temp.ok((select agrees = 1 and agreed from station_replies('50000000-0000-0000-0000-000000000001') where text = 'وفكرة ثانية'), 'agreeing twice counts once');
select delete_reply(id) from station_replies('50000000-0000-0000-0000-000000000001');
select pg_temp.ok((select count(*) = 2 from station_replies('50000000-0000-0000-0000-000000000001')), 'you delete your own replies only');

-- Reports
select report_reply(id, 'spam') from station_replies('50000000-0000-0000-0000-000000000001') where text = 'وفكرة ثانية';
select pg_temp.ok((select count(*) = 1 from station_replies('50000000-0000-0000-0000-000000000001')), 'a reported reply disappears for the reporter');
select pg_temp.act_as('00000000-0000-0000-0000-000000000004');
select pg_temp.ok((select count(*) = 2 from station_replies('50000000-0000-0000-0000-000000000001')), 'and stays for others');
select report_reply(id, 'hurtful') from station_replies('50000000-0000-0000-0000-000000000001') where text = 'وفكرة ثانية';
select pg_temp.act_as('00000000-0000-0000-0000-000000000005');
select report_reply(id, 'spoiler') from station_replies('50000000-0000-0000-0000-000000000001') where text = 'وفكرة ثانية';
select pg_temp.act_as('00000000-0000-0000-0000-000000000002');
select pg_temp.ok((select count(*) = 1 from station_replies('50000000-0000-0000-0000-000000000001')), 'three reports hide it from everyone');

-- Blocks work both ways
select block_reader('00000000-0000-0000-0000-000000000001');
select pg_temp.ok((select name = '' from circle_ranking('c0000000-0000-0000-0000-000000000001') where user_id = '00000000-0000-0000-0000-000000000001'), 'a blocked reader has no name in the ranking');
select pg_temp.ok((select name = 'قارئ 1' from my_blocks()), 'your blocks are listed');
select pg_temp.act_as('00000000-0000-0000-0000-000000000001');
select pg_temp.ok((select count(*) = 0 from station_replies('50000000-0000-0000-0000-000000000001')), 'the blocked reader stops seeing the blocker');
select unblock_reader('00000000-0000-0000-0000-000000000002');
select pg_temp.ok((select count(*) = 0 from station_replies('50000000-0000-0000-0000-000000000001')), 'and cannot lift the block');
select pg_temp.act_as('00000000-0000-0000-0000-000000000002');
select unblock_reader('00000000-0000-0000-0000-000000000001');
select pg_temp.ok((select count(*) = 0 from my_blocks()), 'the blocker can');

-- Limit
select post_reply('50000000-0000-0000-0000-000000000001', 'رد ' || n) from generate_series(1, 8) n;
select pg_temp.fails($$select post_reply('50000000-0000-0000-0000-000000000001', 'زيادة')$$, 'too_many_replies', 'ten replies an hour at most');
select delete_my_account();
reset role;
select pg_temp.ok((select count(*) = 0 from public.circle_replies), 'deleting an account removes its replies');

rollback;
