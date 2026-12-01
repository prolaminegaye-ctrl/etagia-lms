// lib/ia/sources.ts — Documents de référence fournis par l'utilisateur
// (génération ancrée dans ses propres documents), partagés par les routes IA.
import type { ClaudeBlock } from './claude'

export const MAX_BODY_BYTES = 4_400_000 // limite Vercel ≈ 4,5 Mo
const MAX_TEXT_PER_SOURCE = 60_000
const MAX_TEXT_TOTAL = 120_000
const MAX_SOURCES = 6

export type Source =
  | { name: string; kind: 'text'; text: string }
  | { name: string; kind: 'pdf'; data: string }

/** Renvoie les sources nettoyées, ou un message d'erreur lisible. Liste vide si aucune source. */
export function sanitizeSources(raw: unknown): Source[] | string {
  if (raw === undefined || raw === null) return []
  if (!Array.isArray(raw)) return 'Documents invalides.'
  if (raw.length > MAX_SOURCES) return `Maximum ${MAX_SOURCES} documents à la fois.`
  const out: Source[] = []
  let totalText = 0
  for (const s of raw) {
    const name = String(s?.name ?? 'document').slice(0, 120)
    if (s?.kind === 'pdf') {
      const data = String(s?.data ?? '')
      if (!data || !/^[A-Za-z0-9+/=]+$/.test(data)) return `PDF illisible : ${name}`
      out.push({ name, kind: 'pdf', data })
    } else {
      const text = String(s?.text ?? '').slice(0, MAX_TEXT_PER_SOURCE)
      if (!text.trim()) return `Document vide : ${name}`
      totalText += text.length
      if (totalText > MAX_TEXT_TOTAL) return 'Documents trop volumineux : retirez-en un ou raccourcissez-le.'
      out.push({ name, kind: 'text', text })
    }
  }
  return out
}

export function sourceBlocks(sources: Source[]): ClaudeBlock[] {
  return sources.map(s => s.kind === 'pdf'
    ? { type: 'document', title: s.name, source: { type: 'base64', media_type: 'application/pdf', data: s.data } } as ClaudeBlock
    : { type: 'text', text: `=== DOCUMENT DE RÉFÉRENCE : ${s.name} ===\n${s.text}\n=== FIN : ${s.name} ===` } as ClaudeBlock)
}
