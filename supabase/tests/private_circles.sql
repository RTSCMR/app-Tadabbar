-- Private circles: only the code lets a reader in, and nobody else learns they exist. Everything is rolled back.
\set ON_ERROR_STOP on
begin;

\ir helpers.sql

insert into auth.users (id) select ('00000000-0000-0000-0000-0000000000' || lpad(n::text, 2, '0'))::uuid from generate_series(1, 12) n;
create temp table made (id uuid, code text);
grant all on made to anon, authenticated;
create function pg_temp.book(p jsonb default '{}') returns jsonb language sql as $$
  select '{"shelf_book":"u-1","title":"كتاب كتبته بيدي","author":"","pages":200,"cover":"#2B4A7A","ink":"#EEF2FA","isbn":null,"days":30}'::jsonb || p;
$$;

select pg_temp.act_as(null);
select pg_temp.fails($$select create_private_circle(pg_temp.book())$$, 'permission denied', 'visitor cannot start a circle');

-- Reader 1 starts one, already on page 100 of their own 400 page copy
select pg_temp.act_as('00000000-0000-0000-0000-000000000001');
update profiles set name = 'سالم' where id = auth.uid();
insert into shelf (user_id, book_id, title, book_pages, status, page, pages, started_on, updated_ms)
  values (auth.uid(), 'u-1', 'كتاب كتبته بيدي', 400, 'reading', 100, 400, current_date, 1);
insert into made (id) select create_private_circle(pg_temp.book());
update made set code = (select invite_code from app_circles());
select pg_temp.ok((select joined and readers = 1 and title = 'كتاب كتبته بيدي' and owner_name = 'سالم' from app_circles()), 'the reader who starts it is in it');
select pg_temp.ok((select code ~ '^[0-9A-HJKMNP-TV-Z]{8}$' from made), 'it has a code to send');
select pg_temp.ok((select array_agg(page order by page) = '{50,100,150,200}' from circle_stations_for((select id from made))), 'it has a station at each quarter');
select pg_temp.ok((select page = 50 from circle_ranking((select id from made))), 'their place is scaled to the circle''s pages');
select pg_temp.ok((select count(*) = 0 from list_circles()), 'app 1.1 does not list it');
select pg_temp.fails($$select create_private_circle(pg_temp.book('{"days":1000}'))$$, 'bad_days', 'a circle cannot run for years');
select pg_temp.fails($$select create_private_circle(pg_temp.book('{"pages":0}'))$$, 'books_pages_check', 'a book needs pages');

-- Someone without the link
select pg_temp.act_as('00000000-0000-0000-0000-000000000002');
select pg_temp.ok((select count(*) = 0 from app_circles()) and (select count(*) = 0 from circles), 'an outsider does not see it');
select pg_temp.ok((select count(*) = 0 from books where title = 'كتاب كتبته بيدي'), 'nor its book');
select pg_temp.ok((select count(*) = 0 from circle_stations_for((select id from made))), 'nor its stations');
select pg_temp.fails($$select join_circle((select id from made))$$, 'circle_closed', 'its id alone does not let anyone in');
select pg_temp.fails($$select join_private_circle('00000000')$$, 'circle_closed', 'a wrong code does not either');
select pg_temp.ok((select count(*) = 0 from circle_invite('00000000')) and (select count(*) = 0 from circle_invite(null)), 'a wrong code shows nothing');

-- A friend with the link
select pg_temp.act_as(null);
select pg_temp.ok((select owner_name = 'سالم' and readers = 1 and not joined from circle_invite((select code from made))), 'a friend without an account sees the invitation');
select pg_temp.fails($$select join_private_circle((select code from made))$$, 'permission denied', 'but needs one to join');
select pg_temp.act_as('00000000-0000-0000-0000-000000000002');
select join_private_circle((select code from made));
select join_private_circle((select code from made));
select pg_temp.ok((select joined and readers = 2 from app_circles()), 'the code brings the friend into the same circle');
select pg_temp.ok((select count(*) = 2 from circle_ranking((select id from made))), 'both show in one ranking');

-- Finishing the book, then the circle's last day
insert into shelf (user_id, book_id, title, book_pages, status, page, pages, started_on, updated_ms)
  values (auth.uid(), (select book_id from app_circles()), 'كتاب كتبته بيدي', 200, 'done', 200, 200, current_date, 1);
select pg_temp.ok((select joined from app_circles()) and (select bool_and(unlocked) from circle_stations_for((select id from made))), 'a reader who finished the book stays, with every station open');
update shelf set status = 'reading', page = 0, updated_ms = 2 where user_id = auth.uid();
select pg_temp.ok((select bool_and(unlocked) from circle_stations_for((select id from made))), 'reading it again does not lock them');
select post_reply((select s.id from circle_stations_for((select id from made)) s where s.page = 200), 'كتاب جميل');
select pg_temp.ok((select count(*) = 0 from my_ended_circles()), 'an open circle is not listed as ended');
reset role;
update circles set starts_on = current_date - 40, ends_on = current_date - 5 where id = (select id from made);
select pg_temp.act_as('00000000-0000-0000-0000-000000000002');
select pg_temp.ok((select count(*) = 0 from app_circles()) and (select id = (select id from made) and joined and readers = 2 from my_ended_circles()), 'an ended circle moves to the ended ones');
select pg_temp.ok((select count(*) = 2 from circle_ranking((select id from made))), 'its ranking stays');
select pg_temp.ok((select r.text = 'كتاب جميل' from circle_stations_for((select id from made)) s, station_replies(s.id) r where s.page = 200), 'its discussion can still be read');
select pg_temp.fails($$select post_reply((select s.id from circle_stations_for((select id from made)) s where s.page = 200), 'رد متأخر')$$, 'circle_closed', 'but not added to');
select pg_temp.act_as('00000000-0000-0000-0000-000000000003');
select pg_temp.ok((select count(*) = 0 from my_ended_circles()), 'an outsider does not see it after it ended');
select pg_temp.act_as(null);
select pg_temp.ok((select count(*) = 0 from my_ended_circles()), 'nor does a visitor');
reset role;
update circles set starts_on = current_date, ends_on = current_date + 30 where id = (select id from made);

-- Ten readers at most
reset role;
insert into circle_members (circle_id, user_id) select made.id, u.id from made, auth.users u where u.id::text between '00000000-0000-0000-0000-000000000003' and '00000000-0000-0000-0000-000000000010';
select pg_temp.act_as('00000000-0000-0000-0000-000000000011');
select pg_temp.fails($$select join_private_circle((select code from made))$$, 'circle_full', 'an eleventh reader does not fit');

-- Five open circles each
select count(create_private_circle(pg_temp.book())) from generate_series(1, 5);
select pg_temp.fails($$select create_private_circle(pg_temp.book())$$, 'too_many_circles', 'a sixth open circle is refused');
select create_private_circle(pg_temp.book('{"pages":2}')) from (select leave_circle((select id from app_circles() limit 1))) x;
select pg_temp.ok((select count(*) = 5 from app_circles()), 'leaving one makes room, even for a two page book');

-- The end of a circle
reset role;
delete from auth.users where id = '00000000-0000-0000-0000-000000000011';
select pg_temp.ok((select count(*) = 1 from circles where invite_code is not null) and (select count(*) = 1 from books where private), 'circles left empty go, with their books');
delete from auth.users where id = '00000000-0000-0000-0000-000000000001';
select pg_temp.ok((select c.owner_id is null and (select count(*) = 9 from circle_members m where m.circle_id = c.id) from circles c join made using (id)), 'it stays for the friends when its owner deletes their account');

-- The admin panel
insert into auth.users (id, email, email_confirmed_at) values ('00000000-0000-0000-0000-000000000020', 'owner@example.com', now());
insert into private.admins (email) values ('owner@example.com');
select pg_temp.act_as('00000000-0000-0000-0000-000000000020');
select pg_temp.ok(not exists (select 1 from jsonb_array_elements(admin_circles()) c where c ->> 'id' = (select id::text from made)), 'the panel does not list private circles');
select pg_temp.ok(admin_books()::text not like '%كتاب كتبته بيدي%' and admin_users()::text not like '%كتاب كتبته بيدي%', 'nor their books');

rollback;
