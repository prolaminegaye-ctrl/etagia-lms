'use client'
// lib/game/store.ts — Progression « jeu » de l'apprenant : XP, niveaux, séries,
// quêtes du jour et badges. Tout reste dans le navigateur (localStorage) :
// aucune donnée personnelle n'est envoyée au serveur.

import { useSyncExternalStore } from 'react'

export type GameEvent =
  | 'quiz_correct' | 'quiz_complete' | 'quiz_perfect'
  | 'card_flip' | 'tutor_exchange' | 'doc_added'
  | 'summary' | 'mindmap' | 'sheet' | 'coach_session' | 'daily_login'

const XP: Record<GameEvent, number> = {
  quiz_correct: 10, quiz_complete: 25, quiz_perfect: 25,
  card_flip: 2, tutor_exchange: 5, doc_added: 5,
  summary: 10, mindmap: 15, sheet: 10, coach_session: 10, daily_login: 10,
}

export type QuestId = 'quiz' | 'tutor' | 'mindmap' | 'cards' | 'doc'
export const QUESTS: { id: QuestId; label: string; goal: number; event: (e: GameEvent) => boolean; bonus: number }[] = [
  { id: 'quiz',    label: 'Réussir un quiz',               goal: 1,  event: e => e === 'quiz_complete', bonus: 30 },
  { id: 'tutor',   label: 'Répondre à 3 questions du tuteur', goal: 3, event: e => e === 'tutor_exchange', bonus: 30 },
  { id: 'mindmap', label: 'Créer une carte mentale',       goal: 1,  event: e => e === 'mindmap', bonus: 30 },
  { id: 'cards',   label: 'Retourner 10 cartes mémo',      goal: 10, event: e => e === 'card_flip', bonus: 30 },
  { id: 'doc',     label: 'Déposer un document',           goal: 1,  event: e => e === 'doc_added', bonus: 20 },
]

export type BadgeId = 'first' | 'streak3' | 'streak7' | 'perfect' | 'cartographe' | 'curieux' | 'level5' | 'quests'
export const BADGES: { id: BadgeId; label: string; hint: string }[] = [
  { id: 'first',       label: 'Premier pas',   hint: 'Gagner ses premiers points' },
  { id: 'streak3',     label: 'En rythme',     hint: '3 jours d’affilée' },
  { id: 'streak7',     label: 'Semaine d’or',  hint: '7 jours d’affilée' },
  { id: 'perfect',     label: 'Sans faute',    hint: 'Un quiz parfait' },
  { id: 'cartographe', label: 'Cartographe',   hint: 'Première carte mentale' },
  { id: 'curieux',     label: 'Curieux',       hint: '10 échanges avec le tuteur' },
  { id: 'level5',      label: 'Niveau 5',      hint: 'Atteindre le niveau 5' },
  { id: 'quests',      label: 'Quêtes du jour', hint: 'Terminer 3 quêtes en un jour' },
]

export type GameState = {
  xp: number
  streak: number
  best: number
  lastDay: string          // dernier jour actif (YYYY-MM-DD)
  day: string              // jour des compteurs de quêtes
  quests: Record<QuestId, number>
  questsDone: QuestId[]
  badges: BadgeId[]
  tutorTotal: number
  today: number            // XP gagnés aujourd'hui
}

const KEY = 'etagia_game_v1'
const EMPTY: GameState = {
  xp: 0, streak: 0, best: 0, lastDay: '', day: '',
  quests: { quiz: 0, tutor: 0, mindmap: 0, cards: 0, doc: 0 }, questsDone: [], badges: [], tutorTotal: 0, today: 0,
}

const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
const yesterdayKey = () => { const d = new Date(); d.setDate(d.getDate() - 1); return dayKey(d) }

/** Niveau depuis les XP : le niveau L commence à 50·(L−1)² XP. */
export const levelOf = (xp: number) => Math.floor(Math.sqrt(Math.max(0, xp) / 50)) + 1
export const levelStart = (l: number) => 50 * (l - 1) ** 2
export const TITLES = ['Novice', 'Curieux', 'Explorateur', 'Analyste', 'Stratège', 'Érudit', 'Maître', 'Sage']
export const titleOf = (l: number) => TITLES[Math.min(TITLES.length - 1, l - 1)]

export function progress(xp: number) {
  const level = levelOf(xp)
  const from = levelStart(level), to = levelStart(level + 1)
  return { level, from, to, pct: Math.min(1, (xp - from) / (to - from)), title: titleOf(level) }
}

let cache: GameState = EMPTY
let loaded = false
const listeners = new Set<() => void>()

function load(): GameState {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) return { ...EMPTY, ...JSON.parse(raw), quests: { ...EMPTY.quests, ...(JSON.parse(raw).quests ?? {}) } }
  } catch { /* stockage indisponible */ }
  return EMPTY
}
function save(s: GameState) {
  cache = s
  try { localStorage.setItem(KEY, JSON.stringify(s)) } catch { /* quota */ }
  listeners.forEach(l => l())
}
function ensure() { if (!loaded && typeof window !== 'undefined') { cache = load(); loaded = true } }

export type GameNotice =
  | { kind: 'xp'; amount: number; label: string }
  | { kind: 'level'; level: number; title: string }
  | { kind: 'badge'; label: string }
  | { kind: 'quest'; label: string; bonus: number }

const NOTICE = 'etagia:game-notice'
const emit = (n: GameNotice) => { if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent<GameNotice>(NOTICE, { detail: n })) }
export const onNotice = (fn: (n: GameNotice) => void) => {
  const h = (e: Event) => fn((e as CustomEvent<GameNotice>).detail)
  window.addEventListener(NOTICE, h)
  return () => window.removeEventListener(NOTICE, h)
}

const LABEL: Partial<Record<GameEvent, string>> = {
  quiz_correct: 'Bonne réponse', quiz_complete: 'Quiz terminé', quiz_perfect: 'Quiz parfait',
  tutor_exchange: 'Échange avec le tuteur', doc_added: 'Document ajouté', summary: 'Résumé créé',
  mindmap: 'Carte mentale créée', sheet: 'Fiche créée', coach_session: 'Séance avec le coach', daily_login: 'Connexion du jour',
}

/** Attribue des XP pour une action et fait avancer séries, quêtes et badges. */
export function award(event: GameEvent) {
  if (typeof window === 'undefined') return
  ensure()
  const s: GameState = { ...cache, quests: { ...cache.quests }, questsDone: [...cache.questsDone], badges: [...cache.badges] }
  const before = levelOf(s.xp)
  const today = dayKey()

  if (s.day !== today) { s.day = today; s.quests = { ...EMPTY.quests }; s.questsDone = []; s.today = 0 }

  if (s.lastDay !== today) {
    s.streak = s.lastDay === yesterdayKey() ? s.streak + 1 : 1
    s.best = Math.max(s.best, s.streak)
    s.lastDay = today
  }

  let gained = event === 'daily_login' ? XP.daily_login : XP[event]
  if (event === 'card_flip' && s.today >= 200) gained = 0 // plafond anti-abus des cartes

  const notices: GameNotice[] = []
  if (gained > 0 && LABEL[event]) notices.push({ kind: 'xp', amount: gained, label: LABEL[event]! })

  if (event === 'tutor_exchange') s.tutorTotal += 1
  for (const q of QUESTS) {
    if (s.questsDone.includes(q.id) || !q.event(event)) continue
    s.quests[q.id] = Math.min(q.goal, s.quests[q.id] + 1)
    if (s.quests[q.id] >= q.goal) {
      s.questsDone.push(q.id); gained += q.bonus
      notices.push({ kind: 'quest', label: q.label, bonus: q.bonus })
    }
  }

  s.xp += gained; s.today += gained
  const give = (id: BadgeId, ok: boolean) => {
    if (ok && !s.badges.includes(id)) { s.badges.push(id); notices.push({ kind: 'badge', label: BADGES.find(b => b.id === id)!.label }) }
  }
  give('first', s.xp > 0)
  give('streak3', s.streak >= 3); give('streak7', s.streak >= 7)
  give('perfect', event === 'quiz_perfect')
  give('cartographe', event === 'mindmap')
  give('curieux', s.tutorTotal >= 10)
  give('level5', levelOf(s.xp) >= 5)
  give('quests', s.questsDone.length >= 3)

  save(s)
  const after = levelOf(s.xp)
  notices.forEach(emit)
  if (after > before) emit({ kind: 'level', level: after, title: titleOf(after) })
}

export function useGame(): GameState {
  return useSyncExternalStore(
    cb => { ensure(); listeners.add(cb); return () => { listeners.delete(cb) } },
    () => { ensure(); return cache },
    () => EMPTY,
  )
}

export const todayKey = dayKey

/** Vue du jour : les compteurs de quêtes repartent à zéro chaque matin. */
export function fresh(s: GameState): GameState {
  if (s.day === dayKey()) return s
  return { ...s, quests: { ...EMPTY.quests }, questsDone: [], today: 0 }
}
