'use client'
// Carte mentale en SVG pur (aucune dépendance), lisible à l'écran et à l'impression.

export type MindNode = { title: string; children?: MindNode[] }

const PALETTE = ['#1E7F74', '#2B4A7A', '#C65D47', '#8A6212', '#5E4B8B', '#2F7D5B']
const COL_W = 210
const GAP_X = 56
const GAP_Y = 12
const LINE_H = 16
const MAX_CHARS = 24

function wrap(text: string): string[] {
  const words = String(text ?? '').split(/\s+/).filter(Boolean)
  const lines: string[] = []
  let cur = ''
  for (const w of words) {
    if ((cur + ' ' + w).trim().length > MAX_CHARS && cur) { lines.push(cur); cur = w } else cur = (cur + ' ' + w).trim()
  }
  if (cur) lines.push(cur)
  const cut = lines.slice(0, 3)
  if (lines.length > 3) cut[2] = cut[2].replace(/.{0,2}$/, '…')
  return cut.length ? cut : ['—']
}

type Laid = { node: MindNode; lines: string[]; depth: number; y: number; h: number; color: string; kids: Laid[] }

function layout(node: MindNode, depth: number, color: string, cursor: { y: number }): Laid {
  const lines = wrap(node.title)
  const h = 14 + lines.length * LINE_H
  const kids = (node.children ?? []).slice(0, 8).map((c, i) =>
    layout(c, depth + 1, depth === 0 ? PALETTE[i % PALETTE.length] : color, cursor))
  let y: number
  if (kids.length === 0) { y = cursor.y; cursor.y += h + GAP_Y }
  else { y = (kids[0].y + kids[kids.length - 1].y) / 2 }
  return { node, lines, depth, y, h, color, kids }
}

export default function MindMap({ data }: { data: MindNode }) {
  const root = layout(data, 0, '#2A2118', { y: 0 })

  const items: React.ReactNode[] = []
  let maxDepth = 0
  let maxY = 0
  const walk = (n: Laid, parent?: Laid) => {
    maxDepth = Math.max(maxDepth, n.depth)
    maxY = Math.max(maxY, n.y + n.h)
    const x = n.depth * (COL_W + GAP_X)
    if (parent) {
      const px = parent.depth * (COL_W + GAP_X) + COL_W
      const py = parent.y + parent.h / 2
      const cy = n.y + n.h / 2
      const mx = (px + x) / 2
      items.push(
        <path key={`l-${n.depth}-${n.y}-${n.node.title}`} d={`M${px},${py} C${mx},${py} ${mx},${cy} ${x},${cy}`}
          fill="none" stroke={n.color} strokeWidth={2} strokeOpacity={0.55} />,
      )
    }
    const isRoot = n.depth === 0
    items.push(
      <g key={`n-${n.depth}-${n.y}-${n.node.title}`}>
        <rect x={x} y={n.y} width={COL_W} height={n.h} rx={12}
          fill={isRoot ? '#D4A24C' : n.depth === 1 ? n.color : '#FFFFFF'}
          stroke={isRoot ? '#B07F2A' : n.color} strokeWidth={1.5} />
        {n.lines.map((l, i) => (
          <text key={i} x={x + COL_W / 2} y={n.y + 8 + (i + 1) * LINE_H - 4} textAnchor="middle"
            fontSize={12.5} fontWeight={isRoot || n.depth === 1 ? 700 : 500}
            fill={isRoot ? '#0F2237' : n.depth === 1 ? '#FFFFFF' : '#14202E'}
            fontFamily="Hanken Grotesk, Segoe UI, Arial, sans-serif">{l}</text>
        ))}
      </g>,
    )
    n.kids.forEach(k => walk(k, n))
  }
  walk(root)

  const width = (maxDepth + 1) * COL_W + maxDepth * GAP_X
  const height = Math.max(maxY, 60)

  return (
    <div className="mindmap-scroll" style={{ overflowX: 'auto', paddingBottom: 8 }}>
      <svg xmlns="http://www.w3.org/2000/svg" viewBox={`-4 -4 ${width + 8} ${height + 8}`}
        width={width + 8} height={height + 8} role="img" aria-label={`Carte mentale : ${data.title}`}>
        {items}
      </svg>
    </div>
  )
}
