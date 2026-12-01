-- 30_lista_espera_app: a lista de espera do app (keytotwo.com.br/app; migração 20261130120000 e, sem o celular e o tempo
-- juntos, 20261201120000 e 20261201120100): um cadastro por e-mail, repetir não muda nada, as restrições da tabela e
-- quem pode chamar a função. Roda com `supabase test db` (pgTAP). Dados de teste só existem dentro da transação.
begin;
create extension if not exists pgtap with schema extensions;
select * from no_plan();

\ir helpers/base.psql

-- o primeiro cadastro, com o e-mail e o nome por normalizar
select is(public.join_app_waitlist('  Ana@PGTAP.test ', ' Ana ', 'lista-app-2026-11-30', '{"utm_source":"instagram"}'),
  'created', 'primeiro cadastro: created');
select is((select row(email, name, consent_version, origin)::text from private.app_waitlist where email = 'ana@pgtap.test'),
  row('ana@pgtap.test', 'Ana', 'lista-app-2026-11-30', '{"utm_source": "instagram"}'::jsonb)::text,
  'grava o e-mail em minúsculas, o nome sem espaços nas pontas e a origem');
select ok((select consented_at is not null and created_at is not null from private.app_waitlist where email = 'ana@pgtap.test'),
  'guarda a data do cadastro e a do aceite');

-- repetir o e-mail (com outra caixa e outros dados) não duplica nem muda nada
select is(public.join_app_waitlist('ana@pgtap.test', 'Outra', 'lista-app-2026-11-30', '{}'), 'existing', 'repetido: existing');
select is(public.join_app_waitlist('ANA@pgtap.TEST', 'Outra', 'lista-app-2026-11-30', '{}'), 'existing', 'repetido com outra caixa: existing');
select is((select count(*)::int from private.app_waitlist where email = 'ana@pgtap.test'), 1, 'um cadastro por e-mail');
select is((select name from private.app_waitlist where email = 'ana@pgtap.test'), 'Ana', 'o repetido não muda o primeiro');

-- origem nula vira objeto vazio
select is(public.join_app_waitlist('bia@pgtap.test', 'Bia', 'lista-app-2026-11-30', null), 'created', 'sem origem');
select is((select origin from private.app_waitlist where email = 'bia@pgtap.test'), '{}'::jsonb, 'origem vazia');

-- sem o celular e o tempo juntos (responsável, 2026-12-01): nem as colunas nem a função antiga ficaram
select hasnt_column('private', 'app_waitlist', 'platform', 'a lista não guarda o celular');
select hasnt_column('private', 'app_waitlist', 'together', 'a lista não guarda o tempo juntos');
select is((select array_agg(pg_get_function_identity_arguments(p.oid)) from pg_proc p
  where p.proname = 'join_app_waitlist' and p.pronamespace = 'public'::regnamespace),
  array['p_email text, p_name text, p_consent_version text, p_origin jsonb'], 'uma função só, sem o celular e o tempo juntos');

-- restrições: o banco recusa o que a api já recusa
select pg_temp.expect('e-mail sem @', $q$select public.join_app_waitlist('semarroba.test', 'C', 'v', '{}')$q$, '23514');
select pg_temp.expect('nome vazio', $q$select public.join_app_waitlist('c3@pgtap.test', '  ', 'v', '{}')$q$, '23514');
select pg_temp.expect('nome com mais de 80', format($q$select public.join_app_waitlist('c4@pgtap.test', %L, 'v', '{}')$q$, repeat('a', 81)), '23514');
select pg_temp.expect('origem que não é objeto', $q$select public.join_app_waitlist('c5@pgtap.test', 'C', 'v', '[]')$q$, '23514');
select pg_temp.expect('sem versão do aceite', $q$select public.join_app_waitlist('c6@pgtap.test', 'C', null, '{}')$q$, '23502');

-- só a api (service_role) chama a função; a tabela não abre para ninguém
select pg_temp.expect_as('anon não chama join_app_waitlist', 'anon',
  $q$select public.join_app_waitlist('d1@pgtap.test', 'D', 'v', '{}')$q$, '42501');
select pg_temp.expect_as('authenticated não chama join_app_waitlist', 'authenticated',
  $q$select public.join_app_waitlist('d2@pgtap.test', 'D', 'v', '{}')$q$, '42501');
select pg_temp.expect_as('service_role chama join_app_waitlist', 'service_role',
  $q$select public.join_app_waitlist('d3@pgtap.test', 'D', 'v', '{}')$q$, 'OK');
select pg_temp.expect_as('service_role não lê a tabela direto', 'service_role', $q$select count(*) from private.app_waitlist$q$, '42501');
select pg_temp.expect_as('anon não lê a tabela', 'anon', $q$select count(*) from private.app_waitlist$q$, '42501');

select * from finish();
rollback;
