/**
 * « La pédagogie illustrée » — affiches de la Direction de l'apprentissage et de
 * l'innovation pédagogique (DAIP) de HEC Montréal.
 * Source : https://enseigner.hec.ca/pedagogie/affiches/pedagogie-illustree/
 *
 * Les visuels sont chargés depuis les serveurs de HEC Montréal (aucune copie locale).
 * Pour les héberger chez nous après autorisation de la DAIP (daip@hec.ca), il suffit de
 * changer `affichesBase` ci-dessous et de déposer les fichiers dans /public.
 */

export const SOURCE_URL = 'https://enseigner.hec.ca/pedagogie/affiches/pedagogie-illustree/'
export const SOURCE_NOM = 'HEC Montréal — Direction de l’apprentissage et de l’innovation pédagogique'

export type CategorieId =
  | 'objectifs' | 'planification' | 'ressources' | 'approches'
  | 'relation' | 'evaluation' | 'methodes' | 'distance' | 'autre'

export const CATEGORIES: { id: CategorieId; label: string; couleur: string }[] = [
  { id: 'objectifs',     label: 'Objectifs d’apprentissage', couleur: '#8A6212' },
  { id: 'planification', label: 'Planification',             couleur: '#2B4A7A' },
  { id: 'ressources',    label: 'Ressources et activités',   couleur: '#1E7F74' },
  { id: 'approches',     label: 'Approches et engagement',   couleur: '#5E4B8B' },
  { id: 'relation',      label: 'Relation et interaction',   couleur: '#C65D47' },
  { id: 'evaluation',    label: 'Enseignement et évaluation', couleur: '#B88730' },
  { id: 'methodes',      label: 'Méthodes et conception',    couleur: '#0F6E8C' },
  { id: 'distance',      label: 'Enseignement à distance',   couleur: '#4F6B3A' },
  { id: 'autre',         label: 'Leviers',                   couleur: '#6B6458' },
]

export type Affiche = {
  n: number
  titre: string
  categorie: CategorieId
  /** Nom de fichier sans extension. */
  fichier: string
  /** Un seul visuel est sur un autre sous-domaine de HEC. */
  hote?: 'alfred'
  /** Casse de l'extension telle que publiée par HEC. */
  ext?: 'pdf'
}

export const affichesBase = (hote?: 'alfred') =>
  `https://${hote === 'alfred' ? 'alfred' : 'ernest'}.hec.ca/video/DAIP/pdf/`

export const imageUrl = (a: Affiche) => `${affichesBase(a.hote)}${a.fichier}.PNG`
export const pdfUrl = (a: Affiche) =>
  `${affichesBase(a.hote)}${a.fichier}.${a.ext === 'pdf' ? 'pdf' : 'PDF'}`

export const AFFICHES: Affiche[] = [
  { n: 1,  titre: 'Les objectifs d’apprentissage : domaine cognitif',        categorie: 'objectifs', fichier: 'Objectifs_d_Apprentissage_Cognitifs', ext: 'pdf' },
  { n: 2,  titre: 'Les objectifs d’apprentissage : domaine socioaffectif',   categorie: 'objectifs', fichier: 'Objectifs_d_Apprentissage_Socio-affectifs', hote: 'alfred', ext: 'pdf' },
  { n: 3,  titre: 'Les objectifs d’apprentissage : domaine psychomoteur',    categorie: 'objectifs', fichier: 'Objectifs_d_Apprentissage_Psychomoteurs' },
  { n: 4,  titre: 'L’alignement pédagogique',                                categorie: 'planification', fichier: 'Alignement_Pedagogique' },
  { n: 5,  titre: 'La planification d’une séance de cours',                  categorie: 'planification', fichier: 'Planification_d_une_seance_de_cours' },
  { n: 6,  titre: 'La motivation des personnes apprenantes',                 categorie: 'planification', fichier: 'Motivation_des_apprenants' },
  { n: 7,  titre: 'Les ressources pédagogiques',                             categorie: 'ressources', fichier: 'Ressources_pedagogiques' },
  { n: 8,  titre: 'Les activités d’apprentissage',                           categorie: 'ressources', fichier: 'Activites_d_apprentissage' },
  { n: 9,  titre: 'Les méthodes de pédagogie active',                        categorie: 'ressources', fichier: 'Methodes_de_pedagogie_active' },
  { n: 10, titre: 'La pédagogie centrée sur la personne apprenante',         categorie: 'approches', fichier: 'Pedagogie_centree_sur_l_apprenant' },
  { n: 11, titre: 'La courbe de l’attention',                                categorie: 'approches', fichier: 'Courbe_de_l_attention' },
  { n: 12, titre: 'Les modes d’engagement cognitif',                         categorie: 'approches', fichier: 'Modes_d_engagement_cognitif' },
  { n: 13, titre: 'La zone proximale de développement',                      categorie: 'approches', fichier: 'Zone_Proximale_de_Developpement' },
  { n: 14, titre: 'La relation pédagogique',                                 categorie: 'relation', fichier: 'Relation_pedagogique' },
  { n: 15, titre: 'La rétroaction',                                          categorie: 'relation', fichier: 'Retroaction' },
  { n: 16, titre: 'La participation en classe',                              categorie: 'relation', fichier: 'Participation_en_classe' },
  { n: 17, titre: 'La gestion de classe en petit groupe',                    categorie: 'relation', fichier: 'Gestion_de_classe_petit_groupe' },
  { n: 18, titre: 'La gestion de classe en grand groupe',                    categorie: 'relation', fichier: 'Gestion_de_classe_grand_groupe' },
  { n: 19, titre: 'L’interactivité',                                         categorie: 'relation', fichier: 'Interactivite' },
  { n: 20, titre: 'Le travail d’équipe',                                     categorie: 'relation', fichier: 'Travail_d_equipe' },
  { n: 21, titre: 'Le triangle pédagogique',                                 categorie: 'relation', fichier: 'Triangle_pedagogique' },
  { n: 22, titre: 'L’encadrement des personnes apprenantes',                 categorie: 'relation', fichier: 'Encadrement_des_apprenants' },
  { n: 23, titre: 'Les approches de l’enseignement',                         categorie: 'evaluation', fichier: 'Approches_de_l_enseignement' },
  { n: 24, titre: 'L’évaluation des apprentissages',                         categorie: 'evaluation', fichier: 'Evaluation_des_apprentissages' },
  { n: 25, titre: 'Les activités d’évaluation',                              categorie: 'evaluation', fichier: 'Activites_d_evaluation' },
  { n: 26, titre: 'Les biais de correction',                                 categorie: 'evaluation', fichier: 'Biais_de_correction' },
  { n: 27, titre: 'La classe inversée',                                      categorie: 'methodes', fichier: 'Classe_inversee' },
  { n: 28, titre: 'L’élaboration d’un cours',                                categorie: 'methodes', fichier: 'Elaboration_d_un_cours' },
  { n: 29, titre: 'La différenciation pédagogique',                          categorie: 'methodes', fichier: 'Differenciation_pedagogique' },
  { n: 30, titre: 'La conception universelle de l’apprentissage',            categorie: 'methodes', fichier: 'Conception_universelle_de_l_apprentissage' },
  { n: 31, titre: 'La ludification des apprentissages',                      categorie: 'methodes', fichier: 'Ludification_des_apprentissages' },
  { n: 32, titre: 'L’enseignement à distance, mode synchrone',               categorie: 'distance', fichier: 'Enseignement_a_distance_synchrone' },
  { n: 33, titre: 'L’enseignement à distance, mode asynchrone',              categorie: 'distance', fichier: 'Enseignement_a_distance_asynchrone' },
  { n: 34, titre: 'Les leviers pour faciliter l’apprentissage',              categorie: 'autre', fichier: 'Leviers_pour_faciliter_l_apprentissage', hote: 'alfred', ext: 'pdf' },
]

export const categorieDe = (a: Affiche) => CATEGORIES.find(c => c.id === a.categorie)!
