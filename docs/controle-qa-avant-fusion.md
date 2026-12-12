# Revue QA et contrôle des fusions sur main

## Incident de processus #65

La PR #65 a déjà été fusionnée. Ne pas ajouter de label pour faire croire que la revue précédait la fusion. Lancer la revue manuelle sur la PR #65 depuis **Actions → Agent - QA Review → Run workflow**, branche **main**, entrée **pr_number = 65**, puis lire le verdict. La vérification humaine après déploiement doit être datée et indiquer qu'il s'agit d'une revue après fusion.

Recette sur **etagia-academie.com** :

1. Avec un compte Admin/Super admin existant, ouvrir `/admin/team` et vérifier que l'administration est accessible. Ne créer aucune invitation pour ce test.
2. En navigation privée, se connecter avec un autre compte déjà invité et accepté comme Lecteur. Vérifier `/equipe`, puis `/catalogue-ia`; le catalogue complet doit s'afficher quand l'invitation est active.
3. Depuis la même session Lecteur, ouvrir `/admin/team`: refuser Admin. Explorer une rubrique de l'espace Équipe : aucun bouton d'invitation, de modification ou de retrait.
4. Si nécessaire, avec un compte Lecteur de test prévu à cet effet, vérifier Baobab. Ne pas utiliser un compte propriétaire pour valider l'exemption réservée aux membres : il bénéficie déjà d'une exemption indépendante.
5. Le relecteur vérifie les usages éventuels de l'ancien jeton partagé Admin avant de conclure : son retrait n'est pas à annuler sans décision explicite. Ne pas écrire de données personnelles, sessions ou secrets dans les commentaires de QA.

## Empêcher la récidive

- Une PR interne du circuit agents est identifiée par **agent:pr** ou une branche **fix/**. La QA et le Release Manager reconnaissent ces deux formes. Les protections contre les forks et le bouton d'arrêt des agents restent en place.
- Dans **Settings → Rules → Rulesets → protection-main**, activer **une approbation requise**, demander l'approbation de la dernière modification par une autre personne et annuler les approbations périmées après une modification. Vérifier qu'aucune exception de contournement ne s'applique au compte qui ouvre la PR. Prévoir un second relecteur avec les droits nécessaires avant d'activer cette règle.
- Rendre également obligatoire le contrôle de CI existant. Ne pas compter un contrôle QA « skipped » comme une revue et ne pas utiliser la CI comme substitut au verdict QA.
- Pour toute PR du circuit agents, un humain ne fusionne qu'après lecture de la revue QA et vérification de **agent:qa-approved** sur la version qu'il relit. Une validation humaine d'une modification sensible est distincte du contrôle de compilation.
- Tester la nouvelle règle sur une PR sans approbation : la fusion doit être refusée. Ne pas l'accorder au nom d'une autre personne.
