import type { NextRequest } from 'next/server'
import { aiQuotaGuard } from '@/lib/etagia-access'
import { AI_FEATURES_DISABLED, aiDisabledResponse, sameOriginOnly } from '@/lib/security'
import { readOpenAIText, requestOpenAI } from '@/lib/ia/openai'
import { sitoeInstructions, sitoeOutput, sitoeRequest, trustedSitoeResources } from '@/lib/ia/sitoe'

export const maxDuration = 110
const noStore = { 'Cache-Control': 'private, no-store' }
const SIZE_LIMIT = 24 * 1024

function fail(error: string, status: number) {
  return Response.json({ error }, { status, headers: noStore })
}

export async function POST(request: NextRequest) {
  if (AI_FEATURES_DISABLED) return aiDisabledResponse()
  const originError = sameOriginOnly(request)
  if (originError) return originError
  if (!request.headers.get('authorization')?.startsWith('Bearer ')) {
    return fail('Connectez-vous avec une adresse vérifiée pour utiliser Sitoë.', 401)
  }

  if (Number(request.headers.get('content-length')) > SIZE_LIMIT) {
    return fail('Cette demande est trop longue.', 413)
  }
  const raw = await request.text().catch(() => '')
  if (raw.length > SIZE_LIMIT) return fail('Cette demande est trop longue.', 413)
  let json: unknown
  try { json = JSON.parse(raw) } catch { return fail('Cette demande est illisible.', 400) }
  const parsed = sitoeRequest.safeParse(json)
  if (!parsed.success) return fail('Écrivez une question courte pour Sitoë.', 400)

  const quota = await aiQuotaGuard(request, 'sitoe')
  if (quota) return quota

  try {
    const response = await requestOpenAI({
      system: sitoeInstructions,
      messages: [{ role: 'user', content: JSON.stringify(parsed.data) }],
      maxTokens: 1100,
      json: true,
    })
    if (!response.ok) return fail('Sitoë est momentanément indisponible. Réessayez plus tard.', 503)
    const result = sitoeOutput.parse(JSON.parse(await readOpenAIText(response)))
    return Response.json({
      // Le texte n’est jamais rendu sous forme de HTML ou de liens.
      reply: result.reply,
      resources: trustedSitoeResources(result.resources),
    }, { headers: noStore })
  } catch {
    return fail('Sitoë n’a pas pu répondre. Réessayez dans un instant.', 502)
  }
}
