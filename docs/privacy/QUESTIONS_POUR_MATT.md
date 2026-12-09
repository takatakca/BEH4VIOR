# Ce qu'il manque de la part de Matt

2026-12-09 — Taktak. Chaque réponse débloque une ligne précise. Répondre dans ce fichier, dans une issue ou de vive voix à un agent : le prochain agent reporte la réponse dans les documents.

## A. Pour mettre en ligne ce qui est déjà fusionné

1. **Redéploiement Coolify.** Cliquer Redeploy sur l'application BEH4VIOR existante, branche `main`. Ne pas créer de nouvelle application. Aucun agent n'a cet accès. Preuve attendue : `/healthz` affiche un champ `build` égal à `node lib/build-id.js` sur main.

## B. Pour publier la politique et le consentement (PR #24 et #27)

2. **Hébergement.** Dans quel pays et quelle province se trouve le serveur Coolify qui fait tourner BEH4VIOR et sa base PostgreSQL ? Chez quel fournisseur ?
3. **Sauvegardes.** La base PostgreSQL est-elle sauvegardée ? Si oui : où, à quelle fréquence, et après combien de jours une sauvegarde est-elle détruite ? (C'est le délai réel après lequel une donnée supprimée par un parent a disparu partout.)
4. **Responsable.** Pierre Lévesque est-il bien le responsable de la protection des renseignements personnels pour BEH4VIOR, joignable à support@takatak.ca, comme sur takatak.ca ?
5. **Accès au serveur.** Qui, nommément, peut ouvrir la base de production ? (Une liste de rôles suffit pour la politique ; les noms vont dans l'évaluation, pas sur le site.)
6. **Oui ou non** à la phrase de consentement de la PR #27 et au texte de la politique de la PR #24.

## C. Après le redéploiement

7. **Test avec un vrai compte adulte**, sans donnée réelle d'enfant (utiliser un prénom inventé) : se connecter ; voir l'écran de consentement ; accepter ; entrer une journée ; « Télécharger une copie » ; « Tout supprimer » ; vérifier qu'un deuxième compte autorisé voit un suivi vide. Le résultat se note dans `docs/PRODUCTION_LAUNCH_2026-11-18.md`.

## D. Décisions qui ne sont pas du code

8. **Quelle école ou quelle classe** essaie en premier, et qui y donne son accord (modèle : `ACCORD_ECOLE_MODELE.md`). Tant qu'aucune enseignante n'entre de données, cet accord n'est pas requis pour l'usage par le parent seul.
9. **Relecture par une personne qualifiée** en petite enfance ou en adaptation scolaire : qui ?
10. **Revue juridique** : qui ?
11. **Conservation.** Faut-il effacer automatiquement un compte inactif, et après combien de mois ? Aujourd'hui : rien n'est effacé tant que le parent ne supprime pas.

## E. Décisions de produit toujours ouvertes (`docs/TASK_QUEUE.md`)

12. Le visage neutre vaut-il 10 % ou rien ?
13. Faut-il plafonner les objectifs « à rattraper » (par exemple trois sur cinq) ?

— signé : Taktak (Claude Fable 5.2 @ claude.ai) · 2026-12-09
