-- Lista de espera do app no admin (responsável, 2026-12-01): em Usuários › Lista do app, a equipe vê quem entrou na lista
-- de keytotwo.com.br/app (busca pelo nome ou pelo e-mail, 50 por página, a mais nova primeiro), baixa a planilha e tira
-- alguém da lista (o pedido para sair da Política de privacidade › Lista de espera do app). Só admin com o segundo fator
-- (a api confere a sessão; aqui, private.confirmed_admin). Baixar e tirar ficam no histórico do admin
-- (private.admin_events), sem o nome nem o e-mail de quem saiu: só o id do cadastro e o motivo.

alter table private.admin_events drop constraint admin_events_action_check;
alter table private.admin_events add constraint admin_events_action_check check (action in (
  'blog_create', 'blog_update', 'blog_publish', 'blog_unpublish', 'blog_delete', 'blog_image', 'blog_image_delete',
  'user_gift', 'user_revoke', 'user_resend', 'user_newsletter_off', 'user_block', 'user_unblock', 'user_export', 'user_delete',
  'user_admin_grant', 'user_admin_revoke', 'order_refund', 'order_reconcile', 'alert_resolve',
  'product_status', 'product_price', 'product_list_price', 'pack_add_game', 'pack_remove_game',
  'discount_create', 'discount_state', 'partner_save', 'partner_payout',
  'app_waitlist_export', 'app_waitlist_remove'));

-- A lista: total, quantos nos últimos 7 dias, quantos batem com a busca e a página pedida.
create function public.admin_app_waitlist(p_user_id uuid, p_query text, p_offset integer)
  returns table (outcome text, result jsonb)
language plpgsql stable security definer set search_path = '' as $$
declare
  v_query text := nullif(lower(btrim(coalesce(p_query, ''))), '');
begin
  if p_user_id is null or p_offset is null or p_offset not between 0 and 1000000 or char_length(coalesce(p_query, '')) > 200 then
    raise exception 'admin_app_waitlist: argumentos inválidos' using errcode = 'KT001';
  end if;
  if not private.confirmed_admin(p_user_id) then
    return query select 'forbidden'::text, null::jsonb;
    return;
  end if;

  return query
  with chosen as (
    select w.id, w.name, w.email, w.created_at, w.origin
      from private.app_waitlist w
     where v_query is null or position(v_query in w.email) > 0 or position(v_query in lower(w.name)) > 0
  )
  select 'ok'::text, jsonb_build_object(
    'total', (select count(*) from private.app_waitlist),
    'last_7_days', (select count(*) from private.app_waitlist where created_at > now() - interval '7 days'),
    'matching', (select count(*) from chosen),
    'offset', p_offset,
    'limit', 50,
    'entries', coalesce((select jsonb_agg(jsonb_build_object('id', c.id, 'name', c.name, 'email', c.email, 'created_at', c.created_at, 'origin', c.origin)
        order by c.created_at desc, c.id)
      from (select * from chosen order by created_at desc, id limit 50 offset p_offset) c), '[]'::jsonb));
end $$;

-- A planilha: a lista toda, do primeiro cadastro ao último, com o aceite. Fica no histórico (quantos saíram nela).
create function public.admin_app_waitlist_export(p_user_id uuid)
  returns table (outcome text, entries jsonb)
language plpgsql security definer set search_path = '' as $$
declare
  v_entries jsonb;
begin
  if p_user_id is null then
    raise exception 'admin_app_waitlist_export: argumentos obrigatórios' using errcode = 'KT001';
  end if;
  if not private.confirmed_admin(p_user_id) then
    return query select 'forbidden'::text, null::jsonb;
    return;
  end if;
  select coalesce(jsonb_agg(jsonb_build_object('name', w.name, 'email', w.email, 'created_at', w.created_at, 'consented_at', w.consented_at,
           'consent_version', w.consent_version, 'origin', w.origin) order by w.created_at, w.id), '[]'::jsonb)
    into v_entries
    from private.app_waitlist w;
  insert into private.admin_events (user_id, action, details)
  values (p_user_id, 'app_waitlist_export', jsonb_build_object('count', jsonb_array_length(v_entries)));
  return query select 'ok'::text, v_entries;
end $$;

-- Tirar da lista, com o motivo: o cadastro é apagado de vez (nome, e-mail, aceite e origem).
create function public.admin_app_waitlist_remove(p_user_id uuid, p_id uuid, p_reason text)
  returns table (outcome text)
language plpgsql security definer set search_path = '' as $$
declare
  v_reason text;
begin
  if p_user_id is null or p_id is null then
    raise exception 'admin_app_waitlist_remove: argumentos obrigatórios' using errcode = 'KT001';
  end if;
  v_reason := private.admin_reason(p_reason);
  if not private.confirmed_admin(p_user_id) then
    return query select 'forbidden'::text;
    return;
  end if;
  delete from private.app_waitlist where id = p_id;
  if not found then
    return query select 'not_found'::text;
    return;
  end if;
  insert into private.admin_events (user_id, action, target_id, details)
  values (p_user_id, 'app_waitlist_remove', p_id, jsonb_build_object('reason', v_reason));
  return query select 'ok'::text;
end $$;

revoke all on function public.admin_app_waitlist(uuid, text, integer) from public, anon, authenticated, service_role;
revoke all on function public.admin_app_waitlist_export(uuid) from public, anon, authenticated, service_role;
revoke all on function public.admin_app_waitlist_remove(uuid, uuid, text) from public, anon, authenticated, service_role;
grant execute on function public.admin_app_waitlist(uuid, text, integer) to service_role;
grant execute on function public.admin_app_waitlist_export(uuid) to service_role;
grant execute on function public.admin_app_waitlist_remove(uuid, uuid, text) to service_role;
