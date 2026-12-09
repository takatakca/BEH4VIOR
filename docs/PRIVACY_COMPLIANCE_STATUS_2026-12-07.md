# BEH4VIOR — Loi 25 et directives transversales — état vérifié

Date de vérification : 2026-12-06 / 2026-12-07 UTC
Dépôt : https://github.com/takatakca/BEH4VIOR
Production : https://beh4vior.takatak.ca
Branche examinée : main, commit 5324a5acad4dd51c605a50bbfebc84f99922550a
Build attendu de main : a7f334993c65

## Résultat exécuté en direct
Le workflow externe GitHub Actions « BEH4VIOR public production probe », exécution 47721832044, s'est terminé SUCCESS le 2026-12-07 à 00:21 UTC. Son journal confirme :
- GET / : HTTP 200
- GET /healthz : HTTP 200, JSON ok=true, mode=app, signIn=takatak-v1, storage=postgres
- GET /auth/start : HTTP 303 ; redirection TAKATAK-V1 et état de 43 caractères valides
- Route de lancement V1 sans session : HTTP 307 vers TAKATAK /login
- GET /api/state sans session : HTTP 401
- Build main calculé : a7f334993c65
- Build LIVE : absent (« none (image older than the fingerprint) »). La production ne sert donc pas le commit courant. L'étape de comparaison est explicitement warning-only; le succès du workflow ne signifie pas que le build est à jour.

## Audit du code actuellement sur main — non équivalent à une preuve LIVE
Lecture des fichiers app/index.html, server.js, app/app.js, app/i18n.js et du runbook :
- Aucun lien, route ou interface de politique de confidentialité bilingue n'est actuellement déclaré dans la page principale.
- Aucun mécanisme de consentement cookies/traceurs ni de blocage préalable des ressources non essentielles n'est présent dans la page principale.
- Aucune interface de demande d'accès/rectification/retrait de consentement distincte n'est visible. L'API possède GET /api/export et DELETE /api/everything, mais la suppression/export en production n'ont pas été exercés avec un compte réel; l'API ne démontre pas à elle seule un processus complet de droits.
- Le code existant utilise une connexion TAKATAK-V1 et un stockage PostgreSQL; aucune collecte de paiement ou réservation n'est prévue dans l'architecture actuelle.
- La page principale n'a pas de bulle Need help / aide ni de pop-up d'inscription. Le produit est un suivi privé de comportements d'enfants et la connexion est déjà déléguée à TAKATAK-V1. Une incitation marketing à l'inscription / remise visant un enfant ne doit pas être ajoutée sans décision explicite, conception parentale et examen vie privée. Aucun montant de rabais n'est consigné dans les sources examinées : ne pas en inventer.
- L'interface existante offre actuellement français/anglais sur main; espagnol et sélecteur trilingue ne sont pas implémentés. La page déclare lang="en" et charge Google Fonts depuis un tiers au chargement, avant tout consentement. Ce chargement doit être localisé ou bloqué tant que le régime de consentement n'est pas déterminé.
- Aucune réservation, commande ou paiement n'est présent dans ce produit; les exigences de formulaires correspondantes sont sans objet pour le périmètre courant.

## Loi 25 — statut
NON CONFORME / NON CERTIFIABLE en l'état. La production n'est pas alignée sur main et aucune preuve de consentement ou de droits des personnes n'est établie. Le nom « Pierre Lévesque » est une instruction du propriétaire pour la politique, mais la nomination officielle, les coordonnées de contact et l'exactitude juridique de cette nomination doivent être confirmées par le responsable de l'entreprise avant publication. Il faut notamment compléter :
1. Politique FR/EN accessible globalement, finalités, catégories, durées, destinataires, transferts, mesures de sécurité, droits et contact du responsable nommé.
2. Consentement explicite, granulaire et révocable pour cookies/traceurs non essentiels; aucun script, pixel, police distante ou SDK non essentiel avant le choix.
3. Inventaire des données réellement collectées, minimisation, finalités et calendrier de conservation.
4. Canaux authentifiés et opérationnels pour accès, rectification, suppression et retrait; preuve d'exécution et gestion des sauvegardes/rétention.
5. Évaluation des facteurs relatifs à la vie privée et approbations écrites parentales/scolaires avant toute donnée d'enfant réelle; revue juridique spécialisée. Le dépôt suit déjà une politique de blocage des données réelles jusqu'à fermeture de cette gate.

## Directives générales des sites — applicabilité
- Langues : sélecteur FR/EN/ES permanent et mémorisation absents; seul FR/EN est présent dans la branche actuelle.
- Pop-up inscription/rabais : absent. À ne pas activer pour ce produit jeunesse tant que l'inscription parentale et le rabais n'ont pas été explicitement définis et approuvés. Aucun montant n'est présent dans les notes lues.
- Bulle d'aide : absente de la page principale; aucun test mobile LIVE possible tant que le build n'est pas redeployé et vérifiable.
- Formulaires réservation/paiement : aucun dans le produit actuel.

## Bloqueurs / actions requises
1. Responsable Coolify autorisé : redéployer l'application BEH4VIOR EXISTANTE sur main; ne pas créer une deuxième application ni changer DNS/secrets sans diagnostic.
2. Implémenter en branche et faire réviser les éléments manquants de politique, consentement, droits et i18n; CI puis fusion contrôlée.
3. Matt / organisation : confirmer la nomination et les coordonnées de Pierre Lévesque, les finalités/rétentions, l'évaluation vie privée, les consentements parentaux et l'accord scolaire requis.
4. Après déploiement, répéter une sonde externe incluant fingerprint, auditer toutes les pages et ressources réseau, puis faire les tests authentifiés des droits et l'inspection mobile.
5. Ne pas saisir de renseignements réels d'enfants avant validation formelle.

Aucun changement de code applicatif, déploiement, DNS, secret ou accès Coolify n'a été effectué pendant cet audit. Aucune donnée réelle d'enfant n'a été utilisée. Cette note décrit des faits techniques observés; elle ne constitue pas un avis juridique.

## Suivi du 2026-12-09 — Taktak (Claude Fable 5.2 @ claude.ai)

Le texte ci-dessus reste tel qu'écrit le 7 décembre. Changements depuis, dans le code de main (pas encore en production : `/healthz` en direct n'a toujours pas de champ `build` le 2026-12-09 à 02 h 20 HNE) :

- **Police distante avant consentement : corrigé (PR #23, fusionnée).** Fredoka et Nunito sont servies par le site. Aucune page ne charge de ressource d'un autre site ; la CSP n'autorise aucun hôte externe ; un test l'impose.
- **Langues : espagnol et sélecteur FR/EN/ES mémorisé ajoutés (PR #25, fusionnée).** `lang` suit la langue affichée.
- **Politique FR/EN accessible sur toutes les pages : écrite, PAS publiée (PR #24, ouverte, verte).** Elle attend le oui de Matt, comme demandé plus haut. Elle nomme le responsable et le contact déjà publiés sur takatak.ca/privacy-manager.
- **Consentement témoins :** après #23, il ne reste que deux témoins strictement nécessaires et aucun traceur. Aucune bannière n'est donc affichée ; la politique l'explique. À revoir si un outil de mesure ou une ressource tierce est ajouté un jour.
- **Canal pour les droits :** la politique décrit l'export, la correction, la suppression et l'adresse du responsable. La preuve d'exécution en production avec un vrai compte reste à faire par Matt après le redéploiement.

Toujours ouverts, et aucun n'est du code : lieu d'hébergement, sauvegardes et durée de conservation, nomination confirmée du responsable, évaluation des facteurs relatifs à la vie privée, consentements parentaux et accord scolaire, revue juridique. Empreinte attendue en ligne après redéploiement de main : `923a7d0e08b0`.

## Vérification de suivi — 2026-12-09 10:52 HNE — GPT-6

Dernier commit main : `5def3cbeca24de3cba51f6213b6e85a51efa970e`. La sonde externe GitHub Actions `48317408381` confirme root 200, /healthz 200, /auth/start 303, V1 sans session 307, /api/state sans session 401. Build LIVE absent, build main attendu `923a7d0e08b0`; la production est encore en retard. Le workflow passe car la comparaison est un avertissement seulement.

Depuis l'audit initial :
- PR #23 fusionnée : polices locales, aucune ressource externe, CSP sans hôte tiers.
- PR #25 fusionnée : sélecteur FR/EN/ES mémorisé sur suivi et fiche imprimable; relecture espagnole encore nécessaire.
- PR #24 ouverte, CI verte : politique bilingue, routes /confidentialite et /privacy, pied de page sur les pages. Attente du oui de Matt et des réponses sur l'hébergement, sauvegardes et nomination du responsable.
- PR #27 ouverte, CI verte : consentement parental bloquant avant toute écriture, version/date d'accord, export et retrait via suppression. Contient #24. Attente du oui de Matt.
- PR #28 fusionnée : dossier de confidentialité préparatoire et brouillon EFVP.

La politique de cookies ne requiert pas de bannière tant que le site n'utilise que des témoins strictement nécessaires et ne charge aucun traceur non essentiel; réévaluer avant d'ajouter une mesure d'audience ou un tiers. Le consentement parental pour le traitement des données d'enfant est distinct et implémenté uniquement dans la PR #27 non fusionnée.

Loi 25 demeure **NON CERTIFIABLE** avant publication de la politique, validation des renseignements d'hébergement et des sauvegardes, confirmation de Pierre Lévesque, signature EFVP, approbations parentales/scolaires et revue spécialisée/juridique. Aucun renseignement réel d'enfant avant fermeture formelle de cette gate.
