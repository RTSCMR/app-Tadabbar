-- Access rules for circles. Any failed check stops the script. Everything is rolled back.
\set ON_ERROR_STOP on
begin;

create function pg_temp.act_as(p_user uuid) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claim.sub', coalesce(p_user::text, ''), true);
  perform set_config('role', case when p_user is null then 'anon' else 'authenticated' end, true);
end $$;
create function pg_temp.ok(p boolean, what text) returns void language plpgsql as $$
begin if p is not true then raise exception 'FAILED: %', what; end if; raise notice 'ok: %', what; end $$;
create function pg_temp.fails(q text, want text, what text) returns void language plpgsql as $$
declare got text;
begin
  begin execute q; exception when others then got := sqlerrm; end;
  perform pg_temp.ok(got like '%' || want || '%', what || ' (' || coalesce(got, 'no error') || ')');
end $$;

insert into auth.users (id) select ('00000000-0000-0000-0000-00000000000' || n)::uuid from generate_series(1, 6) n;
insert into public.circles (id, book_id, status, starts_on, ends_on, capacity) values
  ('c0000000-0000-0000-0000-000000000001', 'atomic', 'published', current_date - 2, current_date + 20, 5),
  ('c0000000-0000-0000-0000-000000000002', 'prince', 'draft', current_date, current_date + 20, 5),
  ('c0000000-0000-0000-0000-000000000003', 'shams', 'published', current_date - 30, current_date - 5, 5);
insert into public.circle_stations (circle_id, page, title, question) values
  ('c0000000-0000-0000-0000-000000000001', 100, 'المحطة الأولى', 'سؤال يحرق');

select pg_temp.ok((select count(*) = 6 from public.profiles where id::text like '00000000-%'), 'signing up creates a profile');

-- Visitor without an account
select pg_temp.act_as(null);
select pg_temp.ok((select array_agg(book_id) = '{atomic}' from list_circles()), 'visitor sees only published, running circles');
select pg_temp.ok((select question is null and not unlocked and title is not null from circle_stations_for('c0000000-0000-0000-0000-000000000001')), 'visitor gets the station without its question');
select pg_temp.fails($$select * from circle_stations$$, 'permission denied', 'visitor cannot read questions from the table');
select pg_temp.fails($$select * from circle_members$$, 'permission denied', 'visitor cannot see who joined');
select pg_temp.fails($$select join_circle('c0000000-0000-0000-0000-000000000001')$$, 'permission denied', 'visitor cannot join');
select pg_temp.ok((select count(*) = 0 from circles where status <> 'published'), 'drafts are hidden in the table too');
select pg_temp.fails($$insert into books (id, title, pages) values ('x', 'x', 1)$$, 'permission denied', 'visitor cannot add books');

-- Reader 1
select pg_temp.act_as('00000000-0000-0000-0000-000000000001');
select pg_temp.ok((select count(*) = 1 from profiles), 'reader sees only their own profile before joining');
select join_circle('c0000000-0000-0000-0000-000000000001');
select join_circle('c0000000-0000-0000-0000-000000000001');
select pg_temp.ok((select readers = 1 and joined from list_circles()), 'joining twice counts once');
select pg_temp.fails($$update circle_members set page = 300$$, 'permission denied', 'reader cannot fake their page');
select pg_temp.fails($$insert into circle_members (circle_id, user_id) values ('c0000000-0000-0000-0000-000000000002', auth.uid())$$, 'permission denied', 'reader cannot skip join_circle');
select pg_temp.fails($$select join_circle('c0000000-0000-0000-0000-000000000002')$$, 'circle_closed', 'cannot join a draft');
select pg_temp.fails($$select join_circle('c0000000-0000-0000-0000-000000000003')$$, 'circle_closed', 'cannot join an ended circle');
select pg_temp.ok((select question is null from circle_stations_for('c0000000-0000-0000-0000-000000000001')), 'question locked at page 0');

-- The server records progress
reset role;
update public.circle_members set page = 100 where user_id = '00000000-0000-0000-0000-000000000001';
select pg_temp.act_as('00000000-0000-0000-0000-000000000001');
select pg_temp.ok((select question is not null and unlocked from circle_stations_for('c0000000-0000-0000-0000-000000000001')), 'question opens at its page');

-- Reader 2
select pg_temp.act_as('00000000-0000-0000-0000-000000000002');
select pg_temp.ok((select count(*) = 0 from circle_members), 'outsider cannot see members');
select join_circle('c0000000-0000-0000-0000-000000000001');
select pg_temp.ok((select count(*) = 2 from circle_members) and (select count(*) = 2 from profiles), 'members see each other');
select pg_temp.ok((select question is null from circle_stations_for('c0000000-0000-0000-0000-000000000001')), 'one reader''s progress does not unlock another');
update profiles set name = 'hacked' where id = '00000000-0000-0000-0000-000000000001';
select pg_temp.ok((select name = '' from profiles where id = '00000000-0000-0000-0000-000000000001'), 'cannot rename someone else');

-- Fill the circle
select pg_temp.act_as('00000000-0000-0000-0000-000000000003'); select join_circle('c0000000-0000-0000-0000-000000000001');
select pg_temp.act_as('00000000-0000-0000-0000-000000000004'); select join_circle('c0000000-0000-0000-0000-000000000001');
select pg_temp.ok((select typical_page is null from list_circles()), 'typical page hidden under 5 readers');
select pg_temp.act_as('00000000-0000-0000-0000-000000000005'); select join_circle('c0000000-0000-0000-0000-000000000001');
select pg_temp.ok((select typical_page = 0 from list_circles()), 'typical page is the middle reader at 5');
select pg_temp.act_as('00000000-0000-0000-0000-000000000006');
select pg_temp.fails($$select join_circle('c0000000-0000-0000-0000-000000000001')$$, 'circle_full', 'full circle refuses a sixth reader');
select pg_temp.act_as('00000000-0000-0000-0000-000000000005'); select leave_circle('c0000000-0000-0000-0000-000000000001');
select pg_temp.act_as('00000000-0000-0000-0000-000000000006'); select join_circle('c0000000-0000-0000-0000-000000000001');
select pg_temp.ok((select readers = 5 from list_circles()), 'leaving frees a place');

-- Deleting an account
reset role;
delete from auth.users where id = '00000000-0000-0000-0000-000000000001';
select pg_temp.ok((select count(*) = 0 from public.circle_members where user_id = '00000000-0000-0000-0000-000000000001'), 'deleting an account removes its memberships');

rollback;
