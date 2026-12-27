// Nissae Souss — Suivi des projets
// API unique (Cloudflare Pages Functions) : /api/*
// Liaisons requises : DB (D1). Optionnelle : FILES (R2) pour le dépôt de fichiers.
// Variables requises : ACCESS_CODE, ADMIN_PASSWORD, SESSION_SECRET.

const enc = new TextEncoder();
const dec = new TextDecoder();

/* ---------- Valeurs autorisées ---------- */
const CATEGORIES = [
  'Éducation et soutien scolaire',
  'Protection de l’enfance',
  'Santé et sensibilisation',
  'Autonomisation économique des femmes',
  'Formation et alphabétisation',
  'Aide sociale et humanitaire',
  'Culture, sport et loisirs',
  'Environnement et développement local',
  'Campagne / événement',
  'Autre',
];
const STATUTS_PROJET = ['En préparation', 'En cours', 'En pause', 'Terminé', 'Annulé'];
const STATUTS_ACTIVITE = ['Prévue', 'En cours', 'Réalisée', 'Reportée', 'Annulée'];
const TYPES_DOC = [
  'Fiche technique',
  'Convention / partenariat',
  'Budget',
  'Rapport d’activité',
  'Rapport financier',
  'Liste de bénéficiaires',
  'Photos / médias',
  'Facture / justificatif',
  'Autre',
];

/* ---------- Schémas de validation ---------- */
// t : s=texte, i=entier, n=nombre, d=date, e=énumération, u=lien http(s)
const PROJECT_SPEC = {
  titre: { t: 's', max: 200, req: 1, label: 'Titre du projet' },
  categorie: { t: 'e', en: CATEGORIES, def: 'Autre', label: 'Catégorie' },
  statut: { t: 'e', en: STATUTS_PROJET, def: 'En préparation', label: 'Statut' },
  description: { t: 's', max: 4000, label: 'Description' },
  objectifs: { t: 's', max: 4000, label: 'Objectifs' },
  public_cible: { t: 's', max: 500, label: 'Public cible' },
  beneficiaires_prevus: { t: 'i', max: 10000000, label: 'Bénéficiaires prévus' },
  beneficiaires_atteints: { t: 'i', max: 10000000, label: 'Bénéficiaires atteints' },
  lieu: { t: 's', max: 300, label: 'Lieu' },
  date_debut: { t: 'd', label: 'Date de début' },
  date_fin: { t: 'd', label: 'Date de fin' },
  budget_prevu: { t: 'n', min: 0, label: 'Budget prévu' },
  source_financement: { t: 's', max: 500, label: 'Sources de financement' },
  partenaires: { t: 's', max: 1000, label: 'Partenaires' },
  responsable: { t: 's', max: 200, label: 'Responsable du projet' },
  contact: { t: 's', max: 200, label: 'Contact' },
  indicateurs: { t: 's', max: 3000, label: 'Indicateurs de réussite' },
  risques: { t: 's', max: 3000, label: 'Risques et difficultés' },
  progression: { t: 'i', max: 100, def: 0, label: 'Progression' },
};

const SECTIONS = {
  activites: {
    table: 'activites',
    nom: 'Activité',
    spec: {
      titre: { t: 's', max: 200, req: 1, label: 'Titre' },
      description: { t: 's', max: 2000, label: 'Description' },
      statut: { t: 'e', en: STATUTS_ACTIVITE, def: 'Prévue', label: 'Statut' },
      date_debut: { t: 'd', label: 'Date de début' },
      date_fin: { t: 'd', label: 'Date de fin' },
      lieu: { t: 's', max: 200, label: 'Lieu' },
      participants: { t: 'i', max: 1000000, label: 'Participants' },
    },
  },
  finances: {
    table: 'finances',
    nom: 'Écriture financière',
    spec: {
      type: { t: 'e', en: ['recette', 'depense'], req: 1, label: 'Type' },
      libelle: { t: 's', max: 200, req: 1, label: 'Libellé' },
      categorie: { t: 's', max: 100, label: 'Catégorie' },
      montant: { t: 'n', min: 0.01, req: 1, label: 'Montant' },
      date: { t: 'd', label: 'Date' },
      justificatif: { t: 's', max: 500, label: 'Justificatif' },
      justificatif_url: { t: 'u', label: 'Lien du justificatif' },
    },
  },
  documents: {
    table: 'documents',
    nom: 'Document',
    spec: {
      titre: { t: 's', max: 200, req: 1, label: 'Titre' },
      type: { t: 'e', en: TYPES_DOC, def: 'Autre', label: 'Type de document' },
      url: { t: 'u', label: 'Lien' },
    },
  },
  equipe: {
    table: 'equipe',
    nom: 'Membre de l’équipe',
    spec: {
      nom: { t: 's', max: 200, req: 1, label: 'Nom' },
      role: { t: 's', max: 200, label: 'Rôle' },
      telephone: { t: 's', max: 40, label: 'Téléphone' },
      email: { t: 's', max: 200, label: 'E-mail' },
    },
  },
  journal: {
    table: 'journal',
    nom: 'Mise à jour',
    spec: {
      texte: { t: 's', max: 3000, req: 1, label: 'Message' },
      progression: { t: 'i', max: 100, label: 'Progression' },
    },
  },
  commentaires: {
    table: 'commentaires',
    nom: 'Commentaire',
    spec: {
      texte: { t: 's', max: 2000, req: 1, label: 'Commentaire' },
    },
  },
};

/* ---------- Fichiers ---------- */
const MAX_FILE = 15 * 1024 * 1024; // 15 Mo
const MIME = {
  pdf: 'application/pdf',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  gif: 'image/gif',
  doc: 'application/msword',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  xls: 'application/vnd.ms-excel',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  ppt: 'application/vnd.ms-powerpoint',
  pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  odt: 'application/vnd.oasis.opendocument.text',
  ods: 'application/vnd.oasis.opendocument.spreadsheet',
  txt: 'text/plain; charset=utf-8',
  csv: 'text/csv; charset=utf-8',
  zip: 'application/zip',
};
const INLINE_EXT = new Set(['pdf', 'jpg', 'jpeg', 'png', 'webp', 'gif']);

/* ---------- Utilitaires ---------- */
const BASE_HEADERS = {
  'Cache-Control': 'no-store',
  'X-Content-Type-Options': 'nosniff',
};

function json(data, status = 200, extra = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', ...BASE_HEADERS, ...extra },
  });
}
const fail = (status, message, extra) => json({ error: message }, status, extra);
const now = () => new Date().toISOString();

async function readJson(request) {
  try {
    const t = await request.text();
    if (t.length > 200000) return null;
    const v = JSON.parse(t || '{}');
    return v && typeof v === 'object' ? v : null;
  } catch {
    return null;
  }
}

function b64u(buf) {
  const bytes = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  let s = '';
  for (let i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function b64uToBytes(str) {
  str = str.replace(/-/g, '+').replace(/_/g, '/');
  while (str.length % 4) str += '=';
  const bin = atob(str);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

function safeEqualBytes(a, b) {
  if (a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a[i] ^ b[i];
  return r === 0;
}
// Comparaison de chaînes à temps constant (via SHA-256)
async function safeEqualStr(a, b) {
  const [ha, hb] = await Promise.all([
    crypto.subtle.digest('SHA-256', enc.encode(String(a))),
    crypto.subtle.digest('SHA-256', enc.encode(String(b))),
  ]);
  return safeEqualBytes(new Uint8Array(ha), new Uint8Array(hb));
}

async function hmacKey(secret) {
  return crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);
}
async function signToken(payload, secret) {
  const body = b64u(enc.encode(JSON.stringify(payload)));
  const sig = await crypto.subtle.sign('HMAC', await hmacKey(secret), enc.encode(body));
  return body + '.' + b64u(sig);
}
async function verifyToken(token, secret) {
  if (!token || !token.includes('.')) return null;
  const [body, sig] = token.split('.');
  try {
    const ok = await crypto.subtle.verify('HMAC', await hmacKey(secret), b64uToBytes(sig), enc.encode(body));
    if (!ok) return null;
    const p = JSON.parse(dec.decode(b64uToBytes(body)));
    if (!p.exp || p.exp < Date.now() / 1000) return null;
    return p;
  } catch {
    return null;
  }
}

async function hashPassword(pw, saltB64) {
  const salt = saltB64 ? b64uToBytes(saltB64) : crypto.getRandomValues(new Uint8Array(16));
  const key = await crypto.subtle.importKey('raw', enc.encode(pw), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt, iterations: 100000, hash: 'SHA-256' }, key, 256);
  return { hash: b64u(bits), salt: b64u(salt) };
}

function sessionCookie(token, maxAge) {
  return `session=${token}; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=${maxAge}`;
}

function validate(spec, body, partial = false) {
  const out = {};
  for (const [k, r] of Object.entries(spec)) {
    if (partial && !(k in body)) continue;
    let v = body[k];
    const label = r.label || k;
    if (v === undefined || v === null || (typeof v === 'string' && v.trim() === '')) {
      if (r.req) return { error: `Le champ « ${label} » est obligatoire.` };
      out[k] = r.def !== undefined ? r.def : null;
      continue;
    }
    switch (r.t) {
      case 's':
        v = String(v).trim();
        if (v.length > (r.max || 500)) return { error: `« ${label} » est trop long (maximum ${r.max || 500} caractères).` };
        break;
      case 'e':
        v = String(v);
        if (!r.en.includes(v)) return { error: `Valeur invalide pour « ${label} ».` };
        break;
      case 'i':
        v = Number(v);
        if (!Number.isInteger(v) || v < (r.min ?? 0) || v > (r.max ?? 1e9)) return { error: `« ${label} » doit être un nombre entier valide.` };
        break;
      case 'n':
        v = Number(v);
        if (!Number.isFinite(v) || v < (r.min ?? 0) || v > 1e12) return { error: `« ${label} » doit être un montant valide.` };
        v = Math.round(v * 100) / 100;
        break;
      case 'd':
        v = String(v);
        if (!/^\d{4}-\d{2}-\d{2}$/.test(v) || Number.isNaN(Date.parse(v))) return { error: `« ${label} » doit être une date valide.` };
        break;
      case 'u':
        v = String(v).trim();
        if (v.length > 2000 || !/^https?:\/\/[^\s]+$/i.test(v)) return { error: `« ${label} » doit être un lien commençant par http:// ou https://.` };
        break;
    }
    out[k] = v;
  }
  return { data: out };
}

function checkDates(d) {
  if (d.date_debut && d.date_fin && d.date_fin < d.date_debut) {
    return 'La date de fin ne peut pas précéder la date de début.';
  }
  return null;
}

/* ---------- Limitation des tentatives ---------- */
async function tooMany(db, ip) {
  const since = Date.now() - 15 * 60 * 1000;
  const r = await db.prepare('SELECT COUNT(*) AS c FROM tentatives WHERE ip=? AND ts>?').bind(ip, since).first();
  return (r?.c || 0) >= 10;
}
async function recordFail(db, ip) {
  await db.batch([
    db.prepare('INSERT INTO tentatives (ip, ts) VALUES (?, ?)').bind(ip, Date.now()),
    db.prepare('DELETE FROM tentatives WHERE ts<?').bind(Date.now() - 24 * 3600 * 1000),
  ]);
}

/* ---------- Session ---------- */
async function getSession(request, env) {
  const m = (request.headers.get('Cookie') || '').match(/(?:^|;\s*)session=([^;]+)/);
  if (!m) return null;
  const p = await verifyToken(m[1], env.SESSION_SECRET);
  if (!p) return null;
  if (p.role === 'admin') return { role: 'admin', nom: 'Bureau', uid: null };
  const u = await env.DB.prepare('SELECT id, nom FROM users WHERE id=?').bind(p.uid).first();
  if (!u) return null;
  return { role: 'membre', nom: u.nom, uid: u.id };
}

const actor = (s) => (s.role === 'admin' ? 'Bureau' : s.nom);

async function logAction(env, project, s, action, detail) {
  await env.DB.prepare(
    'INSERT INTO historique (project_id, projet_titre, acteur, action, detail, created_at) VALUES (?,?,?,?,?,?)'
  )
    .bind(project?.id ?? null, project?.titre ?? null, actor(s), action, detail ? String(detail).slice(0, 300) : null, now())
    .run();
}
const touch = (env, id) => env.DB.prepare('UPDATE projects SET updated_at=? WHERE id=?').bind(now(), id).run();

async function loadProject(env, id, s) {
  const pid = parseInt(id, 10);
  if (!Number.isInteger(pid)) return null;
  let sql =
    'SELECT p.*, u.nom AS proprietaire, u.email AS proprietaire_email FROM projects p JOIN users u ON u.id=p.user_id WHERE p.id=?';
  const binds = [pid];
  if (s.role !== 'admin') {
    sql += ' AND p.user_id=?';
    binds.push(s.uid);
  }
  return env.DB.prepare(sql).bind(...binds).first();
}

function deleteProjectStatements(env, id) {
  return ['activites', 'finances', 'documents', 'equipe', 'journal', 'commentaires', 'demandes_suppression']
    .map((t) => env.DB.prepare(`DELETE FROM ${t} WHERE project_id=?`).bind(id))
    .concat([env.DB.prepare('DELETE FROM projects WHERE id=?').bind(id)]);
}
async function removeFile(env, key) {
  if (!key || !env.FILES) return;
  try {
    await env.FILES.delete(key);
  } catch {
    /* ignoré */
  }
}
async function deleteProjectFiles(env, id) {
  if (!env.FILES) return;
  for (const t of ['documents', 'finances']) {
    const { results } = await env.DB.prepare(`SELECT r2_key FROM ${t} WHERE project_id=? AND r2_key IS NOT NULL`).bind(id).all();
    for (const r of results) await removeFile(env, r.r2_key);
  }
}

// Enregistre un fichier dans R2 (après contrôle de taille et de type)
async function storeFile(env, projectId, file) {
  if (!file || typeof file === 'string' || !file.name) return { error: 'Aucun fichier reçu.', status: 400 };
  if (file.size > MAX_FILE) return { error: 'Fichier trop volumineux (maximum 15 Mo).', status: 413 };
  const ext = (file.name.split('.').pop() || '').toLowerCase();
  if (!MIME[ext]) return { error: 'Type de fichier non autorisé (PDF, images, Word, Excel, PowerPoint, texte, CSV, ZIP).', status: 400 };
  const key = `p${projectId}/${crypto.randomUUID()}.${ext}`;
  await env.FILES.put(key, await file.arrayBuffer());
  return { r2_key: key, nom_fichier: file.name.slice(0, 200), taille: file.size, mime: MIME[ext] };
}

// Lit le corps d'une requête : JSON, ou formulaire avec fichier (multipart) si withFile
async function readBody(request, withFile) {
  const ct = request.headers.get('Content-Type') || '';
  if (withFile && ct.includes('multipart/form-data')) {
    let form;
    try {
      form = await request.formData();
    } catch {
      return null;
    }
    const body = {};
    let file = null;
    for (const [k, v] of form.entries()) {
      if (typeof v === 'string') body[k] = v;
      else if (k === 'file' && v.name) file = v;
    }
    return { body, file };
  }
  const body = await readJson(request);
  return body ? { body, file: null } : null;
}

async function sha256hex(str) {
  const d = await crypto.subtle.digest('SHA-256', enc.encode(str));
  return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

/* ---------- E-mails (réinitialisation du mot de passe) ---------- */
const escH = (v) => String(v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const mailReady = (env) => !!(env.MAIL_FROM && (env.BREVO_API_KEY || env.RESEND_API_KEY));

async function sendMail(env, { to, toName, subject, html, text }) {
  const fromName = env.MAIL_FROM_NAME || 'Nissae Souss';
  let res;
  if (env.BREVO_API_KEY) {
    res = await fetch(env.MAIL_API_URL || 'https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: { 'api-key': env.BREVO_API_KEY, 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ sender: { name: fromName, email: env.MAIL_FROM }, to: [{ email: to, name: toName }], subject, htmlContent: html, textContent: text }),
    });
  } else {
    res = await fetch(env.MAIL_API_URL || 'https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + env.RESEND_API_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: `${fromName} <${env.MAIL_FROM}>`, to: [to], subject, html, text }),
    });
  }
  if (!res.ok) throw new Error('Envoi e-mail refusé (' + res.status + ') : ' + (await res.text()).slice(0, 300));
}

function resetEmail(lang, nom, link) {
  const ar = lang === 'ar';
  const subject = ar ? 'نساء سوس — إعادة تعيين كلمة المرور' : 'Nissae Souss — Réinitialisation de votre mot de passe';
  const text = ar
    ? `مرحبًا ${nom}،\n\nلقد طلبت إعادة تعيين كلمة المرور الخاصة بك في منصة تتبع مشاريع جمعية نساء سوس.\nاضغط على الرابط التالي (صالح لمدة ساعة واحدة):\n${link}\n\nإذا لم تكن أنت من قدّم هذا الطلب، تجاهل هذه الرسالة وستبقى كلمة المرور كما هي.`
    : `Bonjour ${nom},\n\nVous avez demandé à réinitialiser votre mot de passe pour le suivi des projets de l’association Nissae Souss.\nCliquez sur ce lien (valable 1 heure) :\n${link}\n\nSi vous n’êtes pas à l’origine de cette demande, ignorez simplement ce message : votre mot de passe ne sera pas modifié.`;
  const btn = ar ? 'إعادة تعيين كلمة المرور' : 'Réinitialiser mon mot de passe';
  const html = `<div dir="${ar ? 'rtl' : 'ltr'}" style="font-family:Arial,Tahoma,sans-serif;font-size:16px;color:#1f2a2a;line-height:1.6">
<p>${ar ? `مرحبًا ${escH(nom)}،` : `Bonjour ${escH(nom)},`}</p>
<p>${ar ? 'لقد طلبت إعادة تعيين كلمة المرور الخاصة بك في منصة تتبع مشاريع جمعية نساء سوس.' : 'Vous avez demandé à réinitialiser votre mot de passe pour le suivi des projets de l’association Nissae Souss.'}</p>
<p><a href="${escH(link)}" style="display:inline-block;background:#0f4c4a;color:#ffffff;padding:12px 22px;border-radius:8px;text-decoration:none;font-weight:bold">${btn}</a></p>
<p style="font-size:14px;color:#6b7473">${ar ? 'الرابط صالح لمدة ساعة واحدة. إذا لم تكن أنت من قدّم هذا الطلب، تجاهل هذه الرسالة.' : 'Ce lien est valable 1 heure. Si vous n’êtes pas à l’origine de cette demande, ignorez ce message.'}</p>
</div>`;
  return { subject, text, html };
}

const LIST_SQL = `
SELECT p.*, u.nom AS proprietaire,
 (SELECT COALESCE(SUM(montant),0) FROM finances f WHERE f.project_id=p.id AND f.type='depense') AS depenses,
 (SELECT COALESCE(SUM(montant),0) FROM finances f WHERE f.project_id=p.id AND f.type='recette') AS recettes,
 (SELECT COUNT(*) FROM activites a WHERE a.project_id=p.id) AS nb_activites,
 (SELECT COUNT(*) FROM documents d WHERE d.project_id=p.id) AS nb_documents,
 (SELECT statut FROM demandes_suppression q WHERE q.project_id=p.id ORDER BY q.id DESC LIMIT 1) AS demande_statut
FROM projects p JOIN users u ON u.id=p.user_id`;

/* ---------- Gestionnaire principal ---------- */
export async function onRequest(context) {
  const { request, env } = context;
  try {
    if (!env.DB) return fail(500, 'Base de données non liée (liaison « DB » manquante). Consultez le guide de déploiement.');
    if (!env.SESSION_SECRET || !env.ADMIN_PASSWORD || !env.ACCESS_CODE) {
      return fail(500, 'Configuration incomplète : les variables ACCESS_CODE, ADMIN_PASSWORD et SESSION_SECRET sont requises.');
    }

    const url = new URL(request.url);
    const method = request.method;
    const parts = url.pathname.replace(/^\/api\/?/, '').split('/').filter(Boolean);
    const ip = request.headers.get('CF-Connecting-IP') || 'inconnu';

    if (method !== 'GET' && method !== 'HEAD' && request.headers.get('X-Requested-With') !== 'fetch') {
      return fail(403, 'Requête refusée.');
    }

    const route = parts[0];

    /* ----- Authentification (sans session) ----- */
    if (route === 'register' && method === 'POST') {
      if (await tooMany(env.DB, ip)) return fail(429, 'Trop de tentatives. Réessayez dans quelques minutes.');
      const b = await readJson(request);
      if (!b) return fail(400, 'Requête invalide.');
      if (!(await safeEqualStr(String(b.code || '').trim(), env.ACCESS_CODE))) {
        await recordFail(env.DB, ip);
        return fail(403, 'Code d’accès de l’association incorrect.');
      }
      const nom = String(b.nom || '').trim();
      const email = String(b.email || '').trim().toLowerCase();
      const password = String(b.password || '');
      if (nom.length < 2 || nom.length > 100) return fail(400, 'Veuillez saisir votre nom complet.');
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 200) return fail(400, 'Adresse e-mail invalide.');
      if (password.length < 8 || password.length > 200) return fail(400, 'Le mot de passe doit contenir au moins 8 caractères.');
      const exists = await env.DB.prepare('SELECT id FROM users WHERE email=?').bind(email).first();
      if (exists) return fail(409, 'Un compte existe déjà avec cet e-mail. Connectez-vous.');
      const { hash, salt } = await hashPassword(password);
      const r = await env.DB.prepare('INSERT INTO users (nom, email, hash, salt, created_at) VALUES (?,?,?,?,?)')
        .bind(nom, email, hash, salt, now())
        .run();
      const uid = r.meta.last_row_id;
      const exp = Math.floor(Date.now() / 1000) + 30 * 86400;
      const token = await signToken({ role: 'membre', uid, exp }, env.SESSION_SECRET);
      await logAction(env, null, { role: 'membre', nom }, 'Nouveau compte', nom);
      return json({ ok: true, role: 'membre', nom }, 200, { 'Set-Cookie': sessionCookie(token, 30 * 86400) });
    }

    if (route === 'login' && method === 'POST') {
      if (await tooMany(env.DB, ip)) return fail(429, 'Trop de tentatives. Réessayez dans quelques minutes.');
      const b = await readJson(request);
      if (!b) return fail(400, 'Requête invalide.');
      const email = String(b.email || '').trim().toLowerCase();
      const password = String(b.password || '');
      const user = await env.DB.prepare('SELECT * FROM users WHERE email=?').bind(email).first();
      const calc = await hashPassword(password.slice(0, 200), user ? user.salt : undefined);
      const ok = user && safeEqualBytes(enc.encode(calc.hash), enc.encode(user.hash));
      if (!ok) {
        await recordFail(env.DB, ip);
        return fail(401, 'E-mail ou mot de passe incorrect.');
      }
      const exp = Math.floor(Date.now() / 1000) + 30 * 86400;
      const token = await signToken({ role: 'membre', uid: user.id, exp }, env.SESSION_SECRET);
      return json({ ok: true, role: 'membre', nom: user.nom }, 200, { 'Set-Cookie': sessionCookie(token, 30 * 86400) });
    }

    if (route === 'admin-login' && method === 'POST') {
      if (await tooMany(env.DB, ip)) return fail(429, 'Trop de tentatives. Réessayez dans quelques minutes.');
      const b = await readJson(request);
      if (!b) return fail(400, 'Requête invalide.');
      if (!(await safeEqualStr(String(b.password || ''), env.ADMIN_PASSWORD))) {
        await recordFail(env.DB, ip);
        return fail(401, 'Mot de passe du bureau incorrect.');
      }
      const exp = Math.floor(Date.now() / 1000) + 7 * 86400;
      const token = await signToken({ role: 'admin', exp }, env.SESSION_SECRET);
      return json({ ok: true, role: 'admin', nom: 'Bureau' }, 200, { 'Set-Cookie': sessionCookie(token, 7 * 86400) });
    }

    if (route === 'logout' && method === 'POST') {
      return json({ ok: true }, 200, { 'Set-Cookie': sessionCookie('', 0) });
    }

    if (route === 'config' && method === 'GET') {
      return json({ reset: mailReady(env), fichiers: !!env.FILES });
    }

    if (route === 'forgot-password' && method === 'POST') {
      if (!mailReady(env)) return fail(503, 'L’envoi d’e-mails n’est pas configuré. Contactez le bureau pour réinitialiser votre mot de passe.');
      const key = 'reset:' + ip;
      const c = await env.DB.prepare('SELECT COUNT(*) AS c FROM tentatives WHERE ip=? AND ts>?').bind(key, Date.now() - 15 * 60 * 1000).first();
      if ((c?.c || 0) >= 5) return fail(429, 'Trop de tentatives. Réessayez dans quelques minutes.');
      const b = await readJson(request);
      if (!b) return fail(400, 'Requête invalide.');
      const email = String(b.email || '').trim().toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 200) return fail(400, 'Adresse e-mail invalide.');
      await recordFail(env.DB, key);
      const user = await env.DB.prepare('SELECT id, nom, email FROM users WHERE email=?').bind(email).first();
      if (user) {
        await env.DB.prepare('DELETE FROM reset_tokens WHERE expires_at<?').bind(Date.now() - 24 * 3600 * 1000).run();
        const recent = await env.DB.prepare('SELECT COUNT(*) AS c FROM reset_tokens WHERE user_id=? AND created_at>?')
          .bind(user.id, new Date(Date.now() - 3600 * 1000).toISOString())
          .first();
        if ((recent?.c || 0) < 3) {
          const token = b64u(crypto.getRandomValues(new Uint8Array(32)));
          await env.DB.prepare('INSERT INTO reset_tokens (user_id, token_hash, expires_at, used, created_at) VALUES (?,?,?,0,?)')
            .bind(user.id, await sha256hex(token), Date.now() + 3600 * 1000, now())
            .run();
          const mail = resetEmail(b.lang === 'ar' ? 'ar' : 'fr', user.nom, `${url.origin}/#/reinitialiser/${token}`);
          try {
            await sendMail(env, { to: user.email, toName: user.nom, ...mail });
          } catch (e) {
            console.error(e.message);
          }
        }
      }
      // Même réponse que le compte existe ou non (pour ne pas révéler quelles adresses sont inscrites)
      return json({ ok: true });
    }

    if (route === 'reset-password' && method === 'POST') {
      if (await tooMany(env.DB, ip)) return fail(429, 'Trop de tentatives. Réessayez dans quelques minutes.');
      const b = await readJson(request);
      if (!b) return fail(400, 'Requête invalide.');
      const token = String(b.token || '').slice(0, 200);
      const pw = String(b.password || '');
      if (pw.length < 8 || pw.length > 200) return fail(400, 'Le mot de passe doit contenir au moins 8 caractères.');
      const row = token ? await env.DB.prepare('SELECT * FROM reset_tokens WHERE token_hash=?').bind(await sha256hex(token)).first() : null;
      const user = row && !row.used && row.expires_at > Date.now() ? await env.DB.prepare('SELECT id, nom FROM users WHERE id=?').bind(row.user_id).first() : null;
      if (!user) {
        await recordFail(env.DB, ip);
        return fail(400, 'Ce lien est invalide ou a expiré. Refaites une demande de réinitialisation.');
      }
      const h = await hashPassword(pw);
      await env.DB.batch([
        env.DB.prepare('UPDATE users SET hash=?, salt=? WHERE id=?').bind(h.hash, h.salt, user.id),
        env.DB.prepare('UPDATE reset_tokens SET used=1 WHERE user_id=?').bind(user.id),
      ]);
      await logAction(env, null, { role: 'membre', nom: user.nom }, 'Mot de passe réinitialisé par e-mail', user.nom);
      return json({ ok: true });
    }

    /* ----- Tout le reste exige une session ----- */
    const s = await getSession(request, env);
    if (!s) return fail(401, 'Session expirée. Veuillez vous reconnecter.');

    if (route === 'me' && parts.length === 1 && method === 'GET') {
      return json({
        role: s.role,
        nom: s.nom,
        fichiers: !!env.FILES,
        listes: { categories: CATEGORIES, statutsProjet: STATUTS_PROJET, statutsActivite: STATUTS_ACTIVITE, typesDoc: TYPES_DOC },
      });
    }

    if (route === 'me' && parts[1] === 'password' && method === 'POST') {
      if (s.role !== 'membre') return fail(400, 'Non applicable au compte du bureau.');
      const b = await readJson(request);
      if (!b) return fail(400, 'Requête invalide.');
      const user = await env.DB.prepare('SELECT * FROM users WHERE id=?').bind(s.uid).first();
      const calc = await hashPassword(String(b.ancien || '').slice(0, 200), user.salt);
      if (!safeEqualBytes(enc.encode(calc.hash), enc.encode(user.hash))) return fail(403, 'Ancien mot de passe incorrect.');
      const nouveau = String(b.nouveau || '');
      if (nouveau.length < 8 || nouveau.length > 200) return fail(400, 'Le nouveau mot de passe doit contenir au moins 8 caractères.');
      const h = await hashPassword(nouveau);
      await env.DB.prepare('UPDATE users SET hash=?, salt=? WHERE id=?').bind(h.hash, h.salt, s.uid).run();
      return json({ ok: true });
    }

    /* ----- Fichiers ----- */
    if (route === 'files' && method === 'GET' && (parts.length === 2 || (parts.length === 3 && parts[1] === 'finance'))) {
      if (!env.FILES) return fail(501, 'Stockage de fichiers non activé.');
      const table = parts.length === 3 ? 'finances' : 'documents';
      const doc = await env.DB.prepare(`SELECT * FROM ${table} WHERE id=?`).bind(parseInt(parts[parts.length - 1], 10)).first();
      if (!doc || !doc.r2_key) return fail(404, 'Fichier introuvable.');
      const project = await loadProject(env, doc.project_id, s);
      if (!project) return fail(404, 'Fichier introuvable.');
      const obj = await env.FILES.get(doc.r2_key);
      if (!obj) return fail(404, 'Fichier introuvable.');
      const ext = (doc.r2_key.split('.').pop() || '').toLowerCase();
      const inline = INLINE_EXT.has(ext);
      const fname = encodeURIComponent(doc.nom_fichier || 'fichier.' + ext);
      return new Response(obj.body, {
        headers: {
          'Content-Type': MIME[ext] || 'application/octet-stream',
          'Content-Disposition': `${inline ? 'inline' : 'attachment'}; filename*=UTF-8''${fname}`,
          'X-Content-Type-Options': 'nosniff',
          'Content-Security-Policy': "sandbox; default-src 'none'",
          'Cache-Control': 'private, max-age=0',
        },
      });
    }

    /* ----- Administration (bureau) ----- */
    if (route === 'historique' && method === 'GET') {
      if (s.role !== 'admin') return fail(403, 'Accès réservé au bureau.');
      const { results } = await env.DB.prepare('SELECT * FROM historique ORDER BY id DESC LIMIT 60').all();
      return json({ historique: results });
    }

    if (route === 'users') {
      if (s.role !== 'admin') return fail(403, 'Accès réservé au bureau.');
      if (parts.length === 1 && method === 'GET') {
        const { results } = await env.DB.prepare(
          'SELECT u.id, u.nom, u.email, u.created_at, (SELECT COUNT(*) FROM projects p WHERE p.user_id=u.id) AS nb_projets FROM users u ORDER BY u.id DESC'
        ).all();
        return json({ users: results });
      }
      const uid = parseInt(parts[1], 10);
      if (!Number.isInteger(uid)) return fail(404, 'Introuvable.');
      const user = await env.DB.prepare('SELECT id, nom FROM users WHERE id=?').bind(uid).first();
      if (!user) return fail(404, 'Membre introuvable.');
      if (parts.length === 3 && parts[2] === 'password' && method === 'POST') {
        const b = await readJson(request);
        const pw = String(b?.password || '');
        if (pw.length < 8 || pw.length > 200) return fail(400, 'Le mot de passe doit contenir au moins 8 caractères.');
        const h = await hashPassword(pw);
        await env.DB.prepare('UPDATE users SET hash=?, salt=? WHERE id=?').bind(h.hash, h.salt, uid).run();
        await logAction(env, null, s, 'Mot de passe réinitialisé', user.nom);
        return json({ ok: true });
      }
      if (parts.length === 2 && method === 'DELETE') {
        const { results } = await env.DB.prepare('SELECT id FROM projects WHERE user_id=?').bind(uid).all();
        for (const p of results) {
          await deleteProjectFiles(env, p.id);
          await env.DB.batch(deleteProjectStatements(env, p.id));
        }
        await env.DB.prepare('DELETE FROM users WHERE id=?').bind(uid).run();
        await logAction(env, null, s, 'Compte supprimé', `${user.nom} (${results.length} projet(s))`);
        return json({ ok: true });
      }
      return fail(404, 'Introuvable.');
    }

    /* ----- Projets ----- */
    if (route === 'projects') {
      // Liste
      if (parts.length === 1 && method === 'GET') {
        const q = s.role === 'admin' ? `${LIST_SQL} ORDER BY p.updated_at DESC` : `${LIST_SQL} WHERE p.user_id=? ORDER BY p.updated_at DESC`;
        const st = env.DB.prepare(q);
        const { results } = await (s.role === 'admin' ? st : st.bind(s.uid)).all();
        return json({ projects: results });
      }

      // Création
      if (parts.length === 1 && method === 'POST') {
        if (s.role === 'admin') return fail(403, 'Les projets sont créés par les responsables de projet.');
        const b = await readJson(request);
        if (!b) return fail(400, 'Requête invalide.');
        const v = validate(PROJECT_SPEC, b);
        if (v.error) return fail(400, v.error);
        const de = checkDates(v.data);
        if (de) return fail(400, de);
        const keys = Object.keys(v.data);
        const t = now();
        const r = await env.DB.prepare(
          `INSERT INTO projects (user_id, ${keys.join(',')}, created_at, updated_at) VALUES (?, ${keys.map(() => '?').join(',')}, ?, ?)`
        )
          .bind(s.uid, ...keys.map((k) => v.data[k]), t, t)
          .run();
        const id = r.meta.last_row_id;
        await logAction(env, { id, titre: v.data.titre }, s, 'Projet créé', v.data.titre);
        return json({ ok: true, id });
      }

      const project = await loadProject(env, parts[1], s);
      if (!project) return fail(404, 'Projet introuvable.');

      // Détail
      if (parts.length === 2 && method === 'GET') {
        const q = (t, order) => env.DB.prepare(`SELECT * FROM ${t} WHERE project_id=? ORDER BY ${order}`).bind(project.id);
        const [a, f, d, e, j, c, x] = await env.DB.batch([
          q('activites', 'COALESCE(date_debut, created_at) DESC, id DESC'),
          q('finances', 'COALESCE(date, created_at) DESC, id DESC'),
          q('documents', 'id DESC'),
          q('equipe', 'id ASC'),
          q('journal', 'id DESC'),
          q('commentaires', 'id ASC'),
          q('demandes_suppression', 'id DESC LIMIT 1'),
        ]);
        const documents = d.results.map(({ r2_key, ...rest }) => ({ ...rest, fichier: !!r2_key }));
        const finances = f.results.map(({ r2_key, ...rest }) => ({ ...rest, fichier: !!r2_key }));
        return json({
          project,
          demande: x.results[0] || null,
          activites: a.results,
          finances,
          documents,
          equipe: e.results,
          journal: j.results,
          commentaires: c.results,
        });
      }

      // Modification
      if (parts.length === 2 && method === 'PUT') {
        const b = await readJson(request);
        if (!b) return fail(400, 'Requête invalide.');
        const v = validate(PROJECT_SPEC, b, true);
        if (v.error) return fail(400, v.error);
        const merged = { ...project, ...v.data };
        const de = checkDates(merged);
        if (de) return fail(400, de);
        const keys = Object.keys(v.data);
        if (!keys.length) return fail(400, 'Aucune modification.');
        await env.DB.prepare(`UPDATE projects SET ${keys.map((k) => `${k}=?`).join(',')}, updated_at=? WHERE id=?`)
          .bind(...keys.map((k) => v.data[k]), now(), project.id)
          .run();
        await logAction(env, { id: project.id, titre: v.data.titre || project.titre }, s, 'Fiche projet modifiée', null);
        return json({ ok: true });
      }

      // Suppression
      if (parts.length === 2 && method === 'DELETE') {
        if (s.role !== 'admin') return fail(403, 'La suppression d’un projet doit être approuvée par le bureau. Envoyez une demande de suppression.');
        await deleteProjectFiles(env, project.id);
        await env.DB.batch(deleteProjectStatements(env, project.id));
        await logAction(env, { id: null, titre: project.titre }, s, 'Projet supprimé', project.titre);
        return json({ ok: true });
      }

      // Dépôt de fichier (document)
      if (parts[2] === 'upload' && parts.length === 3 && method === 'POST') {
        if (!env.FILES) return fail(501, 'Le dépôt de fichiers n’est pas activé. Ajoutez plutôt un lien (Google Drive, etc.).');
        let form;
        try {
          form = await request.formData();
        } catch {
          return fail(400, 'Requête invalide.');
        }
        const file = form.get('file');
        const st = await storeFile(env, project.id, file);
        if (st.error) return fail(st.status, st.error);
        const typeRaw = String(form.get('type') || 'Autre');
        const type = TYPES_DOC.includes(typeRaw) ? typeRaw : 'Autre';
        const titre = String(form.get('titre') || '').trim().slice(0, 200) || file.name.slice(0, 200);
        const vu = validate({ url: { t: 'u', label: 'Lien' } }, { url: form.get('url') || '' });
        if (vu.error) {
          await removeFile(env, st.r2_key);
          return fail(400, vu.error);
        }
        await env.DB.prepare(
          'INSERT INTO documents (project_id, titre, type, url, r2_key, nom_fichier, taille, mime, auteur, created_at) VALUES (?,?,?,?,?,?,?,?,?,?)'
        )
          .bind(project.id, titre, type, vu.data.url, st.r2_key, st.nom_fichier, st.taille, st.mime, actor(s), now())
          .run();
        await touch(env, project.id);
        await logAction(env, project, s, 'Document ajouté', titre);
        return json({ ok: true });
      }

      // Suppression d'un projet : le responsable fait une demande, le bureau décide
      if (parts[2] === 'deletion-request' && parts.length === 3 && method === 'POST') {
        if (s.role === 'admin') return fail(403, 'Le bureau peut supprimer directement le projet.');
        const b = await readJson(request);
        const motif = String(b?.motif || '').trim();
        if (motif.length < 3) return fail(400, 'Veuillez indiquer le motif de la demande.');
        if (motif.length > 1000) return fail(400, '« Motif » est trop long (maximum 1000 caractères).');
        const pending = await env.DB.prepare("SELECT id FROM demandes_suppression WHERE project_id=? AND statut='en_attente'").bind(project.id).first();
        if (pending) return fail(409, 'Une demande de suppression est déjà en attente.');
        await env.DB.prepare('INSERT INTO demandes_suppression (project_id, motif, statut, created_at) VALUES (?,?,?,?)')
          .bind(project.id, motif, 'en_attente', now())
          .run();
        await logAction(env, project, s, 'Suppression demandée', motif.slice(0, 200));
        return json({ ok: true });
      }

      if (parts[2] === 'deletion-cancel' && parts.length === 3 && method === 'POST') {
        if (s.role === 'admin') return fail(403, 'Non applicable au compte du bureau.');
        const r = await env.DB.prepare("UPDATE demandes_suppression SET statut='annulee', decided_at=? WHERE project_id=? AND statut='en_attente'")
          .bind(now(), project.id)
          .run();
        if (!r.meta.changes) return fail(404, 'Aucune demande de suppression en attente.');
        await logAction(env, project, s, 'Demande de suppression annulée', null);
        return json({ ok: true });
      }

      if (parts[2] === 'deletion-decision' && parts.length === 3 && method === 'POST') {
        if (s.role !== 'admin') return fail(403, 'Accès réservé au bureau.');
        const b = await readJson(request);
        const decision = String(b?.decision || '');
        const note = String(b?.note || '').trim().slice(0, 1000);
        if (!['approuver', 'refuser'].includes(decision)) return fail(400, 'Requête invalide.');
        const pending = await env.DB.prepare("SELECT id FROM demandes_suppression WHERE project_id=? AND statut='en_attente' ORDER BY id DESC LIMIT 1").bind(project.id).first();
        if (!pending) return fail(404, 'Aucune demande de suppression en attente.');
        if (decision === 'approuver') {
          await deleteProjectFiles(env, project.id);
          await env.DB.batch(deleteProjectStatements(env, project.id));
          await logAction(env, { id: null, titre: project.titre }, s, 'Suppression approuvée', `${project.titre} (${project.proprietaire})`);
        } else {
          await env.DB.prepare("UPDATE demandes_suppression SET statut='refusee', note_bureau=?, decided_at=? WHERE id=?")
            .bind(note || null, now(), pending.id)
            .run();
          await logAction(env, project, s, 'Suppression refusée', note || null);
        }
        return json({ ok: true });
      }

      // Sections (activités, finances, documents, équipe, journal, commentaires)
      const sec = SECTIONS[parts[2]];
      if (sec) {
        const secName = parts[2];
        // Ajout
        if (parts.length === 3 && method === 'POST') {
          const rb = await readBody(request, secName === 'finances');
          if (!rb) return fail(400, 'Requête invalide.');
          const v = validate(sec.spec, rb.body);
          if (v.error) return fail(400, v.error);
          const de = checkDates(v.data);
          if (de) return fail(400, de);
          const data = { ...v.data };
          if (secName === 'documents') {
            if (!data.url) return fail(400, 'Veuillez indiquer un lien ou déposer un fichier.');
            data.auteur = actor(s);
          }
          if (secName === 'finances') {
            // Chaque opération doit avoir sa pièce justificative (chèque, facture, reçu…)
            if (rb.file) {
              if (!env.FILES) return fail(501, 'Stockage de fichiers non activé.');
              const st = await storeFile(env, project.id, rb.file);
              if (st.error) return fail(st.status, st.error);
              Object.assign(data, st);
            } else if (env.FILES) {
              return fail(400, 'La pièce justificative (chèque, facture, reçu…) est obligatoire : déposez un fichier.');
            } else if (!data.justificatif_url) {
              return fail(400, 'Indiquez un lien vers la pièce justificative (chèque, facture, reçu…).');
            }
          }
          if (secName === 'journal') data.auteur = actor(s);
          if (secName === 'commentaires') {
            data.auteur = actor(s);
            data.role = s.role === 'admin' ? 'bureau' : 'membre';
          }
          const keys = Object.keys(data);
          await env.DB.prepare(
            `INSERT INTO ${sec.table} (project_id, ${keys.join(',')}, created_at) VALUES (?, ${keys.map(() => '?').join(',')}, ?)`
          )
            .bind(project.id, ...keys.map((k) => data[k]), now())
            .run();
          if (secName === 'journal' && data.progression !== null && data.progression !== undefined) {
            await env.DB.prepare('UPDATE projects SET progression=? WHERE id=?').bind(data.progression, project.id).run();
          }
          // Les commentaires du bureau ne modifient pas la date de mise à jour du projet
          if (secName !== 'commentaires' || s.role !== 'admin') await touch(env, project.id);
          await logAction(env, project, s, `${sec.nom} ajouté(e)`, data.titre || data.libelle || data.nom || data.texte);
          return json({ ok: true });
        }

        // Modification / suppression d'un élément
        if (parts.length === 4) {
          const itemId = parseInt(parts[3], 10);
          if (!Number.isInteger(itemId)) return fail(404, 'Introuvable.');
          const item = await env.DB.prepare(`SELECT * FROM ${sec.table} WHERE id=? AND project_id=?`).bind(itemId, project.id).first();
          if (!item) return fail(404, 'Élément introuvable.');

          if (method === 'PUT') {
            if (secName === 'journal' || secName === 'commentaires') return fail(405, 'Cet élément n’est pas modifiable.');
            const rb = await readBody(request, secName === 'finances');
            if (!rb) return fail(400, 'Requête invalide.');
            const v = validate(sec.spec, rb.body, true);
            if (v.error) return fail(400, v.error);
            const de = checkDates({ ...item, ...v.data });
            if (de) return fail(400, de);
            const data = { ...v.data };
            let oldKey = null;
            if (secName === 'documents') {
              const m = { ...item, ...data };
              if (!m.r2_key && !m.url) return fail(400, 'Ajoutez un fichier ou un lien.');
            }
            if (secName === 'finances') {
              if (rb.file) {
                if (!env.FILES) return fail(501, 'Stockage de fichiers non activé.');
                const st = await storeFile(env, project.id, rb.file);
                if (st.error) return fail(st.status, st.error);
                Object.assign(data, st);
                oldKey = item.r2_key;
              }
              const m = { ...item, ...data };
              if (!m.r2_key && !m.justificatif_url) return fail(400, 'La pièce justificative (chèque, facture, reçu…) est obligatoire.');
            }
            const keys = Object.keys(data);
            if (!keys.length) return fail(400, 'Aucune modification.');
            await env.DB.prepare(`UPDATE ${sec.table} SET ${keys.map((k) => `${k}=?`).join(',')} WHERE id=?`)
              .bind(...keys.map((k) => data[k]), itemId)
              .run();
            await removeFile(env, oldKey);
            await touch(env, project.id);
            await logAction(env, project, s, `${sec.nom} modifié(e)`, v.data.titre || v.data.libelle || v.data.nom || item.titre || item.libelle || item.nom);
            return json({ ok: true });
          }

          if (method === 'DELETE') {
            if (secName === 'commentaires' && s.role !== 'admin' && item.role !== 'membre') {
              return fail(403, 'Seul le bureau peut supprimer ce commentaire.');
            }
            if ((secName === 'documents' || secName === 'finances') && item.r2_key) await removeFile(env, item.r2_key);
            await env.DB.prepare(`DELETE FROM ${sec.table} WHERE id=?`).bind(itemId).run();
            if (secName !== 'commentaires') await touch(env, project.id);
            await logAction(env, project, s, `${sec.nom} supprimé(e)`, item.titre || item.libelle || item.nom || item.texte);
            return json({ ok: true });
          }
        }
      }
    }

    return fail(404, 'Route introuvable.');
  } catch (e) {
    console.error(e);
    return fail(500, 'Erreur interne du serveur.');
  }
}