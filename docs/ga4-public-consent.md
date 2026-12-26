# GA4 Standard facultatif (brouillon, sans activation)

Ne pas fusionner la PR Vercel Analytics #74 pour cette mise en œuvre. Aucun secret serveur ni dépendance payante : le compteur reste inactif tant que `NEXT_PUBLIC_GA4_MEASUREMENT_ID` n’est pas défini. Seul un flux Web GA4 Standard (pas Analytics 360) du domaine officiel est prévu.

## Configuration humaine avant activation

- Dans GA4, désactiver intégralement la **mesure améliorée**, Google Signals, la personnalisation publicitaire et les associations à Google Ads. Ne configurer aucun ID utilisateur, aucune donnée fournie par l'utilisateur ni aucun événement personnalisé. Vérifier les réglages de collecte de détails de localisation et de l’appareil ; l’analyse géographique souhaitée est agrégée par pays. Ne pas joindre un service ou forfait payant.
- Le code demande uniquement un événement manuel `page_view`, sans page vue automatique ni paramètres d’URL. Les événements techniques automatiques propres à GA4 (par exemple début de session) ne sont pas assimilables à la mesure améliorée et doivent être vérifiés au moment de la recette.
- Ajouter l’identifiant public `G-…` en environnement Production uniquement, après revue de ce document. Sans identifiant, pas de bandeau, de chargement Google, ni d’écriture de préférence.
- Recette : navigateur neuf, observer absence complète de requête GA4 avant choix puis après refus ; accepter sur l’accueil, contrôler l’événement manuel, poursuivre vers un espace privé et contrôler l’absence d’envoi ; vérifier le retrait, le rechargement et l’effacement des cookies dédiés. Contrôler aussi les URL avec paramètres et le refus persisté. Les requêtes déjà parties avant retrait ne peuvent pas être annulées.
- Le suivi interne `SuiviAudience` existant n’est ni modifié ni géré par cette préférence. Il est à décrire séparément dans la notice générale.

## Brouillon de mention de confidentialité à valider

Avec ton accord, EtagIA utilise Google Analytics 4 pour mesurer les visites de certaines pages d’information et leur provenance dans des rapports agrégés. Le suivi facultatif ne comprend pas les espaces connectés ou le catalogue, les paramètres d’URL, l’identifiant de ton compte ni la publicité. Des identifiants techniques dans des cookies dédiés peuvent être utilisés par Google Analytics pour mesurer l’audience, pendant six mois au plus selon le réglage prévu. Tu peux refuser ou retirer ton accord avec « Préférences de mesure d’audience » sur les pages publiques. Le retrait arrête la mesure future et efface les cookies dédiés accessibles à ce site ; il n’annule pas les mesures déjà effectuées. Compléter la notice générale avec la durée de conservation des données côté GA4, les destinataires, les éventuels transferts et les modalités d’exercice des droits avant activation.
