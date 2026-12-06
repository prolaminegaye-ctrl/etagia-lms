# Sitoë, premier pilote pédagogique

Sitoë reformule les consignes, propose un plan de révision et oriente vers les ressources de l’espace apprenant. Elle ne remplace ni l’enseignant ni Kocc Barma, qui reste le tuteur socratique.

- Entrée : bulle Sitoë en bas à droite dans les pages apprenant une fois connecté. Elle s’ouvre sur demande, se replie sans effacer l’échange et ne décale pas la page. La page dédiée (`/apprenant/sitoe`) reste disponible depuis le tableau de bord ou le menu Apprenant.
- Le compte vérifié est contrôlé à l’ouverture et côté serveur. Les comptes non propriétaires ont un quota indépendant de cinq demandes par jour UTC, sans migration supplémentaire.
- Aucun accès au catalogue IA, aux fichiers, aux notes, aux comptes d’autres utilisateurs ni à la mémoire de ChatGPT. Le modèle ne navigue pas et n’exécute aucun outil. Seules quatre destinations apprenant prédéfinies peuvent devenir des liens.
- L’historique affiché reste en mémoire dans la page, effacé au changement de compte, à la fermeture ou via « Nouvelle discussion ». Seuls les deux derniers échanges accompagnent la nouvelle question. Aucun historique de conversation n’est écrit dans la base EtagIA ; la requête OpenAI passe par le client serveur existant avec `store: false`, sans préjuger de la politique de rétention du fournisseur.
- Pas de nouveaux secrets : OpenAI et le quota Supabase s’appuient sur les services existants. Vérifier la configuration de l’environnement de prévisualisation avant la recette.
- Avant ouverture à un public mineur, revoir les garde-fous, l’éligibilité par âge et les modalités de traitement des données. Commencer la recette avec des comptes de test adultes et des exemples fictifs, sans documents personnels.

## Recette de prévisualisation

1. Sans session, ouvrir la page : elle doit inviter à se connecter ; l’API refuse la demande.
2. Avec un compte de test vérifié, ouvrir Sitoë depuis « Missions », demander une explication de consigne, puis un plan de révision. Contrôler que la réponse suit le contexte.
3. Demander à transformer un cours en fiche : le lien Studio doit être cliquable. Pour une demande de tutorat, vérifier le renvoi vers Kocc Barma et l’absence de devoir résolu à la place de l’apprenant.
4. Vérifier qu’aucune formation du catalogue privé n’est exposée. Essayer une demande au-delà du quota d’un compte de test non propriétaire et vérifier que le quota Kocc Barma n’est pas débité.
5. Ouvrir une nouvelle discussion puis se déconnecter ; vérifier que le texte précédent ne réapparaît pas.
6. Sur téléphone et sur ordinateur, vérifier la bulle fermée par défaut, l’ouverture au clavier, le repli avec Échap et sans perte de la discussion, le retour du focus, le défilement indépendant et l’absence de bulle hors espace apprenant.

Retour arrière : annuler le commit de la PR ; aucune migration ni suppression de données n’est nécessaire.

## Ouverture en production

Les conseils guidés (consignes, planning, fiche, exercices) fonctionnent en local dans la page, sans saisie libre ni appel à un fournisseur. Ils sont proposés à tous les apprenants connectés. Le chat libre reste désactivé pour tout compte dépourvu de l’indicateur strictement booléen `app_metadata.sitoe_adult_verified`, assignable uniquement par l’administration après vérification de la majorité. Un compte propriétaire ou une déclaration du membre ne suffit pas. Ne pas attribuer automatiquement cet indicateur ni collecter de date de naissance dans la bulle.
