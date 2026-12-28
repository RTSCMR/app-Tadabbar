-- The email about new reports. Any failed check stops the script. Everything is rolled back.
\set ON_ERROR_STOP on
begin;
\ir helpers.sql

insert into auth.users (id) select ('00000000-0000-0000-0000-00000000000' || n)::uuid from generate_series(1, 3) n;
insert into private.admins (email) values ('owner@example.com');
insert into public.circles (id, book_id, status, starts_on, ends_on) values ('c0000000-0000-0000-0000-000000000001', 'atomic', 'published', current_date, current_date + 9);
insert into public.circle_stations (id, circle_id, page, title, question) values ('50000000-0000-0000-0000-000000000001', 'c0000000-0000-0000-0000-000000000001', 1, 'أ', 'س');
insert into public.circle_replies (id, station_id, user_id, text) values
  ('60000000-0000-0000-0000-000000000001', '50000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000001', 'كلام مسيء');
create function pg_temp.report(n integer, ago interval) returns void language sql as $$
  insert into public.reply_reports (reply_id, user_id, reason, created_at) values ('60000000-0000-0000-0000-000000000001', ('00000000-0000-0000-0000-00000000000' || n)::uuid, 'spam', now() - ago) $$;

select pg_temp.report(2, '5 hours');
select pg_temp.ok(private.send_report_alert() = 'off', 'nothing is sent without a key');
insert into vault.decrypted_secrets values ('resend_api_key', 'k');
select pg_temp.ok(private.send_report_alert(true) = 'sent' and private.send_report_alert() = 'sent', 'a new report sends an email, even right after a test');
select pg_temp.ok((select count(*) = 2 and bool_and(body -> 'to' = '["owner@example.com"]' and body::text !~ 'مسيء') from net.sent), 'it goes to the admin only, without the reply text');
select pg_temp.ok(private.send_report_alert() = 'nothing new', 'the same report is not sent twice');

insert into net._http_response select id, 500 from net.sent;
select pg_temp.ok(private.send_report_alert() = 'sent', 'a failed email is tried again');
insert into net._http_response select max(id), 200 from net.sent;
update private.report_alerts set sent_at = now() - interval '30 minutes';
select pg_temp.report(3, '1 minute');
select pg_temp.ok(private.send_report_alert() = 'wait', 'one email an hour at most');
update private.report_alerts set sent_at = now() - interval '61 minutes';
select pg_temp.ok(private.send_report_alert() = 'sent', 'then the next report goes out');
update public.reply_reports set reviewed_at = now();
delete from private.report_alerts;
select pg_temp.ok(private.send_report_alert() = 'nothing new', 'reviewed reports send nothing');
select pg_temp.ok(not has_function_privilege('authenticated', 'private.send_report_alert(boolean)', 'execute') and not has_function_privilege('anon', 'private.send_report_alert(boolean)', 'execute'), 'readers cannot send it');
rollback;
