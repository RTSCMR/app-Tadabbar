-- The owner's panel: who gets in, and what each action does. Any failed check stops the script. Everything is rolled back.
\set ON_ERROR_STOP on
begin;
\ir helpers.sql

insert into auth.users (id, email, email_confirmed_at) values
  ('00000000-0000-0000-0000-000000000001', 'Owner@example.com', now()),
  ('00000000-0000-0000-0000-000000000002', 'reader@example.com', now()),
  ('00000000-0000-0000-0000-000000000003', 'second@example.com', null),
  ('00000000-0000-0000-0000-000000000004', 'x4@example.com', now());
insert into private.admins (email) values ('owner@example.com'), ('second@example.com');
insert into auth.sessions (user_id) values ('00000000-0000-0000-0000-000000000002');
insert into public.notes (user_id, id, book_id, page, text, created_ms) values ('00000000-0000-0000-0000-000000000002', 'n', 'atomic', 1, 'فائدة سرية', 1);
insert into public.shelf (user_id, book_id, title, book_pages, status, page, pages, started_on, updated_ms) values
  ('00000000-0000-0000-0000-000000000002', 'mine', 'كتاب خاص', 100, 'reading', 5, 100, current_date, 1),
  ('00000000-0000-0000-0000-000000000002', 'atomic', 'العادات الذرية', 320, 'reading', 200, 320, current_date, 1);

-- Who gets in: every admin function refuses, so a new one without the guard fails here
create function pg_temp.open_doors() returns text[] language plpgsql as $$
declare f record; leaks text[] := '{}';
begin
  for f in select p.oid::regprocedure::text as sig, p.proname, p.pronargs, p.proargtypes from pg_proc p
    where p.pronamespace = 'public'::regnamespace and p.proname like 'admin\_%' and p.proname <> 'admin_check'
  loop
    begin
      execute format('select public.%I(%s)', f.proname, (select string_agg('null::' || t::regtype, ',') from unnest(f.proargtypes) t));
      leaks := leaks || f.sig;
    exception when others then
      if sqlerrm <> 'not_admin' and sqlerrm not like 'permission denied for function%' then leaks := leaks || (f.sig || ' ' || sqlerrm); end if;
    end;
  end loop;
  return leaks;
end $$;
select pg_temp.act_as(null);
select pg_temp.ok(pg_temp.open_doors() = '{}', 'visitor is refused everywhere');
select pg_temp.act_as('00000000-0000-0000-0000-000000000002');
select pg_temp.ok(not admin_check() and pg_temp.open_doors() = '{}', 'reader is refused everywhere');
select pg_temp.fails($$select * from public.announcements$$, 'permission denied', 'reader cannot read the announcements table');
select pg_temp.fails($$select * from private.admins$$, 'permission denied', 'reader cannot see who the admins are');
select pg_temp.act_as('00000000-0000-0000-0000-000000000003');
select pg_temp.ok(not admin_check() and pg_temp.open_doors() = '{}', 'an unconfirmed email is refused');
select pg_temp.act_as('00000000-0000-0000-0000-000000000001');
select pg_temp.ok(admin_check() and cardinality(pg_temp.open_doors()) > 5, 'the owner gets in');

-- Books and circles
select set_config('t.book', admin_save_book('{"title":" كتاب جديد ","author":"كاتب","pages":200,"cover":"#112233","ink":"#FFFFFF","isbn":""}'), true);
select pg_temp.ok((select title = 'كتاب جديد' and isbn is null from books where id = current_setting('t.book')), 'a book is added');
select set_config('t.circle', admin_save_circle(jsonb_build_object('book_id', 'atomic', 'status', 'published', 'starts_on', current_date, 'ends_on', current_date + 9, 'capacity', 10, 'featured', true,
  'stations', '[{"page":50,"title":"أ","question":"س١"},{"page":100,"title":"ب","question":"س٢"}]'::jsonb))::text, true);
select pg_temp.ok((select jsonb_array_length(c -> 'stations') = 2 from jsonb_array_elements(admin_circles()) c where c ->> 'id' = current_setting('t.circle')), 'a circle is added with its stations');
select pg_temp.ok(app_home() -> 'featured' ? current_setting('t.circle'), 'a featured circle reaches the app');
create function pg_temp.circle() returns jsonb language sql as $$ select c from jsonb_array_elements(public.admin_circles()) c where c ->> 'id' = current_setting('t.circle') $$;
select admin_save_circle(jsonb_set(jsonb_set(pg_temp.circle(), '{stations,0,page}', '100'), '{stations,1,page}', '50'));
select pg_temp.ok(pg_temp.circle() #>> '{stations,0,title}' = 'ب', 'two stations can swap pages');
select pg_temp.fails($$select admin_save_circle(jsonb_set(pg_temp.circle(), '{stations,0,page}', '321'))$$, 'station_past_end', 'no station past the last page');
select pg_temp.fails($$select admin_save_book('{"id":"atomic","title":"x","pages":80,"cover":"#112233","ink":"#FFFFFF"}')$$, 'station_past_end', 'a book cannot shrink below its stations');

select pg_temp.act_as('00000000-0000-0000-0000-000000000002');
select join_circle(current_setting('t.circle')::uuid);
select post_reply(id, 'رد عادي') from circle_stations_for(current_setting('t.circle')::uuid) where page = 50;
select pg_temp.act_as('00000000-0000-0000-0000-000000000001');
select pg_temp.fails($$select admin_save_circle(jsonb_set(pg_temp.circle(), '{stations}', '[]'))$$, 'station_has_replies', 'a station with replies is not deleted');
select pg_temp.fails($$select admin_save_circle(jsonb_set(pg_temp.circle(), '{book_id}', '"prince"') #- '{stations,1}')$$, 'circle_has_members', 'the book cannot change under members');
select pg_temp.fails($$select admin_delete_circle(current_setting('t.circle')::uuid)$$, 'circle_has_members', 'a circle with members is not deleted');
select pg_temp.fails($$select admin_delete_book('atomic')$$, 'book_has_circles', 'a book with a circle is not deleted');
select admin_delete_book(current_setting('t.book'));
select pg_temp.ok((select count(*) = 0 from books where id = current_setting('t.book')), 'an unused book is deleted');

-- Readers
select pg_temp.ok((select (r ->> 'notes')::int = 1 and (r ->> 'books')::int = 2 and r #>> '{circles,0,page}' = '200' from jsonb_array_elements(admin_users('READER@') -> 'rows') r), 'a reader is found with their numbers');
select pg_temp.ok(admin_users()::text !~ 'سرية|كتاب خاص', 'note texts and book titles stay private');
select pg_temp.ok(admin_overview() -> 'top_books' = '[]' and jsonb_array_length(admin_overview() -> 'days') = 14, 'overview keeps one reader''s books out');

-- Reports
select pg_temp.act_as('00000000-0000-0000-0000-000000000004');
select join_circle(current_setting('t.circle')::uuid);
insert into shelf (user_id, book_id, title, book_pages, status, page, pages, started_on, updated_ms) values ('00000000-0000-0000-0000-000000000004', 'atomic', 'x', 320, 'reading', 90, 320, current_date, 1);
select report_reply(r.id, 'spam') from circle_stations_for(current_setting('t.circle')::uuid) s, station_replies(s.id) r;
select pg_temp.act_as('00000000-0000-0000-0000-000000000001');
select pg_temp.ok((select r #>> '{reports,spam}' = '1' from jsonb_array_elements(admin_replies()) r) and admin_overview() ->> 'open_reports' = '1', 'a report shows up');
select admin_review_reply((r ->> 'id')::uuid, 'keep') from jsonb_array_elements(admin_replies()) r;
select pg_temp.ok(admin_replies() = '[]' and jsonb_array_length(admin_replies(false)) = 1, 'a decision clears it from the list');

-- Banning
select pg_temp.fails($$select admin_ban_user('00000000-0000-0000-0000-000000000001', true)$$, 'is_admin', 'the owner cannot be banned');
select admin_ban_user('00000000-0000-0000-0000-000000000002', true);
select pg_temp.ok((select r ->> 'banned' = 'true' from jsonb_array_elements(admin_users('reader@') -> 'rows') r)
  and (select r ->> 'hidden' = 'true' from jsonb_array_elements(admin_replies(false)) r), 'banning marks the reader and hides their replies');
reset role;
select pg_temp.ok((select count(*) = 0 from auth.sessions), 'banning signs the reader out');
select pg_temp.act_as('00000000-0000-0000-0000-000000000001');
select admin_ban_user('00000000-0000-0000-0000-000000000002', false);
select pg_temp.ok((select r ->> 'banned' = 'false' from jsonb_array_elements(admin_users('reader@') -> 'rows') r), 'a ban can be lifted');

-- Announcements and words
select admin_save_announcement('{"title":"الأول","active":true}');
select admin_save_announcement(jsonb_build_object('title', 'الثاني', 'active', true, 'circle_id', current_setting('t.circle')));
select pg_temp.ok((select count(*) = 1 from jsonb_array_elements(admin_announcements()) a where a ->> 'active' = 'true'), 'one announcement is on at a time');
select admin_save_announcement(jsonb_build_object('title', 'قديم', 'active', false, 'ends_on', current_date - 3));
select admin_set_word('بَطّيخةٌ', true);
select pg_temp.ok(admin_words() ? 'بطيخه', 'a banned word is stored folded');
select pg_temp.fails($$select admin_set_word('كلمتين هنا', true)$$, 'one_word', 'phrases are refused');
select pg_temp.act_as(null);
select pg_temp.ok(app_home() #>> '{announcement,title}' = 'الثاني' and app_home() #>> '{announcement,circle_id}' = current_setting('t.circle'), 'visitors get the current announcement');
rollback;
