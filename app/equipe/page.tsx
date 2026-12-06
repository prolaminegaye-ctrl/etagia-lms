'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { TeamSession } from '@/components/equipe/TeamSession'
import { authenticatedFetch } from '@/lib/supabase/authenticated-fetch'
import { TEAM_VIEWS } from '@/lib/equipe/views'

type Access = 'loading' | 'none' | 'pending' | 'reader'
type Section = keyof typeof TEAM_VIEWS
type Results = { rows: Record<string, string | number | null>[]; pages: number; total: number }

export default function EspaceEquipe() {
  return <TeamSession>{id => <TeamReader key={id} />}</TeamSession>
}

function TeamReader() {
  const [access, setAccess] = useState<Access>('loading')
  const [section, setSection] = useState<Section>('cours')
  const [page, setPage] = useState(1)
  const [result, setResult] = useState<Results | null>(null)
  const [error, setError] = useState('')
  const [accepting, setAccepting] = useState(false)

  useEffect(() => {
    const abort = new AbortController()
    void authenticatedFetch('/api/equipe', { cache: 'no-store', signal: abort.signal }).then(async res => {
      if (!res.ok) throw new Error()
      const data = await res.json()
      if (!abort.signal.aborted) setAccess(data.access)
    }).catch(() => {
      if (!abort.signal.aborted) { setAccess('none'); setError('Les droits n’ont pas pu être vérifiés. Actualisez la page.') }
    })
    return () => abort.abort()
  }, [])

  useEffect(() => {
    if (access !== 'reader') return
    const abort = new AbortController()
    void authenticatedFetch('/api/equipe?section=' + section + '&page=' + page, { cache: 'no-store', signal: abort.signal }).then(async res => {
      if (res.status === 403) { if (!abort.signal.aborted) { setResult(null); setAccess('none') }; return }
      if (!res.ok) throw new Error()
      const data = await res.json()
      if (!abort.signal.aborted) setResult(data)
    }).catch(() => { if (!abort.signal.aborted) setError('Cette rubrique n’a pas pu être chargée.') })
    return () => abort.abort()
  }, [access, section, page])

  async function accept() {
    if (accepting) return
    setAccepting(true); setError('')
    try {
      const res = await authenticatedFetch('/api/equipe', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'accepter' }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error)
      setAccess('reader')
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Invitation non confirmée.') }
    finally { setAccepting(false) }
  }

  function go(nextSection: Section, nextPage = 1) {
    if (nextSection === section && nextPage === page && result) return
    setError(''); setResult(null); setSection(nextSection); setPage(nextPage)
  }

  const cols = Object.entries(TEAM_VIEWS[section].columns)

  return <main className="mx-auto min-h-screen max-w-6xl space-y-5 px-4 py-8 text-[#172e36]">
    <Link href="/dashboard" className="underline">Retour à mon espace</Link>
    <header className="space-y-2 rounded-2xl bg-[#163a35] p-5 text-white">
      <h1 className="text-3xl font-semibold">Espace équipe</h1>
      <p>Consultez les données EtagIA en lecture seule. Cet espace ne donne aucun droit de gestion.</p>
    </header>
    {error && <p role="alert" className="text-red-800">{error}</p>}
    {access === 'loading' && <p role="status">Vérification de l’accès…</p>}
    {access === 'none' && <p>Aucune invitation active pour ce compte. Connectez-vous avec l’adresse invitée ou contactez le propriétaire.</p>}
    {access === 'pending' && <section className="space-y-3 rounded-xl border p-4">
      <h2 className="text-xl font-semibold">Votre invitation</h2>
      <p>En rejoignant l’équipe, vous acceptez le rôle Lecteur. Vous pourrez consulter les informations sans les modifier.</p>
      <button type="button" disabled={accepting} className="rounded-lg bg-[#183B46] px-4 py-2 text-white" onClick={accept}>Accepter l’invitation</button>
    </section>}
    {access === 'reader' && <>
      <Link href="/catalogue-ia" className="inline-block rounded-lg border px-4 py-2 font-semibold underline">Consulter le catalogue IA</Link>
      <nav className="flex flex-wrap gap-2" aria-label="Rubriques de consultation">
        {(Object.keys(TEAM_VIEWS) as Section[]).map(key =>
          <button type="button" key={key} aria-pressed={section === key} className="rounded-lg border px-3 py-2 aria-pressed:bg-[#E1EFE8]" onClick={() => go(key)}>{TEAM_VIEWS[key].label}</button>)}
      </nav>
      <section aria-labelledby="team-section" className="space-y-3 rounded-xl border p-4">
        <h2 id="team-section" className="text-xl font-semibold">{TEAM_VIEWS[section].label}</h2>
        {!result && !error && <p role="status">Chargement…</p>}
        {result && <>
          <p>{result.total} résultat(s)</p>
          {result.rows.length > 0 && <div className="overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead><tr>{cols.map(([key, title]) => <th key={key} scope="col" className="border-b px-3 py-2">{title}</th>)}</tr></thead>
              <tbody>{result.rows.map((row, i) => <tr key={i}>
                {cols.map(([key]) => <td key={key} className="max-w-72 break-words border-b px-3 py-2 align-top">{row[key] ?? '—'}</td>)}
              </tr>)}</tbody>
            </table>
          </div>}
          <div className="flex flex-wrap items-center gap-3">
            <button type="button" className="rounded-lg border px-3 py-2 disabled:opacity-50" onClick={() => go(section, page - 1)} disabled={page <= 1}>Précédent</button>
            <span>Page {page} / {result.pages}</span>
            <button type="button" className="rounded-lg border px-3 py-2 disabled:opacity-50" onClick={() => go(section, page + 1)} disabled={page >= result.pages}>Suivant</button>
          </div>
        </>}
      </section>
    </>}
  </main>
}
