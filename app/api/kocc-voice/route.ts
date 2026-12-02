import { aiQuotaGuard } from '@/lib/etagia-access'
import type { NextRequest } from 'next/server'
import { AI_FEATURES_DISABLED, aiDisabledResponse, sameOriginOnly } from '@/lib/security'

export const maxDuration = 60

export async function POST(request: NextRequest) {
  const guard = sameOriginOnly(request) ?? await aiQuotaGuard(request, 'voice')
  if (guard) return guard
  if (AI_FEATURES_DISABLED) return aiDisabledResponse()

  try {
    const body = await request.json().catch(() => null)
    const input = typeof body?.text === 'string' ? body.text.trim() : ''
    const wolof = body?.language === 'wo'
    if (!input || input.length > (wolof ? 300 : 2000)) return Response.json({ error: 'Texte invalide.' }, { status: 400 })

    const apiKey = wolof
      ? process.env.SOYNADE_API_KEY?.trim() || process.env.SOYNADE_API?.trim()
      : process.env.OPENAI_API_KEY?.trim()
    if (!apiKey) return Response.json({ error: 'Voix indisponible.' }, { status: 503 })

    const endpoint = wolof ? 'https://api.soynade.ai/v1/text-to-speech' : 'https://api.openai.com/v1/audio/speech'
    const options = wolof ? {
      model: 'oolel-voices-v2',
      reference_voice: 'male-1',
      language: 'wo',
      text: input,
      output_format: 'mp3',
    } : {
      model: 'gpt-4o-mini-tts',
      voice: 'onyx',
      input,
      response_format: 'mp3',
      instructions: 'Lis en français avec une voix masculine chaleureuse, expressive et naturelle, comme un mentor qui accompagne un apprenant. Adopte un débit conversationnel, marque des pauses légères et donne une intonation vivante aux questions.',
    }
    const audio = await fetch(endpoint, {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(options),
      signal: AbortSignal.timeout(wolof ? 50000 : 20000),
    })

    if (audio.ok && audio.body) {
      // Attendre le fichier complet avant d'envoyer un succès au lecteur.
      const bytes = await audio.arrayBuffer()
      if (bytes.byteLength > 0) {
        return new Response(bytes, { headers: { 'Content-Type': 'audio/mpeg', 'Cache-Control': 'private, no-store' } })
      }
    }
    console.warn('Kocc Barma : synthèse vocale indisponible', { provider: wolof ? 'soynade' : 'openai', status: audio.status })
  } catch (error) {
    if (error instanceof Error && error.name === 'TimeoutError') {
      console.warn('Kocc Barma : délai de synthèse dépassé')
      return Response.json({ error: 'La préparation de l’audio a pris trop de temps. Réessaie.' }, { status: 504 })
    }
    console.warn('Kocc Barma : échec de la synthèse vocale')
  }

  return Response.json({ error: 'Voix indisponible.' }, { status: 502 })
}
