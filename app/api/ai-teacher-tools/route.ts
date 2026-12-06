import { reserveAtelierQuota } from '@/lib/ia/atelier-quota'
import { NextRequest, NextResponse } from 'next/server'
import { sameOriginOnly, AI_FEATURES_DISABLED, aiDisabledResponse } from '@/lib/security'
import { friendlyOpenAIError, requestOpenAI, readOpenAIText } from '@/lib/ia/openai'
import { MAX_BODY_BYTES, sanitizeSources, sourceBlocks } from '@/lib/ia/sources'

// ─────────────────────────────────────────────────────────────────────────
export const maxDuration = 120

// Outils IA pour enseignants — contextualisés Afrique francophone
// Même pattern que /api/generate-course et /api/ai-tutor : appel direct
// à OpenAI, pas de dépendance à une plateforme tierce (ex. MagicSchool,
// qui n'expose aucune API/embed publique pour des LMS partenaires — voir
// discussion produit). Tout reste natif, sous contrôle d'ETAGIA.
// ────────────────────────────────────────────────────────────────────────

type ToolId =
  | 'lesson-plan' | 'quiz' | 'worksheet' | 'rubric' | 'differentiation'
  | 'reading-text' | 'feedback' | 'report-comment' | 'parent-message' | 'exam' | 'project'
  | 'sequence' | 'bloom' | 'kirkpatrick'

// Outils qui exigent un texte collé par l'enseignant.
const NEEDS_SOURCE: ToolId[] = ['differentiation', 'feedback']

const AFRICA_CONTEXT = `Tu es un concepteur pédagogique senior spécialisé dans l'enseignement en Afrique francophone (primaire, collège, lycée, formation professionnelle).

CONTEXTE PAR DÉFAUT (sauf indication contraire de l'utilisateur) :
- Classes à effectifs élevés, souvent 40 à 80+ élèves, parfois plusieurs niveaux dans la même salle.
- Ressources matérielles limitées : tableau noir/craie ou ardoise, cahiers, peu ou pas de vidéoprojecteur, connexion internet en classe rare ou absente.
- Peu de photocopies possibles — privilégie des activités réalisables à l'oral, au tableau, ou avec un minimum de matériel recopié.

ANCRAGE LOCAL OBLIGATOIRE :
- Monnaie : FCFA (jamais dollars ou euros dans les exemples chiffrés).
- Prénoms, noms, lieux : Afrique subsaharienne francophone (villes, marchés, villages).
- Situations concrètes : agriculture, commerce informel/marché, transport en commun (car rapide, moto-taxi, taxi-brousse), vie communautaire, réalités rurales ET urbaines.
- Zéro référence culturelle occidentale par défaut (pas de neige, pas de marques américaines, pas de "dollars").
- Si un pays ou un programme scolaire précis est indiqué, aligne le vocabulaire sur son système (ex. CEPE/BEPC/BAC, cycles primaire/collège/lycée, CE1/CM2, 6ème/Terminale selon le système franco-africain).

STYLE :
- Français clair, direct, actionnable. Zéro remplissage, zéro généralité creuse.
- Format texte structuré avec titres "# ", sous-titres "## " et listes "- " (pas de code ; les tableaux markdown à barres verticales ne sont autorisés que lorsque la consigne les demande explicitement).
- Réponds UNIQUEMENT avec le contenu demandé, sans préambule ("Voici...", "Bien sûr...") ni conclusion méta.`

function toolPrompt(tool: ToolId, p: Record<string, string>): string {
  const ctx = [
    p.subject && `Sujet/matière : ${p.subject}`,
    p.level && `Niveau : ${p.level}`,
    p.country && `Pays/programme : ${p.country}`,
    p.classSize && `Effectif de la classe : ${p.classSize}`,
    p.extra && `Précisions supplémentaires : ${p.extra}`,
  ].filter(Boolean).join('\n')

  switch (tool) {
    case 'lesson-plan':
      return `Conçois un plan de séance pédagogique complet et prêt à l'emploi.
${ctx}
Durée de la séance : ${p.duration || '1 heure'}

Structure exacte :
# Plan de séance : [titre accrocheur]
## Objectif(s)
1-2 objectifs avec verbe d'action mesurable.
## Matériel nécessaire
Liste courte, réaliste avec des moyens limités (tableau, craie, cahiers — pas de matériel numérique sauf si précisé).
## Déroulé minuté
- Accroche (X min) : ...
- Développement (X min) : ...
- Application/exercice (X min) : ...
- Synthèse (X min) : ...
Le minutage total doit correspondre à la durée indiquée.
## Différenciation rapide
2-3 pistes concrètes pour gérer une classe hétérogène (élèves en difficulté / élèves à l'aise) sans matériel supplémentaire.`

    case 'quiz':
      return `Génère un quiz QCM autonome, prêt à distribuer ou à faire à l'oral.
${ctx}
Nombre de questions : ${p.count || '8'}

Structure exacte :
# Quiz : [titre]
Pour chaque question, numérotée :
## Question N
Énoncé ancré dans une situation concrète et locale.
- A) ...
- B) ...
- C) ...
- D) ...
**Bonne réponse :** lettre
**Explication :** pourquoi c'est la bonne réponse, en 1 phrase.`

    case 'worksheet':
      return `Crée une fiche d'exercices différenciée en 3 paliers de difficulté, avec corrigé.
${ctx}

Structure exacte :
# Fiche d'exercices : [titre]
## ⭐ Palier 1 — Consolider les bases
2-3 exercices simples.
## ⭐⭐ Palier 2 — À l'aise
2-3 exercices de niveau standard.
## ⭐⭐⭐ Palier 3 — Aller plus loin
1-2 exercices plus exigeants.
## Corrigé
Réponses courtes pour chaque exercice, dans l'ordre.`

    case 'rubric':
      return `Construis une grille d'évaluation (rubrique) claire pour noter un travail ou une évaluation.
${ctx}
Barème total : ${p.extra2 || 'sur 20'}

Structure exacte :
# Grille d'évaluation : [titre]
Pour chaque critère (3 à 5 critères) :
## Critère : [nom]
Points attribués : X points
- Insuffisant : description observable
- En cours d'acquisition : description observable
- Maîtrisé : description observable
- Expert : description observable
## Total
Rappel du barème global et seuil de réussite.`

    case 'differentiation':
      return `Adapte le texte/exercice source fourni en 3 versions différenciées, en gardant le même sens et les mêmes notions clés — pense à une classe à effectifs élevés où plusieurs niveaux coexistent parfois dans la même salle.
${ctx}

Texte source à adapter :
"""
${p.sourceText || ''}
"""

Structure exacte :
# Version simplifiée
Vocabulaire simple, phrases courtes, notions essentielles seulement.
# Version standard
Reformulation claire au niveau demandé.
# Version approfondie
Version enrichie avec une notion ou un exemple supplémentaire pour aller plus loin.
# Conseil d'usage en classe
1-2 phrases sur comment distribuer ces 3 versions dans une classe hétérogène sans stigmatiser les élèves.`

    case 'reading-text':
      return `Écris un texte de lecture original, adapté au niveau, sur le sujet demandé, puis décline-le en 3 niveaux de lecture (approche "textes différenciés").
${ctx}
Longueur du texte standard : environ ${p.count || '200'} mots.

Structure exacte :
# Texte : [titre]
## Version accessible
Phrases courtes, vocabulaire simple.
## Version standard
Niveau demandé.
## Version avancée
Plus riche, syntaxe et vocabulaire plus soutenus.
## Vocabulaire clé
5 à 8 mots avec définition simple et un exemple local.
## Questions de compréhension
5 questions du littéral à l'inférence, puis 1 question de réflexion personnelle.
## Corrigé
Réponses attendues, courtes.
Le texte doit être ancré dans un contexte africain francophone crédible et ne contenir aucun fait scientifique ou historique douteux.`

    case 'feedback':
      return `Rédige un feedback bienveillant, précis et actionnable sur le travail d'élève ci-dessous.
${ctx}
Barème / consignes de l'enseignant : ${p.extra2 || 'non précisé'}

Travail de l'élève :
"""
${p.sourceText || ''}
"""

Structure exacte :
# Feedback sur le travail
## Ce qui est réussi
2-3 points précis, cités à partir du travail.
## Ce qu'il faut améliorer
2-3 points précis, formulés comme des pistes et non comme des reproches.
## Prochaine étape
1 action concrète que l'élève peut faire dès demain.
## Message à l'élève
3-4 phrases encourageantes, tutoiement, sans flatterie vide.
## Note indicative
Une fourchette ou appréciation indicative, présentée comme un avis à valider par l'enseignant.`

    case 'report-comment':
      return `Rédige des appréciations de bulletin personnalisées, professionnelles et bienveillantes.
${ctx}
Nombre d'appréciations à produire : ${p.count || '3'}
Profil, résultats ou observations sur l'élève : ${p.extra || 'non précisé'}

Structure exacte :
# Appréciations de bulletin
Pour chaque appréciation, numérotée :
## Appréciation N
2 à 3 phrases : constat factuel, point d'appui, piste de progrès. Formulation positive, jamais humiliante, vouvoiement des familles si l'appréciation s'adresse à elles.
Varie les formulations pour que les appréciations ne se ressemblent pas.`

    case 'parent-message':
      return `Rédige un message clair et respectueux destiné aux parents ou tuteurs d'élèves.
${ctx}
Objet du message : ${p.subject || 'non précisé'}

Structure exacte :
# Message aux parents
## Version courte (SMS / WhatsApp)
Maximum 3 phrases, sans abréviation obscure.
## Version complète (lettre ou cahier de liaison)
Salutation, motif, information utile, ce qui est attendu des parents, formule de politesse.
Ton : respectueux, simple, sans jargon pédagogique. Tiens compte du fait que certains parents lisent peu : vocabulaire accessible, une idée par phrase.`

    case 'exam':
      return `Conçois un sujet d'évaluation complet avec barème et corrigé, dans le style des examens du système franco-africain.
${ctx}
Durée : ${p.duration || '2 heures'}
Barème total : ${p.extra2 || 'sur 20'}

Structure exacte :
# Sujet d'évaluation : [titre]
## Consignes
Durée, matériel autorisé, barème total.
## Exercice 1 / Partie 1
Énoncé ancré dans une situation locale (FCFA, marché, agriculture, transport...). Précise les points entre parenthèses.
## Exercice 2 / Partie 2
## Exercice 3 / Partie 3
## Corrigé et barème
Réponse attendue et répartition des points pour chaque question.
Le total des points doit exactement correspondre au barème indiqué.`

    case 'project':
      return `Conçois un projet pédagogique (apprentissage par projet) réalisable avec des moyens limités et ancré dans la vie locale.
${ctx}
Durée du projet : ${p.duration || '2 semaines'}

Structure exacte :
# Projet : [titre mobilisateur]
## Question directrice
Une question concrète qui donne du sens au projet.
## Compétences visées
3 à 4 compétences observables.
## Déroulé par étapes
Étapes datées, avec le rôle de l'enseignant et celui des élèves.
## Organisation des groupes
Pour une classe de ${p.classSize || 'plus de 40 élèves'} : taille des groupes, rôles.
## Production finale
Ce que les élèves présentent (oral, affiche, démonstration), réalisable sans numérique.
## Évaluation
3 critères observables avec indicateurs.`

    case 'sequence':
      return `Conçois un déroulé pédagogique complet (scénario d'une séquence d'enseignement ou de formation), prêt à animer et à exporter.
${ctx}
Durée totale : ${p.duration || '3h'}

Structure exacte :
# Déroulé pédagogique : [titre]
## Fiche d'identité
- Public et niveau : ...
- Effectif : ...
- Durée totale : ...
- Modalité : présentiel, distanciel ou mixte
- Prérequis : ...
## Objectifs pédagogiques
3 à 5 objectifs de la forme « À la fin de la séquence, l'apprenant sera capable de [verbe d'action observable] ... ».
## Déroulé minuté
Un tableau markdown avec EXACTEMENT ces colonnes, une ligne par temps de la séquence :
| Horaire | Durée | Phase | Activité de l'enseignant | Activité des apprenants | Méthode | Supports |
Phases attendues dans l'ordre : accueil et cadrage, activation des acquis, découverte, application, synthèse, évaluation. La somme des durées doit égaler la durée totale. Supports réalistes avec des moyens limités.
## Évaluation
- Évaluation formative pendant la séquence : ...
- Évaluation finale : ...
- Critères de réussite : ...
## Matériel et préparation
Liste courte et réaliste.
## Variantes et points de vigilance
2 à 3 pistes pour une classe nombreuse, hétérogène ou sans équipement numérique.`

    case 'bloom':
      return `Rédige des objectifs pédagogiques selon la taxonomie de Bloom révisée (Anderson et Krathwohl) et vérifie l'alignement pédagogique (Biggs : objectifs, activités d'apprentissage, évaluation).
${ctx}

Structure exacte :
# Objectifs et alignement pédagogique : [titre]
## Objectifs pédagogiques
4 à 6 objectifs numérotés, chacun de la forme « L'apprenant sera capable de [verbe d'action observable] ... » suivi du niveau de Bloom en gras (**Mémoriser**, **Comprendre**, **Appliquer**, **Analyser**, **Évaluer** ou **Créer**). Répartis les niveaux de façon réaliste pour le niveau indiqué, sans tout placer en bas de la taxonomie.
## Tableau d'alignement
Un tableau markdown avec EXACTEMENT ces colonnes, une ligne par objectif :
| Objectif | Niveau de Bloom | Activité d'apprentissage | Modalité d'évaluation | Critère de réussite |
L'activité et l'évaluation doivent mobiliser le même niveau cognitif que l'objectif.
## Vérification de l'alignement
- Points alignés : ...
- Écarts repérés et correction proposée : ...
## Verbes d'action utiles
Un court paragraphe par niveau de Bloom avec 4 verbes d'action.`

    case 'kirkpatrick':
      return `Conçois un dispositif d'évaluation d'une formation selon les quatre niveaux de Kirkpatrick, réaliste avec des moyens limités (papier, téléphone, WhatsApp, observation).
${ctx}
Horizon de suivi après la formation : ${p.duration || '3 mois'}

Structure exacte :
# Plan d'évaluation Kirkpatrick : [titre]
## Niveau 1 · Réaction
- Ce que l'on mesure : ...
- Outil : questionnaire à chaud de 5 à 7 questions, à écrire.
- Moment et seuil attendu : ...
## Niveau 2 · Apprentissage
- Ce que l'on mesure : ...
- Outil : pré-test et post-test, quiz ou mise en situation. Propose 4 exemples d'items.
- Moment et seuil attendu : ...
## Niveau 3 · Comportement
- Ce que l'on mesure : ...
- Outil : grille d'observation sur le terrain de 3 à 4 critères observables, et entretien de suivi.
- Moment : ...
## Niveau 4 · Résultats
- Indicateurs d'impact mesurables (éducatifs ou organisationnels) : ...
- Sources de données et délai : ...
## Synthèse et calendrier
Un tableau markdown avec EXACTEMENT ces colonnes, une ligne par niveau :
| Niveau | Indicateur | Outil | Moment | Responsable |
## Conseils de mise en œuvre
2 à 3 conseils pour collecter les données sans équipement numérique et pour attribuer les résultats à la formation avec prudence.`

    default:
      return ctx
  }
}

export async function POST(req: NextRequest) {
  if (AI_FEATURES_DISABLED) return aiDisabledResponse()

  const guard = sameOriginOnly(req)
  if (guard) return guard

  try {
    const apiKey = process.env.OPENAI_API_KEY
    if (!apiKey) return NextResponse.json({ error: "Le service d'IA n'est pas configuré (clé d'accès absente sur le serveur)." }, { status: 500 })

    if (Number(req.headers.get('content-length') ?? 0) > MAX_BODY_BYTES) {
      return NextResponse.json({ error: 'Documents trop lourds (4 Mo maximum au total).' }, { status: 413 })
    }
    const body = await req.json().catch(() => undefined)
    if (body === undefined) return NextResponse.json({ error: 'Demande invalide.' }, { status: 400 })
    const tool = body?.tool as ToolId
    const sources = sanitizeSources(body?.sources)
    if (typeof sources === 'string') return NextResponse.json({ error: sources }, { status: 400 })
    const VALID: ToolId[] = ['lesson-plan', 'quiz', 'worksheet', 'rubric', 'differentiation', 'reading-text', 'feedback', 'report-comment', 'parent-message', 'exam', 'project', 'sequence', 'bloom', 'kirkpatrick']
    if (!VALID.includes(tool)) {
      return NextResponse.json({ error: 'Outil inconnu' }, { status: 400 })
    }

    if (NEEDS_SOURCE.includes(tool) && !String(body?.sourceText || '').trim()) {
      return NextResponse.json({ error: 'Le texte à traiter est requis pour cet outil.' }, { status: 400 })
    }

    const userPrompt = toolPrompt(tool, {
      subject: String(body?.subject || '').slice(0, 300),
      level: String(body?.level || '').slice(0, 100),
      country: String(body?.country || '').slice(0, 100),
      classSize: String(body?.classSize || '').slice(0, 50),
      duration: String(body?.duration || '').slice(0, 50),
      count: String(body?.count || '').slice(0, 10),
      extra: String(body?.extra || '').slice(0, 500),
      extra2: String(body?.points || '').slice(0, 50),
      sourceText: String(body?.sourceText || '').slice(0, 4000),
    })

    const reservation = await reserveAtelierQuota(req)
    if (reservation instanceof Response) return reservation

    let settled = false
    try {
      const response = await requestOpenAI({
        maxTokens: 4500,
        system: sources.length
          ? `${AFRICA_CONTEXT}\n\nDOCUMENTS DE RÉFÉRENCE : l'enseignant fournit ses propres documents (programme, manuel, polycopié). Appuie-toi en priorité sur leur contenu, reprends leur vocabulaire et leurs notions, et ne contredis pas ce qu'ils affirment. N'invente aucun fait absent des documents ; si une information manque, reste général. Indique entre crochets la source utilisée quand c'est utile, par exemple [manuel.pdf].`
          : AFRICA_CONTEXT,
        messages: [{ role: 'user', content: sources.length ? [...sourceBlocks(sources), { type: 'text', text: userPrompt }] : userPrompt }],
      })

      if (!response.ok) return NextResponse.json({ error: friendlyOpenAIError(response.status) }, { status: response.status })
      const text = (await readOpenAIText(response)).trim()
      if (!text) {
        return NextResponse.json({ error: "Réponse vide de l’IA. Réessayez." }, { status: 502 })
      }

      settled = await reservation.finish(true)
      if (!settled) return NextResponse.json({ error: 'Le quota n’a pas pu être finalisé. Réessayez dans quelques instants.' }, { status: 503 })
      return NextResponse.json({ result: text })
    } finally {
      if (!settled) await reservation.finish(false)
    }
  } catch {
    return NextResponse.json({ error: 'La génération a échoué. Réessayez dans quelques instants.' }, { status: 500 })
  }
}
