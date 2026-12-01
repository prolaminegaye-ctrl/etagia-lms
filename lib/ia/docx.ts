'use client'
// lib/ia/docx.ts — Export Word (.docx) sans service externe : un .docx est une
// archive zip de fichiers XML, que JSZip (déjà présent) sait produire.

import JSZip from 'jszip'
import { parseTable } from './export'

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

/** Découpe « texte **gras** texte » en séries de runs Word. */
function runs(text: string, extra = ''): string {
  return text.split(/(\*\*[^*]+\*\*)/g).filter(Boolean).map(part => {
    const bold = part.startsWith('**') && part.endsWith('**')
    const t = bold ? part.slice(2, -2) : part
    return `<w:r><w:rPr>${bold ? '<w:b/>' : ''}${extra}</w:rPr><w:t xml:space="preserve">${esc(t)}</w:t></w:r>`
  }).join('')
}

const para = (style: string | null, inner: string, ppr = '') =>
  `<w:p><w:pPr>${style ? `<w:pStyle w:val="${style}"/>` : ''}${ppr}</w:pPr>${inner}</w:p>`

const STYLES = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
<w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:cs="Calibri"/><w:sz w:val="22"/><w:lang w:val="fr-FR"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="120" w:line="276" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults>
<w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style>
<w:style w:type="paragraph" w:styleId="Title"><w:name w:val="Title"/><w:basedOn w:val="Normal"/><w:pPr><w:spacing w:after="80"/></w:pPr><w:rPr><w:rFonts w:ascii="Georgia" w:hAnsi="Georgia"/><w:b/><w:color w:val="0F2237"/><w:sz w:val="44"/></w:rPr></w:style>
<w:style w:type="paragraph" w:styleId="Heading1"><w:name w:val="heading 1"/><w:basedOn w:val="Normal"/><w:pPr><w:keepNext/><w:spacing w:before="320" w:after="100"/></w:pPr><w:rPr><w:rFonts w:ascii="Georgia" w:hAnsi="Georgia"/><w:b/><w:color w:val="0F2237"/><w:sz w:val="32"/></w:rPr></w:style>
<w:style w:type="paragraph" w:styleId="Heading2"><w:name w:val="heading 2"/><w:basedOn w:val="Normal"/><w:pPr><w:keepNext/><w:spacing w:before="240" w:after="80"/></w:pPr><w:rPr><w:b/><w:color w:val="8A6212"/><w:sz w:val="26"/></w:rPr></w:style>
</w:styles>`

function tableXml(rows: string[][]): string {
  const cols = Math.max(...rows.map(r => r.length))
  const w = Math.floor(9638 / cols)
  const border = '<w:top w:val="single" w:sz="4" w:color="D9CFB8"/><w:left w:val="single" w:sz="4" w:color="D9CFB8"/><w:bottom w:val="single" w:sz="4" w:color="D9CFB8"/><w:right w:val="single" w:sz="4" w:color="D9CFB8"/>'
  const cell = (t: string, head: boolean) =>
    `<w:tc><w:tcPr><w:tcW w:w="${w}" w:type="dxa"/>${head ? '<w:shd w:val="clear" w:color="auto" w:fill="F3E7C8"/>' : ''}</w:tcPr><w:p><w:pPr><w:spacing w:after="40"/></w:pPr>${runs(t, `${head ? '<w:b/>' : ''}<w:sz w:val="19"/>`)}</w:p></w:tc>`
  const body = rows.map((r, k) => {
    const cells = Array.from({ length: cols }, (_, i) => r[i] ?? '')
    return `<w:tr>${k === 0 ? '<w:trPr><w:tblHeader/></w:trPr>' : '<w:trPr><w:cantSplit/></w:trPr>'}${cells.map(c => cell(c, k === 0)).join('')}</w:tr>`
  }).join('')
  return `<w:tbl><w:tblPr><w:tblW w:w="5000" w:type="pct"/><w:tblBorders>${border}<w:insideH w:val="single" w:sz="4" w:color="D9CFB8"/><w:insideV w:val="single" w:sz="4" w:color="D9CFB8"/></w:tblBorders><w:tblLayout w:type="fixed"/></w:tblPr><w:tblGrid>${Array.from({ length: cols }, () => `<w:gridCol w:w="${w}"/>`).join('')}</w:tblGrid>${body}</w:tbl><w:p/>`
}

/** Construit un .docx à partir du texte structuré (# / ## / - / **gras**) produit par l'IA. */
export async function textToDocx(title: string, text: string): Promise<Blob> {
  const body: string[] = [para('Title', runs(title))]
  const src = text.split('\n')
  for (let i = 0; i < src.length; i++) {
    const line = src[i].trimEnd()
    if (line.trimStart().startsWith('|')) {
      const block: string[] = []
      while (i < src.length && src[i].trimStart().startsWith('|')) { block.push(src[i]); i++ }
      i--
      const rows = parseTable(block)
      if (rows.length) body.push(tableXml(rows))
      continue
    }
    if (line.startsWith('# ')) body.push(para('Heading1', runs(line.slice(2))))
    else if (/^#{2,6}\s/.test(line)) body.push(para('Heading2', runs(line.replace(/^#{2,6}\s+/, ''))))
    else if (/^\s*(?:```|[-*_]{3,}\s*$)/.test(line)) continue
    else if (line.startsWith('- ')) body.push(para(null, runs('•  ' + line.slice(2)), '<w:ind w:left="500" w:hanging="260"/>'))
    else if (line.trim()) body.push(para(null, runs(line)))
  }
  body.push(para(null, runs("Document généré avec EtagIA Académie. À relire et adapter avant utilisation.", '<w:i/><w:color w:val="6E6155"/><w:sz w:val="18"/>'), '<w:spacing w:before="400"/>'))

  const zip = new JSZip()
  zip.file('[Content_Types].xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/></Types>`)
  zip.file('_rels/.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>`)
  zip.file('word/_rels/document.xml.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`)
  zip.file('word/styles.xml', STYLES)
  zip.file('word/document.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${body.join('')}<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1134" w:header="708" w:footer="708" w:gutter="0"/></w:sectPr></w:body></w:document>`)
  return zip.generateAsync({ type: 'blob', mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' })
}

export function downloadBlob(filename: string, blob: Blob) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url; a.download = filename; a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
