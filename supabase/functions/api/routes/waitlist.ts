import { rpc } from '../../_shared/admin.ts'
import { env } from '../../_shared/env.ts'
import { HttpError, json, readJsonObject } from '../../_shared/http.ts'
import { readWaitlist, waitlistConsentVersion, waitlistHoneypot } from '../../_shared/waitlist-rules.ts'

// POST /app-waitlist { name, email, platform, together?, consent: true, origin?, kito? } → { community_url }
// Lista de espera do app KeyToTwo (responsável, 2026-11-30), o formulário de keytotwo.com.br/app. Pública, sem conta.
// Um cadastro por e-mail: repetir não duplica nem muda o que já está lá, e a resposta é a mesma (não revela quem já
// está na lista). O aceite vale a partir de agora, com a versão do texto. O convite do grupo do WhatsApp só sai depois
// do cadastro e vem do segredo da função, nunca do site. Contra robô: o campo isca (kito) e o limite por visitante
// (_shared/rate-limit.ts); quem preenche a isca recebe a mesma resposta, sem gravar nada e sem o convite.
export async function joinAppWaitlist(req: Request): Promise<Response> {
  const body = await readJsonObject(req)
  if (typeof body[waitlistHoneypot] === 'string' && body[waitlistHoneypot] !== '') return json({ community_url: null })
  const read = readWaitlist(body)
  if ('field' in read) throw new HttpError(400, 'INVALID_REQUEST', 'Confira os campos da lista de espera.', { details: { field: read.field } })
  const { entry } = read
  await rpc('join_app_waitlist', {
    p_email: entry.email,
    p_name: entry.name,
    p_platform: entry.platform,
    p_together: entry.together,
    p_consent_version: waitlistConsentVersion,
    p_origin: entry.origin,
  })
  return json({ community_url: env.communityUrl() })
}
