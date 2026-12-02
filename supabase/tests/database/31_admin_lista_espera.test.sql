-- 31_admin_lista_espera: a lista de espera do app no admin (migração 20261201180000): a lista com busca e páginas, a
-- planilha e tirar da lista, só para admin, com o histórico do admin. Roda com `supabase test db` (pgTAP). Dados de
-- teste só existem dentro da transação (rollback no fim).
begin;
create extension if not exists pgtap with schema extensions;
select * from no_plan();

\ir helpers/base.psql
\ir helpers/fixtures.psql

-- ===== fixtures: um admin, uma conta comum e 53 cadastros (o mais novo, Zélia, há 1 hora; 3 de 10 dias atrás) =========
do $$
begin
  perform pg_temp.mk_user('wadm');
  update auth.users set raw_app_meta_data = jsonb_build_object('provider', 'email', 'admin', true) where id = pg_temp.uid('wadm');
  perform pg_temp.mk_user('wcomum');
  insert into private.app_waitlist (email, name, consent_version, origin, created_at, consented_at)
  select format('pessoa%s@pgtap.test', n), format('Pessoa %s', n), 'lista-app-2026-11-30', '{}'::jsonb,
         now() - make_interval(hours => 2 + n), now() - make_interval(hours => 2 + n)
    from generate_series(1, 49) n;
  insert into private.app_waitlist (email, name, consent_version, origin, created_at, consented_at)
  select format('antiga%s@pgtap.test', n), format('Antiga %s', n), 'lista-app-2026-11-30', '{}'::jsonb, now() - interval '10 days', now() - interval '10 days'
    from generate_series(1, 3) n;
  insert into private.app_waitlist (email, name, consent_version, origin, created_at, consented_at)
  values ('zelia@pgtap.test', 'Zélia Souza', 'lista-app-2026-11-30', '{"utm_source":"instagram","utm_medium":"bio"}', now() - interval '1 hour', now() - interval '1 hour');
end $$;

create temp table res (k text primary key, j jsonb);
create function pg_temp.res(p_k text) returns jsonb language sql as $$ select j from pg_temp.res where k = p_k $$;

-- ===== a lista =======================================================================================================
insert into pg_temp.res select 'p1', to_jsonb(l) from public.admin_app_waitlist(pg_temp.uid('wadm'), null, 0) l;
select is(pg_temp.res('p1')->>'outcome', 'ok', 'admin vê a lista');
select is((pg_temp.res('p1')->'result'->>'total')::int, 53, 'o total é a lista toda');
select is((pg_temp.res('p1')->'result'->>'last_7_days')::int, 50, 'nos últimos 7 dias: sem os 3 de 10 dias atrás');
select is((pg_temp.res('p1')->'result'->>'matching')::int, 53, 'sem busca, todos batem');
select is(jsonb_array_length(pg_temp.res('p1')->'result'->'entries'), 50, '50 por página');
select is(pg_temp.res('p1')->'result'->'entries'->0->>'name', 'Zélia Souza', 'o cadastro mais novo primeiro');
select is(pg_temp.res('p1')->'result'->'entries'->0->'origin', '{"utm_source":"instagram","utm_medium":"bio"}'::jsonb, 'com a origem do link');
select is((select array_agg(k order by k) from jsonb_object_keys(pg_temp.res('p1')->'result'->'entries'->0) k),
  array['created_at', 'email', 'id', 'name', 'origin'], 'cada cadastro: id, nome, e-mail, data e origem');

insert into pg_temp.res select 'p2', to_jsonb(l) from public.admin_app_waitlist(pg_temp.uid('wadm'), null, 50) l;
select is(jsonb_array_length(pg_temp.res('p2')->'result'->'entries'), 3, 'a segunda página tem o resto');
select ok((select bool_and(e->>'name' like 'Antiga %') from jsonb_array_elements(pg_temp.res('p2')->'result'->'entries') e), 'os mais antigos no fim');

insert into pg_temp.res select 'busca-nome', to_jsonb(l) from public.admin_app_waitlist(pg_temp.uid('wadm'), '  zÉLIA ', 0) l;
select is((pg_temp.res('busca-nome')->'result'->>'matching')::int, 1, 'busca pelo nome, sem diferença de maiúsculas');
select is((pg_temp.res('busca-nome')->'result'->>'total')::int, 53, 'o total continua o da lista toda');
insert into pg_temp.res select 'busca-email', to_jsonb(l) from public.admin_app_waitlist(pg_temp.uid('wadm'), 'ANTIGA', 0) l;
select is((pg_temp.res('busca-email')->'result'->>'matching')::int, 3, 'busca pelo e-mail ou pelo nome');

select is((select outcome from public.admin_app_waitlist(pg_temp.uid('wcomum'), null, 0)), 'forbidden', 'conta comum: forbidden');
select pg_temp.expect('página negativa', $q$select * from public.admin_app_waitlist(pg_temp.uid('wadm'), null, -1)$q$, 'KT001');
select pg_temp.expect('busca longa demais', format($q$select * from public.admin_app_waitlist(pg_temp.uid('wadm'), %L, 0)$q$, repeat('a', 201)), 'KT001');

-- ===== a planilha ====================================================================================================
insert into pg_temp.res select 'csv', to_jsonb(e) from public.admin_app_waitlist_export(pg_temp.uid('wadm')) e;
select is(pg_temp.res('csv')->>'outcome', 'ok', 'admin baixa a planilha');
select is(jsonb_array_length(pg_temp.res('csv')->'entries'), 53, 'a planilha tem a lista toda');
select ok(pg_temp.res('csv')->'entries'->0->>'name' like 'Antiga %' and pg_temp.res('csv')->'entries'->52->>'name' = 'Zélia Souza', 'do primeiro cadastro ao último');
select is((select array_agg(k order by k) from jsonb_object_keys(pg_temp.res('csv')->'entries'->0) k),
  array['consent_version', 'consented_at', 'created_at', 'email', 'name', 'origin'], 'com o aceite e a versão do texto');
select is((select details from private.admin_events where user_id = pg_temp.uid('wadm') and action = 'app_waitlist_export'),
  '{"count": 53}'::jsonb, 'fica no histórico do admin, com quantos saíram na planilha');
select is((select outcome from public.admin_app_waitlist_export(pg_temp.uid('wcomum'))), 'forbidden', 'conta comum: forbidden na planilha');
select is((select count(*)::int from private.admin_events where action = 'app_waitlist_export'), 1, 'a recusada não entra no histórico');

-- ===== tirar da lista ================================================================================================
select pg_temp.expect('sem motivo', $q$select * from public.admin_app_waitlist_remove(pg_temp.uid('wadm'), (select id from private.app_waitlist where email = 'zelia@pgtap.test'), 'x')$q$, 'KT001');
select is((select outcome from public.admin_app_waitlist_remove(pg_temp.uid('wcomum'), (select id from private.app_waitlist where email = 'zelia@pgtap.test'), 'Pediu para sair')),
  'forbidden', 'conta comum: forbidden ao tirar');
create temp table zelia as select id from private.app_waitlist where email = 'zelia@pgtap.test';
select is((select outcome from public.admin_app_waitlist_remove(pg_temp.uid('wadm'), (select id from zelia), '  Pediu para sair por e-mail  ')), 'ok', 'admin tira da lista');
select is((select count(*)::int from private.app_waitlist where email = 'zelia@pgtap.test'), 0, 'o cadastro sai de vez');
select is((select row(target_id, details)::text from private.admin_events where action = 'app_waitlist_remove'),
  row((select id from zelia), '{"reason": "Pediu para sair por e-mail"}'::jsonb)::text, 'o histórico guarda o id e o motivo, sem nome nem e-mail');
select is((select outcome from public.admin_app_waitlist_remove(pg_temp.uid('wadm'), (select id from zelia), 'De novo')), 'not_found', 'tirar de novo: not_found');
select is((select count(*)::int from private.admin_events where action = 'app_waitlist_remove'), 1, 'o not_found não entra no histórico');

-- ===== só a api (service_role) chama =================================================================================
select pg_temp.expect_as('anon não chama admin_app_waitlist', 'anon', $q$select * from public.admin_app_waitlist(gen_random_uuid(), null, 0)$q$, '42501');
select pg_temp.expect_as('authenticated não chama admin_app_waitlist_export', 'authenticated', $q$select * from public.admin_app_waitlist_export(gen_random_uuid())$q$, '42501');
select pg_temp.expect_as('authenticated não chama admin_app_waitlist_remove', 'authenticated', $q$select * from public.admin_app_waitlist_remove(gen_random_uuid(), gen_random_uuid(), 'motivo')$q$, '42501');

select * from finish();
rollback;
