import { aiQuotaGuard } from '@/lib/etagia-access'
import { NextRequest, NextResponse } from 'next/server'
import { sameOriginOnly, AI_FEATURES_DISABLED, aiDisabledResponse } from '@/lib/security'
import { callOpenAI, extractJson, type AIBlock, type AIMessage } from '@/lib/ia/openai'

// ─────────────────────────────────────────────────────────────────────────
// Studio d'étude — l'équivalent d'un « carnet de notes IA » : l'apprenant
// dépose ses propres documents (cours, polycopiés, PDF) et apprend à partir
// d'eux : questions-réponses, résumé, quiz, carte mentale, fiches, FAQ.
// Les réponses sont ancrées dans les documents fournis, jamais inventées.
// ─────────────────────────────────────────────────────────────────────────

const MAX_BODY_BYTES = 4_400_000 // limite Vercel ≈ 4,5 Mo
const MAX_TEXT_PER_SOURCE = 60_000
const MAX_TEXT_TOTAL = 120_000
const MAX_SOURCES = 6

type Source =
  | { name: string; kind: 'text'; text: string }
  | { name: string; kind: 'pdf'; data: string }

type Action = 'chat' | 'summary' | 'quiz' | 'mindmap' | 'flashcards' | 'sheet' | 'faq'
const ACTIONS: Action[] = ['chat', 'summary', 'quiz', 'mindmap', 'flashcards', 'sheet', 'faq']

const BASE_SYSTEM = `Tu es le Studio d'étude d'ETAGIA, un assistant d'apprentissage pour les apprenants d'Afrique francophone.

RÈGLES ABSOLUES
- Tu t'appuies UNIQUEMENT sur les documents fournis par l'apprenant. Tu n'inventes aucun fait absent des documents.
- Si la réponse n'est pas dans les documents, dis-le clairement ("Cette information n'apparaît pas dans vos documents") et propose ce que tu peux faire à la place.
- Tu écris en français clair, accessible, sans jargon inutile, avec un ton chaleureux et encourageant.
- Quand tu cites une idée, mentionne le document d'où elle vient entre crochets, par exemple [cours-maths.pdf].
- Tu peux reformuler et illustrer avec des exemples concrets du quotidien africain francophone (marché, FCFA, transport...) à condition de les signaler comme exemples et de ne pas les présenter comme issus du document.`

const JSON_RULE = `Réponds UNIQUEMENT avec un objet JSON valide, sans texte avant ni après, sans bloc de code markdown.`

function instruction(action: Action, o: { count: number; level: string; focus: string }): string {
  const focus = o.focus ? `\nCentre-toi en priorité sur : ${o.focus}.` : ''
  switch (action) {
    case 'summary':
      return `Rédige un résumé structuré des documents.${focus}
${JSON_RULE}
Format : {"title": string, "tldr": string (3 phrases max), "sections": [{"heading": string, "bullets": [string]}]}
Entre 3 et 6 sections, 3 à 5 puces chacune, puces courtes et précises.`
    case 'quiz':
      return `Crée un quiz interactif de ${o.count} questions à choix multiples (4 choix) pour tester la compréhension. Niveau de difficulté : ${o.level}.${focus}
${JSON_RULE}
Format : {"title": string, "questions": [{"q": string, "choices": [string, string, string, string], "answer": number (index 0-3 de la bonne réponse), "explanation": string (1-2 phrases, cite le document)}]}
Varie les bonnes réponses (ne mets pas toujours la même position). Les mauvais choix doivent être plausibles.`
    case 'mindmap':
      return `Construis une carte mentale hiérarchique des notions clés.${focus}
${JSON_RULE}
Format : {"title": string, "children": [{"title": string, "children": [{"title": string, "children": [{"title": string}]}]}]}
Maximum 3 niveaux sous la racine, 4 à 6 branches principales, intitulés très courts (5 mots max).`
    case 'flashcards':
      return `Crée ${o.count} cartes de révision (recto/verso) pour mémoriser l'essentiel.${focus}
${JSON_RULE}
Format : {"title": string, "cards": [{"front": string (question, terme ou notion), "back": string (réponse claire et courte)}]}`
    case 'sheet':
      return `Rédige une fiche apprenante de révision, claire et imprimable, sur l'ensemble des documents.${focus}
${JSON_RULE}
Format : {"title": string, "objectives": [string], "keyPoints": [string], "definitions": [{"term": string, "definition": string}], "examples": [string], "remember": [string], "selfCheck": [string]}
objectives : 2-4 objectifs d'apprentissage ; keyPoints : 5-8 points ; definitions : 4-8 termes ; examples : 2-4 exemples ; remember : 3-5 "à retenir absolument" ; selfCheck : 4-6 questions d'auto-évaluation.`
    case 'faq':
      return `Rédige une FAQ de ${o.count} questions-réponses que se poserait un apprenant en étudiant ces documents.${focus}
${JSON_RULE}
Format : {"title": string, "items": [{"q": string, "a": string}]}`
    default:
      return ''
  }
}

function clampInt(v: unknown, min: number, max: number, fallback: number): number {
  const n = Math.trunc(Number(v))
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback
}

function sanitizeSources(raw: unknown): Source[] | string {
  if (!Array.isArray(raw) || raw.length === 0) return 'Ajoutez au moins un document.'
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

function sourceBlocks(sources: Source[]): AIBlock[] {
  const blocks: AIBlock[] = []
  for (const s of sources) {
    if (s.kind === 'pdf') {
      blocks.push({ type: 'document', title: s.name, source: { type: 'base64', media_type: 'application/pdf', data: s.data } })
    } else {
      blocks.push({ type: 'text', text: `=== DOCUMENT : ${s.name} ===\n${s.text}\n=== FIN DU DOCUMENT : ${s.name} ===` })
    }
  }
  return blocks
}

export async function POST(req: NextRequest) {
  if (AI_FEATURES_DISABLED) return aiDisabledResponse()

  const guard = sameOriginOnly(req) ?? await aiQuotaGuard(req, 'studio')
  if (guard) return guard

  const len = Number(req.headers.get('content-length') ?? 0)
  if (len > MAX_BODY_BYTES) {
    return NextResponse.json({ error: 'Fichiers trop lourds (4 Mo maximum au total).' }, { status: 413 })
  }

  try {
    const body = await req.json()
    const action = body?.action as Action
    if (!ACTIONS.includes(action)) return NextResponse.json({ error: 'Action inconnue' }, { status: 400 })

    const sources = sanitizeSources(body?.sources)
    if (typeof sources === 'string') return NextResponse.json({ error: sources }, { status: 400 })

    const docs = sourceBlocks(sources)

    // ── Questions-réponses sur les documents ─────────────────────────────
    if (action === 'chat') {
      const history = (Array.isArray(body?.messages) ? body.messages : []).slice(-12)
        .map((m: { role?: string; text?: string }) => ({
          role: m?.role === 'assistant' ? ('assistant' as const) : ('user' as const),
          text: String(m?.text ?? '').trim().slice(0, 2000),
        }))
        .filter((m: { text: string }) => m.text)
      if (history.length === 0 || history[history.length - 1].role !== 'user') {
        return NextResponse.json({ error: 'Posez une question.' }, { status: 400 })
      }

      // Les documents sont rattachés au premier message utilisateur.
      const messages: AIMessage[] = []
      history.forEach((m: { role: 'user' | 'assistant'; text: string }, i: number) => {
        if (i === 0 && m.role === 'user') {
          messages.push({ role: 'user', content: [...docs, { type: 'text', text: m.text }] })
        } else {
          messages.push({ role: m.role, content: m.text })
        }
      })
      if (messages[0]?.role !== 'user') {
        messages.unshift({ role: 'user', content: [...docs, { type: 'text', text: 'Voici mes documents.' }] })
      }

      const r = await callOpenAI({
        system: `${BASE_SYSTEM}\n\nRéponds à la question de l'apprenant de façon pédagogique et concise (texte simple, listes "- " autorisées, pas de tableaux).`,
        messages,
        maxTokens: 1500,
      })
      if (!r.ok) return NextResponse.json({ error: r.error }, { status: r.status })
      return NextResponse.json({ result: r.text })
    }

    // ── Contenus générés (JSON structuré) ────────────────────────────────
    const opts = {
      count: clampInt(body?.count, 3, 20, action === 'faq' ? 8 : 8),
      level: ['facile', 'moyen', 'difficile'].includes(body?.level) ? String(body.level) : 'moyen',
      focus: String(body?.focus ?? '').slice(0, 300),
    }

    const r = await callOpenAI({
      system: BASE_SYSTEM,
      messages: [{ role: 'user', content: [...docs, { type: 'text', text: instruction(action, opts) }] }],
      maxTokens: 4000,
    })
    if (!r.ok) return NextResponse.json({ error: r.error }, { status: r.status })

    const data = extractJson(r.text)
    if (!data || typeof data !== 'object') {
      return NextResponse.json({ error: "La génération n'a pas abouti — réessayez." }, { status: 502 })
    }
    return NextResponse.json({ action, data })
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : String(e) }, { status: 500 })
  }
}
