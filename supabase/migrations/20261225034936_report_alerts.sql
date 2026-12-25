-- Emails the owner about new reports. The terms promise action within 24 hours.
-- Off until the Vault holds a secret named resend_api_key. Runs on a schedule, so it can never slow down or break a reader's report.

create extension if not exists pg_net with schema extensions;
create extension if not exists pg_cron with schema pg_catalog;

/** One row per email sent, with pg_net's request id to look up how it went. */
create table private.report_alerts (
  request_id bigint primary key,
  sent_at timestamptz not null default now()
);
alter table private.report_alerts enable row level security;

/**
 * One email an hour at most, however many reports come in. It says how many are waiting, not what was written.
 * p_test sends one right away. Returns what it did.
 */
create function private.send_report_alert(p_test boolean default false) returns text
language plpgsql security definer set search_path = '' as $$
declare
  api_key text := (select decrypted_secret from vault.decrypted_secrets where name = 'resend_api_key');
  recipients jsonb := (select jsonb_agg(email) from private.admins);
  waiting integer := (select count(distinct reply_id) from public.reply_reports where reviewed_at is null);
  last_sent timestamptz;
  request bigint;
begin
  if api_key is null or recipients is null then return 'off'; end if;
  -- An email that failed does not count, so its reports are tried again.
  delete from private.report_alerts a using net._http_response r
    where r.id = a.request_id and (r.status_code is null or r.status_code not between 200 and 299);
  select max(sent_at) into last_sent from private.report_alerts;
  if not p_test then
    if not exists (select 1 from public.reply_reports where reviewed_at is null and created_at > coalesce(last_sent, '-infinity')) then
      return 'nothing new';
    end if;
    if last_sent > now() - interval '1 hour' then return 'wait'; end if;
  end if;
  request := net.http_post(
    url := 'https://api.resend.com/emails',
    headers := jsonb_build_object('Content-Type', 'application/json', 'Authorization', 'Bearer ' || btrim(api_key)),
    body := jsonb_build_object(
      'from', 'تدبّر <login@tadabbar.store>',
      'to', recipients,
      'subject', case when p_test then 'تجربة تنبيه البلاغات' else 'بلاغ جديد في تدبّر' end,
      'text', case when p_test then 'التنبيه شغال. بيوصلك إيميل مثل هذا لما يجي بلاغ جديد.'
        else 'عدد الردود اللي عليها بلاغ وتنتظر قرارك: ' || waiting || E'.\nشروط الاستخدام توعد بالتصرف خلال 24 ساعة.' end
        || E'\n\nhttps://tadabbar-admin.vercel.app/#talk'
    ),
    timeout_milliseconds := 10000
  );
  -- A test must not count as news about the reports that are waiting.
  if not p_test then insert into private.report_alerts (request_id) values (request); end if;
  return 'sent';
end;
$$;
revoke all on function private.send_report_alert(boolean) from public;

select cron.schedule('report-alert', '*/10 * * * *', 'select private.send_report_alert()');
