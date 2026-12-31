-- Access rules for a reader's own data. Any failed check stops the script. Everything is rolled back.
\set ON_ERROR_STOP on
begin;
\ir helpers.sql

insert into auth.users (id) select ('00000000-0000-0000-0000-00000000000' || n)::uuid from generate_series(1, 2) n;
insert into public.circles (id, book_id, status, starts_on, ends_on, capacity) values
  ('c0000000-0000-0000-0000-000000000001', 'atomic', 'published', current_date - 2, current_date + 20, 5);
insert into public.circle_stations (circle_id, page, title, question) values
  ('c0000000-0000-0000-0000-000000000001', 100, 'المحطة الأولى', 'سؤال يحرق');

-- Visitor
select pg_temp.act_as(null);
select pg_temp.fails($$select * from shelf$$, 'permission denied', 'visitor cannot read shelves');
select pg_temp.fails($$select * from notes$$, 'permission denied', 'visitor cannot read notes');
select pg_temp.fails($$select delete_my_account()$$, 'permission denied', 'visitor has no account to delete');

-- Reader 1 saves their data
select pg_temp.act_as('00000000-0000-0000-0000-000000000001');
insert into reader_settings values (auth.uid(), 'ريان', 5, 20, 12, current_date, 10);
insert into shelf (user_id, book_id, title, book_pages, status, page, pages, started_on, updated_ms)
  values (auth.uid(), 'mine', 'العادات الذرية', 160, 'reading', 10, 160, current_date, 10);
insert into sessions values (auth.uid(), 's1', 'mine', current_date, 20, 0, 10, 10, true, false, 10);
insert into notes (user_id, id, book_id, page, text, created_ms) values (auth.uid(), 'n1', 'mine', 5, 'فكرة', 10);
select pg_temp.ok((select name = 'ريان' from profiles), 'the name reaches the profile');
select pg_temp.fails($$insert into notes (user_id, id, book_id, page, text, created_ms) values ('00000000-0000-0000-0000-000000000002', 'x', 'mine', 1, 'x', 1)$$, 'row-level security', 'cannot write into another account');
select pg_temp.fails($$delete from sessions$$, 'permission denied', 'rows are not deleted one by one');

-- Newest copy wins
update shelf set page = 3, updated_ms = 5;
select pg_temp.ok((select page = 10 from shelf), 'an older phone does not undo progress');
update notes set deleted = true, text = '';
update notes set deleted = false, text = 'رجعت';
select pg_temp.ok((select deleted and text = '' from notes), 'a deleted note stays deleted');

-- The year plan. The rows above were saved without it, the way older versions of the app still do
select pg_temp.ok((select plan_year is null from shelf) and (select goal_year is null from reader_settings), 'a version without the plan still saves');
update shelf set plan_year = 2027, updated_ms = 11;
update reader_settings set goal_year = 2027, updated_ms = 11;
insert into shelf (user_id, book_id, title, book_pages, status, page, pages, started_on, updated_ms)
  values (auth.uid(), 'mine', 'العادات الذرية', 160, 'reading', 10, 160, current_date, 12)
  on conflict (user_id, book_id) do update set page = excluded.page, updated_ms = excluded.updated_ms;
select pg_temp.ok((select plan_year = 2027 from shelf) and (select goal_year = 2027 from reader_settings), 'and does not erase one made elsewhere');

-- Circles follow the shelf: page 50 of 160 is page 100 of the circle's 320
select join_circle('c0000000-0000-0000-0000-000000000001', 'mine');
reset role;
select pg_temp.ok((select page = 20 from public.circle_members), 'joining starts from your page, in the circle''s edition');
select pg_temp.act_as('00000000-0000-0000-0000-000000000001');
select pg_temp.ok((select question is null from circle_stations_for('c0000000-0000-0000-0000-000000000001')), 'station still locked');
update shelf set page = 50, updated_ms = 20;
select pg_temp.ok((select question is not null from circle_stations_for('c0000000-0000-0000-0000-000000000001')), 'reading on opens the station');

-- Reader 2, in the same circle, still sees none of it
select pg_temp.act_as('00000000-0000-0000-0000-000000000002');
select join_circle('c0000000-0000-0000-0000-000000000001');
select pg_temp.ok((select count(*) = 2 from profiles), 'circle mates see names');
select pg_temp.ok((select count(*) from shelf) + (select count(*) from sessions) + (select count(*) from notes) + (select count(*) from reader_settings) = 0, 'but not shelves, sessions, notes or settings');
update shelf set page = 1, updated_ms = 99;

-- Deleting an account
select pg_temp.act_as('00000000-0000-0000-0000-000000000001');
select pg_temp.ok((select page = 50 from shelf), 'nobody else can move your page');
select delete_my_account();
reset role;
select pg_temp.ok((select count(*) from public.shelf) + (select count(*) from public.sessions) + (select count(*) from public.notes) + (select count(*) from public.reader_settings) = 0
  and (select count(*) = 1 from public.circle_members) and (select count(*) = 1 from auth.users), 'deleting an account removes everything in it, and only it');

rollback;
