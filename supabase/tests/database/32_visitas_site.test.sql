-- 32_visitas_site: as visitas do site no admin (migração 20261204120000): record_site_visit grava a visita com o código
-- do dia (sem o resumo da api), junta os lotes da mesma aba e quem recarrega, guarda a rolagem na página, arruma o dia
-- (resumo, detalhe de 62 dias, sal antigo) e admin_visit_metrics e admin_visit_page mostram o período e uma página.
-- Roda com `supabase test db` (pgTAP). Dados de teste só existem dentro da transação (rollback no fim). Atenção: o
-- now() é o mesmo na transação inteira; a ordem dos eventos vem de "a" (há quantos milissegundos) e da ordem de chegada.
begin;
create extension if not exists pgtap with schema extensions;
select * from no_plan();

\ir helpers/base.psql
\ir helpers/fixtures.psql

create temp table res (k text primary key, j jsonb);
create function pg_temp.res(p_k text) returns jsonb language sql as $$ select j from pg_temp.res where k = p_k $$;
-- Uma chamada como a da api: a chave é o resumo de 64 caracteres; a visita tem só o essencial.
create function pg_temp.rv(p_key text, p_client text, p_continue boolean, p_events jsonb,
                           p_visit jsonb default '{"source":"direto","device":"desktop","os":"windows"}') returns text
language sql as $$ select public.record_site_visit(repeat(p_key, 64), p_client, p_continue, p_visit, p_events) $$;
create function pg_temp.visit_of(p_client text) returns uuid language sql as $$
  select visit_id from private.site_visit_keys where client_key = p_client $$;

do $$
begin
  perform pg_temp.mk_user('vadm');
  -- No Supabase de verdade o raw_app_meta_data de quem foi inserido direto começa NULL (no PGlite, '{}').
  update auth.users set raw_app_meta_data = coalesce(raw_app_meta_data, '{}') || '{"admin": true}' where id = pg_temp.uid('vadm');
  perform pg_temp.mk_user('vcomum');
  delete from private.site_visits;
  delete from private.visit_salts;
end $$;

-- ===== gravar ======================================================================================================
select is(pg_temp.rv('a', 'abaPrimeira00001', false, '[{"t":"pageview","p":"/","a":9000},{"t":"click","p":"/","x":"Conheça o nosso app","d":"/app","a":8000}]',
                     '{"source":"instagram","referrer":"l.instagram.com","utm_source":"instagram","utm_medium":"bio","device":"mobile","os":"ios"}'),
          'ok', 'record_site_visit: a primeira página abre a visita');
select pg_temp.assert('a visita guarda o código do dia (32 caracteres), a entrada, a origem e o aparelho, sem o resumo da api',
  (select v.visitor ~ '^[0-9a-f]{32}$' and position(v.visitor in repeat('a', 64)) = 0 and v.entry_path = '/' and v.source = 'instagram'
          and v.referrer = 'l.instagram.com' and v.utm_medium = 'bio' and v.device = 'mobile' and v.os = 'ios' and v.pageviews = 1 and v.events = 2
          and v.day = (now() at time zone 'America/Sao_Paulo')::date
     from private.site_visits v where v.id = pg_temp.visit_of('abaPrimeira00001')));
select pg_temp.assert('o sal do dia foi sorteado (um só)', (select count(*) = 1 and bool_and(day = (now() at time zone 'America/Sao_Paulo')::date) from private.visit_salts));

select is(pg_temp.rv('a', 'abaPrimeira00001', false, '[{"t":"pageview","p":"/app","a":7000},{"t":"scroll","p":"/app","x":"50","a":6000},{"t":"click","p":"/app","x":"Entrar na lista de espera","d":"/app#lista","a":5000},{"t":"waitlist_start","p":"/app","a":4000},{"t":"waitlist_join","p":"/app","a":3000},{"t":"scroll","p":"/app","x":"25","a":2000}]'),
          'ok', 'record_site_visit: o segundo lote da mesma aba');
select pg_temp.assert('o segundo lote entra na mesma visita, que soma as páginas e os eventos (a rolagem não é linha)',
  (select count(*) = 1 from private.site_visits) and (select pageviews = 2 and events = 6 from private.site_visits));
select pg_temp.assert('a rolagem fica na página aberta e só aumenta (50, não 25)',
  (select depth = 50 from private.site_events where type = 'pageview' and path = '/app'));
select pg_temp.assert('os eventos ficam na ordem em que aconteceram',
  (select array_agg(type || ':' || path order by at, id) = array['pageview:/', 'click:/', 'pageview:/app', 'click:/app', 'waitlist_start:/app', 'waitlist_join:/app']
     from private.site_events));

-- Recarregou (nova aba, continua): a mesma visita; outra pessoa com o mesmo código de aba novo, sem continuar: outra.
select is(pg_temp.rv('a', 'abaRecarregada01', true, '[{"t":"pageview","p":"/app","a":1000}]'), 'ok', 'record_site_visit: quem recarrega');
select pg_temp.assert('quem recarrega em até 30 minutos continua a mesma visita',
  pg_temp.visit_of('abaRecarregada01') = pg_temp.visit_of('abaPrimeira00001') and (select count(*) = 1 from private.site_visits));
select is(pg_temp.rv('a', 'abaSemContinuar1', false, '[{"t":"pageview","p":"/loja","a":1000}]'), 'ok', 'record_site_visit: aba nova sem continuar');
select pg_temp.assert('a mesma pessoa numa aba nova, sem continuar, abre outra visita com o mesmo código do dia',
  pg_temp.visit_of('abaSemContinuar1') <> pg_temp.visit_of('abaPrimeira00001')
  and (select count(distinct visitor) = 1 and count(*) = 2 from private.site_visits));
select is(pg_temp.rv('b', 'abaOutraPessoa01', true, '[{"t":"pageview","p":"/","a":1000}]'), 'ok', 'record_site_visit: outra pessoa');
select pg_temp.assert('outra pessoa (outro resumo) não continua a visita de ninguém e tem outro código',
  (select count(*) = 3 and count(distinct visitor) = 2 from private.site_visits));

select is(pg_temp.rv('c', 'abaSoClique00001', false, '[{"t":"click","p":"/","x":"Loja","d":"/loja","a":1000}]'), 'ignored', 'record_site_visit: sem página, não abre visita');
select pg_temp.assert('o lote sem página não grava nada', pg_temp.visit_of('abaSoClique00001') is null and (select count(*) = 3 from private.site_visits));

update private.site_visits set events = 300 where id = pg_temp.visit_of('abaOutraPessoa01');
select is(pg_temp.rv('b', 'abaOutraPessoa01', false, '[{"t":"pageview","p":"/ajuda","a":1000}]'), 'ignored', 'record_site_visit: a visita cheia (300 eventos) para de gravar');
select pg_temp.assert('a visita cheia não ganha evento', not exists (select 1 from private.site_events where path = '/ajuda'));

select pg_temp.expect('record_site_visit: resumo fora do formato', $q$select public.record_site_visit('1.2.3.4', 'abaQualquer00001', false, '{}', '[{"t":"pageview","p":"/"}]')$q$, 'KT001');
select pg_temp.expect('record_site_visit: código de aba curto', $q$select public.record_site_visit(repeat('a', 64), 'curta', false, '{}', '[{"t":"pageview","p":"/"}]')$q$, 'KT001');
select pg_temp.expect('record_site_visit: sem eventos', $q$select public.record_site_visit(repeat('a', 64), 'abaQualquer00001', false, '{}', '[]')$q$, 'KT001');
select pg_temp.expect('record_site_visit: mais de 50 eventos',
  $q$select public.record_site_visit(repeat('a', 64), 'abaQualquer00001', false, '{}', (select jsonb_agg('{"t":"pageview","p":"/"}'::jsonb) from generate_series(1, 51)))$q$, 'KT001');
select pg_temp.expect('record_site_visit: caminho que não começa com /', $q$select public.record_site_visit(repeat('d', 64), 'abaQualquer00002', false, '{}', '[{"t":"pageview","p":"loja"}]')$q$, '23514');
select pg_temp.expect('record_site_visit: aparelho fora da lista', $q$select public.record_site_visit(repeat('d', 64), 'abaQualquer00003', false, '{"device":"tv"}', '[{"t":"pageview","p":"/"}]')$q$, '23514');
select pg_temp.expect_as('record_site_visit: anon não executa', 'anon', $q$select public.record_site_visit(repeat('a', 64), 'abaQualquer00004', false, '{}', '[{"t":"pageview","p":"/"}]')$q$, '42501');
select pg_temp.expect_as('record_site_visit: service_role executa', 'service_role', $q$select public.record_site_visit(repeat('e', 64), 'abaQualquer00005', false, '{}', '[{"t":"pageview","p":"/"}]')$q$, 'OK');

-- ===== a arrumação do dia ==========================================================================================
-- Um dia novo: sem o sal de hoje (e com o de ontem), uma visita de 3 dias atrás sem resumo e uma de 70 dias atrás.
do $$
declare
  v_today date := (now() at time zone 'America/Sao_Paulo')::date;
  v_old uuid;
  v_recent uuid;
begin
  delete from private.visit_salts;
  insert into private.visit_salts (day, salt) values (v_today - 1, repeat('s', 40));
  insert into private.site_visits (visitor, day, started_at, last_at, entry_path, source, device, os, pageviews, events)
  values (repeat('1', 32), v_today - 70, now() - interval '70 days', now() - interval '70 days', '/', 'direto', 'desktop', 'mac', 1, 1)
  returning id into v_old;
  insert into private.site_events (visit_id, at, type, path) values (v_old, now() - interval '70 days', 'pageview', '/');
  insert into private.site_visits (visitor, day, started_at, last_at, entry_path, source, device, os, pageviews, events)
  values (repeat('2', 32), v_today - 3, now() - interval '3 days', now() - interval '3 days', '/', 'google', 'mobile', 'android', 2, 2)
  returning id into v_recent;
  insert into private.site_events (visit_id, at, type, path) values (v_recent, now() - interval '3 days', 'pageview', '/'), (v_recent, now() - interval '3 days' + interval '1 minute', 'pageview', '/loja');
  insert into private.site_visit_keys (client_key, visit_id, created_at) values ('abaDeTresDiasAtr', v_recent, now() - interval '3 days');
  insert into pg_temp.res values ('recent', to_jsonb(v_recent));
end $$;
select is(pg_temp.rv('f', 'abaDoDiaNovo0001', false, '[{"t":"pageview","p":"/","a":500}]'), 'ok', 'record_site_visit: a primeira visita do dia');
select pg_temp.assert('o dia novo sorteia o sal e apaga o de ontem',
  (select count(*) = 1 and bool_and(day = (now() at time zone 'America/Sao_Paulo')::date and salt <> repeat('s', 40)) from private.visit_salts));
select pg_temp.assert('o dia de 3 dias atrás ganha o resumo (o site e cada página); hoje ainda não',
  (select jsonb_object_agg(path, jsonb_build_array(visits, visitors, pageviews)) = '{"": [1, 1, 2], "/": [1, 1, 1], "/loja": [1, 1, 1]}'::jsonb
     from private.site_daily where day = (now() at time zone 'America/Sao_Paulo')::date - 3)
  and not exists (select 1 from private.site_daily where day = (now() at time zone 'America/Sao_Paulo')::date));
select pg_temp.assert('o detalhe de mais de 62 dias sai (com os eventos), o de 3 dias fica; o código de aba de 3 dias sai',
  not exists (select 1 from private.site_visits where day < (now() at time zone 'America/Sao_Paulo')::date - 62)
  and not exists (select 1 from private.site_events where at < now() - interval '62 days')
  and exists (select 1 from private.site_visits where id = (pg_temp.res('recent')#>>'{}')::uuid)
  and not exists (select 1 from private.site_visit_keys where client_key = 'abaDeTresDiasAtr'));

-- ===== o que o admin vê ============================================================================================
-- Três visitas de hoje: A (Instagram, celular) vai da inicial ao app, clica, preenche e entra na lista, rola 75%;
-- B (direto) só abre o app e rola 25%; C (Google) recarrega a inicial e vai à loja. E uma de 10 dias atrás (anterior
-- no período de 7 dias).
do $$
begin
  delete from private.site_visits;
  perform pg_temp.rv('a', 'visitaA000000001', false,
    '[{"t":"pageview","p":"/","a":9000},{"t":"pageview","p":"/app","a":8000},{"t":"click","p":"/app","x":"Entrar na lista de espera","d":"/app#lista","a":7000},{"t":"waitlist_start","p":"/app","a":6000},{"t":"waitlist_join","p":"/app","a":5000},{"t":"scroll","p":"/app","x":"75","a":4000}]',
    '{"source":"instagram","utm_source":"instagram","utm_medium":"bio","utm_campaign":"lancamento","device":"mobile","os":"ios"}');
  perform pg_temp.rv('b', 'visitaB000000001', false, '[{"t":"pageview","p":"/app","a":9000},{"t":"scroll","p":"/app","x":"25","a":8000}]');
  perform pg_temp.rv('c', 'visitaC000000001', false, '[{"t":"pageview","p":"/","a":9000},{"t":"pageview","p":"/","a":8000},{"t":"pageview","p":"/loja","a":7000}]',
    '{"source":"google","referrer":"google.com","device":"desktop","os":"mac"}');
  insert into private.site_visits (visitor, day, started_at, last_at, entry_path, source, device, os, pageviews, events)
  values (repeat('9', 32), (now() at time zone 'America/Sao_Paulo')::date - 10, now() - interval '10 days', now() - interval '10 days', '/', 'direto', 'desktop', 'linux', 4, 4);
end $$;
insert into pg_temp.res select 'm7', to_jsonb(r) from public.admin_visit_metrics(pg_temp.uid('vadm'), 7) r;
insert into pg_temp.res select 'm30', to_jsonb(r) from public.admin_visit_metrics(pg_temp.uid('vadm'), 30) r;

select is(pg_temp.res('m7')->'result'->'summary', '{"visits": 3, "visitors": 3, "pageviews": 6, "single_page": 1, "avg_seconds": 0}'::jsonb,
  'admin_visit_metrics: visitas, pessoas, páginas vistas e quem saiu na primeira página');
select is(pg_temp.res('m7')->'result'->'previous', '{"visits": 1, "visitors": 1, "pageviews": 4}'::jsonb, 'admin_visit_metrics: os 7 dias antes do período');
select is((pg_temp.res('m30')->'result'->'summary'->>'visits')::int, 4, 'admin_visit_metrics: 30 dias contam a visita de 10 dias atrás');
select pg_temp.assert('admin_visit_metrics: um dia por dia do período, hoje por último, e quem está no site agora',
  jsonb_array_length(pg_temp.res('m7')->'result'->'daily') = 7
  and pg_temp.res('m7')->'result'->'daily'->6 = jsonb_build_object('date', (now() at time zone 'America/Sao_Paulo')::date, 'visits', 3, 'visitors', 3, 'pageviews', 6)
  and (pg_temp.res('m7')->'result'->>'now')::int = 3);
select is(pg_temp.res('m7')->'result'->'pages',
  '[{"path": "/", "pageviews": 2, "visitors": 2, "entries": 2, "exits": 0}, {"path": "/app", "pageviews": 2, "visitors": 2, "entries": 1, "exits": 2}, {"path": "/loja", "pageviews": 1, "visitors": 1, "entries": 0, "exits": 1}]'::jsonb,
  'admin_visit_metrics: as páginas (a inicial recarregada conta uma vez), com entradas e saídas');
select is(pg_temp.res('m7')->'result'->'sources',
  '[{"source": "direto", "visits": 1, "joins": 0}, {"source": "google", "visits": 1, "joins": 0}, {"source": "instagram", "visits": 1, "joins": 1}]'::jsonb,
  'admin_visit_metrics: as origens, com quem entrou na lista');
select is(pg_temp.res('m7')->'result'->'campaigns',
  '[{"utm_source": "instagram", "utm_medium": "bio", "utm_campaign": "lancamento", "partner": null, "visits": 1, "joins": 1}]'::jsonb, 'admin_visit_metrics: as campanhas');
select is(pg_temp.res('m7')->'result'->'devices', '{"desktop": 2, "mobile": 1}'::jsonb, 'admin_visit_metrics: os aparelhos');
select is(pg_temp.res('m7')->'result'->'os', '{"ios": 1, "mac": 1, "windows": 1}'::jsonb, 'admin_visit_metrics: os sistemas');
select is(pg_temp.res('m7')->'result'->'paths', '[{"steps": ["/", "/app"], "visits": 1}, {"steps": ["/", "/loja"], "visits": 1}]'::jsonb,
  'admin_visit_metrics: os caminhos de quem navegou (sem repetir a página recarregada)');
select is(pg_temp.res('m7')->'result'->'waitlist'->'viewed', '2'::jsonb, 'admin_visit_metrics: abriram a página do app');
select is(pg_temp.res('m7')->'result'->'waitlist'->'started', '1'::jsonb, 'admin_visit_metrics: começaram a preencher');
select is(pg_temp.res('m7')->'result'->'waitlist'->'joined', '1'::jsonb, 'admin_visit_metrics: entraram na lista');
select pg_temp.assert('admin_visit_metrics: a lista de verdade no período vem junto', (pg_temp.res('m7')->'result'->'waitlist'->>'list') is not null);
select pg_temp.assert('admin_visit_metrics: quem não é admin não vê',
  (select outcome = 'forbidden' and result is null from public.admin_visit_metrics(pg_temp.uid('vcomum'), 7)));
select pg_temp.expect('admin_visit_metrics: período fora de 7 ou 30', format($q$select * from public.admin_visit_metrics(%L, 14)$q$, pg_temp.uid('vadm')), 'KT001');
select pg_temp.expect_as('admin_visit_metrics: anon não executa', 'anon', format($q$select * from public.admin_visit_metrics(%L, 7)$q$, pg_temp.uid('vadm')), '42501');

insert into pg_temp.res select 'app', to_jsonb(r) from public.admin_visit_page(pg_temp.uid('vadm'), 7, '/app') r;
select is(pg_temp.res('app')->'result',
  '{"path": "/app", "pageviews": 2, "visits": 2,
    "from": [{"path": null, "source": "direto", "count": 1}, {"path": "/", "source": null, "count": 1}],
    "to": [{"path": null, "count": 2}],
    "clicks": [{"target": "Entrar na lista de espera", "dest": "/app#lista", "clicks": 1, "visits": 1}],
    "depth": {"measured": 2, "d25": 2, "d50": 1, "d75": 1, "d100": 0}}'::jsonb,
  'admin_visit_page: de onde vêm, para onde vão, onde clicam e até onde rolam');
insert into pg_temp.res select 'inicio', to_jsonb(r) from public.admin_visit_page(pg_temp.uid('vadm'), 7, '/') r;
select is(pg_temp.res('inicio')->'result'->'to', '[{"path": "/app", "count": 1}, {"path": "/loja", "count": 1}]'::jsonb,
  'admin_visit_page: da inicial (recarregada) seguem para o app e para a loja');
select pg_temp.assert('admin_visit_page: quem não é admin não vê',
  (select outcome = 'forbidden' and result is null from public.admin_visit_page(pg_temp.uid('vcomum'), 7, '/app')));
select pg_temp.expect('admin_visit_page: caminho sem /', format($q$select * from public.admin_visit_page(%L, 7, 'app')$q$, pg_temp.uid('vadm')), 'KT001');
select pg_temp.expect_as('admin_visit_page: anon não executa', 'anon', format($q$select * from public.admin_visit_page(%L, 7, '/app')$q$, pg_temp.uid('vadm')), '42501');

-- ===== uso da infraestrutura: o tipo "visits" ======================================================================
do $$ begin perform public.record_api_usage('visits'); end $$;
select pg_temp.assert('record_api_usage aceita "visits" e admin_usage_metrics mostra o tipo',
  (select (r.result->'by_area'->>'visits')::int >= 1 from public.admin_usage_metrics(pg_temp.uid('vadm'), 7) r));

select * from finish();
rollback;
