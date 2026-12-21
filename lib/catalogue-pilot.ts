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

const objectives: Record<string, string> = {
  'initiation-ia-responsable-unesco': 'Protéger les données, vérifier les réponses d’une IA et garder la décision humaine, à partir de situations adaptées aux apprenants et aux formateurs.',
  'formations/comprendre-ia': 'Identifier les usages et les limites de l’IA, puis formuler une consigne exploitable.',
  'formations/collaborer-ia': 'Répartir le travail entre l’IA et l’humain, puis contrôler le résultat.',
  'formations/ingenierie-pedagogique': 'Relier objectifs, activités, supports et modalités d’évaluation.',
  'formations/evaluer-ia': 'Concevoir une évaluation qui permette d’apprécier les acquis malgré l’assistance de l’IA.',
  'formations/gouvernance-charte': 'Définir des règles d’usage et clarifier les responsabilités dans une charte IA.',
  'formations/ia-responsable-5h': 'Repérer les risques d’un usage de l’IA et choisir des mesures pour les réduire.',
  'formations/ia-au-travail': 'Choisir des tâches professionnelles à assister et vérifier les résultats obtenus.',
  'formations/apprendre-avec-ia': 'Utiliser l’IA pour s’entraîner sans lui déléguer le raisonnement.',
  'formations/enseigner-avec-ia': 'Préparer un usage pédagogique de l’IA tout en gardant la maîtrise des décisions.',
  'parcours-ia-2h': 'Se repérer dans les compétences IA proposées par l’UNESCO et les relier à sa pratique.',
  'masterclass-ia': 'Explorer les usages de l’IA pour concevoir et animer une formation.',
  'defi-ia': 'Vérifier ses repères sur l’IA au moyen de questions de mise en situation.',
  'sciences-education-ia': 'Mobiliser les sciences de l’éducation pour concevoir, évaluer et étudier des usages de l’IA.',
  'conseil-formation-employabilite-ia': 'Concevoir des dispositifs de formation et des politiques d’emploi, piloter budgets et projets, du Sénégal à l’international, en s’appuyant sur l’IA.',
}

export type CataloguePilot = {
  closesAt: number
  cards: { title: string; duration: string; theme: string; objective: string }[]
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
    cards: modules.map(([path, title, duration, theme]) => ({ title, duration, theme, objective: objectives[path] ?? "" })),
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
