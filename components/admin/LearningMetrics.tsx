'use client'

import { useEffect, useState } from 'react'
import { ComparisonChart, PilotageMotion } from './PilotageVisuals'
import { authenticatedFetch } from '@/lib/supabase/authenticated-fetch'

type Row = { module: string; title: string; opened: number; completed: number }

export function LearningMetrics({ overview = false }: { overview?: boolean }) {
  const [days, setDays] = useState(30)
  const [query, setQuery] = useState('')
  const [rows, setRows] = useState<Row[] | null>(null)
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    setRows(null)
    setError('')
    void authenticatedFetch('/api/admin/learning?jours=' + days, { signal: controller.signal }).then(async response => {
      const result = await response.json()
      if (!response.ok) throw new Error(result.error)
      if (!controller.signal.aborted) setRows(result.rows)
    }).catch(err => {
      if (!controller.signal.aborted) setError(err.message || 'Impossible de charger le suivi.')
    })
    return () => controller.abort()
  }, [days, attempt])

  const opened = rows?.reduce((total, row) => total + row.opened, 0) ?? 0
  const completed = rows?.reduce((total, row) => total + row.completed, 0) ?? 0
  const rate = (finished: number, started: number) => started ? Math.round(100 * finished / started) : 0
  const visible = (rows ?? []).filter(row => row.title.toLocaleLowerCase('fr').includes(query.trim().toLocaleLowerCase('fr')))
    .sort((a, b) => b.opened - a.opened || a.title.localeCompare(b.title, 'fr'))

  return <section aria-label="Indicateurs de formation">
    {!overview && <div className="admin-filters">
      <label>Période d’ouverture<select value={days} onChange={event => setDays(Number(event.target.value))}>
        {[7, 30, 90].map(value => <option value={value} key={value}>{value} derniers jours</option>)}
      </select></label>
      <label>Rechercher une formation<input type="search" value={query} onChange={event => setQuery(event.target.value)} /></label>
    </div>}
    {error ? <div className="admin-notice" role="status">{error} <button type="button" onClick={() => setAttempt(value => value + 1)}>Réessayer</button></div>
      : !rows ? <p role="status">Chargement des indicateurs…</p>
        : <>
          <PilotageMotion className="admin-cards">
            <div className="admin-card"><strong className="admin-number">{opened}</strong> Ouvertures enregistrées</div>
            <div className="admin-card"><strong className="admin-number">{completed}</strong> Fins déclarées</div>
            <div className="admin-card"><strong className="admin-number">{opened ? rate(completed, opened) + ' %' : '—'}</strong> Taux de fin déclaré</div>
          </PilotageMotion>
          <ComparisonChart title="Parcours ouverts sur la période" firstLabel="Ouvertures" secondLabel="Fins déclarées"
            points={visible.filter(row => row.opened > 0).slice(0, overview ? 5 : undefined).map(row => ({ label: row.title, first: row.opened, second: row.completed }))} />
          {!overview && <div className="admin-card admin-table">
            {visible.length > 0 ? <table>
              <caption>Indicateurs par formation</caption>
              <thead><tr><th scope="col">Formation</th><th scope="col">Ouvertures</th><th scope="col">Fins déclarées</th><th scope="col">Taux</th></tr></thead>
              <tbody>{visible.map(row => <tr key={row.module}><th scope="row">{row.title}</th><td>{row.opened}</td><td>{row.completed}</td><td>{row.opened ? <><progress aria-label={'Taux de fin de ' + row.title} max={100} value={rate(row.completed, row.opened)} /> {rate(row.completed, row.opened)} %</> : '—'}</td></tr>)}</tbody>
            </table> : <p>Aucune formation ne correspond à la recherche.</p>}
          </div>}
        </>}
  </section>
}
