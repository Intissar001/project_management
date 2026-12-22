# Nissae Souss — Suivi des projets

Application web **en français** pour suivre tous les projets de l'association, hébergée **gratuitement sur Cloudflare** (Pages + D1).

## Comment ça marche

| Qui | Comment il entre | Ce qu'il voit |
|---|---|---|
| **Responsable de projet** | Lien du site + **code d'accès** de l'association → il crée son compte (nom, e-mail, mot de passe) | **Uniquement ses propres projets** |
| **Bureau (vous)** | Onglet « Bureau » + **mot de passe du bureau** | **Tous les projets** de tous les responsables, en lecture, avec possibilité de laisser des remarques |

Chaque projet contient : **fiche technique** (description, objectifs, public cible, bénéficiaires, lieu, dates, budget, financeurs, partenaires, indicateurs, risques), **activités**, **finances** (recettes/dépenses, solde, alerte de dépassement), **documents** (liens ou fichiers), **équipe**, **journal de suivi** (mises à jour + avancement en %), et **remarques du bureau**.

Pour vous : tableau de bord (nombre de projets, budget, projets « à relancer » sans mise à jour depuis 30 jours), filtres, liste des responsables (réinitialisation de mot de passe), et **activité récente** (qui a modifié quoi).

L'isolation est faite **côté serveur** : un responsable ne peut techniquement pas lire ni modifier le projet d'un autre.

---

## Déploiement « Workers » (méthode actuelle de Cloudflare — à privilégier)

Le dépôt contient `wrangler.jsonc` et `src/worker.js`. Dans `wrangler.jsonc`, remplacez `COLLEZ-ICI-LID-DE-VOTRE-BASE-D1` par l'identifiant (Database ID) de votre base D1, et gardez `"name"` identique au nom de votre projet Cloudflare. Commande de déploiement : `npx wrangler deploy`. Les trois secrets (`ACCESS_CODE`, `ADMIN_PASSWORD`, `SESSION_SECRET`) se règlent dans *Settings → Variables and Secrets* du projet. La liaison D1 est déjà définie dans le fichier.

## Déploiement « Pages » (ancienne méthode, ≈ 20 minutes, gratuit)

### Ce qu'il vous faut
- Un compte gratuit sur https://dash.cloudflare.com
- Un compte gratuit GitHub (ou, sinon, Node.js sur votre ordinateur — voir « Option B »)

### Option A — Via GitHub (la plus simple, tout se fait dans le navigateur)

**1. Mettre le code sur GitHub**
Créez un dépôt **privé** sur github.com, puis envoyez-y tout le contenu de ce dossier (bouton « Add file → Upload files »).

**2. Créer la base de données**
Cloudflare → *Storage & Databases* → *D1 SQL Database* → **Create** → nom : `nissae-suivi`.
Ouvrez-la → onglet **Console** → copiez-collez **tout le contenu du fichier `schema.sql`** → **Execute**.

**3. Créer le site**
Cloudflare → *Workers & Pages* → **Create** → onglet **Pages** → **Connect to Git** → choisissez votre dépôt.
- Framework preset : *None*
- Build command : *(laisser vide)*
- Build output directory : `public`
→ **Save and Deploy**.

**4. Relier la base et définir les mots de passe**
Projet Pages → **Settings** :
- **Bindings → Add → D1 database** : nom de variable `DB`, base `nissae-suivi`.
- **Variables and Secrets → Add** (type *Secret*) :
  - `ACCESS_CODE` : le code que vous donnerez aux responsables de projet
  - `ADMIN_PASSWORD` : **votre** mot de passe du bureau
  - `SESSION_SECRET` : une longue suite de caractères aléatoires (40+), par exemple générée par un gestionnaire de mots de passe
- (Appliquez pour *Production*.) Puis **Deployments → Retry deployment** pour que les réglages soient pris en compte.

**5. C'est en ligne** à l'adresse `https://nom-du-projet.pages.dev`. Envoyez ce lien + le code d'accès aux responsables de projet.

### Option B — En ligne de commande
```bash
npm i -g wrangler && wrangler login
wrangler d1 create nissae-suivi
wrangler d1 execute nissae-suivi --remote --file=schema.sql
wrangler pages project create nissae-suivi --production-branch=main
wrangler pages secret put ACCESS_CODE --project-name=nissae-suivi
wrangler pages secret put ADMIN_PASSWORD --project-name=nissae-suivi
wrangler pages secret put SESSION_SECRET --project-name=nissae-suivi
wrangler pages deploy public --project-name=nissae-suivi
```
Puis, dans le tableau de bord Cloudflare, ajoutez la liaison D1 `DB` (étape 4 de l'option A, § « Bindings ») et redéployez.

> ⚠ Le glisser-déposer du dossier dans le tableau de bord ne fonctionne **pas** ici : il n'envoie pas le dossier `functions` (le serveur). Utilisez l'option A ou B.

### Facultatif : dépôt de fichiers (R2)
Sans cette étape, les responsables ajoutent des **liens** (Google Drive, OneDrive…) vers leurs documents, ce qui fonctionne très bien. Pour permettre aussi le **dépôt direct de fichiers** (PDF, photos, Word, Excel… 15 Mo max) :
1. Cloudflare → *R2 Object Storage* → créer un bucket `nissae-fichiers` (R2 demande l'ajout d'un moyen de paiement mais reste gratuit dans les limites : 10 Go).
2. Projet Pages → Settings → Bindings → **R2 bucket** : variable `FILES` → `nissae-fichiers`. Redéployez.

---

## Utilisation courante
- **Changer le code d'accès** (ex. : si un ancien membre part) : modifiez `ACCESS_CODE` dans Cloudflare. Les comptes existants continuent de fonctionner ; seuls les nouveaux inscrits ont besoin du nouveau code.
- **Un responsable a oublié son mot de passe** : onglet *Responsables* → *Mot de passe* → donnez-lui le nouveau.
- **Un responsable quitte l'association** : onglet *Responsables* → *Supprimer* (supprime aussi ses projets — exportez/imprimez d'abord si besoin).
- **Imprimer une fiche** : ouvrez le projet → *Imprimer* (ou « Enregistrer en PDF »).

## Limites gratuites (largement suffisantes pour une association)
D1 gratuit : 5 millions de lectures et 100 000 écritures par jour, 5 Go de stockage. Pages : 500 déploiements par mois.

## Sécurité
Mots de passe chiffrés (PBKDF2), sessions signées en cookie sécurisé, blocage après 10 tentatives échouées en 15 min, protection contre les requêtes intempestives venant d'autres sites, tous les textes saisis sont échappés. Conseil : choisissez un `ADMIN_PASSWORD` long et unique, et ne mettez **jamais** les secrets dans GitHub.

## Contenu du dossier
```
public/            site (index.html, app.js, style.css, _headers)
functions/api/     serveur (API, comptes, isolation des projets)
schema.sql         structure de la base de données
src/worker.js      point d'entrée Workers
wrangler.jsonc     configuration Workers
```
