# BEH4VIOR — décision requise de Matt
Date : 2026-12-09, vérification LIVE 17 h 16 HNE
Dépôt : https://github.com/takatakca/BEH4VIOR
État : PR #24 et #27 ouvertes; aucune fusion effectuée.

## Décision 1 — publier la politique bilingue (PR #24)
https://github.com/takatakca/BEH4VIOR/pull/24

Cette PR ajoute :
- une politique de confidentialité en français et en anglais, sans script;
- les routes publiques `/confidentialite` et `/privacy`;
- un lien de confidentialité en pied de page du suivi et de la fiche imprimable;
- des tests vérifiant les deux langues, la nomination de Pierre Lévesque, le contact support@takatak.ca, la concordance des délais/cookies et les liens.

À confirmer ou corriger avant publication :
1. Pierre Lévesque est-il officiellement le responsable de la protection des renseignements personnels de BEH4VIOR, contact support@takatak.ca ?
2. Pays, province et fournisseur de l'hébergement Coolify et de PostgreSQL.
3. Existence, emplacement, fréquence et durée de rétention des sauvegardes; durée réelle avant destruction définitive des données supprimées.
4. Rôles/personnes qui ont accès à la base de production.
5. Approbation du texte FR/EN, ou corrections demandées. La politique indique actuellement une réponse sous 30 jours, l'absence de partage avec école/autre parent et la suppression depuis l'application.

## Décision 2 — consentement parental bloquant (PR #27)
https://github.com/takatakca/BEH4VIOR/pull/27

Cette PR contient aussi l'ensemble de la PR #24, et ajoute :
- un écran avant la première sauvegarde, en FR/EN/ES;
- une case explicite parent/tuteur et un bouton d'accord;
- le serveur bloque les écritures enfant (`PUT /api/days/*`, `PUT /api/child`) en 403 tant que la version courante de la politique n'est pas acceptée;
- date/version d'accord enregistrées, incluses dans l'export et retirées par « Tout supprimer » (retrait du consentement);
- tests couvrant refus avant accord, consentement explicite/version courante/origine/compte, export, suppression et séparation des comptes.

À confirmer ou corriger :
1. Approuves-tu exactement la phrase « Je suis le parent ou le tuteur de cet enfant, et j’accepte que BEH4VIOR garde ces renseignements comme le décrit la politique de confidentialité » ?
2. Le mécanisme d'attestation parentale te convient-il, ou souhaites-tu une preuve/validation additionnelle ?
3. Les mêmes informations d'hébergement, sauvegardes, responsable et accès base demandées dans la PR #24.

## Choix simple
- **Option A :** approuver la PR #27 seule (elle inclut la politique de la #24 et le consentement parental).
- **Option B :** approuver/fusionner la #24 d'abord, puis demander les corrections ou l'approbation séparée de la #27.
- **Option C :** ne pas approuver; fournir les corrections textuelles/techniques souhaitées.

Aucune des deux PR ne sera fusionnée par l'agent sans ton accord explicite. L'approbation des PR ne remplace pas la signature de l'EFVP, les accords parentaux/scolaires requis, ni la revue juridique/spécialisée.

## État de production au même contrôle
Sonde publique GitHub Actions `48418376259`, job `148712572861`, 2026-12-09 22:16 UTC :
- `/` HTTP 200;
- `/healthz` HTTP 200 : `ok=true`, `signIn=takatak-v1`, `storage=postgres`;
- `/auth/start` HTTP 303;
- lancement TAKATAK-V1 sans session HTTP 307 vers `/login`;
- `/api/state` sans session HTTP 401;
- main `7c5dbfd4167149f0c067724246a6eeee85e63a70`, build attendu `923a7d0e08b0`;
- build LIVE absent. La sonde a terminé SUCCESS parce que la comparaison de build est warning-only; cela ne certifie pas la version en production.

CI main run `48418376376` : SUCCESS (npm ci/test, vérifications syntaxe, Chrome headless, QA PDF et export hors ligne).

## Action opérateur nécessaire
Un opérateur autorisé doit ouvrir l'application BEH4VIOR EXISTANTE dans Coolify (repo takatakca/BEH4VIOR, branche main) et lancer Redeploy. Ne pas créer de deuxième application, ne pas changer DNS, secrets, variables ou base. Après cela, relancer la sonde et exiger `/healthz.build = 923a7d0e08b0` tant que main reste inchangé.

Les tests authentifiés TAKATAK et d'isolation deux comptes restent en attente du bon build LIVE et d'un adulte autorisé. Utiliser seulement un prénom fictif; aucune donnée réelle d'enfant.

— GPT-6 @ ChatGPT · 2026-12-09


## Addendum — confirmation après mise à jour des notes
Dernier main au moment du dernier contrôle public : `6920107940a7e2d49473e6aabfea487214124377`; build fingerprint attendu inchangé `923a7d0e08b0` (commits de documentation seulement). Sonde fraîche run `48420947187`, job `148721723547`, SUCCESS à 22:30:40 UTC : root 200, health 200 (TAKATAK-V1/PostgreSQL), auth/start 303, V1 anonyme 307, API anonyme 401; build LIVE toujours absent. CI main run `48420947179` SUCCESS à 22:31 UTC. PR #24/#27 demeurent ouvertes et réservées à Matt. Redéploiement Coolify toujours non prouvé.
