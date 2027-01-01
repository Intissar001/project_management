// Test de fumée : node tests/smoke.mjs  (le site doit tourner : npm run dev)
// Variables facultatives : BASE, ACCESS_CODE, ADMIN_PASSWORD
const BASE = process.env.BASE || 'http://localhost:8787';
const CODE = process.env.ACCESS_CODE || 'code123';
const ADMIN = process.env.ADMIN_PASSWORD || 'adminpass';
let ok = 0, ko = 0;
const check = (name, cond, extra = '') => { cond ? ok++ : ko++; console.log(`${cond ? '✔' : '✘'} ${name}${cond ? '' : '  → ' + extra}`); };

function client() {
  let cookie = '';
  const call = async (method, path, body, form) => {
    const headers = { 'X-Requested-With': 'fetch' };
    if (cookie) headers.Cookie = cookie;
    let payload;
    if (form) payload = form; else if (body !== undefined) { headers['Content-Type'] = 'application/json'; payload = JSON.stringify(body); }
    const r = await fetch(BASE + '/api' + path, { method, headers, body: payload });
    const sc = r.headers.get('set-cookie');
    if (sc) cookie = sc.split(';')[0].replace(/^session=$/, '');
    let data = null; const ct = r.headers.get('content-type') || '';
    if (ct.includes('json')) data = await r.json(); else await r.arrayBuffer();
    return { status: r.status, data };
  };
  call.cookie = () => cookie; call.setCookie = (c) => (cookie = c);
  return call;
}
const sfx = Date.now();
const fin = (o, file = true) => { const f = new FormData(); for (const [k, v] of Object.entries(o)) f.append(k, v); if (file) f.append('file', new Blob(['%PDF-1.4 test'], { type: 'application/pdf' }), 'facture.pdf'); return f; };

const cfg = await client()('GET', '/config');
const R2 = cfg.data.fichiers;
const A = client(), B = client(), ADM = client();

// --- comptes et sessions
let r = await A('POST', '/register', { code: 'mauvais', nom: 'Aya', email: `a${sfx}@t.ma`, password: 'motdepasse1' });
check('code d’accès erroné refusé', r.status === 403);
r = await A('POST', '/register', { code: CODE, nom: 'Aya Test', email: `a${sfx}@t.ma`, password: 'motdepasse1' });
check('inscription A', r.status === 200, JSON.stringify(r.data));
r = await B('POST', '/register', { code: CODE, nom: 'Bouchra Test', email: `b${sfx}@t.ma`, password: 'motdepasse2' });
check('inscription B', r.status === 200);
r = await ADM('POST', '/admin-login', { password: ADMIN });
check('bureau : le nom est obligatoire', r.status === 400);
r = await ADM('POST', '/admin-login', { password: ADMIN, nom: 'Samira' });
check('connexion du bureau', r.status === 200 && r.data.nom === 'Samira');

// --- projet, dates, liens
r = await A('POST', '/projects', { titre: 'Atelier couture', categorie: 'Autre', date_debut: '2026-02-31' });
check('date impossible (31 février) refusée', r.status === 400);
r = await A('POST', '/projects', { titre: 'Atelier couture', categorie: 'Autre' });
const pid = r.data?.id; check('création du projet', r.status === 200 && pid, JSON.stringify(r.data));
r = await A('POST', `/projects/${pid}/documents`, { titre: 'Doc', type: 'Autre', url: 'http://x' });
check('lien « http://x » refusé comme document', r.status === 400);
r = await A('POST', `/projects/${pid}/documents`, { titre: 'Doc', type: 'Autre', url: 'https://drive.google.com/abc' });
check('lien https valide accepté', r.status === 200);

// --- finances : justificatif obligatoire, historique, pas de suppression définitive
if (R2) {
  r = await A('POST', `/projects/${pid}/finances`, undefined, fin({ type: 'depense', libelle: 'Achat', montant: '5000' }, false));
  check('opération sans pièce refusée', r.status === 400);
}
r = await A('POST', `/projects/${pid}/finances`, ...(R2 ? [undefined, fin({ type: 'depense', libelle: 'Achat', montant: '5000', date: '2026-03-01' })] : [{ type: 'depense', libelle: 'Achat', montant: 5000, date: '2026-03-01', justificatif_url: 'https://exemple.ma/facture' }]));
check('opération créée', r.status === 200, JSON.stringify(r.data));
let d = (await A('GET', `/projects/${pid}`)).data; const fid = d.finances[0].id;
r = await A('PUT', `/projects/${pid}/finances/${fid}`, ...(R2 ? [undefined, fin({ montant: '1' }, false)] : [{ montant: 1 }]));
check('montant modifié 5000 → 1', r.status === 200);
d = (await A('GET', `/projects/${pid}`)).data;
const mod = d.finances_audit.find((x) => x.action === 'Modifiée');
check('le journal garde ancien et nouveau montant', mod && mod.changes.some((c) => c.k === 'montant' && c.av === 5000 && c.ap === 1), JSON.stringify(mod));
const h = (await ADM('GET', '/historique')).data.historique;
check('l’historique général affiche 5000 → 1', h.some((x) => /Montant : 5000 → 1/.test(x.detail || '')));
if (R2) {
  r = await A('PUT', `/projects/${pid}/finances/${fid}`, undefined, fin({}, true));
  d = (await A('GET', `/projects/${pid}`)).data;
  check('remplacer la pièce garde l’ancienne', d.finances_audit.some((x) => x.ancienne_piece));
  const ao = d.finances_audit.find((x) => x.ancienne_piece);
  const fr = await fetch(`${BASE}/api/files/ancienne/${ao.id}`, { headers: { Cookie: A.cookie() } });
  check('l’ancienne pièce reste téléchargeable et intacte', fr.status === 200 && (await fr.text()).startsWith('%PDF-1.4 test'), fr.status);
  const cur = (await A('GET', `/projects/${pid}`)).data.finances[0];
  const fc = await fetch(`${BASE}/api/files/finance/${cur.id}`, { headers: { Cookie: A.cookie() } });
  check('la pièce actuelle est téléchargeable', fc.status === 200);
  const big = new FormData(); big.append('type', 'depense'); big.append('libelle', 'Gros'); big.append('montant', '1');
  big.append('file', new Blob([new Uint8Array(cfg.data.fichiers && 5 * 1024 * 1024)], { type: 'application/pdf' }), 'gros.pdf');
  check('un fichier trop gros est refusé', (await A('POST', `/projects/${pid}/finances`, undefined, big)).status === 413);
}
r = await A('DELETE', `/projects/${pid}/finances/${fid}`);
d = (await A('GET', `/projects/${pid}`)).data;
check('opération supprimée : retirée de la liste', r.status === 200 && d.finances.length === 0);
check('… mais conservée dans le journal', d.finances_audit.some((x) => x.action === 'Supprimée'));
check('… et retirée des totaux', (await A('GET', '/projects')).data.projects[0].depenses === 0);

// --- remarques non lues
await ADM('POST', `/projects/${pid}/commentaires`, { texte: 'Bonjour de la part du bureau' });
check('le responsable voit 1 message non lu', (await A('GET', '/projects')).data.projects[0].non_lus === 1);
await A('POST', `/projects/${pid}/lu`);
check('… puis 0 après lecture', (await A('GET', '/projects')).data.projects[0].non_lus === 0);
await A('POST', `/projects/${pid}/commentaires`, { texte: 'Merci' });
check('le bureau voit 1 message non lu', (await ADM('GET', '/projects')).data.projects.find((p) => p.id === pid).non_lus === 1);

// --- suppression de projet : approbation du bureau
r = await A('DELETE', `/projects/${pid}`);
check('suppression directe par le responsable refusée', r.status === 403);
check('B ne voit pas le projet de A', (await B('GET', `/projects/${pid}`)).status === 404);

// --- sessions révocables
const old = A.cookie();
r = await A('POST', '/me/password', { ancien: 'motdepasse1', nouveau: 'nouveaumdp123' });
check('changement de mot de passe', r.status === 200);
const A3 = client(), A4 = client();
await A3('POST', '/login', { email: `a${sfx}@t.ma`, password: 'nouveaumdp123' });
await A4('POST', '/login', { email: `a${sfx}@t.ma`, password: 'nouveaumdp123' });
await A3('POST', '/me/password', { ancien: 'nouveaumdp123', nouveau: 'encoreunautre1' });
check('un autre appareil est déconnecté après changement de mot de passe', (await A4('GET', '/me')).status === 401);
check('l’appareil qui a changé le mot de passe reste connecté', (await A3('GET', '/me')).status === 200);
const admCookie = ADM.cookie();
await ADM('POST', '/logout');
const AS = client(); AS.setCookie(admCookie);
check('cookie du bureau inutilisable après déconnexion', (await AS('GET', '/me')).status === 401);
await ADM('POST', '/admin-login', { password: ADMIN, nom: 'Samira' });

// --- désactivation d'un compte
const uid = (await ADM('GET', '/users')).data.users.find((u) => u.email === `b${sfx}@t.ma`).id;
r = await ADM('POST', `/users/${uid}/actif`, { actif: false });
check('compte désactivé', r.status === 200);
check('… sa session est coupée', (await B('GET', '/me')).status === 401);
r = await client()('POST', '/login', { email: `b${sfx}@t.ma`, password: 'motdepasse2' });
check('… et il ne peut plus se connecter', r.status === 403);
await ADM('POST', `/users/${uid}/actif`, { actif: true });
check('réactivé : connexion possible', (await client()('POST', '/login', { email: `b${sfx}@t.ma`, password: 'motdepasse2' })).status === 200);
check('plus de route de suppression de compte', (await ADM('DELETE', `/users/${uid}`)).status === 404);

// --- limite de tentatives (60 essais simultanés)
const rs = await Promise.all(Array.from({ length: 40 }, () => client()('POST', '/admin-login', { password: 'faux', nom: 'x' })));
const n429 = rs.filter((x) => x.status === 429).length;
check('limite de tentatives respectée en simultané', n429 >= 25, `${n429} blocages sur 40`);

console.log(`\n${ok} réussis, ${ko} échoués`);
process.exit(ko ? 1 : 0);
