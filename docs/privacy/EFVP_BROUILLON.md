# Évaluation des facteurs relatifs à la vie privée — BEH4VIOR — BROUILLON

**Brouillon du 2026-12-09, préparé par Taktak (Claude Fable 5.2 @ claude.ai).** Ce n'est pas un avis juridique. Les sections factuelles décrivent le code de `main` au 2026-12-09, plus les PR #24 (politique) et #27 (consentement) quand c'est indiqué. Les cases `[ À REMPLIR ]` attendent Matt ou le responsable. L'évaluation n'est terminée que lorsque le responsable de la protection des renseignements personnels la signe (section 10).

## 1. Le projet

BEH4VIOR aide un parent à suivre la feuille de comportement quotidienne que l'école envoie à la maison, et à en tirer cinq objectifs positifs pour le lendemain. Adresse : `beh4vior.takatak.ca`. Exploitant : TAKATAK. État : projet pilote privé, limité aux comptes adultes inscrits dans un secret d'hébergement (`BEH4VIOR_PILOT_MASTER_IDS`, 20 comptes au plus).

Pourquoi une évaluation : le service garde des renseignements sur le comportement d'enfants mineurs, que la loi traite comme sensibles.

## 2. Les renseignements personnels

| Renseignement | Sur qui | D'où il vient | Où il est gardé | Limite imposée par le serveur |
|---|---|---|---|---|
| Identifiant de compte TAKATAK | Parent | TAKATAK-V1, à la connexion | Base PostgreSQL (clé de chaque ligne) ; témoin de session signé | — |
| Nom d'affichage | Parent | TAKATAK-V1 | Témoin de session seulement, pas dans la base | — |
| Prénom de l'enfant | Enfant | Tapé par le parent | Base PostgreSQL | 40 caractères |
| Visage par moment de la journée (16 moments, 4 valeurs) | Enfant | Choisi par le parent | Base PostgreSQL | Valeurs fermées |
| Note par moment de la journée | Enfant, parfois l'enseignante | Tapée par le parent | Base PostgreSQL | 300 caractères |
| « Je suis fier de », « Notes » | Enfant | Tapé par le parent | Base PostgreSQL | 2 000 caractères chacun |
| Cinq objectifs du jour | Enfant | Calculés dans le navigateur, modifiables | Base PostgreSQL | 5 objectifs, 200 caractères |
| Date et version de l'accord du parent (PR #27) | Parent | Écran de consentement | Base PostgreSQL | — |
| Choix de langue | Parent | Sélecteur | Navigateur seulement | — |
| Contenu de la carte à imprimer | Enfant | Tapé par le parent | Navigateur seulement, jamais envoyé | — |

Non recueillis : nom de famille, photo, date de naissance, nom de l'école, adresse, diagnostic. **Risque connu :** les champs de notes sont libres ; un parent peut y écrire un nom ou un détail de santé. La politique demande de ne pas le faire.

Au plus 500 journées sont lues par compte ; une requête ne peut pas dépasser 64 Ko.

## 3. À quoi servent ces renseignements

Une seule fin : afficher au parent le suivi de son propre enfant. Aucune publicité, aucune mesure d'audience, aucun profilage, aucune décision automatisée, aucun entraînement d'intelligence artificielle. Le service décrit une journée ; il ne pose aucun diagnostic.

## 4. Où les renseignements sont gardés et qui y a accès

- Hébergement : application et base PostgreSQL sur un serveur géré avec Coolify. `[ À REMPLIR : fournisseur, pays, province ]`
- Si le serveur est hors Québec : `[ À REMPLIR : évaluation de la protection dans ce territoire, exigée avant toute communication hors Québec ]`
- Sauvegardes : `[ À REMPLIR : existent-elles, où, fréquence, délai de destruction ]`
- Personnes qui peuvent ouvrir la base de production : `[ À REMPLIR : noms et rôles ]`
- Journaux du serveur : le code n'écrit que la méthode, le chemin et le message d'une erreur, jamais le contenu d'une requête. Journaux du proxy et de l'hébergeur (adresses IP) : `[ À REMPLIR : durée de conservation ]`

Aucun tiers ne reçoit de renseignement : l'application ne charge rien depuis un autre site (PR #23 ; un test l'impose) et n'envoie rien sur l'enfant à TAKATAK-V1.

## 5. Consentement

- Qui consent : le parent ou le tuteur. Un enfant ne crée pas de compte.
- Comment (PR #27) : au premier accès, un écran dit ce qui est gardé, renvoie à la politique, et demande une case cochée et un bouton. Le serveur refuse d'enregistrer quoi que ce soit sur l'enfant avant cet accord. La date et la version de la politique acceptée sont gardées et figurent dans l'export.
- Nouvelle version de la politique : l'accord est redemandé à chaque parent.
- Retrait : « Tout supprimer » efface les données et l'accord.
- Modèle papier, si une trace signée à la main est voulue : `CONSENTEMENT_PARENTAL_MODELE.md`.
- École : aucune enseignante n'a de compte aujourd'hui. Le jour où une enseignante entre des données, l'accord de l'école est requis d'abord : `ACCORD_ECOLE_MODELE.md`.

## 6. Droits des personnes

| Droit | Comment | État |
|---|---|---|
| Accès et portabilité | « Télécharger une copie » : fichier JSON | Sur main, testé ; pas encore en production |
| Rectification | Le parent modifie la journée ou le prénom | En production |
| Suppression et retrait du consentement | « Tout supprimer », en deux touches | Sur main, testé ; pas encore en production |
| Question ou plainte | Écrire au responsable ; réponse en 30 jours | Dans la politique (PR #24) |

Preuve en production avec un vrai compte : `[ À FAIRE par Matt après le redéploiement ]`.

## 7. Conservation et destruction

- Aujourd'hui : les renseignements restent jusqu'à ce que le parent supprime. Aucun effacement automatique.
- Compte inactif : `[ À DÉCIDER : effacer après combien de mois ? ]`
- Fin du projet pilote ou fermeture du service : `[ À DÉCIDER : avis aux parents, délai, destruction ]`
- Délai réel de disparition après suppression, sauvegardes comprises : `[ À REMPLIR, dépend de la section 4 ]`

## 8. Risques et mesures

| Risque | Mesure en place | Reste à faire |
|---|---|---|
| Un parent voit les données d'un autre | Chaque ligne porte l'identifiant du compte ; chaque requête est filtrée par le compte de la session ; tests d'isolation à deux comptes | Preuve en production à deux comptes |
| Vol de session | Témoin signé, `HttpOnly`, `SameSite=Lax`, `Secure` et préfixe `__Host-` en production, 12 heures au plus | — |
| Requête forgée depuis un autre site | Toute écriture exige la même origine ; testé | — |
| Compte non autorisé | Liste fermée de comptes pilotes, hors du dépôt | — |
| Fuite vers un tiers | Aucune ressource externe ; politique de sécurité de contenu sans hôte externe | À revoir si un outil est ajouté |
| Donnée réelle dans le dépôt public | Règle écrite dans `AGENTS.md` ; exemples inventés seulement | — |
| Détail sensible tapé dans une note libre | Avertissement dans la politique ; longueurs limitées | `[ À DÉCIDER : rappel à côté des champs ? ]` |
| Un score lu comme un jugement sur l'enfant | La politique et l'écran disent que l'outil ne diagnostique pas | Relecture par une personne qualifiée en petite enfance : textes des objectifs par défaut, noms des visages (« Moment difficile », « Rappels nécessaires »), étiquettes « À rattraper » et « On continue », carte à imprimer |
| Incident de confidentialité | — | `[ À REMPLIR : qui est avisé, registre des incidents, avis à la Commission d'accès à l'information et aux parents ]` |
| Accès trop large à la base | — | `[ À REMPLIR, section 4 ]` |

## 9. Conclusion provisoire

Du côté du code, le service recueille peu, ne partage rien, et donne au parent l'accès, l'export et la suppression. Avant d'y entrer une donnée réelle d'enfant, il manque : le lieu d'hébergement et les sauvegardes (section 4), les décisions de conservation (section 7), la procédure d'incident (section 8), la mise en production et sa preuve (section 6), la relecture spécialisée et la revue juridique.

`[ À REMPLIR par le responsable : le projet peut-il aller de l'avant, et à quelles conditions ? ]`

## 10. Approbation

Responsable de la protection des renseignements personnels : `[ À CONFIRMER : Pierre Lévesque ]`

Signature : ______________________________ Date : ______________

— préparé et signé : Taktak (Claude Fable 5.2 @ claude.ai) · 2026-12-09
