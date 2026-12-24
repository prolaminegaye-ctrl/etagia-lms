import { UNESCO_CATALOGUE_KEY, UNESCO_PATHS, UNESCO_TITLE } from './modules/unesco-v5'

export const modules = [
  [UNESCO_CATALOGUE_KEY, UNESCO_TITLE, '45 à 60 min · 2 parcours', 'Responsabilité et gouvernance'],
  ['formations/comprendre-ia', 'Comprendre l’IA et savoir lui parler', '96 min · 7 étapes', 'Fondamentaux'],
  ['formations/collaborer-ia', 'Collaborer avec l’IA', '90 min · 7 étapes', 'Fondamentaux'],
  ['formations/ingenierie-pedagogique', 'Ingénierie pédagogique et supports', '96 min · 7 étapes', 'Pédagogie'],
  ['formations/evaluer-ia', 'Évaluer à l’ère de l’IA', '85 min · 7 étapes', 'Pédagogie'],
  ['formations/gouvernance-charte', 'Gouvernance et charte IA', '97 min · 7 étapes', 'Responsabilité et gouvernance'],
  ['formations/ia-responsable-5h', 'IA responsable', '5 h · 6 séquences', 'Responsabilité et gouvernance'],
  ['formations/ia-au-travail', 'L’IA au travail', '6 h 30 · 8 modules', 'Pratique professionnelle'],
  ['formations/apprendre-avec-ia', 'Apprendre avec l’IA, sans perdre son jugement', '2 h · 5 étapes', 'Fondamentaux'],
  ['formations/enseigner-avec-ia', 'Enseigner avec l’IA, en gardant la main', '2 h · 5 étapes', 'Pédagogie'],
  ['parcours-ia-2h', 'Compétences IA UNESCO, le parcours complet', '2 h · 6 modules', 'Pédagogie'],
  ['masterclass-ia', 'Masterclass IA en formation', '45 min · 15 modules', 'Pédagogie'],
  ['defi-ia', 'Défi IA', '20 min · 15 questions', 'Fondamentaux'],
  ['sciences-education-ia', 'Sciences de l’éducation appliquées à l’IA', '240 h · 24 modules', 'Pédagogie'],
  ['conseil-formation-employabilite-ia', 'Conseil en formation, employabilité et IA', '180 h · 30 modules', 'Ingénierie et employabilité'],
] as const

// Formations hébergées hors de academie.edpedago.com : adresse complète par module.
export const externalLinks: Record<string, string> = {
  'formations/apprendre-avec-ia': '/catalogue-ia/formation/apprendre-avec-ia',
  'formations/collaborer-ia': '/catalogue-ia/formation/collaborer-ia',
  'formations/comprendre-ia': '/catalogue-ia/formation/comprendre-ia',
  'formations/enseigner-avec-ia': '/catalogue-ia/formation/enseigner-avec-ia',
  'formations/evaluer-ia': '/catalogue-ia/formation/evaluer-ia',
  'formations/gouvernance-charte': '/catalogue-ia/formation/gouvernance-charte',
  'formations/ia-au-travail': '/catalogue-ia/formation/ia-au-travail',
  'formations/ia-responsable-5h': '/catalogue-ia/formation/ia-responsable-5h',
  'formations/ingenierie-pedagogique': '/catalogue-ia/formation/ingenierie-pedagogique',
  [UNESCO_CATALOGUE_KEY]: UNESCO_PATHS.chooser,
  'sciences-education-ia': 'https://parcours-sciences-education-ia-lamine-s-projects1.vercel.app/',
  'conseil-formation-employabilite-ia': 'https://parcours-conseil-formation-ia-lamine-s-projects1.vercel.app/',
}
