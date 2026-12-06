import { z } from 'zod'
import { modules } from './catalogue-modules'

const previewDuration = 48 * 60 * 60 * 1000
const short = z.string().trim().min(1).max(500)
const paragraph = z.string().trim().min(1).max(2500)
const config = z.object({
  opensAt: z.iso.datetime(),
  formation: short, title: short, objective: short,
  concepts: z.array(z.object({ term: short, lesson: paragraph }).strict()).min(1).max(4),
  case: paragraph, question: paragraph, solution: paragraph,
}).strict()

export type CataloguePilot = {
  closesAt: number
  cards: { title: string; duration: string; theme: string }[]
  sample: Omit<z.infer<typeof config>, 'opensAt'>
}

function formatPilot(parsed: unknown, now: number): CataloguePilot | null {
  const validated = config.safeParse(parsed)
  if (!validated.success) return null
  const { opensAt, ...sample } = validated.data
  const start = Date.parse(opensAt)
  const closesAt = start + previewDuration
  if (!Number.isFinite(start) || now < start || now >= closesAt) return null
  return {
    closesAt,
    cards: modules.map(([, title, duration, theme]) => ({ title, duration, theme })),
    sample,
  }
}

/** Uniquement côté serveur, une fois que le compte et ses droits ont été vérifiés. */
export async function activeCataloguePilot(loadPrivate: () => Promise<unknown>, now = Date.now()): Promise<CataloguePilot | null> {
  const local = process.env.ETAGIA_CATALOGUE_PILOT_EXCERPT_202612
  if (local) {
    try { return formatPilot(JSON.parse(local), now) } catch { return null }
  }
  try { return formatPilot(await loadPrivate(), Math.max(now, Date.now())) } catch { return null }
}
