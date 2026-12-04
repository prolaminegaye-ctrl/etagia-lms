// Tableau blanc collaboratif : modèle de données, géométrie, validation, modèles pédagogiques, export PNG.
// Fonctions pures (sans React) pour pouvoir les tester.

export type Kind = 'note' | 'text' | 'rect' | 'ellipse' | 'line' | 'arrow' | 'pen' | 'frame'
export const KINDS: Kind[] = ['note', 'text', 'rect', 'ellipse', 'line', 'arrow', 'pen', 'frame']

export type Pt = [number, number]

/** Un objet du tableau.
 *  - note, text, rect, ellipse, frame : rectangle (x, y, w, h) ;
 *  - line, arrow : segment de (x, y) à (x + w, y + h) (w et h peuvent être négatifs) ;
 *  - pen : tracé libre, points relatifs à (x, y). */
export type Item = {
  id: string
  kind: Kind
  x: number
  y: number
  w: number
  h: number
  color: string
  text?: string
  points?: Pt[]
  /** Horodatage de la dernière modification (résolution des conflits : le plus récent gagne). */
  ts: number
}

export type Board = { id: string; title: string; items: Item[]; updatedAt: number }

export const NOTE_COLORS = ['#F6E7A8', '#F4C9BE', '#CFE3D0', '#C9DAEC', '#DDD2EC', '#FFFFFF']
export const INK_COLORS = ['#1F1D1A', '#8A1F2D', '#B45309', '#2F6B4F', '#2C4670', '#5E4B8B']

export const MIN_SIZE = 40
const MAX_ITEMS = 3000
const MAX_TEXT = 2000
const MAX_POINTS = 2500
const MAX_COORD = 1_000_000
const COLOR_RE = /^#[0-9a-fA-F]{3,8}$/

export function uid(): string {
  const c = typeof crypto !== 'undefined' ? crypto : undefined
  if (c?.randomUUID) return c.randomUUID().replace(/-/g, '').slice(0, 14)
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36)
}

export const isBox = (k: Kind) => k === 'note' || k === 'text' || k === 'rect' || k === 'ellipse' || k === 'frame'
export const isSegment = (k: Kind) => k === 'line' || k === 'arrow'

export function makeItem(kind: Kind, x: number, y: number, partial: Partial<Item> = {}): Item {
  const base: Item = { id: uid(), kind, x, y, w: 0, h: 0, color: '#1F1D1A', ts: Date.now() }
  switch (kind) {
    case 'note': Object.assign(base, { w: 180, h: 160, color: NOTE_COLORS[0], text: '' }); break
    case 'text': Object.assign(base, { w: 240, h: 44, text: '' }); break
    case 'rect': Object.assign(base, { w: 200, h: 120 }); break
    case 'ellipse': Object.assign(base, { w: 180, h: 120 }); break
    case 'frame': Object.assign(base, { w: 480, h: 320, text: 'Cadre', color: '#5D6676' }); break
    case 'line': case 'arrow': Object.assign(base, { w: 160, h: 0 }); break
    case 'pen': Object.assign(base, { points: [] }); break
  }
  return { ...base, ...partial }
}

/** Rectangle englobant normalisé (largeur et hauteur positives). */
export function bounds(it: Item): { x: number; y: number; w: number; h: number } {
  if (isSegment(it.kind)) {
    return { x: Math.min(it.x, it.x + it.w), y: Math.min(it.y, it.y + it.h), w: Math.abs(it.w), h: Math.abs(it.h) }
  }
  return { x: it.x, y: it.y, w: it.w, h: it.h }
}

export function unionBounds(items: Item[]): { x: number; y: number; w: number; h: number } | null {
  if (items.length === 0) return null
  let x1 = Infinity, y1 = Infinity, x2 = -Infinity, y2 = -Infinity
  for (const it of items) {
    const b = bounds(it)
    x1 = Math.min(x1, b.x); y1 = Math.min(y1, b.y)
    x2 = Math.max(x2, b.x + b.w); y2 = Math.max(y2, b.y + b.h)
  }
  return { x: x1, y: y1, w: x2 - x1, h: y2 - y1 }
}

function distToSegment(px: number, py: number, ax: number, ay: number, bx: number, by: number): number {
  const dx = bx - ax, dy = by - ay
  const len2 = dx * dx + dy * dy
  const t = len2 === 0 ? 0 : Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / len2))
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy))
}

/** Le point (px, py) touche-t-il l'objet ? `tol` : tolérance en unités du tableau. */
export function hit(it: Item, px: number, py: number, tol = 6): boolean {
  if (isSegment(it.kind)) return distToSegment(px, py, it.x, it.y, it.x + it.w, it.y + it.h) <= tol + 2
  if (it.kind === 'pen') {
    const pts = it.points ?? []
    if (pts.length === 1) return Math.hypot(px - it.x - pts[0][0], py - it.y - pts[0][1]) <= tol + 3
    for (let i = 1; i < pts.length; i++) {
      if (distToSegment(px, py, it.x + pts[i - 1][0], it.y + pts[i - 1][1], it.x + pts[i][0], it.y + pts[i][1]) <= tol + 3) return true
    }
    return false
  }
  if (it.kind === 'frame') {
    // Un cadre ne se saisit que par son bord et son titre : on peut cliquer à travers.
    const inside = px >= it.x && px <= it.x + it.w && py >= it.y && py <= it.y + it.h
    const inner = px >= it.x + 10 && px <= it.x + it.w - 10 && py >= it.y + 28 && py <= it.y + it.h - 10
    return inside && !inner
  }
  if (it.kind === 'ellipse') {
    const rx = it.w / 2 + tol, ry = it.h / 2 + tol
    const cx = it.x + it.w / 2, cy = it.y + it.h / 2
    return ((px - cx) ** 2) / (rx * rx) + ((py - cy) ** 2) / (ry * ry) <= 1
  }
  return px >= it.x - tol && px <= it.x + it.w + tol && py >= it.y - tol && py <= it.y + it.h + tol
}

/** Objet le plus haut dans la pile sous le point. */
export function topAt(items: Item[], px: number, py: number, tol = 6): Item | undefined {
  for (let i = items.length - 1; i >= 0; i--) if (hit(items[i], px, py, tol)) return items[i]
  return undefined
}

export function intersectsRect(it: Item, r: { x: number; y: number; w: number; h: number }): boolean {
  const b = bounds(it)
  return b.x <= r.x + r.w && b.x + b.w >= r.x && b.y <= r.y + r.h && b.y + b.h >= r.y
}

/** Recalcule le rectangle d'un tracé libre à partir de ses points (points relatifs à x, y). */
export function fitPen(it: Item): Item {
  const pts = it.points ?? []
  if (pts.length === 0) return { ...it, w: 0, h: 0 }
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity
  for (const [px, py] of pts) { minX = Math.min(minX, px); minY = Math.min(minY, py); maxX = Math.max(maxX, px); maxY = Math.max(maxY, py) }
  return {
    ...it,
    x: it.x + minX, y: it.y + minY, w: maxX - minX, h: maxY - minY,
    points: pts.map(([px, py]) => [px - minX, py - minY] as Pt),
  }
}

/** Allège un tracé : retire les points trop proches. */
export function simplify(points: Pt[], minDist = 1.5): Pt[] {
  if (points.length <= 2) return points
  const out: Pt[] = [points[0]]
  for (let i = 1; i < points.length - 1; i++) {
    const last = out[out.length - 1]
    if (Math.hypot(points[i][0] - last[0], points[i][1] - last[1]) >= minDist) out.push(points[i])
  }
  out.push(points[points.length - 1])
  return out
}

const finite = (n: unknown): n is number => typeof n === 'number' && Number.isFinite(n)
const clampCoord = (n: number) => Math.max(-MAX_COORD, Math.min(MAX_COORD, n))

/** Valide un objet venant d'un import ou d'un autre participant. Renvoie null s'il est inutilisable. */
export function sanitizeItem(raw: unknown): Item | null {
  if (!raw || typeof raw !== 'object') return null
  const r = raw as Record<string, unknown>
  if (typeof r.id !== 'string' || r.id.length === 0 || r.id.length > 40) return null
  if (typeof r.kind !== 'string' || !KINDS.includes(r.kind as Kind)) return null
  if (!finite(r.x) || !finite(r.y) || !finite(r.w) || !finite(r.h)) return null
  const kind = r.kind as Kind
  const item: Item = {
    id: r.id,
    kind,
    x: clampCoord(r.x), y: clampCoord(r.y),
    w: Math.max(-MAX_COORD, Math.min(MAX_COORD, r.w)), h: Math.max(-MAX_COORD, Math.min(MAX_COORD, r.h)),
    color: typeof r.color === 'string' && COLOR_RE.test(r.color) ? r.color : '#1F1D1A',
    ts: finite(r.ts) ? r.ts : 0,
  }
  if (typeof r.text === 'string') item.text = r.text.slice(0, MAX_TEXT)
  if (kind === 'pen') {
    if (!Array.isArray(r.points)) return null
    const pts: Pt[] = []
    for (const p of r.points.slice(0, MAX_POINTS)) {
      if (Array.isArray(p) && finite(p[0]) && finite(p[1])) pts.push([clampCoord(p[0]), clampCoord(p[1])])
    }
    item.points = pts
  }
  if (isBox(kind)) { item.w = Math.max(MIN_SIZE / 2, Math.abs(item.w)); item.h = Math.max(MIN_SIZE / 2, Math.abs(item.h)) }
  return item
}

export function sanitizeItems(raw: unknown): Item[] {
  if (!Array.isArray(raw)) return []
  const out: Item[] = []
  const seen = new Set<string>()
  for (const entry of raw.slice(0, MAX_ITEMS)) {
    const item = sanitizeItem(entry)
    if (item && !seen.has(item.id)) { seen.add(item.id); out.push(item) }
  }
  return out
}

export function sanitizeBoard(raw: unknown): Board | null {
  if (!raw || typeof raw !== 'object') return null
  const r = raw as Record<string, unknown>
  const items = sanitizeItems(r.items)
  return {
    id: typeof r.id === 'string' && r.id.length > 0 && r.id.length <= 40 ? r.id : uid(),
    title: typeof r.title === 'string' && r.title.trim() ? r.title.trim().slice(0, 80) : 'Tableau sans titre',
    items,
    updatedAt: finite(r.updatedAt) ? r.updatedAt : Date.now(),
  }
}

/** Fusionne des objets reçus : pour chaque id, la version la plus récente l'emporte. */
export function mergeItems(local: Item[], incoming: Item[]): Item[] {
  const map = new Map(local.map(it => [it.id, it]))
  let changed = false
  for (const it of incoming) {
    const cur = map.get(it.id)
    if (!cur) { map.set(it.id, it); changed = true } else if (it.ts > cur.ts) { map.set(it.id, it); changed = true }
  }
  return changed ? Array.from(map.values()) : local
}

// ─── Modèles pédagogiques ───────────────────────────────────────────────────

export type Template = { id: string; label: string; desc: string; build: () => Item[] }

const frame = (x: number, y: number, w: number, h: number, text: string): Item => makeItem('frame', x, y, { w, h, text })
const note = (x: number, y: number, text: string, color = NOTE_COLORS[0]): Item => makeItem('note', x, y, { text, color })
const title = (x: number, y: number, text: string): Item => makeItem('text', x, y, { text, w: 520, h: 48, color: '#14223A' })

export const TEMPLATES: Template[] = [
  {
    id: 'remue-meninges', label: 'Remue-méninges', desc: 'Une question au centre, des idées autour.',
    build: () => [
      title(-260, -300, 'Question à explorer'),
      makeItem('ellipse', -140, -80, { w: 280, h: 160, text: 'Votre question', color: '#8A1F2D' }),
      note(-420, -240, 'Idée 1'), note(260, -240, 'Idée 2', NOTE_COLORS[1]), note(-420, 120, 'Idée 3', NOTE_COLORS[2]), note(260, 120, 'Idée 4', NOTE_COLORS[3]),
    ],
  },
  {
    id: 'garder-ameliorer-essayer', label: 'Bilan de séance', desc: 'Garder, améliorer, essayer : trois colonnes.',
    build: () => [
      title(-760, -300, 'Bilan de la séance'),
      frame(-760, -220, 480, 520, 'À garder'), frame(-240, -220, 480, 520, 'À améliorer'), frame(280, -220, 480, 520, 'À essayer'),
      note(-730, -170, '', NOTE_COLORS[2]), note(-210, -170, '', NOTE_COLORS[1]), note(310, -170, '', NOTE_COLORS[3]),
    ],
  },
  {
    id: 'carte-mentale', label: 'Carte mentale', desc: 'Un thème central et quatre branches à développer.',
    build: () => {
      const centre = makeItem('ellipse', -120, -60, { w: 240, h: 120, text: 'Thème', color: '#14223A' })
      const branches = [note(-420, -240, 'Branche 1'), note(240, -240, 'Branche 2', NOTE_COLORS[1]), note(-420, 100, 'Branche 3', NOTE_COLORS[2]), note(240, 100, 'Branche 4', NOTE_COLORS[3])]
      const lien = (b: Item) => makeItem('line', 0, 0, {
        x: centre.x + centre.w / 2, y: centre.y + centre.h / 2,
        w: b.x + b.w / 2 - (centre.x + centre.w / 2), h: b.y + b.h / 2 - (centre.y + centre.h / 2), color: '#5D6676',
      })
      return [...branches.map(lien), centre, ...branches]
    },
  },
  {
    id: 'quadrants', label: 'Matrice à quatre cases', desc: 'Deux axes pour classer des idées ou des apprenants.',
    build: () => [
      title(-420, -340, 'Matrice'),
      frame(-420, -270, 400, 300, 'Case 1'), frame(20, -270, 400, 300, 'Case 2'), frame(-420, 50, 400, 300, 'Case 3'), frame(20, 50, 400, 300, 'Case 4'),
    ],
  },
  {
    id: 'trois-deux-un', label: '3 · 2 · 1', desc: 'Trois acquis, deux questions, une action.',
    build: () => [
      title(-600, -260, 'Ce que je retiens'),
      frame(-600, -190, 380, 380, '3 choses apprises'), frame(-180, -190, 380, 380, '2 questions restantes'), frame(240, -190, 380, 380, '1 action à mener'),
      note(-570, -140, '', NOTE_COLORS[2]), note(-150, -140, '', NOTE_COLORS[3]), note(270, -140, '', NOTE_COLORS[0]),
    ],
  },
]

// ─── Export PNG ─────────────────────────────────────────────────────────────

function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxW: number): string[] {
  const lines: string[] = []
  for (const para of text.split('\n')) {
    let line = ''
    for (const word of para.split(/\s+/)) {
      const test = line ? `${line} ${word}` : word
      if (ctx.measureText(test).width > maxW && line) { lines.push(line); line = word } else line = test
    }
    lines.push(line)
  }
  return lines
}

export function renderPng(items: Item[], opts: { scale?: number; padding?: number; background?: string } = {}): HTMLCanvasElement | null {
  const box = unionBounds(items)
  if (!box || typeof document === 'undefined') return null
  const scale = opts.scale ?? 2, pad = opts.padding ?? 40
  const canvas = document.createElement('canvas')
  canvas.width = Math.min(8192, Math.ceil((box.w + pad * 2) * scale))
  canvas.height = Math.min(8192, Math.ceil((box.h + pad * 2) * scale))
  const ctx = canvas.getContext('2d')
  if (!ctx) return null
  ctx.fillStyle = opts.background ?? '#FFFFFF'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.scale(scale, scale)
  ctx.translate(pad - box.x, pad - box.y)
  ctx.lineCap = 'round'; ctx.lineJoin = 'round'
  const font = (px: number, w = 400) => `${w} ${px}px "Hanken Grotesk", system-ui, sans-serif`
  const drawText = (text: string, x: number, y: number, w: number, color: string, px = 16) => {
    ctx.fillStyle = color; ctx.font = font(px); ctx.textBaseline = 'top'
    wrapLines(ctx, text, w).forEach((l, i) => ctx.fillText(l, x, y + i * px * 1.4))
  }
  for (const it of items) {
    ctx.strokeStyle = it.color; ctx.fillStyle = it.color; ctx.lineWidth = 2
    switch (it.kind) {
      case 'note':
        ctx.fillStyle = it.color; ctx.fillRect(it.x, it.y, it.w, it.h)
        ctx.strokeStyle = 'rgba(31,29,26,.18)'; ctx.lineWidth = 1; ctx.strokeRect(it.x, it.y, it.w, it.h)
        if (it.text) drawText(it.text, it.x + 14, it.y + 14, it.w - 28, '#1F1D1A', 16)
        break
      case 'text':
        if (it.text) drawText(it.text, it.x, it.y, it.w, it.color, 20)
        break
      case 'rect':
        ctx.strokeRect(it.x, it.y, it.w, it.h)
        if (it.text) drawText(it.text, it.x + 12, it.y + 12, it.w - 24, it.color, 16)
        break
      case 'ellipse':
        ctx.beginPath(); ctx.ellipse(it.x + it.w / 2, it.y + it.h / 2, it.w / 2, it.h / 2, 0, 0, Math.PI * 2); ctx.stroke()
        if (it.text) {
          ctx.fillStyle = it.color; ctx.font = font(16, 600); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
          ctx.fillText(it.text, it.x + it.w / 2, it.y + it.h / 2, it.w - 30); ctx.textAlign = 'start'
        }
        break
      case 'frame':
        ctx.strokeStyle = '#8A8478'; ctx.lineWidth = 1.5; ctx.setLineDash([6, 4]); ctx.strokeRect(it.x, it.y, it.w, it.h); ctx.setLineDash([])
        if (it.text) { ctx.fillStyle = '#5D6676'; ctx.font = font(14, 600); ctx.textBaseline = 'top'; ctx.fillText(it.text, it.x + 10, it.y + 8, it.w - 20) }
        break
      case 'line': case 'arrow': {
        const x2 = it.x + it.w, y2 = it.y + it.h
        ctx.beginPath(); ctx.moveTo(it.x, it.y); ctx.lineTo(x2, y2); ctx.stroke()
        if (it.kind === 'arrow') {
          const a = Math.atan2(it.h, it.w), s = 12
          ctx.beginPath(); ctx.moveTo(x2, y2)
          ctx.lineTo(x2 - s * Math.cos(a - 0.45), y2 - s * Math.sin(a - 0.45))
          ctx.moveTo(x2, y2)
          ctx.lineTo(x2 - s * Math.cos(a + 0.45), y2 - s * Math.sin(a + 0.45)); ctx.stroke()
        }
        break
      }
      case 'pen': {
        const pts = it.points ?? []
        if (pts.length === 0) break
        ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(it.x + pts[0][0], it.y + pts[0][1])
        for (const [px, py] of pts.slice(1)) ctx.lineTo(it.x + px, it.y + py)
        if (pts.length === 1) ctx.lineTo(it.x + pts[0][0] + 0.1, it.y + pts[0][1])
        ctx.stroke()
        break
      }
    }
  }
  return canvas
}
