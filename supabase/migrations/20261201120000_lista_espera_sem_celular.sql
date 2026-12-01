-- Lista de espera do app sem o celular e sem o tempo juntos (responsável, 2026-12-01: o formulário não pergunta mais).
-- Passo 1 de 2, para o formulário no ar não falhar na troca: a função nova (e-mail, nome, aceite e origem) entra ao
-- lado da antiga, que a api em uso ainda chama até a versão nova subir; o celular deixa de ser obrigatório para a nova
-- poder gravar sem ele. O passo 2 (20261201120100) tira a função antiga e as duas colunas.
alter table private.app_waitlist alter column platform drop not null;

create function public.join_app_waitlist(p_email text, p_name text, p_consent_version text, p_origin jsonb)
  returns text
language plpgsql security definer set search_path = '' as $$
begin
  insert into private.app_waitlist (email, name, consent_version, origin)
  values (lower(btrim(p_email)), btrim(p_name), p_consent_version, coalesce(p_origin, '{}'::jsonb))
  on conflict (email) do nothing;
  return case when found then 'created' else 'existing' end;
end $$;

revoke all on function public.join_app_waitlist(text, text, text, jsonb) from public, anon, authenticated, service_role;
grant execute on function public.join_app_waitlist(text, text, text, jsonb) to service_role;
