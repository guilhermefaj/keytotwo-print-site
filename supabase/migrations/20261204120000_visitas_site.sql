-- Visitas do site no admin (responsável, 2026-12-04): as Métricas eram só vendas; agora a equipe vê quem visita o site,
-- por onde entra, o caminho entre as páginas, o funil da lista de espera do app (keytotwo.com.br/app) e onde as pessoas
-- clicam e até onde rolam em cada página. Medição própria, sem cookie e sem nada gravado no navegador (decisão do
-- responsável: anônima, sem ligar a navegação à conta). Política de privacidade › Visitas ao site.
--   0. o uso da infraestrutura ganha o tipo "visits" (POST /collect), para a equipe ver quanto a medição gasta;
--   1. o sal do dia: a api manda um resumo (sha256) do IP e do navegador, nunca o IP; o banco mistura com um sal
--      sorteado no dia e apagado no dia seguinte. O código da pessoa só vale naquele dia e depois não dá para refazê-lo;
--   2. as visitas (uma por aba; quem recarrega ou volta da Stripe em até 30 minutos continua a mesma) e os eventos:
--      páginas, cliques, o formulário da lista de espera e a rolagem (que entra na página, sem linha nova);
--   3. a arrumação de cada dia: o resumo por dia (o site e cada página) fica para sempre; o detalhe, 62 dias (o
--      período de 30 dias e os 30 antes dele, para comparar);
--   4. o que o admin vê: admin_visit_metrics (o período) e admin_visit_page (uma página: de onde vêm, para onde vão,
--      onde clicam e até onde rolam).

-- ===== 0. Uso da infraestrutura: o tipo "visits" ===================================================================
alter table private.api_usage drop constraint api_usage_area_check;
alter table private.api_usage add constraint api_usage_area_check check (area in ('public', 'account', 'admin', 'webhooks', 'schedule', 'visits'));

create or replace function public.record_api_usage(p_area text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_new boolean;
begin
  if p_area is null or p_area not in ('public', 'account', 'admin', 'webhooks', 'schedule', 'visits') then
    raise exception 'record_api_usage: tipo inválido' using errcode = 'KT001';
  end if;
  insert into private.api_usage as u (hour, area, calls) values (date_trunc('hour', now()), p_area, 1)
  on conflict (hour, area) do update set calls = u.calls + 1
  returning (xmax = 0) into v_new;
  if v_new then
    delete from private.api_usage u where u.hour < now() - interval '400 days';
  end if;
end $$;

create or replace function public.admin_usage_metrics(p_user_id uuid, p_days integer) returns table (outcome text, result jsonb)
language plpgsql stable security definer set search_path = '' as $$
declare
  v_today date := (now() at time zone 'America/Sao_Paulo')::date;
  v_month date := date_trunc('month', (now() at time zone 'America/Sao_Paulo'))::date;
  v_month_start timestamptz := v_month::timestamp at time zone 'America/Sao_Paulo';
begin
  if p_user_id is null or p_days is null or p_days not in (7, 30) then
    raise exception 'admin_usage_metrics: argumentos inválidos' using errcode = 'KT001';
  end if;
  if not private.confirmed_admin(p_user_id) then
    return query select 'forbidden'::text, null::jsonb;
    return;
  end if;
  return query select 'ok'::text, jsonb_build_object(
    'month_start', v_month,
    'calls_month', coalesce((select sum(u.calls) from private.api_usage u where u.hour >= v_month_start), 0),
    'by_area', (select jsonb_object_agg(a.area, coalesce((select sum(u.calls) from private.api_usage u where u.area = a.area and u.hour >= v_month_start), 0))
                  from unnest(array['public', 'account', 'admin', 'webhooks', 'schedule', 'visits']) a(area)),
    'daily', (select jsonb_agg(jsonb_build_object('date', d.day::date, 'calls', coalesce((
                       select sum(u.calls) from private.api_usage u
                        where u.hour >= d.day at time zone 'America/Sao_Paulo'
                          and u.hour < (d.day + interval '1 day') at time zone 'America/Sao_Paulo'), 0)) order by d.day)
                from generate_series((v_today - (p_days - 1))::timestamp, v_today::timestamp, interval '1 day') d(day)),
    'peak_hour', (select jsonb_build_object('hour', x.hour, 'calls', x.calls)
                    from (select u.hour, sum(u.calls) as calls from private.api_usage u
                           where u.hour > now() - interval '24 hours' group by u.hour order by 2 desc, 1 desc limit 1) x),
    'database_bytes', pg_database_size(current_database()),
    'active_accounts_month', (select count(*) from auth.users u where u.last_sign_in_at >= v_month_start and u.deleted_at is null));
end $$;

-- ===== 1. O sal do dia =============================================================================================
-- Uma linha por dia de Brasília. A primeira visita do dia sorteia o sal e apaga os dos dias anteriores.
create table private.visit_salts (
  day  date primary key,
  salt text not null,
  constraint visit_salts_salt_check check (char_length(salt) >= 32)
);
revoke all on table private.visit_salts from public, anon, authenticated, service_role;

-- ===== 2. Visitas e eventos ========================================================================================
-- visitor: o código da pessoa no dia (32 caracteres do sha256 do sal com o resumo da api). day: o dia de Brasília em
-- que a visita começou (é por ele que o admin conta os períodos). source: de onde veio, já classificado pela api
-- (direto, google, instagram, parceiro...); referrer: só o domínio de quem mandou. device e os vêm do navegador.
create table private.site_visits (
  id           uuid        primary key default gen_random_uuid(),
  visitor      text        not null,
  day          date        not null,
  started_at   timestamptz not null default now(),
  last_at      timestamptz not null default now(),
  entry_path   text        not null,
  source       text        not null,
  referrer     text,
  utm_source   text,
  utm_medium   text,
  utm_campaign text,
  partner      text,
  device       text        not null,
  os           text        not null,
  pageviews    integer     not null default 0,
  events       integer     not null default 0,
  constraint site_visits_visitor_check check (visitor ~ '^[0-9a-f]{32}$'),
  constraint site_visits_entry_path_check check (entry_path ~ '^/' and char_length(entry_path) <= 200),
  constraint site_visits_source_check check (char_length(source) between 1 and 60),
  constraint site_visits_referrer_check check (referrer is null or char_length(referrer) between 1 and 100),
  constraint site_visits_utm_check check (char_length(coalesce(utm_source, '')) <= 100 and char_length(coalesce(utm_medium, '')) <= 100 and char_length(coalesce(utm_campaign, '')) <= 100),
  constraint site_visits_partner_check check (partner is null or partner ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(partner) <= 30),
  constraint site_visits_device_check check (device in ('mobile', 'tablet', 'desktop')),
  constraint site_visits_os_check check (os in ('ios', 'android', 'windows', 'mac', 'linux', 'other')),
  constraint site_visits_counts_check check (pageviews >= 0 and events >= 0 and last_at >= started_at)
);
create index site_visits_day_idx on private.site_visits (day);
create index site_visits_visitor_idx on private.site_visits (visitor, last_at);
create index site_visits_started_idx on private.site_visits (started_at);
revoke all on table private.site_visits from public, anon, authenticated, service_role;

-- O código que o site sorteia ao abrir a aba (só na memória dela) aponta para a visita. Quem recarrega ganha um código
-- novo, que passa a apontar para a mesma visita. Só serve no dia: a arrumação apaga os de mais de 2 dias.
create table private.site_visit_keys (
  client_key text        primary key,
  visit_id   uuid        not null references private.site_visits (id) on delete cascade,
  created_at timestamptz not null default now(),
  constraint site_visit_keys_client_key_check check (client_key ~ '^[A-Za-z0-9_-]{16,40}$')
);
create index site_visit_keys_visit_idx on private.site_visit_keys (visit_id);
create index site_visit_keys_created_idx on private.site_visit_keys (created_at);
revoke all on table private.site_visit_keys from public, anon, authenticated, service_role;

-- type: pageview (abriu a página), click (o rótulo em target e, num link, o destino em dest: o caminho no site ou só
-- o domínio de fora), waitlist_start (começou a preencher a lista de espera) e waitlist_join (entrou na lista).
-- depth: até onde a pessoa rolou a página (0, 25, 50, 75 ou 100%), gravado na própria linha da página.
create table private.site_events (
  id       bigint      generated always as identity primary key,
  visit_id uuid        not null references private.site_visits (id) on delete cascade,
  at       timestamptz not null,
  type     text        not null,
  path     text        not null,
  target   text,
  dest     text,
  depth    smallint,
  constraint site_events_type_check check (type in ('pageview', 'click', 'waitlist_start', 'waitlist_join')),
  constraint site_events_path_check check (path ~ '^/' and char_length(path) <= 200),
  constraint site_events_target_check check (target is null or char_length(target) between 1 and 80),
  constraint site_events_dest_check check (dest is null or char_length(dest) between 1 and 200),
  constraint site_events_depth_check check (depth is null or (type = 'pageview' and depth in (0, 25, 50, 75, 100)))
);
create index site_events_visit_idx on private.site_events (visit_id, at, id);
create index site_events_path_idx on private.site_events (path, type);
revoke all on table private.site_events from public, anon, authenticated, service_role;

-- O resumo de cada dia, que fica depois que o detalhe sai: path '' é o site todo (visitas, pessoas e páginas vistas);
-- cada página tem as visitas e pessoas que passaram por ela e quantas vezes foi aberta.
create table private.site_daily (
  day       date    not null,
  path      text    not null,
  visits    integer not null,
  visitors  integer not null,
  pageviews integer not null,
  primary key (day, path),
  constraint site_daily_path_check check (path = '' or (path ~ '^/' and char_length(path) <= 200)),
  constraint site_daily_counts_check check (visits >= 0 and visitors >= 0 and pageviews >= 0)
);
revoke all on table private.site_daily from public, anon, authenticated, service_role;

-- ===== 3. A arrumação do dia =======================================================================================
-- Roda na primeira visita de cada dia (quando o sal novo é sorteado): resume os dias anteriores que ainda não têm
-- resumo, apaga o detalhe de mais de 62 dias e os códigos de aba de mais de 2 dias.
create function private.site_visits_housekeeping(p_today date) returns void
language plpgsql set search_path = '' as $$
begin
  with days as (
    select distinct v.day from private.site_visits v
     where v.day < p_today and not exists (select 1 from private.site_daily d where d.day = v.day and d.path = '')
  ), per_path as (
    insert into private.site_daily (day, path, visits, visitors, pageviews)
    select v.day, e.path, count(distinct v.id), count(distinct v.visitor), count(*)
      from private.site_events e join private.site_visits v on v.id = e.visit_id
     where e.type = 'pageview' and v.day in (select day from days)
     group by v.day, e.path
    on conflict (day, path) do nothing
  )
  insert into private.site_daily (day, path, visits, visitors, pageviews)
  select v.day, '', count(*), count(distinct v.visitor), coalesce(sum(v.pageviews), 0)
    from private.site_visits v
   where v.day in (select day from days)
   group by v.day
  on conflict (day, path) do nothing;

  delete from private.site_visits v where v.day < p_today - 62;
  delete from private.site_visit_keys k where k.created_at < now() - interval '2 days';
end $$;
revoke all on function private.site_visits_housekeeping(date) from public, anon, authenticated, service_role;

-- record_site_visit(resumo do IP e do navegador, código da aba, continua?, a visita, os eventos) → ok | ignored
-- Chamada pela api (POST /collect), que já limpou e classificou tudo. p_visit: source, referrer, utm_source,
-- utm_medium, utm_campaign, partner, device, os (só usados quando a visita começa). p_events: até 50, na ordem em que
-- aconteceram: t (tipo, ou scroll), p (caminho), a (há quantos milissegundos, até 30 minutos), x (rótulo do clique ou a
-- rolagem), d (destino do link). Uma visita nova só começa por uma página aberta; cada visita guarda até 300 eventos.
create function public.record_site_visit(p_key text, p_client text, p_continue boolean, p_visit jsonb, p_events jsonb)
  returns text
language plpgsql security definer set search_path = '' as $$
declare
  v_day date := (now() at time zone 'America/Sao_Paulo')::date;
  v_salt text;
  v_new_salt boolean;
  v_visitor text;
  v_visit uuid;
  v_events integer;
  v_entry text;
  v_added integer;
  v_pages integer;
begin
  if p_key is null or p_key !~ '^[0-9a-f]{64}$' or p_client is null or p_client !~ '^[A-Za-z0-9_-]{16,40}$' or p_continue is null
     or p_visit is null or jsonb_typeof(p_visit) <> 'object' or p_events is null or jsonb_typeof(p_events) <> 'array'
     or jsonb_array_length(p_events) not between 1 and 50 then
    raise exception 'record_site_visit: argumentos inválidos' using errcode = 'KT001';
  end if;

  select s.salt into v_salt from private.visit_salts s where s.day = v_day;
  if v_salt is null then
    insert into private.visit_salts (day, salt) values (v_day, replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''))
    on conflict (day) do nothing
    returning true into v_new_salt;
    select s.salt into v_salt from private.visit_salts s where s.day = v_day;
    if v_new_salt then
      delete from private.visit_salts s where s.day < v_day;
      perform private.site_visits_housekeeping(v_day);
    end if;
  end if;
  v_visitor := left(encode(sha256(convert_to(v_salt || p_key, 'UTF8')), 'hex'), 32);

  select k.visit_id into v_visit from private.site_visit_keys k where k.client_key = p_client;
  if v_visit is null then
    -- Recarregou, voltou da Stripe ou abriu outra aba do site: a visita da mesma pessoa nos últimos 30 minutos continua.
    if p_continue then
      select v.id into v_visit from private.site_visits v
       where v.visitor = v_visitor and v.last_at > now() - interval '30 minutes'
       order by v.last_at desc limit 1;
    end if;
    if v_visit is null then
      select e.value->>'p' into v_entry from jsonb_array_elements(p_events) with ordinality e
       where e.value->>'t' = 'pageview' order by e.ordinality limit 1;
      if v_entry is null then
        return 'ignored';
      end if;
      insert into private.site_visits (visitor, day, entry_path, source, referrer, utm_source, utm_medium, utm_campaign, partner, device, os)
      values (v_visitor, v_day, v_entry, coalesce(nullif(p_visit->>'source', ''), 'direto'), nullif(p_visit->>'referrer', ''),
              nullif(p_visit->>'utm_source', ''), nullif(p_visit->>'utm_medium', ''), nullif(p_visit->>'utm_campaign', ''),
              nullif(p_visit->>'partner', ''), coalesce(nullif(p_visit->>'device', ''), 'desktop'), coalesce(nullif(p_visit->>'os', ''), 'other'))
      returning id into v_visit;
    end if;
    insert into private.site_visit_keys (client_key, visit_id) values (p_client, v_visit) on conflict (client_key) do nothing;
  end if;

  select v.events into v_events from private.site_visits v where v.id = v_visit for update;
  if v_events >= 300 then
    return 'ignored';
  end if;

  with incoming as (
    select e.value as ev, e.ordinality as n from jsonb_array_elements(p_events) with ordinality e
     where e.value->>'t' in ('pageview', 'click', 'waitlist_start', 'waitlist_join')
  ), added as (
    insert into private.site_events (visit_id, at, type, path, target, dest)
    select v_visit, now() - make_interval(secs => least(greatest(coalesce((i.ev->>'a')::numeric, 0), 0), 1800000) / 1000),
           i.ev->>'t', i.ev->>'p', nullif(i.ev->>'x', ''), nullif(i.ev->>'d', '')
      from incoming i order by i.n
     limit 300 - v_events
    returning type
  )
  select count(*), count(*) filter (where type = 'pageview') into v_added, v_pages from added;

  -- A rolagem fica na última vez que a página foi aberta nesta visita (só aumenta).
  update private.site_events s set depth = greatest(coalesce(s.depth, 0), x.depth)
    from (select e->>'p' as path, max((e->>'x')::smallint) as depth
            from jsonb_array_elements(p_events) e where e->>'t' = 'scroll' group by 1) x
   where s.id = (select max(s2.id) from private.site_events s2 where s2.visit_id = v_visit and s2.type = 'pageview' and s2.path = x.path);

  update private.site_visits v set last_at = greatest(v.last_at, now()), pageviews = v.pageviews + v_pages, events = v.events + v_added
   where v.id = v_visit;
  return 'ok';
end $$;
revoke all on function public.record_site_visit(text, text, boolean, jsonb, jsonb) from public, anon, authenticated, service_role;
grant execute on function public.record_site_visit(text, text, boolean, jsonb, jsonb) to service_role;

-- ===== 4. O que o admin vê =========================================================================================
-- O período são os últimos 7 ou 30 dias de Brasília, contando hoje, pelas visitas que começaram nele. visitors soma as
-- pessoas de cada dia (quem volta em outro dia conta de novo: o código muda todo dia). Uma página aberta duas vezes
-- seguidas (ao recarregar) conta como uma no caminho.
create function public.admin_visit_metrics(p_user_id uuid, p_days integer) returns table (outcome text, result jsonb)
language plpgsql stable security definer set search_path = '' as $$
declare
  v_today date := (now() at time zone 'America/Sao_Paulo')::date;
  v_since date;
begin
  if p_user_id is null or p_days is null or p_days not in (7, 30) then
    raise exception 'admin_visit_metrics: argumentos inválidos' using errcode = 'KT001';
  end if;
  if not private.confirmed_admin(p_user_id) then
    return query select 'forbidden'::text, null::jsonb;
    return;
  end if;
  v_since := v_today - (p_days - 1);

  return query
  with visits as (
    select v.* from private.site_visits v where v.day between v_since and v_today
  ), raw_views as (
    select e.id, e.visit_id, e.at, e.path, lag(e.path) over (partition by e.visit_id order by e.at, e.id) as prev
      from private.site_events e join visits v on v.id = e.visit_id
     where e.type = 'pageview'
  ), views as (
    select r.id, r.visit_id, r.at, r.path,
           row_number() over (partition by r.visit_id order by r.at, r.id) as from_start,
           row_number() over (partition by r.visit_id order by r.at desc, r.id desc) as from_end
      from raw_views r where r.prev is distinct from r.path
  ), joined as (
    select distinct e.visit_id from private.site_events e join visits v on v.id = e.visit_id where e.type = 'waitlist_join'
  ), steps as (
    select w.visit_id, (array_agg(w.path order by w.from_start))[1:4] as steps from views w group by w.visit_id
  )
  select 'ok'::text, jsonb_build_object(
    'days', p_days,
    'since', v_since,
    'until', v_today,
    'summary', (select jsonb_build_object(
        'visits', count(*), 'visitors', count(distinct v.visitor), 'pageviews', coalesce(sum(v.pageviews), 0),
        'single_page', count(*) filter (where v.pageviews <= 1),
        'avg_seconds', coalesce(round(avg(extract(epoch from v.last_at - v.started_at)) filter (where v.pageviews > 1 or v.events > 1)), 0))
      from visits v),
    'previous', (select jsonb_build_object('visits', count(*), 'visitors', count(distinct v.visitor), 'pageviews', coalesce(sum(v.pageviews), 0))
      from private.site_visits v where v.day between v_since - p_days and v_since - 1),
    'now', (select count(*) from private.site_visits v where v.last_at > now() - interval '5 minutes'),
    'daily', (select jsonb_agg(jsonb_build_object('date', d.day::date, 'visits', coalesce(x.visits, 0), 'visitors', coalesce(x.visitors, 0), 'pageviews', coalesce(x.pageviews, 0)) order by d.day)
      from generate_series(v_since::timestamp, v_today::timestamp, interval '1 day') d(day)
      left join (select v.day, count(*) as visits, count(distinct v.visitor) as visitors, sum(v.pageviews) as pageviews from visits v group by v.day) x on x.day = d.day::date),
    'pages', (select coalesce(jsonb_agg(jsonb_build_object('path', p.path, 'pageviews', p.pageviews, 'visitors', p.visitors, 'entries', p.entries, 'exits', p.exits) order by p.pageviews desc, p.path), '[]'::jsonb)
      from (select w.path, count(*) as pageviews, count(distinct v.visitor) as visitors,
                   count(*) filter (where w.from_start = 1) as entries, count(*) filter (where w.from_end = 1) as exits
              from views w join visits v on v.id = w.visit_id
             group by w.path order by 2 desc, 1 limit 30) p),
    'sources', (select coalesce(jsonb_agg(jsonb_build_object('source', s.source, 'visits', s.visits, 'joins', s.joins) order by s.visits desc, s.source), '[]'::jsonb)
      from (select v.source, count(*) as visits, count(j.visit_id) as joins
              from visits v left join joined j on j.visit_id = v.id
             group by v.source order by 2 desc, 1 limit 15) s),
    'campaigns', (select coalesce(jsonb_agg(jsonb_build_object('utm_source', c.utm_source, 'utm_medium', c.utm_medium, 'utm_campaign', c.utm_campaign, 'partner', c.partner, 'visits', c.visits, 'joins', c.joins) order by c.visits desc), '[]'::jsonb)
      from (select v.utm_source, v.utm_medium, v.utm_campaign, v.partner, count(*) as visits, count(j.visit_id) as joins
              from visits v left join joined j on j.visit_id = v.id
             where v.utm_source is not null or v.utm_medium is not null or v.utm_campaign is not null or v.partner is not null
             group by 1, 2, 3, 4 order by 5 desc limit 15) c),
    'devices', (select coalesce(jsonb_object_agg(x.device, x.visits), '{}'::jsonb) from (select v.device, count(*) as visits from visits v group by 1) x),
    'os', (select coalesce(jsonb_object_agg(x.os, x.visits), '{}'::jsonb) from (select v.os, count(*) as visits from visits v group by 1) x),
    'paths', (select coalesce(jsonb_agg(jsonb_build_object('steps', to_jsonb(p.steps), 'visits', p.visits) order by p.visits desc, p.steps), '[]'::jsonb)
      from (select s.steps, count(*) as visits from steps s where cardinality(s.steps) >= 2 group by s.steps order by 2 desc, 1 limit 10) p),
    'waitlist', jsonb_build_object(
      'viewed', (select count(distinct w.visit_id) from views w where w.path = '/app'),
      'started', (select count(distinct e.visit_id) from private.site_events e join visits v on v.id = e.visit_id where e.type = 'waitlist_start'),
      'joined', (select count(*) from joined),
      'list', (select count(*) from private.app_waitlist a where a.created_at >= v_since::timestamp at time zone 'America/Sao_Paulo')));
end $$;
revoke all on function public.admin_visit_metrics(uuid, integer) from public, anon, authenticated, service_role;
grant execute on function public.admin_visit_metrics(uuid, integer) to service_role;

-- Uma página no período: quantas vezes foi aberta e em quantas visitas; de onde as pessoas vêm (a página anterior ou,
-- na entrada, a origem da visita) e para onde vão (a próxima página ou null: saíram); onde clicam; até onde rolam
-- (das aberturas com a rolagem medida, quantas passaram de 25, 50, 75 e 100%).
create function public.admin_visit_page(p_user_id uuid, p_days integer, p_path text) returns table (outcome text, result jsonb)
language plpgsql stable security definer set search_path = '' as $$
declare
  v_today date := (now() at time zone 'America/Sao_Paulo')::date;
  v_since date;
begin
  if p_user_id is null or p_days is null or p_days not in (7, 30) or p_path is null or p_path !~ '^/' or char_length(p_path) > 200 then
    raise exception 'admin_visit_page: argumentos inválidos' using errcode = 'KT001';
  end if;
  if not private.confirmed_admin(p_user_id) then
    return query select 'forbidden'::text, null::jsonb;
    return;
  end if;
  v_since := v_today - (p_days - 1);

  return query
  with visits as (
    select v.id, v.source from private.site_visits v where v.day between v_since and v_today
  ), raw_views as (
    select e.id, e.visit_id, e.at, e.path, e.depth, lag(e.path) over (partition by e.visit_id order by e.at, e.id) as before
      from private.site_events e join visits v on v.id = e.visit_id
     where e.type = 'pageview'
  ), views as (
    select r.visit_id, r.path, r.depth,
           lag(r.path) over (partition by r.visit_id order by r.at, r.id) as prev,
           lead(r.path) over (partition by r.visit_id order by r.at, r.id) as next
      from raw_views r where r.before is distinct from r.path
  ), here as (
    select w.*, v.source from views w join visits v on v.id = w.visit_id where w.path = p_path
  ), depths as (
    -- A rolagem vem de todas as aberturas da página (também as recarregadas), não só das que contam no caminho.
    select r.depth from raw_views r where r.path = p_path and r.depth is not null
  ), click_rows as (
    select e.target, e.dest, count(*) as clicks, count(distinct e.visit_id) as visits
      from private.site_events e join visits v on v.id = e.visit_id
     where e.type = 'click' and e.path = p_path
     group by 1, 2
  )
  select 'ok'::text, jsonb_build_object(
    'path', p_path,
    'pageviews', (select count(*) from here),
    'visits', (select count(distinct h.visit_id) from here h),
    'from', (select coalesce(jsonb_agg(jsonb_build_object('path', f.prev, 'source', f.source, 'count', f.n) order by f.n desc, f.prev nulls first, f.source), '[]'::jsonb)
      from (select h.prev, case when h.prev is null then h.source end as source, count(*) as n from here h group by 1, 2 order by 3 desc, 1 nulls first, 2 limit 12) f),
    'to', (select coalesce(jsonb_agg(jsonb_build_object('path', t.next, 'count', t.n) order by t.n desc, t.next nulls first), '[]'::jsonb)
      from (select h.next, count(*) as n from here h group by 1 order by 2 desc, 1 nulls first limit 12) t),
    'clicks', (select coalesce(jsonb_agg(jsonb_build_object('target', c.target, 'dest', c.dest, 'clicks', c.clicks, 'visits', c.visits) order by c.clicks desc, c.target), '[]'::jsonb)
      from (select r.* from click_rows r order by r.clicks desc, r.target limit 20) c),
    'depth', (select jsonb_build_object('measured', count(*), 'd25', count(*) filter (where d.depth >= 25), 'd50', count(*) filter (where d.depth >= 50),
                                        'd75', count(*) filter (where d.depth >= 75), 'd100', count(*) filter (where d.depth >= 100)) from depths d));
end $$;
revoke all on function public.admin_visit_page(uuid, integer, text) from public, anon, authenticated, service_role;
grant execute on function public.admin_visit_page(uuid, integer, text) to service_role;
