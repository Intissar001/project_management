-- Base de données « Nissae Souss — Suivi des projets » (Cloudflare D1)
-- À exécuter une seule fois dans la console D1 (voir README.md).

CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  nom TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  hash TEXT NOT NULL,
  salt TEXT NOT NULL,
  iter INTEGER NOT NULL DEFAULT 100000,
  actif INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS projects (
  rappel_at TEXT, id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  titre TEXT NOT NULL,
  categorie TEXT,
  statut TEXT DEFAULT 'En préparation',
  description TEXT,
  objectifs TEXT,
  public_cible TEXT,
  beneficiaires_prevus INTEGER,
  beneficiaires_atteints INTEGER,
  lieu TEXT,
  date_debut TEXT,
  date_fin TEXT,
  budget_prevu REAL,
  source_financement TEXT,
  partenaires TEXT,
  responsable TEXT,
  contact TEXT,
  indicateurs TEXT,
  risques TEXT,
  progression INTEGER DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_projects_user ON projects(user_id);

CREATE TABLE IF NOT EXISTS activites (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  project_id INTEGER NOT NULL,
  titre TEXT NOT NULL,
  description TEXT,
  statut TEXT,
  date_debut TEXT,
  date_fin TEXT,
  lieu TEXT,
  participants INTEGER,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_activites_project ON activites(project_id);

CREATE TABLE IF NOT EXISTS finances (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  project_id INTEGER NOT NULL,
  type TEXT NOT NULL,
  libelle TEXT NOT NULL,
  categorie TEXT,
  montant REAL NOT NULL,
  date TEXT,
  justificatif TEXT,
  justificatif_url TEXT,
  r2_key TEXT,
  nom_fichier TEXT,
  taille INTEGER,
  mime TEXT,
  supprime_at TEXT,
  supprime_par TEXT,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_finances_project ON finances(project_id);

CREATE TABLE IF NOT EXISTS documents (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  project_id INTEGER NOT NULL,
  titre TEXT NOT NULL,
  type TEXT,
  url TEXT,
  r2_key TEXT,
  nom_fichier TEXT,
  taille INTEGER,
  mime TEXT,
  auteur TEXT,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_documents_project ON documents(project_id);

CREATE TABLE IF NOT EXISTS equipe (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  project_id INTEGER NOT NULL,
  nom TEXT NOT NULL,
  role TEXT,
  telephone TEXT,
  email TEXT,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_equipe_project ON equipe(project_id);

CREATE TABLE IF NOT EXISTS journal (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  project_id INTEGER NOT NULL,
  texte TEXT NOT NULL,
  progression INTEGER,
  auteur TEXT,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_journal_project ON journal(project_id);

CREATE TABLE IF NOT EXISTS commentaires (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  project_id INTEGER NOT NULL,
  texte TEXT NOT NULL,
  auteur TEXT,
  role TEXT,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_commentaires_project ON commentaires(project_id);

CREATE TABLE IF NOT EXISTS historique (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  project_id INTEGER,
  projet_titre TEXT,
  acteur TEXT,
  action TEXT,
  detail TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS tentatives (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ip TEXT NOT NULL,
  ts INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_tentatives_ip ON tentatives(ip, ts);

-- Réinitialisation du mot de passe par e-mail
CREATE TABLE IF NOT EXISTS reset_tokens (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  token_hash TEXT NOT NULL UNIQUE,
  expires_at INTEGER NOT NULL,
  used INTEGER DEFAULT 0,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_reset_user ON reset_tokens(user_id);

-- Demandes de suppression de projet (à approuver par le bureau)
CREATE TABLE IF NOT EXISTS demandes_suppression (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  project_id INTEGER NOT NULL,
  motif TEXT NOT NULL,
  statut TEXT NOT NULL,
  note_bureau TEXT,
  created_at TEXT NOT NULL,
  decided_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_demandes_project ON demandes_suppression(project_id);

-- Sessions (révocables : déconnexion, changement de mot de passe, désactivation)
CREATE TABLE IF NOT EXISTS sessions (
  id TEXT PRIMARY KEY,
  user_id INTEGER,
  role TEXT NOT NULL,
  nom TEXT,
  fp TEXT,
  expires_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id);

-- Journal des opérations financières (anciennes et nouvelles valeurs, jamais effacé)
CREATE TABLE IF NOT EXISTS finances_audit (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  finance_id INTEGER NOT NULL,
  project_id INTEGER NOT NULL,
  acteur TEXT,
  action TEXT NOT NULL,
  avant TEXT,
  apres TEXT,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_fin_audit_project ON finances_audit(project_id);

-- Remarques lues (par le bureau / par le responsable)
CREATE TABLE IF NOT EXISTS lectures (
  project_id INTEGER NOT NULL,
  role TEXT NOT NULL,
  last_id INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (project_id, role)
);

-- Stockage des fichiers dans D1 (gratuit, sans carte bancaire)
CREATE TABLE IF NOT EXISTS fichiers_meta (
  cle TEXT PRIMARY KEY,
  taille INTEGER NOT NULL,
  sha256 TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS fichiers_data (
  cle TEXT NOT NULL,
  n INTEGER NOT NULL,
  data TEXT NOT NULL,
  PRIMARY KEY (cle, n)
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_projects_titre ON projects(titre COLLATE NOCASE);
