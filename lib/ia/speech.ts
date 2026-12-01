'use client'
// lib/ia/speech.ts — Lecture à voix haute (synthèse vocale du navigateur).
// N'utilise PAS le micro : la politique de permissions du site (microphone=())
// reste inchangée. Aucune donnée n'est envoyée à un service tiers.

import { useCallback, useEffect, useRef, useState } from 'react'

/** Retire la mise en forme pour une lecture naturelle. */
export function cleanForSpeech(text: string): string {
  return text
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/^#{1,6}\s*/gm, '')
    .replace(/^\s*[-•*]\s+/gm, '')
    .replace(/\[[^\]]+\]/g, '')
    .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, '')
    .replace(/\s+/g, ' ')
    .trim()
}

/** Découpe en phrases : certains navigateurs coupent les énoncés trop longs. */
function chunk(text: string): string[] {
  const parts = text.match(/[^.!?…]+[.!?…]*/g) ?? [text]
  const out: string[] = []
  let cur = ''
  for (const p of parts) {
    if ((cur + p).length > 220 && cur) { out.push(cur.trim()); cur = p } else cur += p
  }
  if (cur.trim()) out.push(cur.trim())
  return out
}

export function useSpeech({ preferMale = false } = {}) {
  const [supported, setSupported] = useState(false)
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([])
  const [voiceURI, setVoiceURI] = useState<string>('')
  const [rate, setRate] = useState(0.95)
  const [speaking, setSpeaking] = useState(false)
  const token = useRef(0)

  useEffect(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return
    setSupported(true)
    const load = () => {
      const fr = window.speechSynthesis.getVoices().filter(v => v.lang.toLowerCase().startsWith('fr'))
      setVoices(fr)
      const male = preferMale ? fr.find(v => /\b(thomas|nicolas|daniel|henri|paul|rémi|male|homme)\b/i.test(v.name)) : undefined
      setVoiceURI(prev => prev || (male?.voiceURI ?? fr.find(v => v.lang === 'fr-FR')?.voiceURI ?? fr[0]?.voiceURI ?? ''))
    }
    load()
    window.speechSynthesis.addEventListener('voiceschanged', load)
    return () => {
      window.speechSynthesis.removeEventListener('voiceschanged', load)
      window.speechSynthesis.cancel()
    }
  }, [preferMale])

  const stop = useCallback(() => {
    token.current++
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) window.speechSynthesis.cancel()
    setSpeaking(false)
  }, [])

  const speak = useCallback((raw: string) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return
    const text = cleanForSpeech(raw)
    if (!text) return
    window.speechSynthesis.cancel()
    const my = ++token.current
    const parts = chunk(text)
    const voice = window.speechSynthesis.getVoices().find(v => v.voiceURI === voiceURI)
    setSpeaking(true)
    parts.forEach((part, i) => {
      const u = new SpeechSynthesisUtterance(part)
      u.lang = voice?.lang ?? 'fr-FR'
      if (voice) u.voice = voice
      u.rate = rate
      u.onend = () => { if (my === token.current && i === parts.length - 1) setSpeaking(false) }
      u.onerror = () => { if (my === token.current) setSpeaking(false) }
      window.speechSynthesis.speak(u)
    })
  }, [voiceURI, rate])

  return { supported, voices, voiceURI, setVoiceURI, rate, setRate, speaking, speak, stop }
}
