-- Shared by the test files: act as a reader, and check a result or an error.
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
