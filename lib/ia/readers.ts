'use client'
// Lecture locale des documents déposés dans le Studio d'étude.
// Le texte est extrait dans le navigateur ; les PDF sont envoyés tels quels
// (l'IA lit nativement les PDF, y compris les pages en tableaux/figures).

import JSZip from 'jszip'

export type StudioSource =
  | { id: string; name: string; kind: 'text'; text: string; size: number }
  | { id: string; name: string; kind: 'pdf'; data: string; size: number }

export const MAX_PDF_TOTAL = 2_800_000 // octets bruts (≈ 3,7 Mo en base64, sous la limite de 4,5 Mo)
export const MAX_SOURCES = 6
export const ACCEPT = '.pdf,.txt,.md,.csv,.docx,application/pdf,text/plain,text/markdown,text/csv'

const uid = () => Math.random().toString(36).slice(2, 10)

function decodeXml(s: string): string {
  return s
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'").replace(/&amp;/g, '&')
}

async function readDocx(file: File): Promise<string> {
  const zip = await JSZip.loadAsync(await file.arrayBuffer())
  const xml = await zip.file('word/document.xml')?.async('string')
  if (!xml) throw new Error('Fichier Word illisible.')
  return decodeXml(
    xml
      .replace(/<\/w:p>/g, '\n')
      .replace(/<w:tab\/>/g, '\t')
      .replace(/<w:br\/>/g, '\n')
      .replace(/<[^>]+>/g, ''),
  ).replace(/\n{3,}/g, '\n\n').trim()
}

function toBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader()
    r.onload = () => resolve(String(r.result).split(',')[1] ?? '')
    r.onerror = () => reject(new Error('Lecture du PDF impossible.'))
    r.readAsDataURL(file)
  })
}

export async function readSource(file: File, currentPdfBytes: number): Promise<StudioSource> {
  const name = file.name
  const lower = name.toLowerCase()
  if (lower.endsWith('.pdf') || file.type === 'application/pdf') {
    if (currentPdfBytes + file.size > MAX_PDF_TOTAL) {
      throw new Error('PDF trop lourd : 2,8 Mo maximum au total. Compressez le fichier ou collez le texte utile.')
    }
    return { id: uid(), name, kind: 'pdf', data: await toBase64(file), size: file.size }
  }
  if (lower.endsWith('.docx')) {
    const text = await readDocx(file)
    if (!text) throw new Error('Ce document Word ne contient pas de texte.')
    return { id: uid(), name, kind: 'text', text, size: text.length }
  }
  if (/\.(txt|md|csv)$/.test(lower) || file.type.startsWith('text/')) {
    const text = (await file.text()).trim()
    if (!text) throw new Error('Ce fichier est vide.')
    return { id: uid(), name, kind: 'text', text, size: text.length }
  }
  throw new Error('Format non pris en charge. Utilisez PDF, Word (.docx), .txt, .md ou .csv.')
}

export function pastedSource(name: string, text: string): StudioSource {
  return { id: uid(), name: name || 'Texte collé', kind: 'text', text: text.trim(), size: text.length }
}
