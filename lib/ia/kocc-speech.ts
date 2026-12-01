'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { getSupabase, isSupabaseConfigured } from '@/lib/supabase/client'
import { cleanForSpeech, useSpeech } from './speech'

export type KoccLanguage = 'fr' | 'wo'

function splitWolof(text: string): string[] {
  const segments: string[] = []
  let remaining = text
  while (remaining.length > 300) {
    const sample = remaining.slice(0, 300)
    const punctuation = Math.max(sample.lastIndexOf('. '), sample.lastIndexOf('? '), sample.lastIndexOf('! '))
    const end = punctuation > 120 ? punctuation + 1 : sample.lastIndexOf(' ') || 300
    const cut = end > 0 ? end : 300
    segments.push(remaining.slice(0, cut))
    remaining = remaining.slice(cut).trimStart()
  }
  if (remaining) segments.push(remaining)
  return segments
}

export function useKoccSpeech() {
  const native = useSpeech({ preferMale: true })
  const { speak: speakNative, stop: stopNative } = native
  const [error, setError] = useState<string | null>(null)
  const [remoteSpeaking, setRemoteSpeaking] = useState(false)
  const request = useRef<AbortController | null>(null)
  const player = useRef<HTMLAudioElement | null>(null)
  const cached = useRef<{ text: string; url: string } | null>(null)

  const release = useCallback(() => {
    request.current?.abort()
    request.current = null
    player.current?.pause()
    player.current = null
  }, [])

  useEffect(() => () => {
    release()
    if (cached.current) URL.revokeObjectURL(cached.current.url)
    cached.current = null
  }, [release])

  const stop = useCallback(() => {
    release()
    stopNative()
    setRemoteSpeaking(false)
    setError(null)
  }, [release, stopNative])

  const speak = useCallback(async (raw: string, language: KoccLanguage = 'fr') => {
    stop()
    const text = cleanForSpeech(raw)
    if (!text) return
    if (language === 'wo') {
      if (!isSupabaseConfigured) {
        setError('La lecture en wolof est momentanément indisponible.')
        return
      }
      const controller = new AbortController()
      request.current = controller
      setRemoteSpeaking(true)
      try {
        const { data } = await getSupabase().auth.getSession()
        if (controller.signal.aborted) return
        if (!data.session) {
          setError('Connecte-toi pour écouter les réponses en wolof.')
          return
        }
        for (const clip of splitWolof(text.slice(0, 2000))) {
          const response = await fetch('/api/kocc-voice', {
            method: 'POST',
            headers: { Authorization: `Bearer ${data.session.access_token}`, 'Content-Type': 'application/json' },
            body: JSON.stringify({ text: clip, language }),
            signal: controller.signal,
          })
          if (!response.ok) throw new Error('Audio indisponible')
          const blob = await response.blob()
          if (controller.signal.aborted) return
          const url = URL.createObjectURL(blob)
          try {
            const audio = new Audio(url)
            player.current = audio
            await new Promise<void>((resolve, reject) => {
              const abort = () => resolve()
              controller.signal.addEventListener('abort', abort, { once: true })
              const finish = (error?: unknown) => {
                controller.signal.removeEventListener('abort', abort)
                if (error) reject(error)
                else resolve()
              }
              audio.onended = () => finish()
              audio.onerror = () => finish(new Error('Audio illisible'))
              void audio.play().catch(finish)
            })
          } finally {
            URL.revokeObjectURL(url)
          }
          if (controller.signal.aborted) return
        }
      } catch {
        if (!controller.signal.aborted) setError('La lecture en wolof est momentanément indisponible.')
      } finally {
        if (request.current === controller) {
          release()
          setRemoteSpeaking(false)
        }
      }
      return
    }

    if (!isSupabaseConfigured || text.length > 2000) {
      speakNative(text)
      return
    }

    const controller = new AbortController()
    request.current = controller
    setRemoteSpeaking(true)
    const fallback = () => {
      if (controller.signal.aborted) return
      release()
      setRemoteSpeaking(false)
      speakNative(text)
    }

    try {
      if (cached.current?.text !== text) {
        const { data } = await getSupabase().auth.getSession()
        if (controller.signal.aborted) return
        if (!data.session) return fallback()
        const response = await fetch('/api/kocc-voice', {
          method: 'POST',
          headers: { Authorization: `Bearer ${data.session.access_token}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({ text }),
          signal: controller.signal,
        })
        if (!response.ok) return fallback()
        const blob = await response.blob()
        if (controller.signal.aborted) return
        if (cached.current) URL.revokeObjectURL(cached.current.url)
        cached.current = { text, url: URL.createObjectURL(blob) }
      }

      const audio = new Audio(cached.current.url)
      player.current = audio
      audio.onended = () => { if (!controller.signal.aborted) { release(); setRemoteSpeaking(false) } }
      audio.onerror = fallback
      await audio.play()
    } catch {
      fallback()
    }
  }, [release, speakNative, stop])

  return { supported: native.supported || isSupabaseConfigured, speaking: native.speaking || remoteSpeaking, speak, stop, error }
}
