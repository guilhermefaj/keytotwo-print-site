-- 30_lista_espera_app: a migração 20261130120000 (lista de espera do app, keytotwo.com.br/app): um cadastro por e-mail,
-- repetir não muda nada, as restrições da tabela e quem pode chamar a função. Roda com `supabase test db` (pgTAP).
-- Dados de teste só existem dentro da transação.
begin;
create extension if not exists pgtap with schema extensions;
select * from no_plan();

\ir helpers/base.psql

-- o primeiro cadastro, com o e-mail e o nome por normalizar
select is(public.join_app_waitlist('  Ana@PGTAP.test ', ' Ana ', 'android', '1to3', 'lista-app-2026-11-30', '{"utm_source":"instagram"}'),
  'created', 'primeiro cadastro: created');
select is((select row(email, name, platform, together, consent_version, origin)::text from private.app_waitlist where email = 'ana@pgtap.test'),
  row('ana@pgtap.test', 'Ana', 'android', '1to3', 'lista-app-2026-11-30', '{"utm_source": "instagram"}'::jsonb)::text,
  'grava o e-mail em minúsculas, o nome sem espaços nas pontas e a origem');
select ok((select consented_at is not null and created_at is not null from private.app_waitlist where email = 'ana@pgtap.test'),
  'guarda a data do cadastro e a do aceite');

-- repetir o e-mail (com outra caixa e outros dados) não duplica nem muda nada
select is(public.join_app_waitlist('ana@pgtap.test', 'Outra', 'ios', null, 'lista-app-2026-11-30', '{}'), 'existing', 'repetido: existing');
select is(public.join_app_waitlist('ANA@pgtap.TEST', 'Outra', 'ios', null, 'lista-app-2026-11-30', '{}'), 'existing', 'repetido com outra caixa: existing');
select is((select count(*)::int from private.app_waitlist where email = 'ana@pgtap.test'), 1, 'um cadastro por e-mail');
select is((select name || '/' || platform from private.app_waitlist where email = 'ana@pgtap.test'), 'Ana/android', 'o repetido não muda o primeiro');

-- opcional vazio vira nulo; origem nula vira objeto vazio
select is(public.join_app_waitlist('bia@pgtap.test', 'Bia', 'ios', '', 'lista-app-2026-11-30', null), 'created', 'sem tempo juntos nem origem');
select is((select row(together, origin)::text from private.app_waitlist where email = 'bia@pgtap.test'), row(null::text, '{}'::jsonb)::text,
  'tempo juntos nulo e origem vazia');

-- restrições: o banco recusa o que a api já recusa
select pg_temp.expect('celular fora da lista', $q$select public.join_app_waitlist('c1@pgtap.test', 'C', 'windows', null, 'v', '{}')$q$, '23514');
select pg_temp.expect('tempo juntos fora da lista', $q$select public.join_app_waitlist('c2@pgtap.test', 'C', 'ios', '5anos', 'v', '{}')$q$, '23514');
select pg_temp.expect('e-mail sem @', $q$select public.join_app_waitlist('semarroba.test', 'C', 'ios', null, 'v', '{}')$q$, '23514');
select pg_temp.expect('nome vazio', $q$select public.join_app_waitlist('c3@pgtap.test', '  ', 'ios', null, 'v', '{}')$q$, '23514');
select pg_temp.expect('nome com mais de 80', format($q$select public.join_app_waitlist('c4@pgtap.test', %L, 'ios', null, 'v', '{}')$q$, repeat('a', 81)), '23514');
select pg_temp.expect('origem que não é objeto', $q$select public.join_app_waitlist('c5@pgtap.test', 'C', 'ios', null, 'v', '[]')$q$, '23514');
select pg_temp.expect('sem versão do aceite', $q$select public.join_app_waitlist('c6@pgtap.test', 'C', 'ios', null, null, '{}')$q$, '23502');

-- só a api (service_role) chama a função; a tabela não abre para ninguém
select pg_temp.expect_as('anon não chama join_app_waitlist', 'anon',
  $q$select public.join_app_waitlist('d1@pgtap.test', 'D', 'ios', null, 'v', '{}')$q$, '42501');
select pg_temp.expect_as('authenticated não chama join_app_waitlist', 'authenticated',
  $q$select public.join_app_waitlist('d2@pgtap.test', 'D', 'ios', null, 'v', '{}')$q$, '42501');
select pg_temp.expect_as('service_role chama join_app_waitlist', 'service_role',
  $q$select public.join_app_waitlist('d3@pgtap.test', 'D', 'ios', null, 'v', '{}')$q$, 'OK');
select pg_temp.expect_as('service_role não lê a tabela direto', 'service_role', $q$select count(*) from private.app_waitlist$q$, '42501');
select pg_temp.expect_as('anon não lê a tabela', 'anon', $q$select count(*) from private.app_waitlist$q$, '42501');

select * from finish();
rollback;
