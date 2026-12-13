# BEH4VIOR — intégration, livraison et décision de confidentialité

## 12 décembre 2026 à 22 h 10 HNE • Taktak (Codex) • BEH4VIOR

**Production non certifiée.** Aucun des deux points de mesure n’a reçu la page d’accueil du service. Aucune fusion ni livraison. Les corrections restent sur les branches.

### Mesures publiques, heure de Toronto

- Deux séries de 15 contrôles HTTPS anonymes sans cache sur https://beh4vior.takatak.ca, de 21 h 56 min 54 s à 21 h 58 min 36 s et de 22 h 02 min 49 s à 22 h 04 min 51 s. Chaque série a donné 15 réponses HTTP 503 de passerelle, y compris sur `/healthz`, `/auth/start` et `/api/state`. Les douze pages, scripts et polices ont renvoyé la même erreur de 91 octets, SHA-256 `2f85832e31ca57711e6107af6b142363351ae516adb71c69afc643fac26be7f6`.
- La passerelle indique une expiration du délai de connexion avant réception des en-têtes. À 22 h 09 min 49 s, `/healthz` renvoyait encore 503 en texte brut. Aucun champ `build` vérifiable. Les résultats antérieurs sur `6cf3919`, les polices et `/i18n.js` ne permettent plus d’identifier la version servie.
- [Sonde GitHub 48958649368, tentative 2](https://github.com/takatakca/BEH4VIOR/actions/runs/48958649368/job/150906408259) — trois délais de connexion sur `/` à 21 h 59 min 51 s, 22 h 00 min 16 s et 22 h 00 min 46 s. Aucune réponse HTTP. Le code curl 000 ne désigne pas un statut du serveur. La sonde s’est arrêtée avant la santé. La cause et la portée de l’indisponibilité restent inconnues.

### Intervention à préparer

1. L’opérateur autorisé doit d’abord rapprocher ces heures des événements Coolify de l’application existante, de l’état de l’instance et du routage du domaine au port 3000. Relever image, origine, santé interne, résultat public et état PostgreSQL. Distinguer l’incident de disponibilité de la livraison des PR. Aucune correction de configuration présumée.
2. Ordre testé pour une intégration autorisée — nº 32, puis nº 24 et nº 27 uniquement après décision privée de Matt, puis nº 35 après revue du brouillon. La nº 27 inclut la nº 24. Préserver la filiation, revérifier les modifications et la CI après chaque étape. Si une tête ou la stratégie d’intégration change, refaire l’assemblage. Aucune publication automatique des textes.
3. Le code actuel de `main` donne `923a7d0e08b0`. La simulation des quatre PR donne `de9b8a507c94`. Calculer la valeur du SHA effectivement autorisé avec `node lib/build-id.js`. Exiger la sauvegarde et la restauration isolée vérifiées puis une autorisation de livraison distincte. Appliquer la procédure ci-dessous et reprendre les 15 contrôles. Ajouter les deux pages de confidentialité uniquement si approuvées.
4. La décision unique de Matt couvre l’hébergement, les sauvegardes, la rétention, les accès et les formulations de l’accord. Après validation, consigner les résultats physiques sur deux appareils et profils adultes autorisés, Android hors ligne et les deux pliages papier Lettre. Ajouter une saisie de prénom pendant le retour au premier plan et vérifier la note sauvegardée après relecture. Aucune donnée réelle d’enfant.

### Preuves sur les branches

Les quatre PR sont ouvertes. Les huit tâches de CI des PR ont réussi, sans test ignoré, avec répétition PostgreSQL et trois PDF d’une page par PR. Les résultats ci-dessous sont propres à chaque tête. Le contrôle du site public est distinct.

- [Nº 32](https://github.com/takatakca/BEH4VIOR/pull/32) — [fe318ccb27b12260fdf23dc7cffec44de01df9ed](https://github.com/takatakca/BEH4VIOR/commit/fe318ccb27b12260fdf23dc7cffec44de01df9ed). [CI Node 43/43 et PostgreSQL 10/10](https://github.com/takatakca/BEH4VIOR/actions/runs/49057715164).
- [Nº 24](https://github.com/takatakca/BEH4VIOR/pull/24) — [f044352f531b5b70645d2a019e3385de23c0831a](https://github.com/takatakca/BEH4VIOR/commit/f044352f531b5b70645d2a019e3385de23c0831a). [CI Node 45/45 et PostgreSQL 12/12](https://github.com/takatakca/BEH4VIOR/actions/runs/48891393878).
- [Nº 27](https://github.com/takatakca/BEH4VIOR/pull/27) — [eeac42f0c3f633a1869faf779178f431ce82bd1c](https://github.com/takatakca/BEH4VIOR/commit/eeac42f0c3f633a1869faf779178f431ce82bd1c). [CI Node 55/55 et PostgreSQL 15/15](https://github.com/takatakca/BEH4VIOR/actions/runs/49059384283).
- [Nº 35](https://github.com/takatakca/BEH4VIOR/pull/35) en brouillon — [4219ac514bd4aa04fdf1cf6ba4d754163d3c5966](https://github.com/takatakca/BEH4VIOR/commit/4219ac514bd4aa04fdf1cf6ba4d754163d3c5966). [CI Node 48/48 et PostgreSQL 11/11](https://github.com/takatakca/BEH4VIOR/actions/runs/49059382301).

Huit nouveaux tests ont échoué avant les corrections. Les sept fichiers publiés sur les deux branches ont été relus par SHA.

- **Nº 35** — six échecs reproduits. Une date vide ou impossible rétablit le jour actif. L’API refuse le 29 février 2026 (400 au lieu de 200) et accepte le 29 février 2024. Un changement de date ne conserve plus l’état de sauvegarde précédent. En cas de suppression locale refusée, la fiche reste visible sans fausse confirmation. Le score affiché correspond à la valeur enregistrée. Le changement de langue respecte les saisies.
- **Nº 27** — deux échecs reproduits. Le prénom reste intact jusqu’à la fin de la sauvegarde. Une lecture commencée avant l’écriture ne peut plus rétablir une ancienne note. Un troisième test vérifie qu’un retrait d’accord reste pris en compte. Aucun changement de politique ou de libellé d’accord.

### Assemblage local sur `5acd4e6`

Simulation Git sans conflit en conservant les parents. Node 22.24.0 et PostgreSQL 16.16 isolé. Les chiffres indiquent le cumul après chaque ajout.

- Nº 32 — 43/43 Node, 10/10 PostgreSQL, `deff5303b367`.
- Puis nº 24 — 46/46 et 12/12, `32c7908f6830`.
- Puis nº 27 — 56/56 et 15/15, `f4ece0b28518`.
- Puis nº 35 — 62/62 et 16/16, `de9b8a507c94`, arbre `dd8270b3a70dcb050f45adfcaa10663245455e3d`. Syntaxe de 26 fichiers vérifiée. Fichier autonome de 58 380 octets, SHA-256 `22737c5e80825bbb266d8687f59150aa17c91f0382a2a112f98d4ccea0f0931b`.

Avec des données fictives, le serveur local renvoie la bonne empreinte, 14 fichiers ou alias identiques, 303 au lancement et 401 pour l’état anonyme. Export de 501/501 journées contre 500 dans la vue courante. Sur deux instances locales, écriture refusée (403), accord (200), écriture (200), suppression (200), écriture à nouveau refusée (403). Passage direct depuis `6cf3919` et passage par nº 32 + nº 24 avec retour arrière réussis. Les quatre journées de A sont relues après retour, l’effacement fictif laisse zéro ligne de A et B reste intact.

Firefox 153 à 390 × 844, 12/12 parcours FR/EN/ES pour trois et quatre objectifs sur HTTP local et fichier autonome. Document et corps à 390 px, sélecteur de 16 à 374 px. Après deux fermetures avant la première page, exécution réussie en limitant les processus de contenu et le préchargement. Même script `test/firefox-worksheet.py` et mêmes assertions. DOM simulé, 240/240 actions sur les sélecteurs et deux interfaces par langue pour les droits, l’accord, la synchronisation et le retrait.

## Procédure Coolify et certification LIVE

### Avant de déployer

1. Attendre une intervention autorisée sur l’application existante. Comparer le dépôt `takatakca/BEH4VIOR`, la branche `main`, l’environnement de production et le domaine https://beh4vior.takatak.ca. Vérifier le Dockerfile à la racine, Node 22, le port 3000 et la sonde `/healthz`. En cas de divergence, suspendre l’opération. Ne créer aucune ressource et ne modifier ni DNS, ni secrets, ni accès du pilote.
2. Relever en privé l’image qui tourne, son identifiant de retour arrière, le SHA source s’il est connu et l’état de PostgreSQL. Confirmer la dernière sauvegarde réussie et la preuve d’une restauration isolée. Ne jamais lancer les tests PostgreSQL ni `scripts/upgrade-rehearsal.cjs` sur une base existante du service. Ils recréent la table de test.
3. Vérifier la présence de la configuration de production décrite dans [DEPLOYMENT.md](https://github.com/takatakca/BEH4VIOR/blob/main/docs/DEPLOYMENT.md), sans afficher les valeurs privées. Vérifier le domaine public, les routes de lancement et d’échange V1, le retour `/auth/callback`, les comptes adultes admis et PostgreSQL. Aucun mode démo ou accès de développement.
4. Figer le SHA complet de la livraison autorisée. Sur une copie propre de ce SHA, contrôler la CI et exécuter `node lib/build-id.js`. Pour le code de `ac987d8`, attendre `923a7d0e08b0`. Les notes seules ne modifient pas cette valeur. La pile simulée contient des textes non approuvés. Ne jamais la choisir comme cible. Après toute évolution, recalculer l’empreinte et réexaminer la portée de la livraison.
5. **Lors de l’intervention uniquement**, comparer la source de Coolify au SHA retenu. Si elle concorde, lancer une seule fois **Redeploy** sur cette application. Consigner l’heure HNE, l’identifiant de déploiement, le SHA réellement construit, l’image et le résultat de santé. Attendre la fin du déploiement et une instance saine. Un SHA différent interrompt la certification.

### Après le déploiement

Effectuer 15 contrôles HTTPS anonymes sans cache, sans joindre de session existante. Garder uniquement les statuts, les empreintes et les heures. Pour les fichiers, comparer le SHA-256 du corps décompressé au fichier du commit déployé. Le contrôle automatisé du build peut n’émettre qu’un avertissement.

1. **Santé, 1 contrôle.** `/healthz` doit répondre 200 avec `ok=true`, `mode=app`, `signIn=takatak-v1`, `storage=postgres` et `build` égal au calcul du SHA livré. Un champ absent ou différent bloque la validation.
2. **Pages, 4 contrôles.** `/` et `/index.html` doivent correspondre à `app/index.html`. `/foldable` et `/foldable.html` doivent correspondre à `app/foldable.html`. Attendre 200 pour les quatre.
3. **Scripts, 6 contrôles.** Attendre 200 pour `/app.js`, `/i18n.js`, `/foldable.js`, `/foldable-core.js`, `/tracing-core.js` et `/storage.js`. Comparer aux fichiers de `app/`. Pour le dernier, utiliser `app/storage-server.js`.
4. **Polices, 2 contrôles.** `/fonts/fredoka.woff2` et `/fonts/nunito.woff2` doivent répondre 200 en `font/woff2` et correspondre à `app/fonts/`.
5. **Accès, 2 contrôles.** `/auth/start` doit répondre 303 vers le lancement V1 prévu, puis 307 vers la connexion pour ce parcours anonyme. Ne pas conserver les paramètres de redirection. `/api/state` doit répondre 401.
6. **Uniquement pour une future livraison approuvée des textes**, ajouter `/confidentialite` et `/privacy` en 200, comparer à `app/privacy.html`, vérifier liens, langues, date de la politique et version d’accord. L’actuel `main` ne contient ni ces pages ni le consentement de la nº 27.

### Parcours privés et contrôles physiques

- Après validation de la confidentialité et avec les seuls profils pilotes autorisés, utiliser deux adultes de test A et B, des profils séparés et deux appareils physiques. Conserver les sessions. Employer uniquement des données inventées sur des comptes dédiés initialement vides. Arrêter en cas de contenu existant.
- Vérifier le retour V1, le choix FR/EN/ES, sa mémorisation et l’indépendance des comptes. Sur la version avec accord, tester le refus initial, le blocage des écritures avant accord (403), l’acceptation explicite de la version courante, puis une sauvegarde (200). Relire sur le second appareil après rechargement et après retour au premier plan. B ne doit jamais voir les données de A.
- Vérifier la copie JSON de A (200, `no-store`, journées complètes, prénom fictif, version et date d’accord). Confirmer que les droits d’export et de suppression restent accessibles sans réaccepter. Réserver la suppression à un jeu fictif jetable dont l’effacement est autorisé. Vérifier l’état vide de A, le retrait de l’accord, les écritures à nouveau bloquées et B intact. Aucun contenu de fiche dans les notes.
- Sur Android physique, vérifier les deux modes de fiche, les trois langues, le sélecteur, la navigation, la sauvegarde locale et le retour au premier plan. Contrôler le motif de couverture FR/ES et le sélecteur de mode aux petites largeurs. Tester la fiche hors ligne sans réseau. Imprimer les modèles trois et quatre objectifs sur papier Lettre portrait, à taille réelle, une page chacun. Plier en quatre et vérifier les panneaux, les visages, les totaux, le tracé et les marges.
- Si une vérification échoue, conserver les preuves expurgées et suspendre l’ouverture. Pour une régression de service avérée, faire rétablir l’image précédente par l’opérateur autorisé et refaire les contrôles correspondant à cette image. Ne pas restaurer, vider ou recréer la base en guise de retour arrière. Si la version antérieure n’impose pas l’accord, conserver le pilote fermé aux données réelles.
- Déposer dans le journal et dans [le suivi de lancement](https://github.com/takatakca/BEH4VIOR/blob/main/docs/PRODUCTION_LAUNCH_2026-11-18.md) la date, le SHA, l’image, le résultat du déploiement, les empreintes attendue et reçue, les statuts, les résultats A/B, Android et papier et les écarts restants. Exclure valeurs privées, captures de comptes et données d’enfants.

## Une seule décision de confidentialité pour Matt

**Décision en attente. Recommandation — valider les faits et harmoniser les textes avant publication.** Examiner ensemble [la politique FR/EN de la nº 24](https://github.com/takatakca/BEH4VIOR/blob/f044352f531b5b70645d2a019e3385de23c0831a/app/privacy.html), [la version complétée de la nº 27](https://github.com/takatakca/BEH4VIOR/blob/431244710f0ec3f96b92fdd597b730bccf525d3b/app/privacy.html) et les trois formulations de l’attestation [FR](https://github.com/takatakca/BEH4VIOR/blob/431244710f0ec3f96b92fdd597b730bccf525d3b/app/i18n.js#L99), [EN](https://github.com/takatakca/BEH4VIOR/blob/431244710f0ec3f96b92fdd597b730bccf525d3b/app/i18n.js#L43) et [ES](https://github.com/takatakca/BEH4VIOR/blob/431244710f0ec3f96b92fdd597b730bccf525d3b/app/i18n.js#L122). La nº 27 ajoute la trace de l’accord et son rôle avant toute nouvelle sauvegarde. Les deux versions portent la date du 9 décembre 2026.

**Réponse unique à donner en privé** — choisir « approuver les textes identifiés », « corriger » ou « reporter ». Pour chaque point, confirmer, préciser ou indiquer « inconnu ». Un fait inconnu reste à valider. Aucune réponse nominative, adresse d’infrastructure privée ou donnée de compte dans le dépôt public.

1. **Responsable et recours** — confirmer Pierre Lévesque, support@takatak.ca et la réponse annoncée sous 30 jours, ou indiquer les corrections.
2. **Hébergement** — donner séparément pour l’application et PostgreSQL le fournisseur, le pays et la province ou région. Préciser, le cas échéant, les traitements hors Québec à examiner dans l’évaluation.
3. **Sauvegardes et conservation** — existence, lieu, fréquence, durée de rétention, délai maximal de purge après suppression et durée des journaux techniques. Valider le traitement des comptes inactifs, actuellement conservés jusqu’à suppression, ainsi que l’avis, le délai et la destruction en fin de pilote.
4. **Accès** — confirmer les rôles habilités et les motifs techniques réels. Vérifier l’absence de partage avec école, personnel enseignant et autres parents. Réserver la liste nominative à l’évaluation privée. Harmoniser l’affirmation d’accès exclusif du parent avec la possibilité d’intervention technique.
5. **Portée de l’accord** — confirmer ou corriger le libellé dans les trois langues, la case initialement vide suivie d’un bouton, l’attestation parent ou tuteur seule ou avec justificatif supplémentaire, la disponibilité FR/EN de la politique pour un parcours ES et le retrait par suppression. Distinguer données antérieures et nouvelles écritures. Les deux parcours d’export sont corrigés et testés en local. Confirmer leur fonctionnement en production avant toute promesse.

**Après la décision**, reporter les faits validés dans les documents pertinents. Pour tout changement de fond, aligner les dates FR/EN et `POLICY_VERSION`, puis retester l’accord antérieur, le refus, la réacceptation et le retrait. Conserver séparément la [finalisation de l’EFVP](https://github.com/takatakca/BEH4VIOR/blob/main/docs/privacy/EFVP_BROUILLON.md), la procédure d’incident, les signatures, les relectures juridique, pédagogique et linguistique, l’accord parental et l’accord de l’école avant toute saisie par son personnel. Le choix sur les textes ne déclenche aucune fusion ni publication. Aucune donnée réelle d’enfant pendant ces essais.

## Historique du 12 décembre 2026 à 21 h 47 HNE • Taktak (Codex) • BEH4VIOR

**Intégration validée sur les trois têtes. Production non certifiée.** La [PR nº 32](https://github.com/takatakca/BEH4VIOR/pull/32) est passée en revue, ouverte avec `draft=false` et `merged=false`. Les [nº 24](https://github.com/takatakca/BEH4VIOR/pull/24) et [nº 27](https://github.com/takatakca/BEH4VIOR/pull/27) sont ouvertes et attendent toujours la décision de Matt sur les textes. Aucun déploiement ni fusion effectués.

### Branches vérifiées sur GitHub

- **Nº 32** — [fe318ccb27b12260fdf23dc7cffec44de01df9ed](https://github.com/takatakca/BEH4VIOR/commit/fe318ccb27b12260fdf23dc7cffec44de01df9ed). [CI 49057715164](https://github.com/takatakca/BEH4VIOR/actions/runs/49057715164) réussie. [Node 43/43, clavier et largeur](https://github.com/takatakca/BEH4VIOR/actions/runs/49057715164/job/150901730136) et [PostgreSQL 10/10](https://github.com/takatakca/BEH4VIOR/actions/runs/49057715164/job/150901730409). La grille accepte la largeur disponible et les contrôles passent sur une colonne sur les écrans étroits.
- **Nº 24** — [f044352f531b5b70645d2a019e3385de23c0831a](https://github.com/takatakca/BEH4VIOR/commit/f044352f531b5b70645d2a019e3385de23c0831a). Tête conservée, incluse dans les deux dernières étapes cumulatives.
- **Nº 27** — [1e4ab5b94bbb81ccad39de2a8648672c6e6a2370](https://github.com/takatakca/BEH4VIOR/commit/1e4ab5b94bbb81ccad39de2a8648672c6e6a2370). [CI 49057816903](https://github.com/takatakca/BEH4VIOR/actions/runs/49057816903) réussie. [Node 52/52](https://github.com/takatakca/BEH4VIOR/actions/runs/49057816903/job/150902058620) et [PostgreSQL 15/15](https://github.com/takatakca/BEH4VIOR/actions/runs/49057816903/job/150902058793). L’empreinte propre à cette branche est `90dc515e393f`. Les corrections sont intégrées à la PR existante. Aucun changement des textes de politique ou d’attestation.
- Les deux CI ont réussi la répétition PostgreSQL et produit trois PDF d’une page chacun. Aucun test échoué ou ignoré. Neuf fichiers modifiés ou ajoutés, tous relus à l’identique par SHA.

### Assemblage local sur dbfca5a

Git 2.56.1 a conservé les deux parents à chaque étape sans conflit ni résolution manuelle. Le résultat complet est identique à l’arbre nº 32 + nº 27, car la nº 27 reprend la nº 24. Les trois étapes ont réussi les tests Node 22.24.0, les tests serveur sous PostgreSQL 16.16 jetable, les vérifications de syntaxe et la construction hors ligne.

- Nº 32 — 43/43 Node, 10/10 PostgreSQL, empreinte `deff5303b367`, arbre `8771aaf709badc47d17ab1efe07c5d67225ed316`.
- Nº 32 → nº 24 — 46/46 Node, 12/12 PostgreSQL, empreinte `32c7908f6830`, arbre `008e89ccb0ad242de8ce9f86463e8a2d1323a920`.
- Nº 32 → nº 24 → nº 27 — 53/53 Node, 15/15 PostgreSQL, empreinte `41e53efd4098`, arbre `5fd217c600bdb9bbd254d0409c17f4fae6bda184`. Export HTML de 57 842 octets, SHA-256 `b3edb87393ce74c1b5c33626590a9d811040f9694b752d073ff5877e9a918ce1`.

### Preuves fonctionnelles

1. Firefox 153, fenêtre 390 × 844. Sur la nº 32, puis sur la pile complète, 12/12 parcours par exécution. Les modes trois et quatre objectifs en FR, EN et ES passent sur HTTP local et fichier autonome. Document et corps à 390 px, sélecteur compris entre 16 et 374 px. Clic, Tab, Entrée, Espace, focus et feuille de style d’impression vérifiés. Reproduction depuis la racine avec Playwright Python et Firefox installés, après `npm run build:offline`, par `python3 test/firefox-worksheet.py`. En DOM simulé, 240/240 sélections et désélections réussies.
2. Export — la consultation PostgreSQL conserve les 500 dates les plus récentes. `/api/export` renvoie 200 et les 501 journées fictives, dont le 1er janvier 2024, même avant une réacceptation. L’autre compte reste isolé, y compris sur une date partagée. La réponse complète est encore assemblée en mémoire.
3. Consentement — deux interfaces simulées par langue, FR/EN/ES. Acceptation et retrait synchronisés au retour au premier plan, même pendant la saisie. Les sauvegardes différées sont annulées au retrait et une ancienne réponse ne peut plus rétablir un accord périmé. Dans Jours, export, annulation et suppression restent disponibles avant accord, avec la saisie bloquée. Deux instances locales sur PostgreSQL confirment le parcours 403 avant accord, 200 à l’accord, 200 à la sauvegarde, 200 à la suppression et 403 ensuite.
4. Passage direct de `6cf3919` à la pile et passage par nº 32 + nº 24, ajout de la nº 27 puis retour arrière réussis. Quatre journées de A relues après retour, zéro ligne de A après effacement fictif et B intact. Après un premier dépassement du délai de 65 s lors des essais parallèles, les trois suites PostgreSQL ont terminé en série. Les interactions DOM ont été exécutées par lots après interruption du premier processus.
5. Serveur local en mode production avec configuration fictive et base jetable. Santé 200 et `41e53efd4098`, 14 fichiers et alias identiques, départ V1 303 sans suivre la redirection et état anonyme 401. Aucun test du site public pendant cette passe.

### Ce qui reste

Le code de `main` conserve l’empreinte `923a7d0e08b0`. La dernière observation publique à 20 h 56 HNE ne contenait pas de champ build. Recalculer l’empreinte du SHA autorisé avant la prochaine livraison. Appliquer la procédure Coolify ci-dessous, puis vérifier le résultat LIVE. Restent la décision de confidentialité, les validations humaines, les comptes adultes autorisés sur deux appareils, Android et le pliage papier, y compris la vérification du motif de couverture FR/ES. Les textes n’ont pas été publiés.

## Historique du 12 décembre avant les corrections

Les constats suivants sont ceux de 21 h 25. Les résultats en tête du document les remplacent pour la décision de revue.

**12 décembre 2026 à 21 h 25 HNE • Taktak (Codex) • Production non certifiée.**

La suite Node et les essais PostgreSQL de la pile réussissent. La validation fonctionnelle reste ouverte. La [nº 32](https://github.com/takatakca/BEH4VIOR/pull/32) reste en brouillon à cause du contrôle de largeur à 390 px. La [nº 24](https://github.com/takatakca/BEH4VIOR/pull/24) et la [nº 27](https://github.com/takatakca/BEH4VIOR/pull/27) restent ouvertes pour décision sur les textes. Aucune fusion, publication de textes ni intervention Coolify pendant cette passe.

**Dernier relevé LIVE disponible, 20 h 56 HNE.** [Journal antérieur](https://github.com/takatakca/BEH4VIOR/blob/ac987d81d28768aaa049829762b6ee72c1e821ed/WORKLOG.md). Champ `build` absent, huit routes identiques à `6cf3919`, script de langue et deux polices en 404. Le SHA serveur reste inconnu. Aucun nouveau déploiement à certifier pendant cette passe. Les résultats ci-dessous sont locaux.

### Intégration cumulative en environnement isolé

Taktak (Codex) • 12 décembre 2026, HNE • [suivi de départ](https://github.com/takatakca/BEH4VIOR/commit/3d4aab48631705df8e3743ef94034f49c79a0262)

Base [ac987d8](https://github.com/takatakca/BEH4VIOR/commit/ac987d81d28768aaa049829762b6ee72c1e821ed). Dans une copie locale, Git 2.56.1 a assemblé chaque tête sur le résultat précédent avec `git merge-tree --write-tree` et deux parents conservés à chaque étape. Les trois opérations ont renvoyé 0. Aucune résolution manuelle. Les nº 24 et 27 ont deux ancêtres communs maximaux, `f52902a` et `bb3d761`. Reprendre l’historique complet pour éviter les conflits artificiels d’une comparaison à base unique. Les arbres ci-dessous sont locaux.

| Ordre cumulatif | Arbre Git | Node 22.24.0 | PostgreSQL 16.16 | Empreinte |
| --- | --- | --- | --- | --- |
| + [nº 32 · 1540b1e](https://github.com/takatakca/BEH4VIOR/commit/1540b1e929de82dd259bc89e19bf697f435bb080) | `701508b6080eaad05077418598e2d8e9a0a3e42c` | 43/43 | 10/10 | `53bfa0862b58` |
| + [nº 24 · f044352](https://github.com/takatakca/BEH4VIOR/commit/f044352f531b5b70645d2a019e3385de23c0831a) | `d802c350b7c131521f89cf22a7bea0b43da6a010` | 46/46 | 12/12 | `71a34f07e518` |
| + [nº 27 · 4312447](https://github.com/takatakca/BEH4VIOR/commit/431244710f0ec3f96b92fdd597b730bccf525d3b) | `b5f4b5f46d62f39b3a3fe3eb515b65b5dd8cd366` | 48/48 | 14/14 | `4f15067874d4` |

- Les trois étapes passent `node --test test/*.test.js`, la syntaxe de 24 fichiers, `node scripts/build-offline.cjs` et la suite serveur sur PostgreSQL jetable. Aucun test ignoré. `git diff --check` propre. Le raccourci nº 32 puis nº 27 produit exactement le même arbre final. Par rapport à la nº 27, seul `app/foldable.js` change parmi les fichiers de l’empreinte. La répétition depuis `3d4aab4` ne change que le journal.
- Deux répétitions sur PostgreSQL isolé avec [le script du dépôt](https://github.com/takatakca/BEH4VIOR/blob/ac987d81d28768aaa049829762b6ee72c1e821ed/scripts/upgrade-rehearsal.cjs) et données inventées. Passage direct de `6cf3919` à la pile complète, puis scénario indépendant `6cf3919` → nº 32+24 → nº 32+24+27 → retour nº 32+24. Quatre journées de A relues après retour, aucune ligne de A après effacement fictif, B intact. Deux instances de test du même compte ont confirmé 403 avant accord, 200 à l’accord, 200 en écriture, 200 au retrait et 403 à la nouvelle écriture.
- Serveur local en mode production avec configuration fictive et PostgreSQL jetable. Les 14 fichiers et alias, dont les deux routes de confidentialité, sont identiques aux sources. Santé 200 avec `4f15067874d4`, lancement 303 sans suivre V1, état anonyme 401. Aucun appel à la production pour ces essais.
- Fiche autonome de 57 505 octets, SHA-256 `c0d0e0de13f01d780c1efdff4a81a01e00527d34c1f3e4cdcd42b4548033fa2c`. Pas de lien réseau vers la politique dans l’export hors ligne. En DOM simulé, 240/240 sélections et désélections valident focus, état accessible, aperçu et sauvegarde locale sur 12 combinaisons des deux modes, trois langues et deux formats.
- Firefox 153 isolé, Web local à 390 × 844 px. Six parcours sur six réussissent le clic, Tab, Entrée, Espace, le focus visible, la désélection et le masquage du pied de page en mode impression (FR/EN/ES, trois et quatre objectifs). Deux parcours natifs hors ligne en anglais réussissent aussi. Les parcours natifs hors ligne FR/ES restent sans preuve complète après interruption de Firefox et expirations de délai. Les simulations DOM couvrent ces deux langues. Aucun essai Chrome, appareil ou papier dans cette passe.

### Écarts à lever avant la mise en service

1. **Consentement entre appareils.** Sur la nº 27 seule et sur la pile, avec l’onglet Jours actif, simuler un retrait ailleurs puis le retour au premier plan. Le stockage demande l’accord, mais l’éditeur reste affiché. Dans le sens inverse, la case demeure après une acceptation ailleurs. Le serveur bloque bien les écritures après retrait. À réception du nouvel état, resynchroniser `consentOpen` avec `db.needsConsent()`, interrompre les sauvegardes différées au retrait et réafficher immédiatement le bon écran, même si un champ avait le focus.
2. **Données antérieures.** Sur un compte contenant déjà des journées sans accord courant, le panneau de consentement masque l’export et la suppression dans Jours. L’API les permet. Prévoir un accès à ces deux actions sans imposer la réacceptation et sans ouvrir la saisie. Le changement d’interface reste à valider.
3. **Copie incomplète.** Dans une base jetable de 501 dates consécutives à partir du 1er janvier 2024, `/api/export` renvoie 200 avec 500 journées, première date le 2 janvier. Même constat sur `ac987d8` et la pile. L’autre compte n’en voit aucune. Conserver la limite de 500 pour la consultation et dissocier la lecture intégrale de l’export dans `lib/storage.js` et `server.js`. Ajouter des tests de frontière, dont 501 journées, ainsi qu’une vérification d’isolement.
4. **Essai de correction hors branches.** Une variante locale distincte de la pile a rendu 501/501 journées, conservé l’isolement, resynchronisé l’accord dans les deux sens en simulation, passé 48/48 tests et 14/14 sous PostgreSQL et réussi la répétition avec retour arrière. Elle ne résout pas l’accès aux boutons en l’absence d’accord. Aucun de ces changements expérimentaux n’a été publié.
5. **Largeur mobile, condition de passage de la nº 32.** Le [contrôle du dépôt](https://github.com/takatakca/BEH4VIOR/blob/1540b1e929de82dd259bc89e19bf697f435bb080/test/browser-keyboard-qa.cjs) exige une largeur de document et de corps au plus égale à celle de la fenêtre. Dans Firefox local, pour 390 px, le document mesure 418 px en anglais, 496 en espagnol et 509 en français dans les deux modes. L’élément qui dépasse est le sélecteur `#mode`. Les règles de style existantes, le bloc des contrôles et les neuf libellés de mode correspondent à la base. La mesure comparative directe sur la base a expiré. Aucune attribution du défaut au changement de focus. La [CI individuelle de la nº 32](https://github.com/takatakca/BEH4VIOR/actions/runs/49016373731) utilisait un autre navigateur.
6. **Reprise.** Toute correction d’apparence exige l’accord spécifique prévu. Vérifier ensuite à 390 px que `document.documentElement.scrollWidth` et `document.body.scrollWidth` sont tous deux inférieurs ou égaux à `innerWidth` pour les six parcours, sans cacher un contrôle. Reprendre les parcours hors ligne FR/ES et les essais de la pile après correction des écarts. Passer la nº 32 en revue uniquement après résultat complet favorable. La certification LIVE reste séparée.
