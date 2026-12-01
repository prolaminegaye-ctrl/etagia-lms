// lib/ia/export.ts — Export / impression des contenus générés par l'IA.
// Aucune dépendance : on compose un document HTML propre dans un iframe caché
// puis on lance l'impression du navigateur ("Enregistrer au format PDF" est
// proposé dans la boîte de dialogue d'impression, sur ordinateur comme mobile).

export function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

export function plainGeneratedText(value: string): string {
  return value.replace(/^ {0,3}#{1,6}\s+/gm, '')
    .replace(/^(?:\s*)```[^\n]*$/gm, '')
    .replace(/\*\*([^*\n]+)\*\*|__([^_\n]+)__/g, (_, a, b) => a ?? b)
    .replace(/^ {0,3}[-*_]{3,}\s*$/gm, '')
    .replace(/^ {0,3}[-*] /gm, '• ')
    .trim()
}

function inline(s: string): string {
  return escapeHtml(s).replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
}

/** Lignes de tableau markdown : « | a | b | » (la ligne de séparation « |---| » est ignorée). */
export function parseTable(lines: string[]): string[][] {
  return lines
    .map(l => l.trim().replace(/^\||\|$/g, '').split('|').map(c => c.trim()))
    .filter(cells => !cells.every(c => /^:?-{2,}:?$/.test(c)))
}

/** Convertit le texte structuré (# / ## / - / **gras** / tableaux |) produit par l'IA en HTML sûr. */
export function textToHtml(text: string): string {
  const out: string[] = []
  let inList = false
  const closeList = () => { if (inList) { out.push('</ul>'); inList = false } }
  const lines = text.split('\n')
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trimEnd()
    if (line.trimStart().startsWith('|')) {
      closeList()
      const block: string[] = []
      while (i < lines.length && lines[i].trimStart().startsWith('|')) { block.push(lines[i]); i++ }
      i--
      const rows = parseTable(block)
      if (rows.length) {
        out.push('<table>' + rows.map((r, k) => `<tr>${r.map(c => k === 0 ? `<th>${inline(c)}</th>` : `<td>${inline(c)}</td>`).join('')}</tr>`).join('') + '</table>')
      }
      continue
    }
    if (line.startsWith('# ')) { closeList(); out.push(`<h2>${inline(line.slice(2))}</h2>`) }
    else if (/^#{2,6}\s/.test(line)) { closeList(); out.push(`<h3>${inline(line.replace(/^#{2,6}\s+/, ''))}</h3>`) }
    else if (/^\s*(?:```|[-*_]{3,}\s*$)/.test(line)) { closeList() }
    else if (line.startsWith('- ')) {
      if (!inList) { out.push('<ul>'); inList = true }
      out.push(`<li>${inline(line.slice(2))}</li>`)
    }
    else if (!line.trim()) { closeList() }
    else { closeList(); out.push(`<p>${inline(line)}</p>`) }
  }
  closeList()
  return out.join('\n')
}

const PRINT_CSS = `
  @page { size: A4; margin: 18mm 16mm; }
  * { box-sizing: border-box; }
  body { font-family: 'Hanken Grotesk', 'Segoe UI', Arial, sans-serif; color: #2A2118; font-size: 12pt; line-height: 1.55; margin: 0; }
  .brand { display:flex; justify-content:space-between; align-items:baseline; border-bottom: 2px solid #F4B01E; padding-bottom: 8px; margin-bottom: 18px; }
  .brand b { font-family: Georgia, serif; font-size: 16pt; letter-spacing: -0.02em; }
  .brand span { font-size: 9pt; color: #6E6155; letter-spacing: .12em; text-transform: uppercase; }
  h1 { font-family: Georgia, serif; font-size: 22pt; margin: 0 0 6px; line-height: 1.15; }
  h2 { font-family: Georgia, serif; font-size: 16pt; margin: 18px 0 6px; }
  h3 { font-size: 12.5pt; margin: 14px 0 4px; color: #C94908; break-after: avoid; }
  p { margin: 4px 0; }
  ul { margin: 4px 0 8px; padding-left: 20px; }
  li { margin-bottom: 3px; }
  .box { border: 1px solid #E5DCC8; border-radius: 8px; padding: 10px 14px; margin: 8px 0; break-inside: avoid; background: #FFFBF1; }
  .grid2 { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
  .muted { color: #6E6155; font-size: 10pt; }
  .ok { color: #0A8797; font-weight: 700; }
  svg { max-width: 100%; height: auto; }
  table { width: 100%; border-collapse: collapse; margin: 10px 0 14px; font-size: 10.5pt; }
  th, td { border: 1px solid #D9CFB8; padding: 6px 8px; vertical-align: top; text-align: left; }
  th { background: #F3E7C8; color: #0F2237; font-weight: 700; }
  tr { break-inside: avoid; }
  .foot { margin-top: 24px; padding-top: 8px; border-top: 1px solid #E5DCC8; font-size: 8.5pt; color: #6E6155; }
`

/** Ouvre la boîte de dialogue d'impression / PDF pour un contenu HTML déjà échappé. */
export function printHtml(title: string, bodyHtml: string): void {
  if (typeof document === 'undefined') return
  const iframe = document.createElement('iframe')
  iframe.setAttribute('aria-hidden', 'true')
  iframe.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;visibility:hidden'
  document.body.appendChild(iframe)
  const doc = iframe.contentWindow?.document
  if (!doc || !iframe.contentWindow) { iframe.remove(); return }

  doc.open()
  doc.write(`<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>${escapeHtml(title)}</title><style>${PRINT_CSS}</style></head><body>
    <div class="brand"><b>EtagIA<span style="color:#F4B01E">.</span></b><span>Académie</span></div>
    <h1>${escapeHtml(title)}</h1>
    ${bodyHtml}
  </body></html>`)
  doc.close()

  const win = iframe.contentWindow
  setTimeout(() => {
    win.focus()
    win.print()
    setTimeout(() => iframe.remove(), 2000)
  }, 250)
}

/** Télécharge un fichier texte (Markdown/texte brut). */
export function downloadText(filename: string, content: string): void {
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

export function slug(s: string): string {
  return s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'document'
}
