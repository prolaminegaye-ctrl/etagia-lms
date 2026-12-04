import { describe, expect, it } from 'vitest'
import {
  TEMPLATES, bounds, fitPen, hit, makeItem, mergeItems, sanitizeBoard, sanitizeItem, sanitizeItems, simplify, topAt, unionBounds,
} from '@/lib/tableau-blanc/model'

describe('tableau blanc : géométrie', () => {
  it('normalise le rectangle d’un segment tracé vers le haut et la gauche', () => {
    const line = makeItem('line', 100, 100, { w: -40, h: -60 })
    expect(bounds(line)).toEqual({ x: 60, y: 40, w: 40, h: 60 })
  })

  it('détecte un clic sur une note et sur une ellipse, pas dans ses coins vides', () => {
    const note = makeItem('note', 0, 0, { w: 100, h: 100 })
    const ell = makeItem('ellipse', 0, 0, { w: 100, h: 100 })
    expect(hit(note, 50, 50)).toBe(true)
    expect(hit(note, 200, 200)).toBe(false)
    expect(hit(ell, 50, 50)).toBe(true)
    expect(hit(ell, 3, 3, 0)).toBe(false)
  })

  it('un cadre se saisit par son bord, pas par son intérieur', () => {
    const frame = makeItem('frame', 0, 0, { w: 400, h: 300 })
    expect(hit(frame, 200, 150)).toBe(false)
    expect(hit(frame, 200, 10)).toBe(true)
    expect(hit(frame, 3, 150)).toBe(true)
  })

  it('topAt renvoie l’objet le plus haut de la pile', () => {
    const below = makeItem('note', 0, 0, { w: 100, h: 100 })
    const above = makeItem('note', 20, 20, { w: 100, h: 100 })
    expect(topAt([below, above], 50, 50)?.id).toBe(above.id)
    expect(topAt([below, above], 5, 5)?.id).toBe(below.id)
  })

  it('fitPen recale un tracé sur son rectangle', () => {
    const pen = fitPen(makeItem('pen', 10, 10, { points: [[5, 5], [25, 45], [15, 20]] }))
    expect(pen).toMatchObject({ x: 15, y: 15, w: 20, h: 40 })
    expect(pen.points?.[0]).toEqual([0, 0])
  })

  it('simplify garde les extrémités', () => {
    const pts: [number, number][] = [[0, 0], [0.2, 0.1], [0.3, 0.2], [10, 10]]
    const out = simplify(pts)
    expect(out[0]).toEqual([0, 0])
    expect(out[out.length - 1]).toEqual([10, 10])
    expect(out.length).toBeLessThan(pts.length)
  })

  it('unionBounds englobe plusieurs objets', () => {
    const a = makeItem('rect', 0, 0, { w: 10, h: 10 })
    const b = makeItem('rect', 100, 50, { w: 20, h: 20 })
    expect(unionBounds([a, b])).toEqual({ x: 0, y: 0, w: 120, h: 70 })
    expect(unionBounds([])).toBeNull()
  })
})

describe('tableau blanc : validation des données reçues', () => {
  it('rejette un objet mal formé ou d’un type inconnu', () => {
    expect(sanitizeItem(null)).toBeNull()
    expect(sanitizeItem({ id: 'a', kind: 'script', x: 0, y: 0, w: 1, h: 1 })).toBeNull()
    expect(sanitizeItem({ id: 'a', kind: 'note', x: 'zéro', y: 0, w: 1, h: 1 })).toBeNull()
    expect(sanitizeItem({ id: 'a', kind: 'note', x: NaN, y: 0, w: 1, h: 1 })).toBeNull()
  })

  it('remplace une couleur invalide et borne le texte', () => {
    const it = sanitizeItem({ id: 'a', kind: 'note', x: 0, y: 0, w: 100, h: 100, color: 'url(javascript:1)', text: 'x'.repeat(5000), ts: 1 })
    expect(it?.color).toBe('#1F1D1A')
    expect(it?.text?.length).toBe(2000)
  })

  it('ignore les doublons d’identifiant et les entrées invalides', () => {
    const good = { id: 'a', kind: 'rect', x: 0, y: 0, w: 100, h: 100 }
    expect(sanitizeItems([good, good, 42, { id: 'b' }])).toHaveLength(1)
    expect(sanitizeItems('pas un tableau')).toEqual([])
  })

  it('un tracé sans points est refusé, les points invalides sont écartés', () => {
    expect(sanitizeItem({ id: 'p', kind: 'pen', x: 0, y: 0, w: 1, h: 1 })).toBeNull()
    const pen = sanitizeItem({ id: 'p', kind: 'pen', x: 0, y: 0, w: 1, h: 1, points: [[0, 0], ['a', 1], [2, 2]] })
    expect(pen?.points).toEqual([[0, 0], [2, 2]])
  })

  it('sanitizeBoard donne un titre par défaut', () => {
    expect(sanitizeBoard({ items: [] })?.title).toBe('Tableau sans titre')
    expect(sanitizeBoard('x')).toBeNull()
  })
})

describe('tableau blanc : fusion entre participants', () => {
  it('la version la plus récente l’emporte', () => {
    const a = makeItem('note', 0, 0, { id: 'n1', ts: 10, text: 'ancien' })
    const merged = mergeItems([a], [{ ...a, ts: 20, text: 'récent' }, { ...a, id: 'n2', ts: 5 }])
    expect(merged.find(i => i.id === 'n1')?.text).toBe('récent')
    expect(merged.find(i => i.id === 'n2')).toBeDefined()
  })

  it('ne remplace pas par une version plus ancienne et garde la même référence', () => {
    const a = makeItem('note', 0, 0, { id: 'n1', ts: 20, text: 'récent' })
    const local = [a]
    expect(mergeItems(local, [{ ...a, ts: 10, text: 'ancien' }])).toBe(local)
  })
})

describe('tableau blanc : modèles pédagogiques', () => {
  it('chaque modèle produit des objets valides aux identifiants uniques', () => {
    for (const t of TEMPLATES) {
      const items = t.build()
      expect(items.length).toBeGreaterThan(0)
      expect(sanitizeItems(items)).toHaveLength(items.length)
      expect(new Set(items.map(i => i.id)).size).toBe(items.length)
    }
  })
})
