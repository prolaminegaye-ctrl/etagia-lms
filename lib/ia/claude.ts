// lib/ia/claude.ts — Appel Anthropic partagé par les nouvelles routes IA.
// Même approche que /api/ai-tutor et /api/ai-teacher-tools : fetch direct,
// clé lue dans l'environnement serveur, jamais exposée au navigateur.

export const CLAUDE_MODEL = 'claude-haiku-4-5-20251001'

/** Message lisible pour l'utilisateur : jamais la réponse brute du fournisseur. */
export function friendlyAnthropicError(status: number): string {
  if (status === 401 || status === 403) return "Le service d'IA n'est pas disponible : la clé d'accès configurée sur le serveur est refusée. L'administrateur doit la renouveler."
  if (status === 429) return "Le service d'IA reçoit trop de demandes. Réessayez dans une minute."
  if (status === 400) return "La demande n'a pas pu être traitée (document trop long ou illisible ?). Raccourcissez-le et réessayez."
  if (status >= 500) return "Le service d'IA est momentanément indisponible. Réessayez dans un instant."
  return "Le service d'IA n'a pas répondu. Réessayez."
}

export type ClaudeBlock =
  | { type: 'text'; text: string }
  | { type: 'document'; source: { type: 'base64'; media_type: 'application/pdf'; data: string }; title?: string }

export type ClaudeMessage = { role: 'user' | 'assistant'; content: string | ClaudeBlock[] }

export async function callClaude(opts: {
  system: string
  messages: ClaudeMessage[]
  maxTokens?: number
}): Promise<{ ok: true; text: string } | { ok: false; status: number; error: string }> {
  const apiKey = process.env.ANTHROPIC_API_KEY
  if (!apiKey) return { ok: false, status: 500, error: 'ANTHROPIC_API_KEY manquante' }

  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model: CLAUDE_MODEL,
      max_tokens: opts.maxTokens ?? 3000,
      system: opts.system,
      messages: opts.messages,
    }),
  })

  if (!res.ok) {
    const err = await res.text()
    console.error('Anthropic', res.status, err.slice(0, 300))
    return { ok: false, status: res.status, error: friendlyAnthropicError(res.status) }
  }
  const data = await res.json()
  const text = String(data?.content?.[0]?.text ?? '').trim()
  if (!text) return { ok: false, status: 502, error: "Réponse vide de l'IA — réessayez." }
  return { ok: true, text }
}

/** Extrait le premier objet JSON d'une réponse (tolère un texte ou des ``` autour). */
export function extractJson(text: string): unknown | null {
  const start = text.indexOf('{')
  const end = text.lastIndexOf('}')
  if (start === -1 || end <= start) return null
  try {
    return JSON.parse(text.slice(start, end + 1))
  } catch {
    return null
  }
}
