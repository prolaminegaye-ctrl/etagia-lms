/** Message lisible pour l'utilisateur : jamais la réponse brute du fournisseur. */
export function friendlyOpenAIError(status: number): string {
  if (status === 401 || status === 403) return "Le service d'IA n'est pas disponible : la clé d'accès configurée sur le serveur est refusée. L'administrateur doit la renouveler."
  if (status === 429) return "Le service d'IA reçoit trop de demandes. Réessayez dans une minute."
  if (status === 400) return "La demande n'a pas pu être traitée (document trop long ou illisible ?). Raccourcissez-le et réessayez."
  if (status >= 500) return "Le service d'IA est momentanément indisponible. Réessayez dans un instant."
  return "Le service d'IA n'a pas répondu. Réessayez."
}

export type AIBlock =
  | { type: 'text'; text: string }
  | { type: 'document'; source: { type: 'base64'; media_type: 'application/pdf'; data: string }; title?: string }

export type AIMessage = { role: 'user' | 'assistant'; content: string | AIBlock[] }

export function requestOpenAI(opts: { system: string; messages: AIMessage[]; maxTokens: number; stream?: boolean; json?: boolean; language?: 'fr' | 'wo' }) {
  const apiKey = process.env.OPENAI_API_KEY?.trim()
  if (!apiKey) return Promise.resolve(new Response(null, { status: 503 }))
  const input = opts.messages.map(message => ({
    role: message.role,
    content: typeof message.content === 'string' ? message.content : message.content.flatMap<{ type: string; text?: string; filename?: string; file_data?: string }>(block => {
      if (message.role === 'assistant') return block.type === 'text' ? [{ type: 'output_text', text: block.text }] : []
      if (block.type === 'text') return [{ type: 'input_text', text: block.text }]
      if (block.type !== 'document' || block.source?.media_type !== 'application/pdf' || !/^[A-Za-z0-9+/=]+$/.test(block.source.data)) return []
      const name = block.title?.slice(0, 120) || 'document'
      return [{ type: 'input_file', filename: name.endsWith('.pdf') ? name : name + '.pdf', file_data: 'data:application/pdf;base64,' + block.source.data }]
    }),
  })).filter(message => message.content.length > 0)
  return fetch('https://api.openai.com/v1/responses', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + apiKey },
    body: JSON.stringify({
      model: process.env.OPENAI_MODEL?.trim() || 'gpt-6-luna',
      instructions: opts.system + (opts.language === 'wo' ? '\nÉcris dans un wolof naturel et direct.' : '\nÉcris dans un français direct et naturel.') + ' Utilise des exemples concrets quand ils aident. Évite les introductions de remplissage, les formules répétitives, les émojis décoratifs et toute mention de l’outil générateur. Conserve les sources utiles et respecte le format demandé.',
      input, max_output_tokens: opts.maxTokens,
      stream: opts.stream ?? false, store: false,
      ...(opts.json && { text: { format: { type: 'json_object' } } }),
    }),
    signal: AbortSignal.timeout(90_000),
  })
}

export async function readOpenAIText(response: Response): Promise<string> {
  const data = await response.json() as { status?: string; output?: {type: string; content?: {type: string; text?: string}[]}[] }
  if (data.status !== 'completed') return ''
  return (data.output ?? []).filter(item => item.type === 'message')
    .flatMap(item => item.content ?? []).filter(item => item.type === 'output_text')
    .map(item => item.text ?? '').join('').trim()
}

export async function callOpenAI(opts: {
  system: string; messages: AIMessage[]; maxTokens?: number
}): Promise<{ ok: true; text: string } | { ok: false; status: number; error: string }> {
  const res = await requestOpenAI({ ...opts, maxTokens: opts.maxTokens ?? 3000 })
  if (!res.ok) return { ok: false, status: res.status, error: friendlyOpenAIError(res.status) }
  const text = await readOpenAIText(res)
  if (!text) return { ok: false, status: 502, error: "Réponse vide ou incomplète de l’IA — réessayez." }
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
