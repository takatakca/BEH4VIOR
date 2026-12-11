# BEH4VIOR — analyse concurrentielle directe : ClassDojo
Date : 2026-12-09
Périmètre : application de suivi du comportement enfant, lien parent-école, objectifs positifs et rapports.

## Synthèse
Le concurrent de référence le plus proche est **ClassDojo** : il relie enseignants, élèves et parents autour des points de rétroaction comportementale, des récits de classe, des portfolios et des communications. BEH4VIOR est actuellement plus étroit : suivi quotidien de la feuille scolaire saisi par le parent, cinq objectifs pour le lendemain, rapport personnel et fiche imprimable. Il ne faut pas copier l'étendue sociale de ClassDojo avant d'avoir obtenu les autorisations, le modèle de rôles et l'approbation de confidentialité.

## Capacités vérifiées chez ClassDojo
Sources officielles consultées le 2026-12-09 :
- Les enseignants peuvent choisir de partager avec les familles tous les points, seulement les points positifs ou aucun point. (https://help.classdojo.com/hc/en-us/articles/115003703466-Show-or-Hide-Points-in-Parent-Reports)
- Les parents peuvent consulter les rapports de points avec filtres hebdomadaires, mensuels et annuels; les rapports peuvent varier selon les classes et l'option Plus. (https://help.classdojo.com/hc/en-us/articles/360027931771-View-Your-Child-s-Point-Report)
- Les enseignants peuvent ajouter une note contextuelle à un point; les familles peuvent voir le type, l'heure, l'enseignant et le contexte selon les réglages de partage. (https://help.classdojo.com/hc/en-us/articles/202794095-How-to-Add-a-Note-to-a-Point)
- La plateforme comprend Class Stories / School Stories, portfolios soumis par l'élève et approuvés par l'enseignant, et messagerie parent-enseignant administrée par l'école. (https://help.classdojo.com/hc/en-us/articles/41204302339981-ClassDojo-Parental-and-Child-Controls-FAQ)
- Les familles peuvent relier jusqu'à quatre parents/tuteurs à un code de parent propre à l'enfant; les comptes restent séparés et les messages individuels à l'enseignant sont privés. (https://help.classdojo.com/hc/en-us/articles/202047699-Connecting-to-Your-Child-s-Class-via-a-Parent-Code)
- ClassDojo indique supprimer ou dépersonnaliser/agréger les points de rétroaction scolaires après un an, ainsi que les commentaires associés. (https://help.classdojo.com/hc/en-us/articles/41204302339981-ClassDojo-Parental-and-Child-Controls-FAQ)

## Comparaison avec BEH4VIOR (état réel du dépôt, non de la production)
| Domaine | ClassDojo | BEH4VIOR actuel |
|---|---|---|
| Points / suivi | Points de comportement attribués en classe et à l'école | Parent recopie les visages de la feuille scolaire; suivi de cinq objectifs |
| Rapports | Filtres semaine/mois/année; réglage de partage | Jours et scores dans le compte parent; export JSON |
| Notes contextuelles | Notes liées à chaque point | Notes par moment de la journée |
| Famille | Jusqu'à quatre comptes parent/tuteur liés par code | Isolation par identité TAKATAK; partage multi-tuteurs non construit |
| Enseignant | Comptes et gestion de classe, récits, portfolios, messages | Aucun compte enseignant ni espace de classe |
| Activités / portfolio | Travaux et portfolios soumis puis approuvés | Fiche imprimable locale, aucun portfolio partagé |
| Confidentialité | Paramètres de visibilité, contrôles parentaux, durée annoncée d'un an pour les points scolaires | Données minimisées, pas de tiers ni analytics selon le code; rétention/sauvegardes à documenter et confirmer |
| Consentement | Contrôles parentaux et règles liées à l'usage scolaire | PR #27 ajoute un consentement parental bloquant avant sauvegarde, mais PR #27/#24 attendent l'accord de Matt |
| Langues | Interface multilingue (produit commercial) | Sélecteur FR/EN/ES mémorisé fusionné sur main; relecture espagnole encore requise |

## Lacunes utiles à combler, dans l'ordre sûr
1. **Fermer la conformité et la preuve LIVE avant les fonctions sociales.** Publier la politique après validation de Matt, fusionner le consentement après son oui, documenter hébergement/sauvegardes/rétention, faire signer l'EFVP et vérifier les droits sur production.
2. **Historique et rapports lisibles pour les parents.** Ajouter filtres semaine/mois/année, tendances positives, comparaison au précédent jour/semaine, export clair. Éviter les classements publics et les étiquettes diagnostiques.
3. **Partage multi-tuteurs contrôlé par le parent.** Invitations révocables, droits minimaux, journal d'accès; ne pas partager l'identité TAKATAK ou les données à l'école automatiquement.
4. **Option enseignant, seulement après accord de l'école et EFVP.** Partage strictement limité à la classe et à l'enfant, visibilité des points réglable par le parent/école, notes contextualisées, retrait d'accès immédiat.
5. **Portfolio de progrès facultatif et local/privé.** D'abord pièces imprimables et commentaires du parent; photos/vidéos et médias enfants exclus jusqu'à évaluation juridique et stockage/consentement spécifiques.
6. **Accessibilité et impression physique.** QA mobile réelle, impression Android, pliage papier et relecture hispanophone.
7. **Politique de conservation automatique.** Définir une durée raisonnable avec le responsable; l'exemple ClassDojo d'un an est un point de comparaison, pas une règle à copier sans décision.

## Positionnement pour dépasser le concurrent
BEH4VIOR ne devrait pas chercher à devenir un réseau social scolaire. Sa différence défendable est le pont ciblé entre la feuille que le parent reçoit déjà, les objectifs positifs du lendemain et une fiche imprimable simple, avec données minimales et sans publicité/traçage externe. L'avantage concurrentiel doit être : plus simple pour la famille, parent maître des données, explicabilité du score, suivi de progression positif et confidentialité démontrable.

## État d'exécution
Cette analyse est documentaire. Aucun changement produit, achat, envoi, intégration de données concurrentes ou déploiement n'a été effectué. Les recommandations sont des pistes, pas des fonctionnalités prétendument livrées. Les fonctions multi-tuteurs, enseignants, stories, portfolio partagé et rapports avancés restent non construites.

## Revérification du 2026-12-10 — Taktak (Claude Fable 5.2 @ claude.ai)
Trois des affirmations ci-dessus ont été relues à la source le 2026-12-10 et sont exactes : le réglage de partage des points (tous, positifs seulement, aucun) ; un code de parent utilisable par quatre parents ou tuteurs au plus, comptes séparés, messages individuels privés ; la suppression ou l'agrégation des points après un an et la suppression des commentaires associés après un an. Les autres affirmations n'ont pas été relues aujourd'hui. Aucun changement au contenu de l'analyse. Copie de cette analyse dans le Drive, dossier « 00 — Opérations TAKATAK » : « 2026-12-10 — BEH4VIOR — analyse du concurrent direct (ClassDojo) ».

