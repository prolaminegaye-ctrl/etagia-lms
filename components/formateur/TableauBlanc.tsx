'use client'
import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowUpRight, Circle, Copy, Download, Eraser, Frame, Hand, LayoutTemplate, Maximize, Minimize, Minus, MousePointer2,
  PenLine, Plus, Presentation, Redo2, Square, StickyNote, Timer, Trash2, Type, Undo2, Upload, Users, Crosshair,
  FilePlus, Link as LinkIcon, ChevronsUp, ChevronsDown, Scan, type LucideIcon,
} from 'lucide-react'
import { getSupabase, isSupabaseConfigured } from '@/lib/supabase/client'
import {
  INK_COLORS, MIN_SIZE, NOTE_COLORS, TEMPLATES, bounds, fitPen, intersectsRect, isBox, isSegment, makeItem, mergeItems,
  renderPng, sanitizeBoard, sanitizeItems, simplify, topAt, uid, unionBounds, type Board, type Item, type Pt,
} from '@/lib/tableau-blanc/model'
import s from './TableauBlanc.module.css'

type Tool = 'select' | 'hand' | 'note' | 'text' | 'rect' | 'ellipse' | 'frame' | 'line' | 'arrow' | 'pen' | 'eraser' | 'laser'
type View = { x: number; y: number; k: number }
type Panel = 'templates' | 'collab' | 'export' | 'timer' | null
type Peer = { x: number; y: number; name: string; laser: boolean; t: number }
type Status = 'local' | 'connecting' | 'live' | 'unavailable' | 'error'

type Gesture =
  | { type: 'pan'; sx: number; sy: number; v: View }
  | { type: 'pinch'; d0: number; k0: number; wx: number; wy: number }
  | { type: 'move'; start: Pt; orig: Map<string, Item>; moved: boolean }
  | { type: 'resize'; orig: Item; moved: boolean }
  | { type: 'endpoint'; orig: Item; end: 0 | 1; moved: boolean }
  | { type: 'marquee'; start: Pt; add: boolean; base: string[] }
  | { type: 'draw'; id: string; start: Pt; kind: Item['kind'] }
  | { type: 'pen'; id: string; origin: Pt }
  | { type: 'erase' }
  | { type: 'laser' }

const INDEX_KEY = 'etagia.tb.index.v1'
const boardKey = (id: string) => `etagia.tb.board.${id}.v1`
const MIN_K = 0.1
const MAX_K = 4
const CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'

type IndexEntry = { id: string; title: string; updatedAt: number }

const TOOLS: { id: Tool; icon: LucideIcon; label: string; key: string }[] = [
  { id: 'select', icon: MousePointer2, label: 'Sélection', key: 'V' },
  { id: 'hand', icon: Hand, label: 'Main (déplacer la vue)', key: 'H' },
  { id: 'note', icon: StickyNote, label: 'Note', key: 'N' },
  { id: 'text', icon: Type, label: 'Texte', key: 'T' },
  { id: 'rect', icon: Square, label: 'Rectangle', key: 'R' },
  { id: 'ellipse', icon: Circle, label: 'Ellipse', key: 'O' },
  { id: 'frame', icon: Frame, label: 'Cadre', key: 'F' },
  { id: 'line', icon: Minus, label: 'Ligne', key: 'L' },
  { id: 'arrow', icon: ArrowUpRight, label: 'Flèche', key: 'A' },
  { id: 'pen', icon: PenLine, label: 'Crayon', key: 'P' },
  { id: 'eraser', icon: Eraser, label: 'Gomme', key: 'E' },
  { id: 'laser', icon: Crosshair, label: 'Pointeur laser', key: 'X' },
]
const KEY_TO_TOOL = Object.fromEntries(TOOLS.map(t => [t.key.toLowerCase(), t.id])) as Record<string, Tool>

function readJSON<T>(key: string): T | null {
  try { const raw = localStorage.getItem(key); return raw ? (JSON.parse(raw) as T) : null } catch { return null }
}
function writeJSON(key: string, value: unknown) {
  try { localStorage.setItem(key, JSON.stringify(value)) } catch { /* stockage plein ou indisponible */ }
}
function newCode(): string {
  const bytes = new Uint8Array(8)
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) crypto.getRandomValues(bytes)
  else bytes.forEach((_, i) => { bytes[i] = Math.floor(Math.random() * 256) })
  return Array.from(bytes, b => CODE_ALPHABET[b % CODE_ALPHABET.length]).join('')
}
const cleanCode = (c: string) => c.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12)
const fileSafe = (t: string) => (t.replace(/[^\p{L}\p{N} ._-]/gu, '-').trim() || 'tableau').slice(0, 60)
const clampK = (k: number) => Math.max(MIN_K, Math.min(MAX_K, k))

function download(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url; a.download = name
  document.body.appendChild(a); a.click(); a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 2000)
}

// ─── Rendu d'un objet (mémoïsé : le panoramique ne le redessine pas) ───────────
const ItemView = memo(function ItemView({ it, editing }: { it: Item; editing: boolean }) {
  const label = !editing && it.text ? it.text : ''
  switch (it.kind) {
    case 'note':
      return (
        <g>
          <rect x={it.x} y={it.y} width={it.w} height={it.h} fill={it.color} stroke="rgba(31,29,26,.18)" />
          <foreignObject x={it.x} y={it.y} width={it.w} height={it.h} style={{ pointerEvents: 'none' }}>
            <div className={s.note} style={{ padding: 14, height: '100%', overflow: 'hidden' }}>{label}</div>
          </foreignObject>
        </g>
      )
    case 'text':
      return (
        <foreignObject x={it.x} y={it.y} width={it.w} height={Math.max(it.h, 28)} style={{ pointerEvents: 'none', overflow: 'visible' }}>
          <div className={s.note} style={{ fontSize: 20, color: it.color }}>{label}</div>
        </foreignObject>
      )
    case 'rect':
      return (
        <g>
          <rect x={it.x} y={it.y} width={it.w} height={it.h} fill="rgba(255,255,255,.55)" stroke={it.color} strokeWidth={2} rx={2} />
          <foreignObject x={it.x} y={it.y} width={it.w} height={it.h} style={{ pointerEvents: 'none' }}>
            <div className={s.note} style={{ padding: 12, color: it.color }}>{label}</div>
          </foreignObject>
        </g>
      )
    case 'ellipse':
      return (
        <g>
          <ellipse cx={it.x + it.w / 2} cy={it.y + it.h / 2} rx={it.w / 2} ry={it.h / 2} fill="rgba(255,255,255,.55)" stroke={it.color} strokeWidth={2} />
          <foreignObject x={it.x + 15} y={it.y} width={Math.max(it.w - 30, 0)} height={it.h} style={{ pointerEvents: 'none' }}>
            <div className={s.note} style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', textAlign: 'center', fontWeight: 600, color: it.color }}>{label}</div>
          </foreignObject>
        </g>
      )
    case 'frame':
      return (
        <g>
          <rect x={it.x} y={it.y} width={it.w} height={it.h} fill="rgba(93,102,118,.04)" stroke="#8A8478" strokeWidth={1.5} strokeDasharray="6 4" />
          <foreignObject x={it.x} y={it.y} width={it.w} height={28} style={{ pointerEvents: 'none' }}>
            <div className={s.note} style={{ padding: '6px 10px', fontSize: 14, fontWeight: 600, color: '#5D6676', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{label}</div>
          </foreignObject>
        </g>
      )
    case 'line':
    case 'arrow': {
      const x2 = it.x + it.w, y2 = it.y + it.h
      const a = Math.atan2(it.h, it.w), z = 12
      return (
        <g stroke={it.color} strokeWidth={2} strokeLinecap="round" fill="none">
          <line x1={it.x} y1={it.y} x2={x2} y2={y2} />
          {it.kind === 'arrow' && (
            <path d={`M${x2 - z * Math.cos(a - 0.45)} ${y2 - z * Math.sin(a - 0.45)} L${x2} ${y2} L${x2 - z * Math.cos(a + 0.45)} ${y2 - z * Math.sin(a + 0.45)}`} />
          )}
        </g>
      )
    }
    case 'pen': {
      const pts = it.points ?? []
      if (pts.length === 0) return null
      if (pts.length === 1) return <circle cx={it.x + pts[0][0]} cy={it.y + pts[0][1]} r={1.8} fill={it.color} />
      return <polyline points={pts.map(([px, py]) => `${it.x + px},${it.y + py}`).join(' ')} fill="none" stroke={it.color} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
    }
  }
})

const textKinds = new Set<Item['kind']>(['note', 'text', 'rect', 'ellipse', 'frame'])
const inField = (t: EventTarget | null) => t instanceof HTMLElement && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable)

export default function TableauBlanc({ salleInitiale }: { salleInitiale?: string }) {
  const initialRoom = salleInitiale ? cleanCode(salleInitiale) : ''
  const [ready, setReady] = useState(false)
  const [index, setIndex] = useState<IndexEntry[]>([])
  const [boardId, setBoardId] = useState('')
  const [title, setTitle] = useState('')
  const [items, setItems] = useState<Item[]>([])
  const [sel, setSelState] = useState<string[]>([])
  const [tool, setToolState] = useState<Tool>('select')
  const [view, setViewState] = useState<View>({ x: 0, y: 0, k: 1 })
  const [panel, setPanel] = useState<Panel>(null)
  const [editing, setEditing] = useState<string | null>(null)
  const [marquee, setMarquee] = useState<{ x: number; y: number; w: number; h: number } | null>(null)
  const [panning, setPanning] = useState(false)
  const [room, setRoom] = useState(initialRoom)
  const [status, setStatus] = useState<Status>('local')
  const [peers, setPeers] = useState<Record<string, Peer>>({})
  const [peerCount, setPeerCount] = useState(0)
  const [laser, setLaser] = useState<Pt[]>([])
  const [fullscreen, setFullscreen] = useState(false)
  const [message, setMessage] = useState('')
  const [timer, setTimer] = useState({ total: 300, left: 300, running: false })
  const [canUndo, setCanUndo] = useState(false)
  const [canRedo, setCanRedo] = useState(false)

  // Références synchrones : les gestes lisent toujours l'état le plus récent.
  const itemsRef = useRef<Item[]>([])
  const selRef = useRef<string[]>([])
  const viewRef = useRef<View>({ x: 0, y: 0, k: 1 })
  const toolRef = useRef<Tool>('select')
  const gesture = useRef<Gesture | null>(null)
  const pointers = useRef(new Map<number, { x: number; y: number }>())
  const undo = useRef<Item[][]>([])
  const redo = useRef<Item[][]>([])
  const spaceDown = useRef(false)
  const svgRef = useRef<SVGSVGElement>(null)
  const rootRef = useRef<HTMLDivElement>(null)
  const fileRef = useRef<HTMLInputElement>(null)
  const channel = useRef<ReturnType<ReturnType<typeof getSupabase>['channel']> | null>(null)
  const live = useRef(false)
  const pending = useRef<{ up: Map<string, Item>; rm: Set<string>; timer: number | null }>({ up: new Map(), rm: new Set(), timer: null })
  const saveTimer = useRef<number | null>(null)
  const dirty = useRef(false)
  const boardRef = useRef({ id: '', title: '' })
  const lastCursor = useRef(0)
  const clientId = useRef(uid())
    // eslint-disable-next-line react-hooks/purity -- horodatage dans un gestionnaire, pas pendant le rendu
  const guestName = useRef(`Invité ${Math.floor(100 + Math.random() * 900)}`)
  const newItemId = useRef<string | null>(null)
  const laserTimer = useRef<number | null>(null)

  const setSel = useCallback((ids: string[]) => { selRef.current = ids; setSelState(ids) }, [])
  const setView = useCallback((v: View) => { viewRef.current = v; setViewState(v) }, [])
  const setTool = useCallback((t: Tool) => { toolRef.current = t; setToolState(t) }, [])
  const flash = useCallback((text: string) => { setMessage(text); window.setTimeout(() => setMessage(m => (m === text ? '' : m)), 3500) }, [])

  // ─── Persistance locale ─────────────────────────────────────────────────────
  const saveNow = useCallback(() => {
    if (!dirty.current || !boardRef.current.id) return
    dirty.current = false
    const { id, title: t } = boardRef.current
    const now = Date.now()
    writeJSON(boardKey(id), { id, title: t, items: itemsRef.current, updatedAt: now } satisfies Board)
    const idx = (readJSON<IndexEntry[]>(INDEX_KEY) ?? []).filter(e => e.id !== id)
    idx.unshift({ id, title: t, updatedAt: now })
    writeJSON(INDEX_KEY, idx)
    setIndex(idx)
  }, [])
  const scheduleSave = useCallback(() => {
    dirty.current = true
    if (saveTimer.current) window.clearTimeout(saveTimer.current)
    saveTimer.current = window.setTimeout(saveNow, 500)
  }, [saveNow])

  // ─── Diffusion temps réel (Supabase Realtime, sans table ni SQL) ───────────
  const flush = useCallback(() => {
    const p = pending.current
    p.timer = null
    const ch = channel.current
    if (!ch || !live.current) { p.up.clear(); p.rm.clear(); return }
    const up = Array.from(p.up.values()), rm = Array.from(p.rm)
    p.up.clear(); p.rm.clear()
    for (let i = 0; i < Math.max(1, Math.ceil(up.length / 120)); i++) {
      void ch.send({ type: 'broadcast', event: 'items', payload: { up: up.slice(i * 120, (i + 1) * 120), rm: i === 0 ? rm : [] } })
    }
  }, [])
  const queue = useCallback((up: Item[], rm: string[]) => {
    const p = pending.current
    for (const it of up) { p.up.set(it.id, it); p.rm.delete(it.id) }
    for (const id of rm) { p.rm.add(id); p.up.delete(id) }
    if (!p.timer && live.current) p.timer = window.setTimeout(flush, 60)
  }, [flush])

  /** Applique une modification locale : horodate, diffuse et sauvegarde. */
  const commit = useCallback((fn: (prev: Item[]) => Item[], opts: { history?: boolean } = {}) => {
    const prev = itemsRef.current
    const raw = fn(prev)
    if (raw === prev) return
    if (opts.history) { undo.current.push(prev); if (undo.current.length > 100) undo.current.shift(); redo.current = []; setCanUndo(true); setCanRedo(false) }
    const old = new Map(prev.map(i => [i.id, i]))
    const now = Date.now()
    const up: Item[] = []
    const next = raw.map(it => {
      const before = old.get(it.id)
      if (before === it) return it
      const stamped = { ...it, ts: Math.max(now, (before?.ts ?? 0) + 1) }
      up.push(stamped)
      return stamped
    })
    const keep = new Set(next.map(i => i.id))
    const rm = prev.filter(i => !keep.has(i.id)).map(i => i.id)
    itemsRef.current = next
    setItems(next)
    queue(up, rm)
    scheduleSave()
  }, [queue, scheduleSave])

  const pushHistory = useCallback(() => {
    undo.current.push(itemsRef.current)
    if (undo.current.length > 100) undo.current.shift()
    redo.current = []
    setCanUndo(true); setCanRedo(false)
  }, [])

  const restore = useCallback((from: Item[][], to: Item[][]) => {
    const snap = from.pop()
    if (!snap) return
    to.push(itemsRef.current)
    const cur = itemsRef.current
    const curMap = new Map(cur.map(i => [i.id, i]))
    const now = Date.now()
    const up: Item[] = []
    const next = snap.map(it => {
      if (curMap.get(it.id) === it) return it
      const stamped = { ...it, ts: Math.max(now, (curMap.get(it.id)?.ts ?? 0) + 1) }
      up.push(stamped)
      return stamped
    })
    const keep = new Set(next.map(i => i.id))
    itemsRef.current = next
    setItems(next)
    queue(up, cur.filter(i => !keep.has(i.id)).map(i => i.id))
    setSel(selRef.current.filter(id => keep.has(id)))
    setCanUndo(undo.current.length > 0); setCanRedo(redo.current.length > 0)
    scheduleSave()
  }, [queue, scheduleSave, setSel])
  const doUndo = useCallback(() => restore(undo.current, redo.current), [restore])
  const doRedo = useCallback(() => restore(redo.current, undo.current), [restore])

  // ─── Chargement / changement de tableau ───────────────────────────────────
  const openBoard = useCallback((id: string, fallbackTitle?: string) => {
    const saved = readJSON<unknown>(boardKey(id))
    const board = sanitizeBoard(saved)
    const next: Board = board ? { ...board, id } : { id, title: fallbackTitle ?? 'Nouveau tableau', items: [], updatedAt: Date.now() }
    boardRef.current = { id, title: next.title }
    itemsRef.current = next.items
    undo.current = []; redo.current = []
    setCanUndo(false); setCanRedo(false)
    setBoardId(id); setTitle(next.title); setItems(next.items); setSel([]); setEditing(null)
    const box = svgRef.current?.getBoundingClientRect()
    const w = box?.width ?? 900, h = box?.height ?? 600
    const content = unionBounds(next.items)
    if (content && content.w + content.h > 0) {
      const k = clampK(Math.min((w - 160) / Math.max(content.w, 1), (h - 160) / Math.max(content.h, 1), 1))
      setView({ k, x: w / 2 - (content.x + content.w / 2) * k, y: h / 2 - (content.y + content.h / 2) * k })
    } else setView({ k: 1, x: w / 2, y: h / 2 })
    if (!board) { dirty.current = true; saveNow() }
    localStorage.setItem('etagia.tb.last', id)
  }, [saveNow, setSel, setView])

  useEffect(() => {
    // Lecture du stockage local : possible seulement côté navigateur, après l'hydratation.
    const idx = readJSON<IndexEntry[]>(INDEX_KEY) ?? []
    // eslint-disable-next-line react-hooks/set-state-in-effect -- lecture du stockage local après hydratation
    setIndex(idx)
    if (initialRoom) {
      openBoard(`salle-${initialRoom}`, `Salle ${initialRoom}`)
    } else {
      const last = localStorage.getItem('etagia.tb.last')
      const target = idx.find(e => e.id === last) ?? idx[0]
      openBoard(target?.id ?? uid(), 'Mon premier tableau')
    }
    setReady(true)
    const onUnload = () => saveNow()
    window.addEventListener('pagehide', onUnload)
    return () => { window.removeEventListener('pagehide', onUnload); saveNow() }
    // Exécuté une seule fois au montage.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const switchBoard = (id: string) => { saveNow(); openBoard(id) }
  const newBoard = () => { saveNow(); openBoard(uid(), 'Nouveau tableau'); setPanel(null) }
  const renameBoard = (t: string) => { setTitle(t); boardRef.current.title = t; scheduleSave() }
  const deleteBoard = () => {
    if (!window.confirm(`Supprimer le tableau « ${title} » de cet appareil ? Cette action est définitive.`)) return
    const id = boardRef.current.id
    try { localStorage.removeItem(boardKey(id)) } catch { /* ignore */ }
    const idx = (readJSON<IndexEntry[]>(INDEX_KEY) ?? []).filter(e => e.id !== id)
    writeJSON(INDEX_KEY, idx); setIndex(idx); dirty.current = false
    openBoard(idx[0]?.id ?? uid(), 'Nouveau tableau')
  }

  // ─── Salle collaborative ──────────────────────────────────────────────────
  useEffect(() => {
    if (!ready) return
    // eslint-disable-next-line react-hooks/set-state-in-effect -- remise à zéro de l’état quand on quitte la salle
    if (!room) { setStatus('local'); setPeerCount(0); setPeers({}); return }
    if (!isSupabaseConfigured) { setStatus('unavailable'); return }
    setStatus('connecting')
    const sb = getSupabase()
    const ch = sb.channel(`tableau-blanc:${room}`, { config: { broadcast: { self: false }, presence: { key: clientId.current } } })
    channel.current = ch
    const applyRemote = (up: unknown, rm: unknown) => {
      let next = itemsRef.current
      const incoming = sanitizeItems(up)
      if (incoming.length) next = mergeItems(next, incoming)
      if (Array.isArray(rm)) {
        const gone = new Set(rm.filter((x): x is string => typeof x === 'string' && x.length <= 40).slice(0, 3000))
        if (gone.size) next = next.filter(i => !gone.has(i.id))
      }
      if (next === itemsRef.current) return
      itemsRef.current = next
      setItems(next)
      setSel(selRef.current.filter(id => next.some(i => i.id === id)))
      scheduleSave()
    }
    ch.on('broadcast', { event: 'items' }, ({ payload }) => applyRemote(payload?.up, payload?.rm))
      .on('broadcast', { event: 'sync' }, ({ payload }) => applyRemote(payload?.up, undefined))
      .on('broadcast', { event: 'hello' }, () => {
        window.setTimeout(() => {
          const all = itemsRef.current
          for (let i = 0; i < all.length; i += 120) void ch.send({ type: 'broadcast', event: 'sync', payload: { up: all.slice(i, i + 120) } })
        }, Math.random() * 400)
      })
      .on('broadcast', { event: 'cursor' }, ({ payload }) => {
        const p = payload as { id?: unknown; x?: unknown; y?: unknown; name?: unknown; laser?: unknown } | undefined
        if (!p || typeof p.id !== 'string' || typeof p.x !== 'number' || typeof p.y !== 'number' || !Number.isFinite(p.x) || !Number.isFinite(p.y)) return
        const name = typeof p.name === 'string' ? p.name.slice(0, 30) : 'Invité'
        setPeers(prev => ({ ...prev, [p.id as string]: { x: p.x as number, y: p.y as number, name, laser: p.laser === true, t: Date.now() } }))
      })
      .on('presence', { event: 'sync' }, () => {
        const state = ch.presenceState()
        setPeerCount(Object.keys(state).length)
        setPeers(prev => Object.fromEntries(Object.entries(prev).filter(([id]) => id in state)))
      })
      .subscribe(async st => {
        if (st === 'SUBSCRIBED') {
          live.current = true
          setStatus('live')
          await ch.track({ name: guestName.current })
          void ch.send({ type: 'broadcast', event: 'hello', payload: {} })
        } else if (st === 'CHANNEL_ERROR' || st === 'TIMED_OUT') { live.current = false; setStatus('error') }
        else if (st === 'CLOSED') { live.current = false }
      })
    const prune = window.setInterval(() => setPeers(prev => {
      const now = Date.now()
      const kept = Object.entries(prev).filter(([, p]) => now - p.t < 8000)
      return kept.length === Object.keys(prev).length ? prev : Object.fromEntries(kept)
    }), 3000)
    return () => {
      window.clearInterval(prune)
      live.current = false
      channel.current = null
      void sb.removeChannel(ch)
    }
  }, [room, ready, scheduleSave, setSel])

  const startRoom = () => {
    const code = newCode()
    setRoom(code)
    const url = new URL(window.location.href)
    url.searchParams.set('salle', code)
    window.history.replaceState(null, '', url.toString())
    setPanel('collab')
  }
  const leaveRoom = () => {
    setRoom('')
    const url = new URL(window.location.href)
    url.searchParams.delete('salle')
    window.history.replaceState(null, '', url.toString())
    setPanel(null)
  }
  const roomLink = () => (room ? `${window.location.origin}${window.location.pathname}?salle=${room}` : '')
  const copyLink = async () => {
    try { await navigator.clipboard.writeText(roomLink()); flash('Lien copié') } catch { flash('Copie impossible : sélectionnez le lien à la main') }
  }

  // ─── Vue : zoom, ajustement ───────────────────────────────────────────────
  const zoomAt = useCallback((sx: number, sy: number, factor: number) => {
    const v = viewRef.current
    const k = clampK(v.k * factor)
    const wx = (sx - v.x) / v.k, wy = (sy - v.y) / v.k
    setView({ k, x: sx - wx * k, y: sy - wy * k })
  }, [setView])
  const zoomCenter = (factor: number) => {
    const r = svgRef.current?.getBoundingClientRect()
    if (r) zoomAt(r.width / 2, r.height / 2, factor)
  }
  const fitView = useCallback((list?: Item[]) => {
    const r = svgRef.current?.getBoundingClientRect()
    const box = unionBounds(list && list.length ? list : itemsRef.current)
    if (!r) return
    if (!box) { setView({ k: 1, x: r.width / 2, y: r.height / 2 }); return }
    const k = clampK(Math.min((r.width - 160) / Math.max(box.w, 1), (r.height - 160) / Math.max(box.h, 1), 1.5))
    setView({ k, x: r.width / 2 - (box.x + box.w / 2) * k, y: r.height / 2 - (box.y + box.h / 2) * k })
  }, [setView])

  useEffect(() => {
    const el = svgRef.current
    if (!el) return
    const onWheel = (e: WheelEvent) => {
      e.preventDefault()
      const r = el.getBoundingClientRect()
      const mouseLike = e.deltaMode === 1 || (e.deltaX === 0 && Math.abs(e.deltaY) >= 50 && Number.isInteger(e.deltaY))
      if (e.ctrlKey || e.metaKey || mouseLike) zoomAt(e.clientX - r.left, e.clientY - r.top, Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0015)))
      else { const v = viewRef.current; setView({ ...v, x: v.x - e.deltaX, y: v.y - e.deltaY }) }
    }
    el.addEventListener('wheel', onWheel, { passive: false })
    return () => el.removeEventListener('wheel', onWheel)
  }, [zoomAt, setView, ready])

  // ─── Actions sur la sélection ─────────────────────────────────────────────
  const selected = useMemo(() => items.filter(i => sel.includes(i.id)), [items, sel])
  const removeSelection = useCallback(() => {
    const ids = new Set(selRef.current)
    if (!ids.size) return
    commit(prev => prev.filter(i => !ids.has(i.id)), { history: true })
    setSel([]); setEditing(null)
  }, [commit, setSel])
  const duplicateSelection = useCallback(() => {
    const ids = new Set(selRef.current)
    const copies = itemsRef.current.filter(i => ids.has(i.id)).map(i => ({ ...i, id: uid(), x: i.x + 24, y: i.y + 24, points: i.points ? i.points.map(p => [...p] as Pt) : undefined }))
    if (!copies.length) return
    commit(prev => [...prev, ...copies], { history: true })
    setSel(copies.map(c => c.id))
  }, [commit, setSel])
  const recolor = (color: string) => {
    const ids = new Set(selRef.current)
    commit(prev => prev.map(i => (ids.has(i.id) && i.color !== color ? { ...i, color } : i)), { history: true })
  }
  const reorder = (toFront: boolean) => {
    const ids = new Set(selRef.current)
    commit(prev => { const a = prev.filter(i => ids.has(i.id)), b = prev.filter(i => !ids.has(i.id)); return toFront ? [...b, ...a] : [...a, ...b] }, { history: true })
  }

  const insertTemplate = (id: string) => {
    const t = TEMPLATES.find(x => x.id === id)
    const r = svgRef.current?.getBoundingClientRect()
    if (!t || !r) return
    const v = viewRef.current
    const cx = Math.round((r.width / 2 - v.x) / v.k / 20) * 20, cy = Math.round((r.height / 2 - v.y) / v.k / 20) * 20
    const built = t.build().map(i => ({ ...i, x: i.x + cx, y: i.y + cy }))
    commit(prev => [...prev, ...built], { history: true })
    setSel(built.map(i => i.id)); setPanel(null)
    fitView(built)
  }

  // ─── Texte : édition en place ─────────────────────────────────────────────
  const startEdit = useCallback((id: string, isNew = false) => {
    const it = itemsRef.current.find(i => i.id === id)
    if (!it || !textKinds.has(it.kind)) return
    if (!isNew) pushHistory()
    newItemId.current = isNew ? id : null
    setSel([id]); setEditing(id)
  }, [pushHistory, setSel])
  const changeText = (id: string, text: string) => {
    commit(prev => prev.map(i => {
      if (i.id !== id) return i
      const h = i.kind === 'text' ? Math.max(44, text.split('\n').length * 28 + 16) : i.h
      return { ...i, text: text.slice(0, 2000), h }
    }))
  }
  const finishEdit = () => {
    const id = editing
    if (!id) return
    setEditing(null)
    const it = itemsRef.current.find(i => i.id === id)
    if (it && it.kind === 'text' && !it.text) { commit(prev => prev.filter(i => i.id !== id)); setSel([]) }
  }

  // ─── Pointeur ─────────────────────────────────────────────────────────────
  const toWorld = (e: { clientX: number; clientY: number }) => {
    const r = svgRef.current!.getBoundingClientRect()
    const v = viewRef.current
    const sx = e.clientX - r.left, sy = e.clientY - r.top
    return { sx, sy, x: (sx - v.x) / v.k, y: (sy - v.y) / v.k }
  }

  const sendCursor = (x: number, y: number, laserOn: boolean) => {
    const ch = channel.current
    const now = performance.now()
    if (!ch || !live.current || now - lastCursor.current < 50) return
    lastCursor.current = now
    void ch.send({ type: 'broadcast', event: 'cursor', payload: { id: clientId.current, x, y, name: guestName.current, laser: laserOn } })
  }

  const onPointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    svgRef.current?.setPointerCapture(e.pointerId)
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
    setPanel(null)
    if (pointers.current.size === 2) {
      const [a, b] = Array.from(pointers.current.values())
      const r = svgRef.current!.getBoundingClientRect()
      const v = viewRef.current
      const cx = (a.x + b.x) / 2 - r.left, cy = (a.y + b.y) / 2 - r.top
      gesture.current = { type: 'pinch', d0: Math.hypot(a.x - b.x, a.y - b.y) || 1, k0: v.k, wx: (cx - v.x) / v.k, wy: (cy - v.y) / v.k }
      return
    }
    const p = toWorld(e)
    const t = toolRef.current
    const v = viewRef.current
    if (e.button === 1 || t === 'hand' || spaceDown.current) {
      gesture.current = { type: 'pan', sx: e.clientX, sy: e.clientY, v: { ...v } }
      setPanning(true)
      return
    }
    if (e.button !== 0) return

    if (t === 'select') {
      const one = selRef.current.length === 1 ? itemsRef.current.find(i => i.id === selRef.current[0]) : undefined
      const grab = 12 / v.k
      if (one && isBox(one.kind) && one.kind !== 'text' && Math.hypot(p.x - (one.x + one.w), p.y - (one.y + one.h)) <= grab) {
        pushHistory(); gesture.current = { type: 'resize', orig: one, moved: false }; return
      }
      if (one && isSegment(one.kind)) {
        const d0 = Math.hypot(p.x - one.x, p.y - one.y), d1 = Math.hypot(p.x - (one.x + one.w), p.y - (one.y + one.h))
        if (Math.min(d0, d1) <= grab) { pushHistory(); gesture.current = { type: 'endpoint', orig: one, end: d0 < d1 ? 0 : 1, moved: false }; return }
      }
      const hit = topAt(itemsRef.current, p.x, p.y, 6 / v.k)
      if (hit) {
        if (e.shiftKey) {
          setSel(selRef.current.includes(hit.id) ? selRef.current.filter(id => id !== hit.id) : [...selRef.current, hit.id])
          return
        }
        const ids = selRef.current.includes(hit.id) ? selRef.current : [hit.id]
        if (ids !== selRef.current) setSel(ids)
        const orig = new Map<string, Item>()
        for (const id of ids) { const it = itemsRef.current.find(i => i.id === id); if (it) orig.set(id, it) }
        // Déplacer un cadre emporte ce qu'il contient.
        for (const it of Array.from(orig.values())) {
          if (it.kind !== 'frame') continue
          for (const inner of itemsRef.current) {
            if (inner.id === it.id || orig.has(inner.id)) continue
            const b = bounds(inner)
            if (b.x >= it.x && b.y >= it.y && b.x + b.w <= it.x + it.w && b.y + b.h <= it.y + it.h) orig.set(inner.id, inner)
          }
        }
        gesture.current = { type: 'move', start: [p.x, p.y], orig, moved: false }
      } else {
        const base = e.shiftKey ? selRef.current : []
        if (!e.shiftKey) setSel([])
        gesture.current = { type: 'marquee', start: [p.x, p.y], add: e.shiftKey, base }
        setMarquee({ x: p.x, y: p.y, w: 0, h: 0 })
      }
      return
    }

    if (t === 'note' || t === 'text') {
      const it = makeItem(t, 0, 0)
      const placed = { ...it, x: p.x - it.w / 2, y: p.y - (t === 'note' ? it.h / 2 : it.h / 2) }
      commit(prev => [...prev, placed], { history: true })
      setTool('select')
      startEdit(placed.id, true)
      return
    }
    if (t === 'rect' || t === 'ellipse' || t === 'frame' || t === 'line' || t === 'arrow') {
      const it = makeItem(t, p.x, p.y, isSegment(t) ? { w: 0, h: 0 } : { w: 0, h: 0 })
      commit(prev => [...prev, it], { history: true })
      gesture.current = { type: 'draw', id: it.id, start: [p.x, p.y], kind: t }
      return
    }
    if (t === 'pen') {
      const it = makeItem('pen', p.x, p.y, { points: [[0, 0]], color: selRef.current.length ? '#1F1D1A' : '#1F1D1A' })
      commit(prev => [...prev, it], { history: true })
      gesture.current = { type: 'pen', id: it.id, origin: [p.x, p.y] }
      return
    }
    if (t === 'eraser') {
      pushHistory()
      gesture.current = { type: 'erase' }
      eraseAt(p.x, p.y)
      return
    }
    if (t === 'laser') {
      gesture.current = { type: 'laser' }
      pushLaser(p.x, p.y)
    }
  }

  const eraseAt = (x: number, y: number) => {
    const hit = topAt(itemsRef.current, x, y, 8 / viewRef.current.k)
    if (hit) commit(prev => prev.filter(i => i.id !== hit.id))
  }
  const pushLaser = (x: number, y: number) => {
    setLaser(prev => [...prev.slice(-14), [x, y]])
    sendCursor(x, y, true)
    if (laserTimer.current) window.clearTimeout(laserTimer.current)
    laserTimer.current = window.setTimeout(() => setLaser([]), 900)
  }

  const onPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (pointers.current.has(e.pointerId)) pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
    const g = gesture.current
    if (g?.type === 'pinch') {
      if (pointers.current.size < 2) return
      const [a, b] = Array.from(pointers.current.values())
      const r = svgRef.current!.getBoundingClientRect()
      const cx = (a.x + b.x) / 2 - r.left, cy = (a.y + b.y) / 2 - r.top
      const k = clampK(g.k0 * (Math.hypot(a.x - b.x, a.y - b.y) / g.d0))
      setView({ k, x: cx - g.wx * k, y: cy - g.wy * k })
      return
    }
    const p = toWorld(e)
    if (!g) { sendCursor(p.x, p.y, toolRef.current === 'laser'); return }
    sendCursor(p.x, p.y, g.type === 'laser')
    switch (g.type) {
      case 'pan':
        setView({ ...g.v, x: g.v.x + (e.clientX - g.sx), y: g.v.y + (e.clientY - g.sy) })
        break
      case 'move': {
        const dx = p.x - g.start[0], dy = p.y - g.start[1]
        if (!g.moved) { if (Math.hypot(dx, dy) * viewRef.current.k < 3) return; g.moved = true; pushHistory() }
        commit(prev => prev.map(i => { const o = g.orig.get(i.id); return o ? { ...o, x: o.x + dx, y: o.y + dy } : i }))
        break
      }
      case 'resize': {
        g.moved = true
        const w = Math.max(MIN_SIZE, p.x - g.orig.x), h = Math.max(MIN_SIZE, p.y - g.orig.y)
        commit(prev => prev.map(i => (i.id === g.orig.id ? { ...g.orig, w, h } : i)))
        break
      }
      case 'endpoint': {
        g.moved = true
        const o = g.orig
        const next = g.end === 1
          ? { ...o, w: p.x - o.x, h: p.y - o.y }
          : { ...o, x: p.x, y: p.y, w: o.x + o.w - p.x, h: o.y + o.h - p.y }
        commit(prev => prev.map(i => (i.id === o.id ? next : i)))
        break
      }
      case 'marquee': {
        const x = Math.min(g.start[0], p.x), y = Math.min(g.start[1], p.y), w = Math.abs(p.x - g.start[0]), h = Math.abs(p.y - g.start[1])
        setMarquee({ x, y, w, h })
        const hits = itemsRef.current.filter(i => intersectsRect(i, { x, y, w, h })).map(i => i.id)
        setSel(Array.from(new Set([...g.base, ...hits])))
        break
      }
      case 'draw': {
        const [sx, sy] = g.start
        commit(prev => prev.map(i => {
          if (i.id !== g.id) return i
          return isSegment(g.kind)
            ? { ...i, w: p.x - sx, h: p.y - sy }
            : { ...i, x: Math.min(sx, p.x), y: Math.min(sy, p.y), w: Math.abs(p.x - sx), h: Math.abs(p.y - sy) }
        }))
        break
      }
      case 'pen':
        commit(prev => prev.map(i => {
          if (i.id !== g.id) return i
          const pts = i.points ?? []
          const last = pts[pts.length - 1]
          const pt: Pt = [p.x - g.origin[0], p.y - g.origin[1]]
          if (last && Math.hypot(pt[0] - last[0], pt[1] - last[1]) < 1.5 / viewRef.current.k) return i
          return { ...i, points: pts.length >= 2500 ? pts : [...pts, pt] }
        }))
        break
      case 'erase':
        eraseAt(p.x, p.y)
        break
      case 'laser':
        pushLaser(p.x, p.y)
        break
    }
  }

  const onPointerUp = (e: React.PointerEvent<SVGSVGElement>) => {
    pointers.current.delete(e.pointerId)
    const g = gesture.current
    if (g?.type === 'pinch') { if (pointers.current.size < 2) gesture.current = null; return }
    gesture.current = null
    setPanning(false)
    if (!g) return
    if (g.type === 'marquee') setMarquee(null)
    if (g.type === 'draw') {
      const it = itemsRef.current.find(i => i.id === g.id)
      if (it) {
        const tiny = isSegment(it.kind) ? Math.hypot(it.w, it.h) < 8 : it.w < 10 && it.h < 10
        if (tiny && isSegment(it.kind)) { commit(prev => prev.filter(i => i.id !== g.id)) }
        else {
          if (tiny) { const d = makeItem(it.kind, it.x, it.y); commit(prev => prev.map(i => (i.id === g.id ? { ...i, w: d.w, h: d.h } : i))) }
          setSel([g.id]); setTool('select')
        }
      }
    }
    if (g.type === 'pen') {
      commit(prev => prev.map(i => (i.id === g.id ? fitPen({ ...i, points: simplify(i.points ?? []) }) : i)))
    }
    if (g.type === 'move' && g.moved) saveNow()
  }

  const onDoubleClick = (e: React.MouseEvent<SVGSVGElement>) => {
    if (toolRef.current !== 'select') return
    const p = toWorld(e)
    const hit = topAt(itemsRef.current, p.x, p.y, 6 / viewRef.current.k)
    if (hit && textKinds.has(hit.kind)) { startEdit(hit.id); return }
    if (!hit) {
      const it = makeItem('note', 0, 0)
      const placed = { ...it, x: p.x - it.w / 2, y: p.y - it.h / 2 }
      commit(prev => [...prev, placed], { history: true })
      startEdit(placed.id, true)
    }
  }

  // ─── Clavier ──────────────────────────────────────────────────────────────
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (inField(e.target)) return
      const mod = e.ctrlKey || e.metaKey
      const key = e.key.toLowerCase()
      if (e.key === ' ') { spaceDown.current = true; e.preventDefault(); return }
      if (mod && key === 'z') { e.preventDefault(); if (e.shiftKey) doRedo(); else doUndo(); return }
      if (mod && key === 'y') { e.preventDefault(); doRedo(); return }
      if (mod && key === 'd') { e.preventDefault(); duplicateSelection(); return }
      if (mod && key === 'a') { e.preventDefault(); setSel(itemsRef.current.map(i => i.id)); return }
      if (mod) return
      if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); removeSelection(); return }
      if (e.key === 'Escape') { setSel([]); setTool('select'); setPanel(null); return }
      if (e.key === 'Enter' && selRef.current.length === 1) { startEdit(selRef.current[0]); e.preventDefault(); return }
      if (key === '+' || key === '=') { zoomCenter(1.2); return }
      if (key === '-') { zoomCenter(1 / 1.2); return }
      if (key === '0') { fitView(); return }
      if (e.key.startsWith('Arrow') && selRef.current.length) {
        e.preventDefault()
        const step = e.shiftKey ? 40 : 8
        const dx = e.key === 'ArrowLeft' ? -step : e.key === 'ArrowRight' ? step : 0
        const dy = e.key === 'ArrowUp' ? -step : e.key === 'ArrowDown' ? step : 0
        const ids = new Set(selRef.current)
        pushHistory()
        commit(prev => prev.map(i => (ids.has(i.id) ? { ...i, x: i.x + dx, y: i.y + dy } : i)))
        return
      }
      const t = KEY_TO_TOOL[key]
      if (t) setTool(t)
    }
    const up = (e: KeyboardEvent) => { if (e.key === ' ') spaceDown.current = false }
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up) }
    // zoomCenter et fitView ne dépendent que de refs stables.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [doUndo, doRedo, duplicateSelection, removeSelection, startEdit, commit, pushHistory, setSel, setTool])

  // ─── Minuteur, plein écran ────────────────────────────────────────────────
  useEffect(() => {
    if (!timer.running) return
    const id = window.setInterval(() => setTimer(t => (t.left <= 1 ? { ...t, left: 0, running: false } : { ...t, left: t.left - 1 })), 1000)
    return () => window.clearInterval(id)
  }, [timer.running])
  useEffect(() => {
    const on = () => setFullscreen(document.fullscreenElement === rootRef.current)
    document.addEventListener('fullscreenchange', on)
    return () => document.removeEventListener('fullscreenchange', on)
  }, [])
  const toggleFullscreen = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen()
      else await rootRef.current?.requestFullscreen()
    } catch { flash('Le plein écran n’est pas disponible sur cet appareil') }
  }

  // ─── Export / import ──────────────────────────────────────────────────────
  const exportPng = () => {
    const list = selected.length ? selected : items
    const canvas = renderPng(list)
    if (!canvas) { flash('Rien à exporter'); return }
    canvas.toBlob(b => { if (b) download(b, `${fileSafe(title)}.png`) }, 'image/png')
    setPanel(null)
  }
  const exportJson = () => {
    const board: Board = { id: boardRef.current.id, title, items: itemsRef.current, updatedAt: Date.now() }
    download(new Blob([JSON.stringify({ format: 'etagia-tableau-blanc', version: 1, board }, null, 2)], { type: 'application/json' }), `${fileSafe(title)}.json`)
    setPanel(null)
  }
  const importJson = async (file: File | undefined) => {
    if (!file) return
    try {
      if (file.size > 5_000_000) throw new Error('trop volumineux')
      const raw = JSON.parse(await file.text()) as { board?: unknown }
      const board = sanitizeBoard(raw?.board ?? raw)
      if (!board || board.items.length === 0) throw new Error('vide')
      saveNow()
      const id = uid()
      writeJSON(boardKey(id), { ...board, id })
      const idx = [{ id, title: board.title, updatedAt: Date.now() }, ...(readJSON<IndexEntry[]>(INDEX_KEY) ?? [])]
      writeJSON(INDEX_KEY, idx); setIndex(idx)
      openBoard(id)
      flash('Tableau importé')
    } catch { flash('Fichier illisible : choisissez un export JSON du tableau blanc') }
    if (fileRef.current) fileRef.current.value = ''
    setPanel(null)
  }

  // ─── Rendu ────────────────────────────────────────────────────────────────
  const one = selected.length === 1 ? selected[0] : undefined
  const k = view.k
  const sw = (n: number) => n / k
  const palette = selected.every(i => i.kind === 'note') ? NOTE_COLORS : INK_COLORS
  const editItem = editing ? items.find(i => i.id === editing) : undefined
  const mm = String(Math.floor(timer.left / 60)).padStart(2, '0'), ss = String(timer.left % 60).padStart(2, '0')
  const statusText = { local: 'Sur cet appareil', connecting: 'Connexion…', live: `En direct · ${Math.max(peerCount, 1)} connecté${peerCount > 1 ? 's' : ''}`, unavailable: 'Temps réel indisponible', error: 'Connexion interrompue' }[status]
  const toggle = (p: Exclude<Panel, null>) => setPanel(cur => (cur === p ? null : p))

  return (
    <div className={s.root} ref={rootRef}>
      <div className={s.head}>
        <input className={s.title} value={title} onChange={e => renameBoard(e.target.value)} aria-label="Titre du tableau" maxLength={80} />
        <span className={s.live} role="status">
          <span className={s.dot} data-on={status === 'live'} data-bad={status === 'error' || status === 'unavailable'} />
          {statusText}
        </span>
        <span className={s.spacer} />
        {!room && (
          <select className={s.btn} value={boardId} onChange={e => switchBoard(e.target.value)} aria-label="Mes tableaux">
            {index.some(e => e.id === boardId) ? null : <option value={boardId}>{title || 'Tableau'}</option>}
            {index.map(e => <option key={e.id} value={e.id}>{e.title}</option>)}
          </select>
        )}
        <button className={s.btn} onClick={newBoard} title="Nouveau tableau"><FilePlus size={16} strokeWidth={1.5} />Nouveau</button>
        <div className={s.panelWrap}>
          <button className={s.btn} aria-expanded={panel === 'templates'} onClick={() => toggle('templates')}><LayoutTemplate size={16} strokeWidth={1.5} />Modèles</button>
          {panel === 'templates' && (
            <div className={s.panel} role="dialog" aria-label="Modèles pédagogiques">
              <h3>Modèles pédagogiques</h3>
              <div>{TEMPLATES.map(t => (
                <button key={t.id} className={s.tpl} onClick={() => insertTemplate(t.id)}><strong>{t.label}</strong><span>{t.desc}</span></button>
              ))}</div>
            </div>
          )}
        </div>
        <div className={s.panelWrap}>
          <button className={s.btn} aria-expanded={panel === 'timer'} onClick={() => toggle('timer')}><Timer size={16} strokeWidth={1.5} />{timer.running || timer.left !== timer.total ? `${mm}:${ss}` : 'Minuteur'}</button>
          {panel === 'timer' && (
            <div className={s.panel} role="dialog" aria-label="Minuteur">
              <h3>Minuteur</h3>
              <div className={s.timerRead} data-done={timer.left === 0}>{mm}:{ss}</div>
              <div className={s.row}>
                {[1, 5, 10, 15].map(m => <button key={m} className={s.btn} onClick={() => setTimer({ total: m * 60, left: m * 60, running: false })}>{m} min</button>)}
              </div>
              <div className={s.row}>
                <button className={s.btn} onClick={() => setTimer(t => ({ ...t, left: t.left === 0 ? t.total : t.left, running: !t.running }))}>{timer.running ? 'Pause' : 'Démarrer'}</button>
                <button className={s.btn} onClick={() => setTimer(t => ({ ...t, left: t.total, running: false }))}>Réinitialiser</button>
              </div>
              <small>Le minuteur est local : chaque participant a le sien.</small>
            </div>
          )}
        </div>
        <div className={s.panelWrap}>
          <button className={s.btn} aria-expanded={panel === 'collab'} aria-pressed={!!room} onClick={() => toggle('collab')}><Users size={16} strokeWidth={1.5} />{room ? 'Salle' : 'Collaborer'}</button>
          {panel === 'collab' && (
            <div className={s.panel} role="dialog" aria-label="Salle collaborative">
              <h3>Salle collaborative</h3>
              {!room ? (
                <>
                  <p>Ouvrez une salle et partagez le lien : chacun voit les modifications et les curseurs des autres en direct.</p>
                  <button className={s.btn} onClick={startRoom}><Presentation size={16} strokeWidth={1.5} />Ouvrir une salle</button>
                </>
              ) : (
                <>
                  <div className={s.code} aria-label="Code de la salle">{room}</div>
                  <div className={s.row}>
                    <button className={s.btn} onClick={copyLink}><LinkIcon size={16} strokeWidth={1.5} />Copier le lien</button>
                    <button className={s.btn} onClick={leaveRoom}>Quitter la salle</button>
                  </div>
                  <small>Toute personne disposant du lien peut entrer et modifier le tableau. Ne le partagez qu’avec votre classe.</small>
                  {status === 'unavailable' && <small>Le temps réel n’est pas configuré sur ce déploiement : le tableau reste utilisable seul.</small>}
                </>
              )}
            </div>
          )}
        </div>
        <div className={s.panelWrap}>
          <button className={s.btn} aria-expanded={panel === 'export'} onClick={() => toggle('export')}><Download size={16} strokeWidth={1.5} />Exporter</button>
          {panel === 'export' && (
            <div className={s.panel} role="dialog" aria-label="Exporter">
              <h3>Exporter</h3>
              <button className={s.tpl} onClick={exportPng}><strong>Image PNG</strong><span>{selected.length ? 'La sélection' : 'Tout le tableau'}, fond blanc, pour un support de cours.</span></button>
              <button className={s.tpl} onClick={exportJson}><strong>Fichier JSON</strong><span>Sauvegarde complète, à réimporter plus tard.</span></button>
              <button className={s.tpl} onClick={() => fileRef.current?.click()}><strong><Upload size={14} strokeWidth={1.5} style={{ verticalAlign: '-2px' }} /> Importer un JSON</strong><span>Ajoute le fichier comme nouveau tableau.</span></button>
            </div>
          )}
        </div>
        <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={e => importJson(e.target.files?.[0])} />
        <button className={s.btn} onClick={toggleFullscreen} aria-pressed={fullscreen} title="Plein écran">{fullscreen ? <Minimize size={16} strokeWidth={1.5} /> : <Maximize size={16} strokeWidth={1.5} />}</button>
        {!room && <button className={s.btn} onClick={deleteBoard} title="Supprimer ce tableau" aria-label="Supprimer ce tableau"><Trash2 size={16} strokeWidth={1.5} /></button>}
      </div>

      <div className={s.stage} style={{ backgroundSize: `${24 * k}px ${24 * k}px`, backgroundPosition: `${view.x}px ${view.y}px` }}>
        <svg
          ref={svgRef} className={s.svg} data-tool={tool} data-panning={panning}
          onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp} onPointerCancel={onPointerUp}
          onDoubleClick={onDoubleClick} onContextMenu={e => e.preventDefault()}
          role="application" aria-label="Surface du tableau blanc"
        >
          <g transform={`translate(${view.x} ${view.y}) scale(${k})`}>
            {items.map(it => <ItemView key={it.id} it={it} editing={editing === it.id} />)}

            {selected.map(it => {
              const b = bounds(it)
              return isSegment(it.kind) ? null : (
                <rect key={it.id} x={b.x - sw(4)} y={b.y - sw(4)} width={b.w + sw(8)} height={b.h + sw(8)} fill="none" stroke="#8A1F2D" strokeWidth={sw(1.5)} strokeDasharray={`${sw(5)} ${sw(3)}`} pointerEvents="none" />
              )
            })}
            {one && isBox(one.kind) && one.kind !== 'text' && !editing && (
              <rect x={one.x + one.w - sw(6)} y={one.y + one.h - sw(6)} width={sw(12)} height={sw(12)} fill="#fff" stroke="#8A1F2D" strokeWidth={sw(1.5)} pointerEvents="none" />
            )}
            {one && isSegment(one.kind) && (
              <g fill="#fff" stroke="#8A1F2D" strokeWidth={sw(1.5)} pointerEvents="none">
                <circle cx={one.x} cy={one.y} r={sw(6)} />
                <circle cx={one.x + one.w} cy={one.y + one.h} r={sw(6)} />
              </g>
            )}
            {marquee && <rect x={marquee.x} y={marquee.y} width={marquee.w} height={marquee.h} fill="rgba(14,35,64,.06)" stroke="#0E2340" strokeWidth={sw(1)} pointerEvents="none" />}
            {laser.length > 1 && <polyline points={laser.map(([x, y]) => `${x},${y}`).join(' ')} fill="none" stroke="#8A1F2D" strokeWidth={sw(4)} strokeLinecap="round" strokeLinejoin="round" opacity={0.55} pointerEvents="none" />}
            {laser.length > 0 && <circle cx={laser[laser.length - 1][0]} cy={laser[laser.length - 1][1]} r={sw(7)} fill="#8A1F2D" pointerEvents="none" />}
            {Object.entries(peers).filter(([, p]) => p.laser).map(([id, p]) => <circle key={id} cx={p.x} cy={p.y} r={sw(7)} fill="#8A1F2D" opacity={0.8} pointerEvents="none" />)}
          </g>
        </svg>

        {editItem && (
          <textarea
            className={s.editor} autoFocus value={editItem.text ?? ''} maxLength={2000}
            aria-label="Texte de l’objet"
            onFocus={e => e.currentTarget.setSelectionRange(e.currentTarget.value.length, e.currentTarget.value.length)}
            onChange={e => changeText(editItem.id, e.target.value)}
            onBlur={finishEdit}
            onKeyDown={e => { if (e.key === 'Escape' || (e.key === 'Enter' && (e.ctrlKey || e.metaKey))) { e.preventDefault(); e.currentTarget.blur() } e.stopPropagation() }}
            style={editItem.kind === 'frame'
              ? { left: view.x + editItem.x * k + 10 * k, top: view.y + editItem.y * k + 6 * k, width: Math.max(editItem.w - 20, 40) * k, height: 20 * k, fontSize: 14 * k, fontWeight: 600 }
              : editItem.kind === 'ellipse'
                ? { left: view.x + (editItem.x + 15) * k, top: view.y + (editItem.y + editItem.h / 2 - 12) * k, width: Math.max(editItem.w - 30, 40) * k, height: 24 * k, fontSize: 16 * k, textAlign: 'center', fontWeight: 600 }
                : {
                  left: view.x + (editItem.x + (editItem.kind === 'text' ? 0 : editItem.kind === 'note' ? 14 : 12)) * k,
                  top: view.y + (editItem.y + (editItem.kind === 'text' ? 0 : editItem.kind === 'note' ? 14 : 12)) * k,
                  width: (editItem.w - (editItem.kind === 'text' ? 0 : editItem.kind === 'note' ? 28 : 24)) * k,
                  height: Math.max(editItem.h - (editItem.kind === 'text' ? 0 : editItem.kind === 'note' ? 28 : 24), 24) * k,
                  fontSize: (editItem.kind === 'text' ? 20 : 16) * k,
                  color: editItem.kind === 'text' || editItem.kind === 'rect' ? editItem.color : undefined,
                }}
          />
        )}

        {Object.entries(peers).map(([id, p]) => (
          <div key={id} className={s.cursor} data-laser={p.laser} style={{ left: view.x + p.x * k, top: view.y + p.y * k }}>
            <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="M1 1l11 4.5-4.6 1.6L5.8 12z" fill={p.laser ? '#8A1F2D' : '#0E2340'} /></svg>
            <span>{p.name}</span>
          </div>
        ))}

        <div className={s.tools} role="toolbar" aria-label="Outils" aria-orientation="vertical">
          {TOOLS.map((t, i) => (
            <span key={t.id} style={{ display: 'contents' }}>
              {(i === 2 || i === 9) && <div className={s.sep} />}
              <button className={s.tool} aria-pressed={tool === t.id} title={`${t.label} (${t.key})`} aria-label={t.label} onClick={() => setTool(t.id)}>
                <t.icon size={18} strokeWidth={1.5} />
              </button>
            </span>
          ))}
        </div>

        {selected.length > 0 && !editing && (
          <div className={s.ctx} role="toolbar" aria-label="Actions sur la sélection">
            {selected.some(i => i.kind !== 'pen' || true) && palette.map(c => (
              <button key={c} className={s.swatch} style={{ background: c }} aria-label={`Couleur ${c}`} aria-pressed={one?.color === c} onClick={() => recolor(c)} />
            ))}
            <div className={s.sep} />
            {one && textKinds.has(one.kind) && <button className={s.mini} onClick={() => startEdit(one.id)} title="Modifier le texte (Entrée)"><Type size={15} strokeWidth={1.5} />Texte</button>}
            <button className={s.mini} onClick={duplicateSelection} title="Dupliquer (Ctrl+D)" aria-label="Dupliquer"><Copy size={15} strokeWidth={1.5} /></button>
            <button className={s.mini} onClick={() => reorder(true)} title="Mettre au premier plan" aria-label="Premier plan"><ChevronsUp size={15} strokeWidth={1.5} /></button>
            <button className={s.mini} onClick={() => reorder(false)} title="Mettre à l’arrière-plan" aria-label="Arrière-plan"><ChevronsDown size={15} strokeWidth={1.5} /></button>
            <button className={s.mini} onClick={removeSelection} title="Supprimer (Suppr)" aria-label="Supprimer"><Trash2 size={15} strokeWidth={1.5} /></button>
          </div>
        )}

        <div className={`${s.dock} ${s.dockL}`}>
          <button className={s.mini} onClick={doUndo} disabled={!canUndo} title="Annuler (Ctrl+Z)" aria-label="Annuler"><Undo2 size={16} strokeWidth={1.5} /></button>
          <button className={s.mini} onClick={doRedo} disabled={!canRedo} title="Rétablir (Ctrl+Y)" aria-label="Rétablir"><Redo2 size={16} strokeWidth={1.5} /></button>
        </div>
        <div className={`${s.dock} ${s.dockR}`}>
          <button className={s.mini} onClick={() => zoomCenter(1 / 1.2)} title="Zoom arrière (-)" aria-label="Zoom arrière"><Minus size={16} strokeWidth={1.5} /></button>
          <span className={s.zoomRead}>{Math.round(k * 100)} %</span>
          <button className={s.mini} onClick={() => zoomCenter(1.2)} title="Zoom avant (+)" aria-label="Zoom avant"><Plus size={16} strokeWidth={1.5} /></button>
          <button className={s.mini} onClick={() => fitView()} title="Tout afficher (0)" aria-label="Tout afficher"><Scan size={16} strokeWidth={1.5} /></button>
        </div>
        <div className={s.hint} role="status">{message || (items.length === 0 ? 'Double-cliquez pour poser une note · choisissez un modèle · Espace + glisser pour déplacer la vue' : '')}</div>
      </div>
    </div>
  )
}
