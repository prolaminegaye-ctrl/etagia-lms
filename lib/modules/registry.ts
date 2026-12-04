// lib/modules/registry.ts — Catalogue des modules IA de la plateforme.
//
// Un seul registre alimente toutes les vues (accueil, apprenant, formateur,
// administrateur). Pour intégrer un nouveau module : l'ajouter ici, avec
//  - status 'disponible' : il vit dans EtagIA (href interne) ;
//  - status 'externe'    : il est hébergé ailleurs (url externe, ouverte dans un nouvel onglet) ;
//  - status 'bientot'    : prévu, pas encore commencé.

export type Audience = 'apprenant' | 'formateur' | 'admin'
export type Status = 'disponible' | 'externe' | 'bientot'
export type Category = 'apprendre' | 'enseigner' | 'concevoir' | 'outils' | 'qualite'

export type IaModule = {
  id: string
  title: string
  desc: string
  category: Category
  audience: Audience[]
  status: Status
  /** Chemin interne (statut « disponible »). */
  href?: string
  /** Adresse externe (module hébergé ailleurs). */
  url?: string
  /** Nom de l'icône lucide-react (résolu côté composant). */
  icon: string
}

export const CATEGORIES: Record<Category, { label: string; blurb: string }> = {
  apprendre: { label: 'Apprendre', blurb: 'Pour réviser, comprendre et progresser' },
  enseigner: { label: 'Enseigner', blurb: 'Pour préparer, animer et évaluer' },
  concevoir: { label: 'Concevoir (cycle ADDIE)', blurb: 'De l’analyse du besoin à la diffusion' },
  outils:    { label: 'Outils IA de conception', blurb: 'Objectifs, quiz, activités, documents' },
  qualite:   { label: 'Ressources et qualité', blurb: 'Référentiels, qualité, modèles' },
}

export const STATUS_LABEL: Record<Status, string> = {
  disponible: 'Disponible',
  externe: 'Externe',
  bientot: 'Bientôt',
}

export const MODULES: IaModule[] = [
  // ── Apprendre ──
  { id: 'studio-etude', title: "Studio d'étude", desc: 'Déposez vos documents : questions-réponses, résumé, quiz, carte mentale, fiches, FAQ.', category: 'apprendre', audience: ['apprenant'], status: 'disponible', href: '/apprenant/studio', icon: 'NotebookPen' },
  { id: 'tuteur-socratique', title: 'Kocc Barma', desc: 'Un tuteur qui pose les bonnes questions et donne des indices progressifs.', category: 'apprendre', audience: ['apprenant'], status: 'disponible', href: '/tutor', icon: 'MessagesSquare' },
  { id: 'coach-apprenant', title: 'Coach IA vocal', desc: 'Explique un cours à voix haute, aide à préparer un exposé et donne des conseils de méthode.', category: 'apprendre', audience: ['apprenant'], status: 'disponible', href: '/cours', icon: 'Mic' },
  { id: 'parcours-adaptatif', title: 'Parcours adaptatif', desc: 'Un parcours qui s’ajuste au niveau et à la progression.', category: 'apprendre', audience: ['apprenant'], status: 'disponible', href: '/apprenant/adaptive', icon: 'Brain' },
  { id: 'diagnostic', title: 'Évaluation diagnostique', desc: 'Situer son niveau et recevoir des pistes de formation.', category: 'apprendre', audience: ['apprenant'], status: 'disponible', href: '/apprenant/diagnostic', icon: 'ClipboardCheck' },

  // ── Enseigner ──
  { id: 'atelier-baobab', title: 'Atelier Baobab', desc: '13 outils IA pour préparer, concevoir, évaluer et différencier, avec documents de référence et export PDF / Word.', category: 'enseigner', audience: ['formateur'], status: 'disponible', href: '/formateur/outils-ia', icon: 'TreePine' },
  { id: 'tableau-blanc', title: 'Tableau blanc collaboratif', desc: 'Un tableau infini pour animer une classe à distance ou préparer un cours : notes, formes, flèches, modèles pédagogiques, salle partagée en direct.', category: 'enseigner', audience: ['formateur'], status: 'disponible', href: '/formateur/tableau-blanc', icon: 'PenTool' },
  { id: 'coach-formateur', title: 'Coach IA vocal', desc: 'Explique un cours à voix haute, prépare une présentation, donne des conseils pédagogiques.', category: 'enseigner', audience: ['formateur'], status: 'disponible', href: '/formateur/mes-cours', icon: 'Mic' },
  { id: 'classe-virtuelle', title: 'Classe virtuelle', desc: 'Visioconférence BigBlueButton : tableau blanc, sondages, salles de groupe, enregistrement.', category: 'enseigner', audience: ['apprenant', 'formateur'], status: 'disponible', href: '/live', icon: 'Presentation' },

  // ── Outils IA de conception ──
  { id: 'deroule', title: 'Déroulé pédagogique', desc: 'Séquence complète avec minutage, méthodes, supports et évaluation, exportable.', category: 'outils', audience: ['formateur'], status: 'disponible', href: '/formateur/outils-ia?tool=sequence', icon: 'Route' },
  { id: 'bloom', title: 'Objectifs et alignement (Bloom)', desc: 'Objectifs selon la taxonomie de Bloom et tableau d’alignement pédagogique.', category: 'outils', audience: ['formateur'], status: 'disponible', href: '/formateur/outils-ia?tool=bloom', icon: 'Target' },
  { id: 'kirkpatrick', title: 'Évaluation Kirkpatrick', desc: 'Plan d’évaluation d’une formation en 4 niveaux : réaction, apprentissage, comportement, résultats.', category: 'outils', audience: ['formateur', 'admin'], status: 'disponible', href: '/formateur/outils-ia?tool=kirkpatrick', icon: 'Gauge' },
  { id: 'quiz', title: 'Quiz et évaluations', desc: 'QCM avec corrigé, sujets d’évaluation, grilles et feedback sur copie.', category: 'outils', audience: ['formateur'], status: 'disponible', href: '/formateur/outils-ia?tool=quiz', icon: 'ListChecks' },


]

export const forAudience = (a: Audience | 'all') => (a === 'all' ? MODULES : MODULES.filter(m => m.audience.includes(a)))
export const countByStatus = (list: IaModule[]) => ({
  disponible: list.filter(m => m.status === 'disponible').length,
  externe: list.filter(m => m.status === 'externe').length,
  bientot: list.filter(m => m.status === 'bientot').length,
})
