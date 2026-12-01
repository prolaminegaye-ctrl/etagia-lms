// Types et rendus imprimables du Studio d'étude.
import { escapeHtml } from './export'
import type { MindNode } from '@/components/ia/MindMap'

export type Summary = { title?: string; tldr?: string; sections?: { heading?: string; bullets?: string[] }[] }
export type QuizData = { title?: string; questions?: { q: string; choices: string[]; answer: number; explanation?: string }[] }
export type CardsData = { title?: string; cards?: { front: string; back: string }[] }
export type SheetData = {
  title?: string; objectives?: string[]; keyPoints?: string[]
  definitions?: { term: string; definition: string }[]
  examples?: string[]; remember?: string[]; selfCheck?: string[]
}
export type FaqData = { title?: string; items?: { q: string; a: string }[] }
export type MapData = MindNode & { title: string }

export const arr = <T,>(x: unknown): T[] => (Array.isArray(x) ? (x as T[]) : [])
const li = (items: string[]) => `<ul>${items.map(i => `<li>${escapeHtml(String(i))}</li>`).join('')}</ul>`

export function summaryHtml(d: Summary): string {
  return `${d.tldr ? `<div class="box"><b>L'essentiel</b><p>${escapeHtml(d.tldr)}</p></div>` : ''}` +
    arr<{ heading?: string; bullets?: string[] }>(d.sections).map(s =>
      `<h3>${escapeHtml(s.heading ?? '')}</h3>${li(arr<string>(s.bullets))}`).join('')
}

export function quizHtml(d: QuizData, withAnswers: boolean): string {
  return arr<NonNullable<QuizData['questions']>[number]>(d.questions).map((q, i) => {
    const choices = arr<string>(q.choices)
    return `<div class="box"><b>${i + 1}. ${escapeHtml(q.q)}</b><ul style="list-style:none;padding-left:4px">${
      choices.map((c, k) => `<li>${'ABCD'[k] ?? k + 1}) ${escapeHtml(c)}</li>`).join('')}</ul>${
      withAnswers ? `<p class="ok">Réponse : ${'ABCD'[q.answer] ?? '?'}</p><p class="muted">${escapeHtml(q.explanation ?? '')}</p>` : ''}</div>`
  }).join('')
}

export function cardsHtml(d: CardsData): string {
  return `<div class="grid2">${arr<{ front: string; back: string }>(d.cards).map(c =>
    `<div class="box"><b>${escapeHtml(c.front)}</b><p class="muted">${escapeHtml(c.back)}</p></div>`).join('')}</div>`
}

export function sheetHtml(d: SheetData): string {
  const sec = (t: string, items?: string[]) => (arr<string>(items).length ? `<h3>${t}</h3>${li(arr<string>(items))}` : '')
  return sec('Objectifs', d.objectives) + sec('Points clés', d.keyPoints) +
    (arr(d.definitions).length
      ? `<h3>Définitions</h3>${arr<{ term: string; definition: string }>(d.definitions).map(x =>
        `<p><b>${escapeHtml(x.term)}</b> : ${escapeHtml(x.definition)}</p>`).join('')}` : '') +
    sec('Exemples', d.examples) +
    (arr(d.remember).length ? `<div class="box"><b>À retenir absolument</b>${li(arr<string>(d.remember))}</div>` : '') +
    sec("Auto-évaluation", d.selfCheck)
}

export function faqHtml(d: FaqData): string {
  return arr<{ q: string; a: string }>(d.items).map(x =>
    `<div class="box"><b>${escapeHtml(x.q)}</b><p>${escapeHtml(x.a)}</p></div>`).join('')
}
