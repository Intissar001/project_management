# Nissae Souss — Suivi des projets

Application web (français + arabe) pour suivre les projets de l'association. Hébergée sur **Cloudflare Workers** (gratuit) avec une base **D1**. Les fichiers (justificatifs, documents) sont stockés dans D1 : gratuit, sans carte bancaire.

- **Responsables de projet** : créent leur compte avec le code d'accès, gèrent leurs projets (fiche, activités, finances, documents, équipe, suivi) et ne voient que les leurs.
- **Bureau** : mot de passe commun + nom de la personne à chaque connexion (pour savoir qui a décidé quoi). Voit tout, approuve les suppressions, écrit des remarques, gère les comptes.

## Fichiers

| Fichier | Rôle |
|---|---|
| `src/worker.js` | Point d'entrée : `/api/*` → API, le reste → pages statiques |
| `functions/api/[[path]].js` | Toute l'API (sessions, projets, finances, e-mails…) |
| `public/` | Interface (`app.js`, `i18n.js`, `style.css`, `index.html`, logos, `_headers`) |
| `schema.sql` | Base de données complète (**nouvelle installation** uniquement) |
| `schema-console.sql` | Même schéma, sans commentaires, pour la console D1 (qui écrase les retours à la ligne) |
| `migration-4.sql` | Ajoute les 2 tables de fichiers à une base créée avant cette version |
| `tests/smoke.mjs` | Test automatique (`npm run dev`, puis `npm test`) |

## Installation (nouvelle base)

1. **D1** : créez la base, puis collez `schema.sql` dans sa console et exécutez-le.
2. **Fichiers** : rien à créer. Les fichiers sont enregistrés dans D1 (tables `fichiers_meta` et `fichiers_data`, déjà dans `schema.sql`).
3. `wrangler.jsonc` doit contenir (votre vrai `database_id` à la place de l'exemple) :
   ```jsonc
   {
     "name": "project-management",
     "main": "src/worker.js",
     "compatibility_date": "2025-01-01",
     "keep_vars": true,
     "assets": { "directory": "./public", "binding": "ASSETS", "run_worker_first": ["/api/*"] },
     "d1_databases": [{ "binding": "DB", "database_name": "nissae-suivi-v2", "database_id": "VOTRE_ID" }]
   }
   ```
4. **Secrets** (Worker → Settings → Variables and Secrets, type **Secret**, jamais « Text ») :

   | Nom | Contenu |
   |---|---|
   | `ACCESS_CODE` | code remis aux responsables pour créer leur compte |
   | `ADMIN_PASSWORD` | mot de passe commun du bureau |
   | `SESSION_SECRET` | longue phrase aléatoire (40 caractères ou plus) |
   | `BREVO_API_KEY` + `MAIL_FROM` | e-mail « mot de passe oublié » (voir plus bas) |
   | `MAIL_FROM_NAME` | facultatif, nom affiché de l'expéditeur |
   | `PBKDF2_ITER` | facultatif, voir « Limite de calcul » |

## Mise à jour d'une base existante

Dans la console D1, collez `migration-4.sql` (2 instructions, sans danger si répété).

## E-mail « mot de passe oublié »

Réservé aux responsables. Créez un compte gratuit [Brevo](https://www.brevo.com) (300 e-mails/jour), créez un expéditeur et une clé API, puis ajoutez les secrets `BREVO_API_KEY` et `MAIL_FROM` (l'adresse validée chez Brevo). Variante : `RESEND_API_KEY` + `MAIL_FROM`.
Testez avec votre propre adresse : certains fournisseurs refusent les expéditeurs gratuits (gmail…). Sans configuration, la page de connexion renvoie vers le bureau, qui peut changer un mot de passe depuis « Responsables ».

## Sécurité et traçabilité

- **Sessions révocables** : la déconnexion, le changement de mot de passe, la désactivation du compte et le changement de `ADMIN_PASSWORD` coupent immédiatement les sessions concernées.
- **Tentatives de connexion** : comptées avant la vérification ; 8 par compte et par adresse, 10 pour le bureau, par 15 minutes.
- **Finances** : chaque opération exige sa pièce justificative ; modification et suppression sont journalisées avec anciennes et nouvelles valeurs ; une opération supprimée n'est jamais effacée (ni sa pièce) et les anciennes pièces remplacées sont conservées.
- **Comptes** : on désactive, on ne supprime pas (les projets restent).
- **Projets** : la suppression d'un projet par un responsable doit être approuvée par le bureau.
- **Mots de passe** : PBKDF2-SHA256, 100 000 itérations.

## Fichiers : stockage et limites

- Chaque fichier est enregistré dans D1 avec son empreinte SHA-256 ; il ne dépend d'aucun lien externe et personne ne peut le modifier après coup. Les pièces financières remplacées ou supprimées sont conservées.
- **3 Mo maximum par fichier.** Les grosses photos sont réduites automatiquement avant l'envoi (jusqu'à 1800 px). Les PDF scannés lourds doivent être compressés.
- **Place** : la base gratuite offre 5 Go, partagés entre les données et les fichiers (~3,7 Go de fichiers utiles). Surveillez la taille dans Cloudflare → D1 → votre base → Overview.
- Si la base approche de sa limite, on peut ajouter R2 (liaison `FILES` dans `wrangler.jsonc`) ou Supabase (`SUPABASE_URL`, `SUPABASE_KEY`, `SUPABASE_BUCKET`) : le code les utilise automatiquement à la place de D1. Les fichiers déjà enregistrés dans D1 restent lisibles seulement tant que D1 est utilisé : ne changez pas sans me demander comment migrer.
- Sans aucun fichier, vous pouvez aussi utiliser des liens `https://`.

## Limite de calcul (offre gratuite)

Le plan gratuit limite le temps de calcul par requête. Après le déploiement, ouvrez Workers → votre Worker → Metrics et cherchez des erreurs « Exceeded CPU Time Limits » lors des connexions/inscriptions. S'il y en a : passer au plan payant (5 $/mois) est la meilleure solution ; à défaut, définissez le secret `PBKDF2_ITER` (par ex. `50000`, minimum 10 000). Il s'applique aux nouveaux mots de passe ; les anciens gardent leur valeur.

## Données personnelles

Les listes de bénéficiaires, surtout si elles concernent des enfants, sont des données personnelles : au Maroc, la loi 09-08 et la CNDP imposent déclaration/autorisation et mesures de protection. Déposez ces fichiers dans l'application (accès réservé au responsable et au bureau) plutôt que par liens Drive publics, et vérifiez vos obligations auprès de la CNDP.

## Développement local

```
npm install
cp .dev.vars.example .dev.vars
npm run db:local
npm run dev        # http://localhost:8787
npm test           # dans un autre terminal
```
