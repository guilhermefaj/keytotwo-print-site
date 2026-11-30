-- Lista de espera do app KeyToTwo (responsável, 2026-11-30): o formulário de keytotwo.com.br/app (POST /app-waitlist).
-- Quem quer o aviso do lançamento do app, sem precisar de conta na loja. Um cadastro por e-mail (em minúsculas): repetir
-- não duplica nem muda o que já está lá. Guarda a data do cadastro, a do aceite com a versão do texto, e de onde a pessoa
-- chegou (as marcas de campanha do link, sem dado pessoal). O e-mail do par não é pedido (LGPD: dado de outra pessoa).
-- Fica no esquema private: só a api grava, pela função abaixo; a leitura é pelo painel da Supabase.
create table private.app_waitlist (
  id              uuid        primary key default gen_random_uuid(),
  email           text        not null,
  name            text        not null,
  platform        text        not null,
  together        text,
  consent_version text        not null,
  consented_at    timestamptz not null default now(),
  origin          jsonb       not null default '{}'::jsonb,
  created_at      timestamptz not null default now(),
  constraint app_waitlist_email_key unique (email),
  constraint app_waitlist_email_check check (email = lower(btrim(email)) and char_length(email) between 6 and 254 and position('@' in email) > 1),
  constraint app_waitlist_name_check check (name = btrim(name) and char_length(name) between 1 and 80),
  constraint app_waitlist_platform_check check (platform in ('android', 'ios')),
  constraint app_waitlist_together_check check (together is null or together in ('lt1', '1to3', '3to10', 'gt10')),
  constraint app_waitlist_consent_check check (char_length(consent_version) between 1 and 40),
  constraint app_waitlist_origin_check check (jsonb_typeof(origin) = 'object' and pg_column_size(origin) <= 2048)
);
revoke all on table private.app_waitlist from public, anon, authenticated, service_role;

-- 'created' na primeira vez; 'existing' quando o e-mail já está na lista (nada muda). A api confere os campos antes
-- (supabase/functions/_shared/waitlist-rules.ts); aqui as restrições da tabela são a última barreira.
create function public.join_app_waitlist(p_email text, p_name text, p_platform text, p_together text, p_consent_version text, p_origin jsonb)
  returns text
language plpgsql security definer set search_path = '' as $$
begin
  insert into private.app_waitlist (email, name, platform, together, consent_version, origin)
  values (lower(btrim(p_email)), btrim(p_name), p_platform, nullif(p_together, ''), p_consent_version, coalesce(p_origin, '{}'::jsonb))
  on conflict (email) do nothing;
  return case when found then 'created' else 'existing' end;
end $$;

revoke all on function public.join_app_waitlist(text, text, text, text, text, jsonb) from public, anon, authenticated, service_role;
grant execute on function public.join_app_waitlist(text, text, text, text, text, jsonb) to service_role;
