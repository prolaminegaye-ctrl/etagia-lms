export const REVISION_FILE_BYTES = 1_000_000
export const REVISION_TEXT_LIMIT = 24_000
export const REVISION_GOAL_LIMIT = 500

export type RevisionTurn = {
  reply: string
  reference: string
  objectives: { label: string; achieved: boolean }[]
}

export function parseRevisionTurn(value: unknown): RevisionTurn | null {
  if (!value || typeof value !== 'object') return null
  const { reply, reference, objectives } = value as Partial<RevisionTurn>
  if (typeof reply !== 'string' || !reply.trim() || typeof reference !== 'string' || !reference.trim() ||
      !Array.isArray(objectives) || objectives.length < 1 || objectives.length > 4) return null
  if (objectives.some(item => !item || typeof item.label !== 'string' || !item.label.trim() || typeof item.achieved !== 'boolean')) return null
  return {
    reply: reply.trim().slice(0, 2400),
    reference: reference.trim().slice(0, 15_000),
    objectives: objectives.map(item => ({ label: item.label.trim().slice(0, 240), achieved: item.achieved })),
  }
}
