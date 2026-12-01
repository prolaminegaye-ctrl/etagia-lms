import { createClient } from '@supabase/supabase-js'
import type { NextRequest } from 'next/server'
import { AI_FEATURES_DISABLED, aiDisabledResponse, rateLimit, sameOriginOnly } from '@/lib/security'

export async function POST(request: NextRequest) {
  const guard = sameOriginOnly(request) ?? rateLimit(request, 8)
  if (guard) return guard
  if (AI_FEATURES_DISABLED) return aiDisabledResponse()

  const authorization = request.headers.get('authorization')
  if (!authorization?.startsWith('Bearer ')) return Response.json({ error: 'Connexion requise.' }, { status: 401 })

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const publicKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  if (!url || !publicKey) return Response.json({ error: 'Voix indisponible.' }, { status: 503 })

  try {
    const supabase = createClient(url, publicKey, { auth: { persistSession: false, autoRefreshToken: false } })
    const { data, error } = await supabase.auth.getUser(authorization.slice(7))
    if (error || !data.user) return Response.json({ error: 'Connexion requise.' }, { status: 401 })

    const body = await request.json().catch(() => null)
    const input = typeof body?.text === 'string' ? body.text.trim() : ''
    const wolof = body?.language === 'wo'
    if (!input || input.length > (wolof ? 300 : 2000)) return Response.json({ error: 'Texte invalide.' }, { status: 400 })

    const apiKey = wolof ? process.env.SOYNADE_API_KEY : process.env.OPENAI_API_KEY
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
      signal: AbortSignal.timeout(20000),
    })

    if (audio.ok && audio.body) {
      return new Response(audio.body, { headers: { 'Content-Type': 'audio/mpeg', 'Cache-Control': 'private, no-store' } })
    }
  } catch {
    // Le navigateur peut prendre le relais si le service vocal est indisponible.
  }

  return Response.json({ error: 'Voix indisponible.' }, { status: 502 })
}
