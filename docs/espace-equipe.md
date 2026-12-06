# Équipe EtagIA en lecture seule

## Procédure

1. Un compte propriétaire vérifié ouvre Administration → Mon équipe, et crée une invitation pour l’adresse de connexion du membre. L’application n’envoie pas d’e-mail et ne crée pas de compte.
2. Le propriétaire transmet le lien générique `/equipe`. Le destinataire l’ouvre, se connecte avec l’adresse invitée et accepte. Si la connexion redirige vers le tableau de bord, rouvrir le lien.
3. Le lecteur consulte les rubriques reliées à des données EtagIA : cours, modules, catalogue, utilisateurs, organisations, progression, audience, activité, demandes, commandes et factures/recettes. Les contenus hébergés ailleurs conservent leurs propres restrictions. Les données de démonstration de certains écrans admin ne sont pas reprises.
4. Le propriétaire peut retirer l’accès ou renouveler une invitation expirée. L’invitation expire au bout de sept jours ; l’accès accepté persiste jusqu’au retrait. Le retrait n’affecte pas les autres autorisations déjà accordées et n’annule pas ce que la personne a déjà consulté.

## Contrôles

- Le lien seul ne confère aucun droit. La lecture exige la session Supabase vérifiée, une invitation acceptée et la correspondance de l’identifiant et de l’adresse actuels ; la gestion est réservée au propriétaire.
- Cette fonctionnalité ne modifie pas `profiles.role`. Les routes d’administration existantes restent fermées aux lecteurs. Seuls créer, accepter et révoquer une invitation sont des écritures de ce nouveau parcours ; les rubriques métier sont en GET.
- Les rubriques et les champs sont limités côté serveur. Pas d’accès à la base brute, aux autres apps, aux adresses IP, aux identifiants de paiement ou aux secrets.
- Les données d’équipe ne sont pas exposées directement aux rôles Supabase authentifiés ou anonymes. Les réponses privées ne sont pas mises en cache.
- Les comptes administrateurs ou des accès nominatifs accordés séparément conservent leurs autorisations existantes.

## Déploiement et recette

La création de la table `etagia_team_readers` doit être autorisée pour la production et appliquée avant le code. En l’absence de la table, la consultation équipe échoue sans ouvrir un accès. Un test de production nécessite deux comptes de test autorisés : un propriétaire et un membre invité. Contrôler aussi avec un compte non invité : données refusées ; une fois le membre accepté, une demande de mutation en tant que lecteur reste refusée. Retirer le membre et vérifier qu’une nouvelle lecture ne passe plus.

Les membres actifs de l’équipe n’ont pas de quota journalier EtagIA sur les outils IA. Les vérifications de compte, les protections contre les abus, les limites techniques et la condition spécifique du pilote adulte Sitoë restent en place. En quittant l’équipe, le compte retrouve les règles ordinaires, à moins d’être propriétaire. L’accès à l’administration requiert une session vérifiée et le rôle Admin attribué côté serveur ou la qualité de propriétaire vérifié de la plateforme (Super admin) : le rôle Lecteur ne suffit jamais.
