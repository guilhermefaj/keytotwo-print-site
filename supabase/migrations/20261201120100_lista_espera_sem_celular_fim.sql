-- Lista de espera do app sem o celular e sem o tempo juntos, passo 2 de 2 (ver 20261201120000): com a api nova no ar,
-- sai a função antiga e saem as duas colunas (as restrições delas saem junto). Não há o que guardar: ninguém tinha se
-- cadastrado quando o formulário deixou de perguntar (responsável, 2026-12-01).
drop function public.join_app_waitlist(text, text, text, text, text, jsonb);
alter table private.app_waitlist drop column platform, drop column together;
