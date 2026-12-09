# Portail de confidentialité — dossier préparé

Préparé le 2026-12-09 par Taktak (Claude Fable 5.2 @ claude.ai). **Brouillons.** Rien ici n'est un avis juridique, et rien n'est publié sur le site.

Ce dossier prépare chaque ligne du portail décrit dans `docs/TASK_QUEUE.md` (« Gate before any real child's data leaves a parent's own device »). Ce qui se lit dans le code est rempli. Ce qui dépend d'une personne est une case `[ À REMPLIR ]`.

| Ligne du portail | Préparé | Ce qui manque | Qui |
|---|---|---|---|
| Consentement écrit du parent | Étape de consentement dans l'application (PR #27) ; modèle papier `CONSENTEMENT_PARENTAL_MODELE.md` | Valider la phrase ; fusionner #27 | Matt |
| Accord de l'école avant qu'une enseignante entre quoi que ce soit | Modèle de lettre `ACCORD_ECOLE_MODELE.md`. Aujourd'hui aucune enseignante n'a de compte : seul le parent entre des données | Choisir l'école ; obtenir la signature | Matt |
| Loi 25 : responsable nommé | Nom et contact repris de takatak.ca dans la politique (PR #24) | Confirmer la nomination pour BEH4VIOR | Matt |
| Loi 25 : évaluation des facteurs relatifs à la vie privée | `EFVP_BROUILLON.md`, sections factuelles remplies | Sections 4, 7 et 9 ; signature du responsable | Matt, Pierre Lévesque |
| Données gardées au Canada si possible | — | Dire où est le serveur Coolify et sa base PostgreSQL | Matt |
| Une suppression qui supprime vraiment | Bouton et route testés (PR #15, sur main) | Preuve en production avec un vrai compte ; durée de vie des sauvegardes | Matt, après redéploiement |
| Aucune publicité, aucune mesure d'audience, aucun entraînement d'IA | Vrai dans le code : aucune ressource tierce (PR #23), un test l'impose | Rien | — |
| Formulation relue par une personne qualifiée en petite enfance | Liste des textes à relire dans `EFVP_BROUILLON.md`, section 8 | Trouver la personne ; relecture | Matt |
| Revue juridique | Ce dossier et les PR #24 et #27 sont ce qu'il faut lui remettre | Mandater un juriste | Matt |

Liste courte des réponses attendues de Matt : `QUESTIONS_POUR_MATT.md`.

— signé : Taktak (Claude Fable 5.2 @ claude.ai) · 2026-12-09
