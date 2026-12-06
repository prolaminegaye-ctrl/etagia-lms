// Fixed EtagIA sources and fields. Never expose payment identifiers, IP addresses,
// session identifiers, raw metadata, settings, or data belonging to other apps.
export const TEAM_VIEWS = {
  comptes: { label: 'Utilisateurs', table: 'profiles', sort: 'created_at', columns: { full_name: 'Nom', role: 'Rôle', country: 'Pays', last_active: 'Dernière activité', created_at: 'Inscription' } },
  organisations: { label: 'Organisations', table: 'organizations', sort: 'created_at', columns: { name: 'Nom', slug: 'Identifiant public', created_at: 'Création' } },
  cours: { label: 'Cours', table: 'courses', sort: 'created_at', columns: { title: 'Titre', category: 'Catégorie', level: 'Niveau', duration_hours: 'Durée (h)', language: 'Langue', status: 'Statut', learners_count: 'Apprenants', price_fcfa: 'Prix (FCFA)', updated_at: 'Mise à jour' } },
  modules: { label: 'Modules de cours', table: 'course_modules', sort: 'created_at', columns: { title: 'Titre', description: 'Description', order_index: 'Position', created_at: 'Création' } },
  suivi: { label: 'Progression', table: 'enrollments', sort: 'enrolled_at', columns: { progress: 'Progression', enrolled_at: 'Inscription', completed_at: 'Terminé le', last_accessed: 'Consulté le' } },
  visites: { label: 'Audience', table: 'site_visits', sort: 'created_at', columns: { path: 'Page', pays: 'Pays', created_at: 'Date' } },
  activite: { label: 'Activité', table: 'activity_log', sort: 'created_at', columns: { event: 'Événement', created_at: 'Date' } },
  demandes: { label: 'Demandes d’accès', table: 'access_requests', sort: 'created_at', columns: { full_name: 'Demandeur', email: 'E-mail', type: 'Type', statut: 'Statut', created_at: 'Reçue le', decided_at: 'Décidée le' } },
  commandes: { label: 'Commandes', table: 'orders', sort: 'created_at', columns: { item_title: 'Article', item_type: 'Type', amount_fcfa: 'Montant (FCFA)', status: 'Statut', created_at: 'Date', paid_at: 'Payée le' } },
  factures: { label: 'Factures et recettes', table: 'factures', sort: 'created_at', columns: { numero: 'Numéro', type: 'Type', statut: 'Statut', client_nom: 'Client', client_organisation: 'Organisation', total_ht: 'Montant HT', total_ttc: 'Montant TTC', devise: 'Devise', date_emission: 'Émission', date_echeance: 'Échéance' } },
} as const

export function isTeamView(value: string): value is keyof typeof TEAM_VIEWS {
  return Object.hasOwn(TEAM_VIEWS, value)
}

export function visibleTeamValue(key: string, value: unknown): string | number | null {
  if (typeof value !== 'string' && typeof value !== 'number') return null
  // A URL path must not carry query strings, tokens or fragments into a team view.
  if (key === 'path' && typeof value === 'string') return value.split(/[?#]/)[0].slice(0, 180)
  return typeof value === 'string' ? value.slice(0, 600) : value
}
