'use strict';
/* Nissae Souss — Suivi des projets (interface) — français / arabe (RTL)
   Les textes français servent de clés : t('Texte') renvoie la traduction arabe si la langue est « ar ». */

const $app = document.getElementById('app');
let ME = null;
let CUR = null; // projet affiché : { id, tab, D }
let USERS = [];
let LOGIN_MODE = 'connexion';
let MAILCFG = null; // true si l’envoi d’e-mails (mot de passe oublié) est configuré

/* ---------- Utilitaires ---------- */
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const U = (s) => `<bdi>${esc(s)}</bdi>`; // texte saisi par un utilisateur (isolé pour le sens de lecture)
const LTR = (s) => `<bdi dir="ltr">${esc(s)}</bdi>`; // e-mail, téléphone
const isAr = () => getLang() === 'ar';
const nlMsg = (n) => (isAr() ? tp('{n} nouveau(x) message(s)', n) : `${n} ${n > 1 ? 'nouveaux messages' : 'nouveau message'}`);
const who = (a) => (a === 'Bureau' ? t('Bureau') : typeof a === 'string' && a.startsWith('Bureau · ') ? t('Bureau') + ' · ' + a.slice(9) : a);
const nf = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 2 });
const money = (n) => nf.format(Number(n) || 0) + ' ' + t('DH');
const fmtDate = (d) => (d ? d.split('-').reverse().join('/') : '—');
const fmtDT = (iso) => {
  if (!iso) return '—';
  const d = new Date(iso);
  return d.toLocaleDateString('fr-FR') + t(' à ') + d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
};
const daysSince = (iso) => Math.floor((Date.now() - new Date(iso).getTime()) / 86400000);
const ago = (iso) => {
  const d = daysSince(iso);
  if (d <= 0) return t('aujourd’hui');
  if (d === 1) return t('hier');
  if (d < 30) return tp('il y a {n} jours', d);
  const m = Math.floor(d / 30);
  return m < 12 ? tp('il y a {n} mois', m) : t('il y a plus d’un an');
};
const val = (v) => (v === null || v === undefined || v === '' ? '—' : U(v));
const opts = (arr) => arr.map((x) => [x, tv(x)]);

function toast(msg) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.classList.add('on');
  clearTimeout(toast.h);
  toast.h = setTimeout(() => el.classList.remove('on'), 3200);
}

async function api(method, path, body, form) {
  const opt = { method, credentials: 'same-origin', headers: { 'X-Requested-With': 'fetch' } };
  if (form) opt.body = form;
  else if (body !== undefined) {
    opt.headers['Content-Type'] = 'application/json';
    opt.body = JSON.stringify(body);
  }
  let res;
  try {
    res = await fetch('/api' + path, opt);
  } catch {
    throw Object.assign(new Error(t('Connexion impossible. Vérifiez votre accès à Internet.')), { status: 0 });
  }
  let data = null;
  try {
    data = await res.json();
  } catch {
    /* pas de JSON */
  }
  if (!res.ok) throw Object.assign(new Error(tErr((data && data.error) || 'Une erreur est survenue.')), { status: res.status });
  return data;
}

const tagStatut = (s) =>
  `<span class="tag ${{ 'En cours': 'ok', 'Terminé': 'info', 'En pause': 'warn', 'Annulé': 'bad', 'En préparation': 'gris', 'Réalisée': 'ok', 'Prévue': 'gris', 'Reportée': 'warn', 'Annulée': 'bad' }[s] || ''}">${esc(tv(s))}</span>`;
const progBar = (p, label = true) =>
  `${label ? `<div class="prog-l"><span>${t('Avancement')}</span><b>${Number(p) || 0} %</b></div>` : ''}<div class="prog"><i style="width:${Math.min(100, Number(p) || 0)}%"></i></div>`;

/* ---------- Coquille ---------- */
function shell(inner, active) {
  const admin = ME.role === 'admin';
  const ar = isAr();
  const lk = (h, label, k) => `<a href="#/${h}" class="${active === k ? 'on' : ''}">${label}</a>`;
  $app.innerHTML = `
  <header class="topbar"><div class="in">
    <a class="brand" href="#/"><img class="logo-img" src="/logo-icon.png" alt=""><span>${t('Nissae Souss')}<small>${t('Suivi des projets')}</small></span></a>
    <nav class="nav">
      ${lk('', (admin ? t('Tableau de bord') : t('Mes projets')), 'home')}
      ${admin ? lk('membres', t('Responsables'), 'membres') + lk('activite', t('Activité récente'), 'activite') : ''}
    </nav>
    <div class="langsw" role="group" aria-label="Langue"><span class="gl">🌐</span><button data-act="lang" class="${ar ? '' : 'on'}" ${ar ? '' : 'aria-current="true"'} lang="fr">FR</button><button data-act="lang" class="${ar ? 'on' : ''}" ${ar ? 'aria-current="true"' : ''} lang="ar">عربية</button></div>
    <div class="usermenu">
      <button class="ubtn" data-act="menu" aria-haspopup="true"><span class="av">${esc((who(ME.nom) || '?').trim().charAt(0).toUpperCase())}</span><span class="un">${U(who(ME.nom))}</span><span class="car">▾</span></button>
      <div class="udrop" hidden>
        <div class="uhead"><b>${U(who(ME.nom))}</b><small>${admin ? t('Bureau') : t('Responsable')}</small></div>
        ${admin ? '' : `<button data-act="compte">${t('Mon compte')}</button>`}
        <button data-act="logout" class="out">${t('Déconnexion')}</button>
      </div>
    </div></div></header>
  <main>${inner}</main>`;
  window.scrollTo(0, 0);
}

/* ---------- Connexion ---------- */
function viewLogin(mode = 'connexion') {
  ME = null;
  LOGIN_MODE = mode;
  const ar = isAr();
  const tab = (k, label) => `<button type="button" class="${mode === k || (k === 'connexion' && mode === 'oubli') ? 'on' : ''}" data-act="loginmode" data-m="${k}">${label}</button>`;
  let form = '';
  if (mode === 'connexion')
    form = `<label>${t('Adresse e-mail')}<input name="email" type="email" autocomplete="username" required></label>
      <label>${t('Mot de passe')}<input name="password" type="password" autocomplete="current-password" required></label>
      <button class="btn" style="width:100%;margin-top:1rem">${t('Se connecter')}</button>
      <p style="text-align:center;margin:.8rem 0 0">${MAILCFG === false ? `<span class="hint">${t('Mot de passe oublié ? Contactez le bureau.')}</span>` : `<button type="button" class="lien" data-act="loginmode" data-m="oubli">${t('Mot de passe oublié ?')}</button>`}</p>
      <p style="text-align:center;margin:.6rem 0 0">${t('Première visite ?')} <button type="button" class="lien" data-act="loginmode" data-m="inscription">${t('Créer mon compte')}</button></p>`;
  else if (mode === 'oubli')
    form = `<p class="hint" style="margin:.2rem 0 0">${t('Saisissez l’adresse e-mail de votre compte. Nous vous enverrons un lien pour choisir un nouveau mot de passe.')}</p>
      <label>${t('Adresse e-mail')}<input name="email" type="email" autocomplete="username" required></label>
      <button class="btn" style="width:100%;margin-top:1rem">${t('Envoyer le lien')}</button>
      <p style="text-align:center;margin:.9rem 0 0"><button type="button" class="lien" data-act="loginmode" data-m="connexion">${t('Retour à la connexion')}</button></p>`;
  else if (mode === 'inscription')
    form = `<label>${t('Code d’accès de l’association')}<input name="code" type="password" autocomplete="off" required>
      <span class="hint">${t('Ce code vous a été remis par le bureau.')}</span></label>
      <label>${t('Nom complet')}<input name="nom" dir="auto" autocomplete="name" required maxlength="100"></label>
      <label>${t('Adresse e-mail')}<input name="email" type="email" autocomplete="username" required></label>
      <label>${t('Mot de passe')}<input name="password" type="password" autocomplete="new-password" minlength="8" required>
      <span class="hint">${t('8 caractères minimum.')}</span></label>
      <button class="btn" style="width:100%;margin-top:1rem">${t('Créer mon compte')}</button>
      <p style="text-align:center;margin:.9rem 0 0">${t('Déjà un compte ?')} <button type="button" class="lien" data-act="loginmode" data-m="connexion">${t('Se connecter')}</button></p>`;
  else
    form = `<label>${t('Votre nom')}<input name="nom" dir="auto" autocomplete="name" required maxlength="60"><span class="hint">${t('Il apparaîtra dans l’historique (décisions, remarques).')}</span></label>
      <label>${t('Mot de passe du bureau')}<input name="password" type="password" autocomplete="current-password" required></label>
      <button class="btn acc" style="width:100%;margin-top:1rem">${t('Accéder à tous les projets')}</button>`;
  $app.innerHTML = `
  <div class="login">
    <div class="login-lang"><button type="button" class="lien" data-act="lang" lang="${ar ? 'fr' : 'ar'}">${ar ? 'Français' : 'العربية'}</button></div>
    <div class="tete"><img class="logo-big" src="/logo.png" alt="${esc(t('Nissae Souss'))}"><h1>${t('Nissae Souss')}</h1>
      <p>${t('Association pour les femmes et les enfants · Taroudant')}</p><p><b>${t('Suivi des projets')}</b></p></div>
    <div class="card">
      <div class="seg">${tab('connexion', t('Responsable de projet'))}${tab('bureau', t('Bureau'))}</div>
      <form data-form="login" data-m="${mode === 'bureau' ? 'bureau' : mode}">${form}<div class="erreur hidden" id="err"></div></form>
    </div></div>`;
}

function viewReset(token) {
  ME = null;
  const ar = isAr();
  $app.innerHTML = `
  <div class="login">
    <div class="login-lang"><button type="button" class="lien" data-act="lang" lang="${ar ? 'fr' : 'ar'}">${ar ? 'Français' : 'العربية'}</button></div>
    <div class="tete"><img class="logo-big" src="/logo.png" alt="${esc(t('Nissae Souss'))}"><h1>${t('Nissae Souss')}</h1><p><b>${t('Suivi des projets')}</b></p></div>
    <div class="card">
      <h2>${t('Nouveau mot de passe')}</h2>
      <form data-form="reset" data-token="${esc(token)}">
        <label>${t('Nouveau mot de passe')}<input name="password" type="password" autocomplete="new-password" minlength="8" required><span class="hint">${t('8 caractères minimum.')}</span></label>
        <label>${t('Confirmer le mot de passe')}<input name="password2" type="password" autocomplete="new-password" minlength="8" required></label>
        <button class="btn" style="width:100%;margin-top:1rem">${t('Enregistrer le mot de passe')}</button>
        <div class="erreur hidden" id="err"></div>
      </form>
    </div></div>`;
}

/* ---------- Rappels ---------- */
function rappels(projects) {
  const h = ME.rappelHeures || 7;
  const l = projects.filter((p) => ['En cours', 'En préparation'].includes(p.statut) && Date.now() - new Date(p.updated_at) >= h * 3600000);
  return l.length ? `<div class="card rappel noprint"><h3>🔔 ${t('Projets sans mise à jour depuis {n} h', { n: h })}</h3><div class="liste">${l.map((p) => `<button type="button" class="item as-btn" data-act="open" data-id="${p.id}"><b>${U(p.titre)}</b><span>${ago(p.updated_at)}</span></button>`).join('')}</div></div>` : '';
}

/* ---------- Accueil ---------- */
async function viewHome() {
  const { projects } = await api('GET', '/projects');
  if (ME.role === 'admin') return viewDashboard(projects);

  const cartes = projects
    .map(
      (p) => `<button class="card projet" data-act="open" data-id="${p.id}">
      <div style="display:flex;justify-content:space-between;gap:.5rem;align-items:start"><h3>${U(p.titre)}</h3>${tagStatut(p.statut)}</div>
      <div class="meta"><span>${esc(tv(p.categorie))}</span>${p.lieu ? `<span>📍 ${U(p.lieu)}</span>` : ''}${p.demande_statut === 'en_attente' ? `<span class="tag warn">⏳ ${t('Suppression demandée')}</span>` : ''}${p.non_lus ? `<span class="tag nonlu">💬 ${nlMsg(p.non_lus)}</span>` : ''}</div>
      ${progBar(p.progression)}
      <div class="meta"><span>${t('Activités : {n}', { n: p.nb_activites })}</span><span>${t('Documents : {n}', { n: p.nb_documents })}</span><span>${t('Mis à jour {ago}', { ago: ago(p.updated_at) })}</span></div>
    </button>`
    )
    .join('');
  shell(
    `<div class="bar"><div><h1>${t('Mes projets')}</h1><p>${t('Vous seul(e) et le bureau voyez ces projets.')}</p></div>
      <button class="btn acc" data-act="newproject">${t('+ Nouveau projet')}</button></div>
    ${rappels(projects)}
    ${projects.length ? `<div class="grid g-projets">${cartes}</div>` : `<div class="card vide"><h2>${t('Aucun projet pour l’instant')}</h2><p>${t('Créez votre premier projet pour remplir sa fiche technique, suivre ses activités et son budget.')}</p><button class="btn acc" data-act="newproject">${t('+ Créer mon projet')}</button></div>`}`,
    'home'
  );
}

let FILTRES = { q: '', statut: '', cat: '', resp: '', tri: 'recent' };

function viewDashboard(projects) {
  window.__projects = projects;
  const actifs = projects.filter((p) => p.statut === 'En cours').length;
  const termines = projects.filter((p) => p.statut === 'Terminé').length;
  const inactifs = projects.filter((p) => ['En cours', 'En préparation'].includes(p.statut) && daysSince(p.updated_at) >= 30).length;
  const budget = projects.reduce((a, p) => a + (p.budget_prevu || 0), 0);
  const dep = projects.reduce((a, p) => a + (p.depenses || 0), 0);
  const pend = projects.filter((p) => p.demande_statut === 'en_attente');
  const nouveaux = projects.filter((p) => p.non_lus > 0);
  const resps = [...new Set(projects.map((p) => p.proprietaire))].sort();
  const cats = [...new Set(projects.map((p) => p.categorie))].sort();
  const opt = (arr, cur) => arr.map((x) => `<option value="${esc(x)}" ${x === cur ? 'selected' : ''}>${esc(tv(x))}</option>`).join('');
  shell(
    `<div class="bar"><div><h1>${t('Tableau de bord')}</h1><p>${t('Vue d’ensemble de tous les projets de l’association.')}</p></div></div>
    <div class="grid g-stats">
      <div class="card stat"><b>${projects.length}</b><span>${t('Projets')}</span></div>
      <div class="card stat"><b>${actifs}</b><span>${t('En cours')}</span></div>
      <div class="card stat"><b>${termines}</b><span>${t('Terminés')}</span></div>
      <div class="card stat"><b style="color:${inactifs ? 'var(--warn)' : 'var(--brand)'}">${inactifs}</b><span>${t('Sans mise à jour depuis 30 j')}</span></div>
      <div class="card stat"><b style="font-size:1.25rem;line-height:2.2rem">${money(budget)}</b><span>${t('Budget prévu')}</span></div>
      <div class="card stat"><b style="font-size:1.25rem;line-height:2.2rem">${money(dep)}</b><span>${t('Dépensé')}</span></div>
    </div>
    ${pend.length ? `<div class="card danger-card"><h3>🗑 ${t('Demandes de suppression en attente : {n}', { n: pend.length })}</h3><div class="liste">${pend.map((p) => `<button type="button" class="item as-btn" data-act="open" data-id="${p.id}"><span><b>${U(p.titre)}</b> · ${U(p.proprietaire)}</span><span class="tag bad">${t('Examiner')}</span></button>`).join('')}</div></div>` : ''}
    ${rappels(projects)}
    ${nouveaux.length ? `<div class="card nonlu-card"><h3>💬 ${t('Nouveaux messages des responsables : {n}', { n: nouveaux.reduce((a, p) => a + p.non_lus, 0) })}</h3><div class="liste">${nouveaux.map((p) => `<button type="button" class="item as-btn" data-act="open" data-id="${p.id}" data-tab="commentaires"><span><b>${U(p.titre)}</b> · ${U(p.proprietaire)}</span><span class="tag nonlu">${nlMsg(p.non_lus)}</span></button>`).join('')}</div></div>` : ''}
    <div class="filtres">
      <input type="search" dir="auto" id="f-q" placeholder="${esc(t('Rechercher un projet…'))}" value="${esc(FILTRES.q)}" aria-label="${esc(t('Rechercher'))}">
      <select id="f-statut" aria-label="${esc(t('Statut'))}"><option value="">${t('Tous les statuts')}</option>${opt(ME.listes.statutsProjet, FILTRES.statut)}</select>
      <select id="f-cat" aria-label="${esc(t('Catégorie'))}"><option value="">${t('Toutes les catégories')}</option>${opt(cats, FILTRES.cat)}</select>
      <select id="f-resp" aria-label="${esc(t('Responsable'))}"><option value="">${t('Tous les responsables')}</option>${opt(resps, FILTRES.resp)}</select>
      <select id="f-tri" aria-label="${esc(t('Tri'))}">
        <option value="recent" ${FILTRES.tri === 'recent' ? 'selected' : ''}>${t('Dernière mise à jour')}</option>
        <option value="ancien" ${FILTRES.tri === 'ancien' ? 'selected' : ''}>${t('Les moins à jour d’abord')}</option>
        <option value="prog" ${FILTRES.tri === 'prog' ? 'selected' : ''}>${t('Avancement')}</option>
        <option value="titre" ${FILTRES.tri === 'titre' ? 'selected' : ''}>${t('Titre (A–Z)')}</option>
      </select>
    </div>
    <div id="table-projets"></div>`,
    'home'
  );
  drawTable();
  for (const id of ['f-q', 'f-statut', 'f-cat', 'f-resp', 'f-tri'])
    document.getElementById(id).addEventListener(id === 'f-q' ? 'input' : 'change', () => {
      FILTRES = { q: val_('f-q'), statut: val_('f-statut'), cat: val_('f-cat'), resp: val_('f-resp'), tri: val_('f-tri') };
      drawTable();
    });
}
const val_ = (id) => document.getElementById(id).value;

function drawTable() {
  const f = FILTRES;
  let list = window.__projects.filter(
    (p) =>
      (!f.q || (p.titre + ' ' + (p.description || '') + ' ' + p.proprietaire + ' ' + (p.lieu || '')).toLowerCase().includes(f.q.toLowerCase())) &&
      (!f.statut || p.statut === f.statut) &&
      (!f.cat || p.categorie === f.cat) &&
      (!f.resp || p.proprietaire === f.resp)
  );
  const sorters = {
    recent: (a, b) => b.updated_at.localeCompare(a.updated_at),
    ancien: (a, b) => a.updated_at.localeCompare(b.updated_at),
    prog: (a, b) => b.progression - a.progression,
    titre: (a, b) => a.titre.localeCompare(b.titre, isAr() ? 'ar' : 'fr'),
  };
  list = list.sort(sorters[f.tri]);
  const el = document.getElementById('table-projets');
  if (!list.length) {
    el.innerHTML = `<div class="card vide">${window.__projects.length ? t('Aucun projet ne correspond à ces filtres.') : t('Aucun projet n’a encore été créé. Partagez le lien et le code d’accès aux responsables de projet.')}</div>`;
    return;
  }
  el.innerHTML = `<div class="scroll"><table class="tbl resp"><thead><tr><th>${t('Projet')}</th><th>${t('Responsable')}</th><th>${t('Statut')}</th><th style="min-width:130px">${t('Avancement')}</th><th>${t('Budget (dépensé / prévu)')}</th><th>${t('Dernière mise à jour')}</th></tr></thead><tbody>${list
    .map((p) => {
      const stale = ['En cours', 'En préparation'].includes(p.statut) && daysSince(p.updated_at) >= 30;
      const over = p.budget_prevu && p.depenses > p.budget_prevu;
      return `<tr class="clic" data-act="open" data-id="${p.id}">
      <td data-l="${esc(t('Projet'))}"><b>${U(p.titre)}</b><br><span class="hint">${esc(tv(p.categorie))}</span></td>
      <td data-l="${esc(t('Responsable'))}">${U(p.proprietaire)}</td>
      <td data-l="${esc(t('Statut'))}">${tagStatut(p.statut)}${p.demande_statut === 'en_attente' ? `<br><span class="tag bad">${t('Suppression demandée')}</span>` : ''}${p.non_lus ? `<br><span class="tag nonlu">💬 ${p.non_lus}</span>` : ''}</td>
      <td data-l="${esc(t('Avancement'))}">${progBar(p.progression, false)}<span class="hint">${p.progression} %</span></td>
      <td data-l="${esc(t('Budget'))}" class="${over ? 'neg' : ''}">${money(p.depenses)} / ${p.budget_prevu ? money(p.budget_prevu) : '—'}</td>
      <td data-l="${esc(t('Mise à jour'))}">${ago(p.updated_at)}${stale ? `<br><span class="tag warn">${t('À relancer')}</span>` : ''}</td></tr>`;
    })
    .join('')}</tbody></table></div>`;
}

/* Réduit les grosses photos (téléphone) avant l'envoi, pour tenir dans la limite de taille */
async function shrinkImages(fd) {
  for (const [k, v] of [...fd.entries()]) {
    if (!(v instanceof File) || !/^image\/(jpeg|png|webp)$/.test(v.type) || v.size < 700 * 1024) continue;
    try {
      const bmp = await createImageBitmap(v);
      const sc = Math.min(1, 1800 / Math.max(bmp.width, bmp.height));
      const cv = document.createElement('canvas');
      cv.width = Math.round(bmp.width * sc);
      cv.height = Math.round(bmp.height * sc);
      cv.getContext('2d').drawImage(bmp, 0, 0, cv.width, cv.height);
      const blob = await new Promise((res) => cv.toBlob(res, 'image/jpeg', 0.8));
      if (blob && blob.size < v.size) fd.set(k, new File([blob], v.name.replace(/\.[^.]+$/, '') + '.jpg', { type: 'image/jpeg' }));
    } catch {
      /* on envoie l'original */
    }
  }
  return fd;
}

/* ---------- Projet ---------- */
const FLAB = { type: 'Type', libelle: 'Libellé', categorie: 'Catégorie', montant: 'Montant', date: 'Date', justificatif: 'Référence du justificatif', justificatif_url: 'Lien du justificatif', nom_fichier: 'Pièce' };
function auditHtml(list) {
  if (!list.length) return '';
  const fv = (c) => (c.k === 'montant' ? (c.v == null ? '—' : money(c.v)) : c.k === 'type' ? esc(tv(c.v === 'depense' ? 'Dépense' : 'Recette')) : c.v == null ? '—' : U(c.v));
  const rows = list
    .map((a) => {
      const base = a.apres || a.avant || {};
      let detail = '';
      if (a.action === 'Modifiée') {
        detail = (a.changes || []).map((c) => `<li><b>${t(FLAB[c.k] || c.k)}</b> : <del>${fv({ k: c.k, v: c.av })}</del> → <ins>${fv({ k: c.k, v: c.ap })}</ins></li>`).join('');
        detail = detail ? `<ul>${detail}</ul>` : '';
      } else {
        detail = `<span class="hint">${base.type === 'recette' ? '+' : '−'} ${money(base.montant)}</span>`;
      }
      const old = a.ancienne_piece ? ` <a href="/api/files/ancienne/${a.id}" target="_blank" rel="noopener">📎 ${t('Ancienne pièce')}</a>` : '';
      return `<div class="item"><div class="corps"><div class="meta"><span class="tag ${a.action === 'Supprimée' ? 'bad' : a.action === 'Modifiée' ? 'warn' : 'ok'}">${t(a.action)}</span><b>${U(base.libelle || '')}</b><span>${U(who(a.acteur))}</span><span>${fmtDT(a.created_at)}</span></div>${detail}${old}</div></div>`;
    })
    .join('');
  return `<details class="audit noprint"><summary>🛡 ${t('Historique des opérations financières ({n})', { n: list.length })}</summary><p class="hint">${t('Chaque ajout, modification ou suppression est conservé avec les anciennes valeurs. Une opération supprimée est retirée des totaux mais reste visible ici.')}</p><div class="liste">${rows}</div></details>`;
}

function justifCell(x) {
  const l = [];
  if (x.fichier) l.push(`<a href="/api/files/finance/${x.id}" target="_blank" rel="noopener">📎 ${t('Voir la pièce')}</a>`);
  if (x.justificatif_url) l.push(`<a href="${esc(x.justificatif_url)}" target="_blank" rel="noopener noreferrer">🔗 ${t('Ouvrir le lien')}</a>`);
  if (!l.length) return `<span class="tag bad">${t('Justificatif manquant')}</span>`;
  if (x.justificatif) l.push(`<span class="hint">${U(x.justificatif)}</span>`);
  return l.join('<br>');
}

const TABS = [
  ['bilan', 'Bilan'],
  ['activites', 'Activités'],
  ['finances', 'Finances'],
  ['documents', 'Documents'],
  ['equipe', 'Équipe'],
  ['journal', 'Mises à jour'],
  ['commentaires', 'Remarques du bureau'],
];

let PENDING_TAB = null;
async function viewProject(id, tab) {
  if (!tab && PENDING_TAB) tab = PENDING_TAB;
  PENDING_TAB = null;
  if (!CUR || CUR.id !== id) CUR = { id, tab: 'bilan', D: null };
  if (tab && TABS.some((x) => x[0] === tab)) CUR.tab = tab;
  CUR.D = await api('GET', '/projects/' + id);
  drawProject();
}

function drawProject() {
  const { D } = CUR;
  const p = D.project;
  const canEdit = ME.role === 'membre';
  const stale = ['En cours', 'En préparation'].includes(p.statut) && daysSince(p.updated_at) >= 30;
  const dm = D.demande;
  let banner = '';
  if (dm && dm.statut === 'en_attente') {
    banner =
      ME.role === 'admin'
        ? `<div class="alerte danger-box"><b>🗑 ${t('Le responsable demande la suppression de ce projet.')}</b><p dir="auto">${t('Motif :')} ${esc(dm.motif)}</p><p class="hint">${t('Demande du {d}', { d: fmtDT(dm.created_at) })}</p><div class="noprint" style="display:flex;gap:.5rem;flex-wrap:wrap"><button class="btn danger" data-act="approvedel">${t('Approuver et supprimer')}</button><button class="btn sec" data-act="refusedel">${t('Refuser la demande')}</button></div></div>`
        : `<div class="alerte"><b>⏳ ${t('Suppression demandée — en attente de la validation du bureau.')}</b><p dir="auto">${t('Motif :')} ${esc(dm.motif)}</p><button class="btn sec sm noprint" data-act="cancelreq">${t('Annuler la demande')}</button></div>`;
  } else if (dm && dm.statut === 'refusee' && ME.role === 'membre') {
    banner = `<div class="alerte"><b>${t('Le bureau a refusé la demande de suppression.')}</b>${dm.note_bureau ? `<p dir="auto">${t('Réponse du bureau :')} ${esc(dm.note_bureau)}</p>` : ''}</div>`;
  }
  const counts = { activites: D.activites.length, finances: D.finances.length, documents: D.documents.length, equipe: D.equipe.length, journal: D.journal.length, commentaires: D.commentaires.length };
  shell(
    `<a class="retour" href="#/">${isAr() ? '→' : '←'} ${ME.role === 'admin' ? t('Tous les projets') : t('Mes projets')}</a>
    <div class="card">
      <div class="bar" style="margin-bottom:.6rem">
        <div><h1 style="margin-bottom:.3rem">${U(p.titre)}</h1>
          <div class="meta">${tagStatut(p.statut)}<span class="tag acc">${esc(tv(p.categorie))}</span>
          ${ME.role === 'admin' ? `<span>${t('Responsable :')} <b>${U(p.proprietaire)}</b>${p.proprietaire_email ? ' · ' + LTR(p.proprietaire_email) : ''}</span>` : ''}
          <span>${t('Mis à jour {ago}', { ago: ago(p.updated_at) })} (${fmtDT(p.updated_at)})</span></div></div>
        <div class="noprint" style="display:flex;gap:.5rem;flex-wrap:wrap">
          ${canEdit ? `<button class="btn acc" data-act="progress">${t('+ Mise à jour')}</button><button class="btn sec" data-act="editproject">${t('Modifier la fiche')}</button>` : ''}
          <button class="btn sec" data-act="print">${t('Imprimer')}</button>
          ${ME.role === 'admin' ? `<button class="btn danger" data-act="delproject">${t('Supprimer définitivement')}</button>` : D.demande && D.demande.statut === 'en_attente' ? '' : `<button class="btn danger" data-act="reqdelete">${t('Demander la suppression')}</button>`}
        </div></div>
      ${progBar(p.progression)}
      ${stale && ME.role === 'admin' ? `<div class="alerte">⚠ ${tp('Ce projet n’a pas été mis à jour depuis {n} jours.', daysSince(p.updated_at))}</div>` : ''}
    </div>
    ${banner}
    <div class="tabs noprint" role="tablist">${TABS.map(
      ([k, lab]) => `<button role="tab" class="${CUR.tab === k ? 'on' : ''}" data-act="tab" data-tab="${k}">${t(lab)}${counts[k] ? `<span class="n">${counts[k]}</span>` : ''}${k === 'commentaires' && D.non_lus ? `<span class="n nonlu">💬 ${D.non_lus}</span>` : ''}</button>`
    ).join('')}</div>
    <section class="panneau">${panel(CUR.tab, D, canEdit)}</section>`,
    'home'
  );
  window.scrollTo(0, 0);
  if (CUR.tab === 'commentaires') {
    if (D.non_lus) {
      D.non_lus = 0; // le badge disparaît au prochain affichage
      api('POST', `/projects/${CUR.id}/lu`).catch(() => {});
    }
    const cl = document.querySelector('.chat-list');
    if (cl) cl.scrollTop = cl.scrollHeight;
    const cp = document.querySelector('.chat-compose');
    if (cp) cp.scrollIntoView({ block: 'end' });
  }
}

function panel(tab, D, canEdit) {
  if (tab === 'bilan') return bilanHtml(D);
  const add = (sec, txt) => (canEdit ? `<button class="btn" data-act="add" data-sec="${sec}">+ ${txt}</button>` : '');
  const head = (title, btn) => `<div class="bar noprint"><h2>${title}</h2>${btn}</div>`;
  const actions = (sec, id, edit = true) =>
    canEdit ? `<div class="act">${edit ? `<button class="btn sec sm" data-act="edit" data-sec="${sec}" data-id="${id}">${t('Modifier')}</button>` : ''}<button class="btn danger sm" data-act="del" data-sec="${sec}" data-id="${id}">${t('Supprimer')}</button></div>` : '';
  const empty = (msg) => `<div class="card vide">${msg}</div>`;
  const arrow = isAr() ? '←' : '→';
  const p = D.project;

  if (tab === 'bilan') {
    const f = (l, v, large) => `<div class="${large ? 'large' : ''}"><dt>${t(l)}</dt><dd dir="auto">${val(v)}</dd></div>`;
    return `<div class="card"><dl class="fiche">
      ${f('Description', p.description, 1)}${f('Objectifs', p.objectifs, 1)}
      ${f('Public cible', p.public_cible)}${f('Lieu', p.lieu)}
      ${f('Bénéficiaires prévus', p.beneficiaires_prevus)}${f('Bénéficiaires atteints', p.beneficiaires_atteints)}
      ${f('Date de début', fmtDate(p.date_debut))}${f('Date de fin prévue', fmtDate(p.date_fin))}
      ${f('Budget prévu', p.budget_prevu != null ? money(p.budget_prevu) : null)}${f('Sources de financement', p.source_financement)}
      ${f('Partenaires', p.partenaires)}${f('Responsable du projet', p.responsable)}${f('Contact', p.contact)}
      ${f('Indicateurs de réussite', p.indicateurs, 1)}${f('Risques et difficultés', p.risques, 1)}
    </dl></div>`;
  }

  if (tab === 'activites') {
    return (
      head(t('Activités'), add('activites', t('Ajouter une activité'))) +
      (D.activites.length
        ? `<div class="liste">${D.activites
            .map(
              (a) => `<div class="item"><div class="corps"><b>${U(a.titre)}</b> ${tagStatut(a.statut)}
        <div class="meta"><span>📅 ${fmtDate(a.date_debut)}${a.date_fin ? ' ' + arrow + ' ' + fmtDate(a.date_fin) : ''}</span>${a.lieu ? `<span>📍 ${U(a.lieu)}</span>` : ''}${a.participants != null ? `<span>👥 ${t('{n} participant(s)', { n: a.participants })}</span>` : ''}</div>
        ${a.description ? `<p dir="auto">${esc(a.description)}</p>` : ''}</div>${actions('activites', a.id)}</div>`
            )
            .join('')}</div>`
        : empty(t('Aucune activité enregistrée.')))
    );
  }

  if (tab === 'finances') {
    const rec = D.finances.filter((x) => x.type === 'recette').reduce((a, x) => a + x.montant, 0);
    const dep = D.finances.filter((x) => x.type === 'depense').reduce((a, x) => a + x.montant, 0);
    const solde = rec - dep;
    const pct = p.budget_prevu ? Math.round((dep / p.budget_prevu) * 100) : null;
    return (
      head(t('Finances'), add('finances', t('Ajouter une opération'))) +
      `<div class="grid g-stats">
        <div class="card stat"><b style="font-size:1.25rem">${p.budget_prevu != null ? money(p.budget_prevu) : '—'}</b><span>${t('Budget prévu')}</span></div>
        <div class="card stat"><b style="font-size:1.25rem" class="pos">${money(rec)}</b><span>${t('Recettes')}</span></div>
        <div class="card stat"><b style="font-size:1.25rem" class="neg">${money(dep)}</b><span>${t('Dépenses')}${pct !== null ? t(' ({n} % du budget)', { n: pct }) : ''}</span></div>
        <div class="card stat"><b style="font-size:1.25rem" class="${solde < 0 ? 'neg' : 'pos'}">${money(solde)}</b><span>${t('Solde')}</span></div></div>
      ${pct !== null && pct > 100 ? `<div class="alerte">⚠ ${t('Les dépenses dépassent le budget prévu.')}</div>` : ''}` +
      (D.finances.length
        ? `<div class="scroll"><table class="tbl resp"><thead><tr><th>${t('Date')}</th><th>${t('Libellé')}</th><th>${t('Catégorie')}</th><th class="num">${t('Montant')}</th><th>${t('Justificatif')}</th>${canEdit ? '<th></th>' : ''}</tr></thead><tbody>${D.finances
            .map(
              (x) => `<tr><td data-l="${esc(t('Date'))}">${fmtDate(x.date)}</td><td data-l="${esc(t('Libellé'))}">${U(x.libelle)}</td><td data-l="${esc(t('Catégorie'))}">${val(x.categorie)}</td>
          <td data-l="${esc(t('Montant'))}" class="num ${x.type === 'recette' ? 'pos' : 'neg'}"><bdi>${x.type === 'recette' ? '+' : '−'} ${money(x.montant)}</bdi></td><td data-l="${esc(t('Justificatif'))}">${justifCell(x)}</td>
          ${canEdit ? `<td>${actions('finances', x.id)}</td>` : ''}</tr>`
            )
            .join('')}</tbody></table></div>`
        : empty(t('Aucune opération enregistrée.'))) +
      auditHtml(D.finances_audit || [])
    );
  }

  if (tab === 'documents') {
    return (
      head(t('Documents'), add('documents', t('Ajouter un document'))) +
      (D.documents.length
        ? `<div class="liste">${D.documents
            .map((d) => {
              const lien = [
                d.fichier ? `<span><a href="/api/files/${d.id}" target="_blank" rel="noopener">📎 ${U(d.nom_fichier || t('Télécharger'))}</a> <span class="hint">(${Math.max(1, Math.round((d.taille || 0) / 1024))} ${t('Ko')})</span></span>` : '',
                d.url ? `<span><a href="${esc(d.url)}" target="_blank" rel="noopener noreferrer">🔗 ${t('Ouvrir le lien')}</a></span>` : '',
              ].join('');
              return `<div class="item"><div class="corps"><b>${U(d.titre)}</b> <span class="tag">${esc(tv(d.type))}</span>
          <div class="meta">${lien}<span>${t('Ajouté par {a} le {d}', { a: U(who(d.auteur)), d: fmtDate((d.created_at || '').slice(0, 10)) })}</span></div></div>${actions('documents', d.id)}</div>`;
            })
            .join('')}</div>`
        : empty(t('Aucun document. Ajoutez la fiche technique, les conventions, les rapports, les factures…')))
    );
  }

  if (tab === 'equipe') {
    return (
      head(t('Équipe du projet'), add('equipe', t('Ajouter un membre'))) +
      (D.equipe.length
        ? `<div class="grid g-projets">${D.equipe
            .map(
              (m) => `<div class="card"><b>${U(m.nom)}</b><div class="meta"><span>${val(m.role)}</span></div>
        <div class="meta" style="margin-top:.4rem">${m.telephone ? `<span>📞 ${LTR(m.telephone)}</span>` : ''}${m.email ? `<span>✉ ${LTR(m.email)}</span>` : ''}</div>
        <div style="margin-top:.6rem">${actions('equipe', m.id)}</div></div>`
            )
            .join('')}</div>`
        : empty(t('Aucun membre d’équipe renseigné.')))
    );
  }

  if (tab === 'journal') {
    return (
      head(t('Mises à jour'), canEdit ? `<button class="btn" data-act="progress">${t('+ Ajouter une mise à jour')}</button>` : '') +
      (D.journal.length
        ? `<div class="liste">${D.journal
            .map(
              (j) => `<div class="item"><div class="corps"><div class="meta"><b>${U(who(j.auteur))}</b><span>${fmtDT(j.created_at)}</span>${j.progression != null ? `<span class="tag ok">${t('Avancement : {n} %', { n: j.progression })}</span>` : ''}</div><p dir="auto">${esc(j.texte)}</p></div></div>`
            )
            .join('')}</div>`
        : empty(t('Aucune mise à jour. Le responsable y raconte l’avancement du projet.')))
    );
  }

  // commentaires : conversation entre le bureau et le responsable (du plus ancien au plus récent)
  const mineRole = ME.role === 'admin' ? 'bureau' : 'membre';
  const todayS = new Date().toLocaleDateString('fr-FR');
  const yestS = new Date(Date.now() - 86400000).toLocaleDateString('fr-FR');
  let lastDay = '';
  const msgs = D.commentaires
    .map((c) => {
      const dt = new Date(c.created_at);
      const day = dt.toLocaleDateString('fr-FR');
      let sep = '';
      if (day !== lastDay) {
        lastDay = day;
        sep = `<div class="daysep"><span>${day === todayS ? t('Aujourd’hui') : day === yestS ? t('Hier') : day}</span></div>`;
      }
      const mine = c.role === mineRole;
      const bureau = c.role === 'bureau';
      return (
        sep +
        `<div class="msg ${mine ? 'mine' : 'other'} ${bureau ? 'bureau' : 'resp'}">
          <div class="msg-head"><span class="tag ${bureau ? 'acc' : 'ok'}">${bureau ? t('Bureau') : t('Responsable')}</span><b>${U(String(c.auteur || '').replace(/^Bureau · /, ''))}</b><time>${dt.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}</time>
          ${ME.role === 'admin' || mine ? `<button type="button" class="msg-del noprint" data-act="del" data-sec="commentaires" data-id="${c.id}" title="${esc(t('Supprimer'))}" aria-label="${esc(t('Supprimer'))}">✕</button>` : ''}</div>
          <div class="msg-body" dir="auto">${esc(c.texte)}</div></div>`
      );
    })
    .join('');
  return `<div class="bar noprint"><h2>${t('Remarques du bureau')}</h2></div>
    <div class="chat">
      <div class="chat-legend noprint"><span><span class="tag acc">${t('Bureau')}</span> ${t('Messages du bureau')}</span><span><span class="tag ok">${t('Responsable')}</span> ${t('Messages du responsable')}</span><span class="hint">${t('Du plus ancien au plus récent')}</span></div>
      <div class="chat-list">${msgs || `<div class="vide">${t('Aucune remarque pour le moment. Le bureau et le responsable peuvent échanger ici.')}</div>`}</div>
      <form class="chat-compose noprint" data-form="remark">
        <textarea name="texte" dir="auto" required maxlength="2000" rows="2" placeholder="${esc(t('Écrire un message…'))}" aria-label="${esc(t('Votre message *'))}"></textarea>
        <button class="btn">${t('Envoyer')}</button>
      </form>
    </div>`;
}

/* ---------- Formulaires (modale) ---------- */
function fieldHtml(f) {
  const v = f.v ?? '';
  const req = f.r ? ' required' : '';
  const hint = f.h ? `<span class="hint">${esc(f.h)}</span>` : '';
  let input;
  if (f.t === 'textarea') input = `<textarea name="${f.n}" dir="auto"${req} ${f.max ? `maxlength="${f.max}"` : ''}>${esc(v)}</textarea>`;
  else if (f.t === 'select') input = `<select name="${f.n}"${req}>${f.o.map((o) => { const [ov, ol] = Array.isArray(o) ? o : [o, o]; return `<option value="${esc(ov)}" ${ov === v ? 'selected' : ''}>${esc(ol)}</option>`; }).join('')}</select>`;
  else if (f.t === 'file') input = `<input type="file" name="${f.n}"${req} accept=".pdf,.jpg,.jpeg,.png,.webp,.gif,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.odt,.ods,.txt,.csv,.zip">`;
  else if (f.t === 'number') input = `<input name="${f.n}" type="number" inputmode="decimal" min="${f.min ?? 0}" ${f.max ? `max="${f.max}"` : ''} step="${f.step || 1}" value="${esc(v)}"${req}>`;
  else input = `<input name="${f.n}" type="${f.t || 'text'}" ${!f.t || f.t === 'text' ? 'dir="auto"' : ''} value="${esc(v)}"${req} ${f.t === 'url' ? 'placeholder="https://…"' : ''} maxlength="${f.max || 300}">`;
  return `<label>${esc(f.l)}${input}${hint}</label>`;
}

function openModal(title, fields, submitLabel, onSubmit, extraHtml = '') {
  closeModal();
  const ov = document.createElement('div');
  ov.className = 'overlay';
  ov.innerHTML = `<form class="modal" role="dialog" aria-modal="true" aria-label="${esc(title)}" novalidate>
    <h2>${esc(title)}</h2>${extraHtml}
    ${fields.map((f) => (f.cols ? `<div class="cols">${f.cols.map(fieldHtml).join('')}</div>` : fieldHtml(f))).join('')}
    <div class="erreur hidden"></div>
    <div class="pied"><button type="button" class="btn sec" data-close>${t('Annuler')}</button><button class="btn">${esc(submitLabel)}</button></div></form>`;
  document.body.appendChild(ov);
  const form = ov.querySelector('form');
  const err = ov.querySelector('.erreur');
  // Une fenêtre qui contient une saisie ne se ferme pas par un clic à côté ; Échap ou Annuler demandent confirmation.
  form.addEventListener('input', () => (ov.dataset.dirty = '1'));
  form.addEventListener('change', () => (ov.dataset.dirty = '1'));
  form.querySelector('[data-close]').onclick = () => tryClose();
  const first = form.querySelector('input,select,textarea');
  if (first) first.focus();
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!form.reportValidity()) return;
    const btn = form.querySelector('button:not([data-close])');
    btn.disabled = true;
    err.classList.add('hidden');
    try {
      await onSubmit(await shrinkImages(new FormData(form)));
      closeModal();
    } catch (ex) {
      if (ex.status === 401) return sessionExpired();
      err.textContent = ex.message;
      err.classList.remove('hidden');
      btn.disabled = false;
    }
  });
}
const closeModal = () => document.querySelectorAll('.overlay').forEach((o) => o.remove());
function tryClose() {
  const ov = document.querySelector('.overlay');
  if (!ov) return;
  if (ov.dataset.dirty && !confirm(t('Fermer sans enregistrer ? Ce que vous avez saisi sera perdu.'))) return;
  closeModal();
}
document.addEventListener('keydown', (e) => e.key === 'Escape' && tryClose());

const fdObj = (fd) => Object.fromEntries([...fd.entries()].filter(([, v]) => typeof v === 'string'));

function sessionExpired() {
  closeModal();
  toast(t('Session expirée. Veuillez vous reconnecter.'));
  viewLogin();
}

function projectFields(p = {}) {
  const OBL = ['description', 'objectifs', 'public_cible', 'beneficiaires_prevus', 'lieu', 'date_debut', 'date_fin', 'budget_prevu', 'responsable', 'contact'];
  return champsProjet(p).map((f) => {
    const m = (c) => (OBL.includes(c.n) ? { ...c, r: 1, l: c.l + ' *' } : c);
    return f.cols ? { cols: f.cols.map(m) } : m(f);
  });
}
function champsProjet(p) {
  const L = ME.listes;
  return [
    { n: 'titre', l: t('Titre du projet *'), r: 1, v: p.titre, max: 200 },
    { cols: [{ n: 'categorie', l: t('Catégorie'), t: 'select', o: opts(L.categories), v: p.categorie || 'Autre' }, { n: 'statut', l: t('Statut'), t: 'select', o: opts(L.statutsProjet), v: p.statut || 'En préparation' }] },
    { n: 'description', l: t('Description'), t: 'textarea', v: p.description, max: 4000 },
    { n: 'objectifs', l: t('Objectifs'), t: 'textarea', v: p.objectifs, max: 4000 },
    { n: 'public_cible', l: t('Public cible'), v: p.public_cible, h: t('Ex. : femmes rurales, enfants de 6 à 12 ans…'), max: 500 },
    { cols: [{ n: 'beneficiaires_prevus', l: t('Bénéficiaires prévus'), t: 'number', v: p.beneficiaires_prevus }, { n: 'beneficiaires_atteints', l: t('Bénéficiaires atteints'), t: 'number', v: p.beneficiaires_atteints }] },
    { n: 'lieu', l: t('Lieu'), v: p.lieu },
    { cols: [{ n: 'date_debut', l: t('Date de début'), t: 'date', v: p.date_debut }, { n: 'date_fin', l: t('Date de fin prévue'), t: 'date', v: p.date_fin }] },
    { cols: [{ n: 'budget_prevu', l: t('Budget prévu (DH)'), t: 'number', step: '0.01', v: p.budget_prevu }, { n: 'progression', l: t('Avancement (%)'), t: 'number', max: 100, v: p.progression ?? 0 }] },
    { n: 'source_financement', l: t('Sources de financement'), v: p.source_financement, h: t('Ex. : INDH, commune, dons, cotisations…'), max: 500 },
    { n: 'partenaires', l: t('Partenaires'), v: p.partenaires, max: 1000 },
    { cols: [{ n: 'responsable', l: t('Responsable du projet'), v: p.responsable }, { n: 'contact', l: t('Contact (téléphone / e-mail)'), v: p.contact }] },
    { n: 'indicateurs', l: t('Indicateurs de réussite'), t: 'textarea', v: p.indicateurs, max: 3000 },
    { n: 'risques', l: t('Risques et difficultés'), t: 'textarea', v: p.risques, max: 3000 },
  ];
}

const SEC = {
  activites: {
    nom: 'activité',
    fields: (a = {}) => [
      { n: 'titre', l: t('Titre de l’activité *'), r: 1, v: a.titre, max: 200 },
      { n: 'description', l: t('Description'), t: 'textarea', v: a.description },
      { cols: [{ n: 'statut', l: t('Statut'), t: 'select', o: opts(ME.listes.statutsActivite), v: a.statut || 'Prévue' }, { n: 'participants', l: t('Participants'), t: 'number', v: a.participants }] },
      { cols: [{ n: 'date_debut', l: t('Date de début'), t: 'date', v: a.date_debut }, { n: 'date_fin', l: t('Date de fin'), t: 'date', v: a.date_fin }] },
      { n: 'lieu', l: t('Lieu'), v: a.lieu },
    ],
  },
  finances: {
    nom: 'opération',
    fields: (x = {}) => [
      { n: 'type', l: t('Type'), t: 'select', o: [['depense', t('Dépense')], ['recette', t('Recette / financement reçu')]], v: x.type || 'depense' },
      { n: 'libelle', l: t('Libellé *'), r: 1, v: x.libelle, max: 200 },
      { cols: [{ n: 'montant', l: t('Montant (DH) *'), r: 1, t: 'number', step: '0.01', min: 0.01, v: x.montant }, { n: 'date', l: t('Date'), t: 'date', v: x.date }] },
      { n: 'categorie', l: t('Catégorie'), v: x.categorie, h: t('Ex. : matériel, transport, formation, subvention…') },
      { n: 'justificatif', l: t('Référence du justificatif'), v: x.justificatif, h: t('N° de chèque, de facture, de reçu…') },
      ...(ME.fichiers
        ? [{ n: 'file', l: t('Pièce justificative (chèque, facture, reçu…) *'), t: 'file', r: !x.fichier && !x.justificatif_url, h: x.fichier ? t('Un fichier est déjà joint. Choisissez-en un nouveau seulement pour le remplacer.') : t('Photo ou scan : PDF, image… ({n} Mo max)', { n: ME.max_mb }) }]
        : [{ n: 'justificatif_url', l: t('Lien vers la pièce justificative *'), t: 'url', r: !x.justificatif_url, v: x.justificatif_url, h: t('Le stockage de fichiers n’est pas activé : collez un lien (Google Drive…).') }]),
    ],
  },
  equipe: {
    nom: 'membre',
    fields: (m = {}) => [
      { n: 'nom', l: t('Nom *'), r: 1, v: m.nom },
      { n: 'role', l: t('Rôle dans le projet'), v: m.role, h: t('Ex. : animatrice, formatrice, bénévole…') },
      { cols: [{ n: 'telephone', l: t('Téléphone'), v: m.telephone }, { n: 'email', l: t('E-mail'), t: 'email', v: m.email }] },
    ],
  },
  commentaires: {
    nom: 'remarque',
    fields: () => [{ n: 'texte', l: t('Votre message *'), t: 'textarea', r: 1, max: 2000 }],
  },
};

async function refresh() {
  await viewProject(CUR.id);
}

/* ---------- Actions ---------- */
const ACT = {
  async loginmode(el) {
    viewLogin(el.dataset.m);
  },
  reload() {
    location.reload();
  },
  menu(el) {
    const d = el.parentNode.querySelector('.udrop');
    d.hidden = !d.hidden;
  },
  async lang(el) {
    if (el && el.classList.contains('on')) return;
    setLangPref(getLang() === 'ar' ? 'fr' : 'ar');
    closeModal();
    const rm = location.hash.match(/^#\/reinitialiser\/(.+)$/);
    if (!ME && rm) viewReset(rm[1]);
    else if (!ME) viewLogin(LOGIN_MODE);
    else await render();
  },
  async logout() {
    try {
      await api('POST', '/logout');
    } catch {
      /* ignoré */
    }
    CUR = null;
    viewLogin();
  },
  open(el) {
    CUR = null;
    PENDING_TAB = el.dataset.tab || null;
    location.hash = '#/projet/' + el.dataset.id;
  },
  tab(el) {
    CUR.tab = el.dataset.tab;
    drawProject();
  },
  print() {
    window.print();
  },
  newproject() {
    openModal(t('Nouveau projet'), projectFields(), t('Créer le projet'), async (fd) => {
      const r = await api('POST', '/projects', fdObj(fd));
      toast(t('Projet créé.'));
      CUR = null;
      location.hash = '#/projet/' + r.id;
    });
  },
  editproject() {
    openModal(t('Modifier la fiche technique'), projectFields(CUR.D.project), t('Enregistrer'), async (fd) => {
      await api('PUT', '/projects/' + CUR.id, fdObj(fd));
      toast(t('Fiche enregistrée.'));
      await refresh();
    });
  },
  progress() {
    openModal(
      t('Mise à jour du projet'),
      [
        { n: 'texte', l: t('Où en est le projet ? *'), t: 'textarea', r: 1, max: 3000, h: t('Ce qui a été fait, ce qui est prévu, les difficultés…') },
        { n: 'progression', l: t('Avancement global (%)'), t: 'number', max: 100, v: CUR.D.project.progression },
      ],
      t('Publier la mise à jour'),
      async (fd) => {
        await api('POST', `/projects/${CUR.id}/journal`, fdObj(fd));
        toast(t('Mise à jour enregistrée.'));
        CUR.tab = 'journal';
        await refresh();
      }
    );
  },
  gologin() {
    location.hash = '#/';
  },
  reqdelete() {
    openModal(
      t('Demander la suppression du projet'),
      [{ n: 'motif', l: t('Motif de la demande *'), t: 'textarea', r: 1, max: 1000, h: t('Le bureau examinera votre demande. Le projet reste visible jusqu’à sa décision.') }],
      t('Envoyer la demande'),
      async (fd) => {
        await api('POST', `/projects/${CUR.id}/deletion-request`, fdObj(fd));
        toast(t('Demande envoyée au bureau.'));
        await refresh();
      }
    );
  },
  async cancelreq() {
    if (!confirm(t('Annuler votre demande de suppression ?'))) return;
    await api('POST', `/projects/${CUR.id}/deletion-cancel`);
    toast(t('Demande annulée.'));
    await refresh();
  },
  async approvedel() {
    if (!confirm(t('Approuver la suppression du projet « {titre} » ? Le projet et toutes ses données seront supprimés définitivement.', { titre: CUR.D.project.titre }))) return;
    await api('POST', `/projects/${CUR.id}/deletion-decision`, { decision: 'approuver' });
    toast(t('Projet supprimé.'));
    CUR = null;
    location.hash = '#/';
  },
  refusedel() {
    openModal(
      t('Refuser la demande de suppression'),
      [{ n: 'note', l: t('Message au responsable (facultatif)'), t: 'textarea', max: 1000 }],
      t('Refuser la demande'),
      async (fd) => {
        await api('POST', `/projects/${CUR.id}/deletion-decision`, { decision: 'refuser', note: fd.get('note') });
        toast(t('Demande refusée.'));
        await refresh();
      }
    );
  },
  async delproject() {
    if (!confirm(t('Supprimer définitivement le projet « {titre} » et toutes ses données ? Cette action est irréversible.', { titre: CUR.D.project.titre }))) return;
    await api('DELETE', '/projects/' + CUR.id);
    toast(t('Projet supprimé.'));
    CUR = null;
    location.hash = '#/';
  },
  add(el) {
    const sec = el.dataset.sec;
    if (sec === 'documents') return docModal();
    const s = SEC[sec];
    openModal(t('Ajouter : {nom}', { nom: t(s.nom) }), s.fields(), t('Ajouter'), async (fd) => {
      await (sec === 'finances' ? api('POST', `/projects/${CUR.id}/${sec}`, undefined, fd) : api('POST', `/projects/${CUR.id}/${sec}`, fdObj(fd)));
      toast(t('Ajouté.'));
      await refresh();
    });
  },
  edit(el) {
    const sec = el.dataset.sec;
    const id = Number(el.dataset.id);
    const item = CUR.D[sec].find((x) => x.id === id);
    if (!item) return;
    if (sec === 'documents') return docModal(item);
    openModal(t('Modifier : {nom}', { nom: t(SEC[sec].nom) }), SEC[sec].fields(item), t('Enregistrer'), async (fd) => {
      await (sec === 'finances' ? api('PUT', `/projects/${CUR.id}/${sec}/${id}`, undefined, fd) : api('PUT', `/projects/${CUR.id}/${sec}/${id}`, fdObj(fd)));
      toast(t('Modifications enregistrées.'));
      await refresh();
    });
  },
  async del(el) {
    if (!confirm(t('Supprimer cet élément ?'))) return;
    await api('DELETE', `/projects/${CUR.id}/${el.dataset.sec}/${el.dataset.id}`);
    toast(t('Supprimé.'));
    await refresh();
  },
  compte() {
    openModal(
      t('Mon compte'),
      [
        { n: 'ancien', l: t('Mot de passe actuel'), t: 'password', r: 1 },
        { n: 'nouveau', l: t('Nouveau mot de passe'), t: 'password', r: 1, h: t('8 caractères minimum.') },
      ],
      t('Changer le mot de passe'),
      async (fd) => {
        await api('POST', '/me/password', fdObj(fd));
        toast(t('Mot de passe modifié.'));
      }
    );
  },
  resetpw(el) {
    openModal(
      t('Nouveau mot de passe pour {nom}', { nom: el.dataset.nom }),
      [{ n: 'password', l: t('Nouveau mot de passe'), t: 'text', r: 1, h: t('8 caractères minimum. Communiquez-le à la personne, qui pourra ensuite le changer.') }],
      t('Réinitialiser'),
      async (fd) => {
        await api('POST', `/users/${el.dataset.id}/password`, fdObj(fd));
        toast(t('Mot de passe réinitialisé.'));
      }
    );
  },
  async toggleactif(el) {
    const to = el.dataset.to === '1';
    if (!to && !confirm(t('Désactiver le compte de {nom} ? Cette personne ne pourra plus se connecter, mais ses projets et ses données sont conservés.', { nom: el.dataset.nom }))) return;
    await api('POST', `/users/${el.dataset.id}/actif`, { actif: to });
    toast(to ? t('Compte réactivé.') : t('Compte désactivé.'));
    viewMembers();
  },
};

function docModal(item) {
  const L = ME.listes;
  const editing = !!item;
  const hasFile = editing && item.fichier;
  const fields = [
    { n: 'titre', l: t('Titre du document *'), r: 1, v: item?.titre, max: 200 },
    { n: 'type', l: t('Type de document'), t: 'select', o: opts(L.typesDoc), v: item?.type || 'Autre' },
    { n: 'url', l: t('Lien (Google Drive, OneDrive…)'), t: 'url', v: item?.url, r: !ME.fichiers && !hasFile, h: ME.fichiers || hasFile ? t('Facultatif si un fichier est joint.') : t('Le lien doit permettre à l’équipe et au bureau d’ouvrir le document.') },
  ];
  if (!editing && ME.fichiers) fields.push({ n: 'file', l: t('Ou déposer un fichier ({n} Mo max)', { n: ME.max_mb }), t: 'file', h: t('PDF, images, Word, Excel, PowerPoint, texte, CSV, ZIP.') });
  const extra = !editing && ME.fichiers ? `<p class="hint">${t('Ajoutez un fichier, un lien, ou les deux : au moins l’un des deux est obligatoire.')}</p>` : '';
  openModal(editing ? t('Modifier le document') : t('Ajouter un document'), fields, editing ? t('Enregistrer') : t('Ajouter'), async (fd) => {
    const file = fd.get('file');
    const withFile = !!(file && file.name);
    const url = String(fd.get('url') || '').trim();
    if (!withFile && !url && !hasFile) throw new Error(t('Ajoutez un fichier ou un lien : l’un des deux est obligatoire.'));
    if (editing) {
      await api('PUT', `/projects/${CUR.id}/documents/${item.id}`, fdObj(fd));
    } else if (withFile) {
      const form = new FormData();
      form.append('file', file);
      form.append('titre', fd.get('titre'));
      form.append('type', fd.get('type'));
      form.append('url', url);
      await api('POST', `/projects/${CUR.id}/upload`, undefined, form);
    } else {
      await api('POST', `/projects/${CUR.id}/documents`, fdObj(fd));
    }
    toast(t('Document enregistré.'));
    await refresh();
  }, extra);
}

/* ---------- Pages du bureau ---------- */
async function viewMembers() {
  const { users } = await api('GET', '/users');
  shell(
    `<div class="bar"><div><h1>${t('Responsables de projet')}</h1><p>${t('{n} compte(s) créé(s) avec le code d’accès.', { n: users.length })}</p></div></div>
    ${users.length ? `<div class="scroll"><table class="tbl resp"><thead><tr><th>${t('Nom')}</th><th>${t('E-mail')}</th><th>${t('Projets')}</th><th>${t('Inscrit le')}</th><th></th></tr></thead><tbody>${users
      .map(
        (u) => `<tr><td data-l="${esc(t('Nom'))}"><b>${U(u.nom)}</b>${u.actif ? '' : ` <span class="tag bad">${t('Désactivé')}</span>`}</td><td data-l="${esc(t('E-mail'))}">${LTR(u.email)}</td><td data-l="${esc(t('Projets'))}">${u.nb_projets}</td><td data-l="${esc(t('Inscrit le'))}">${fmtDate(u.created_at.slice(0, 10))}</td>
      <td><div class="act"><button class="btn sec sm" data-act="resetpw" data-id="${u.id}" data-nom="${esc(u.nom)}">${t('Mot de passe')}</button> <button class="btn ${u.actif ? 'danger' : 'sec'} sm" data-act="toggleactif" data-id="${u.id}" data-nom="${esc(u.nom)}" data-to="${u.actif ? 0 : 1}">${u.actif ? t('Désactiver') : t('Réactiver')}</button></div></td></tr>`
      )
      .join('')}</tbody></table></div>` : `<div class="card vide">${t('Personne ne s’est encore inscrit.')}</div>`}`,
    'membres'
  );
}

async function viewActivity() {
  const { historique } = await api('GET', '/historique');
  shell(
    `<div class="bar"><div><h1>${t('Activité récente')}</h1><p>${t('Les 60 dernières modifications, tous projets confondus.')}</p></div></div>
    ${historique.length ? `<div class="liste">${historique
      .map(
        (h) => `<div class="item"><div class="corps"><div class="meta"><b>${U(who(h.acteur))}</b><span>${fmtDT(h.created_at)}</span></div>
      <p><b>${esc(tv(h.action))}</b>${h.projet_titre ? ` · ${h.project_id ? `<a href="#/projet/${h.project_id}">${U(h.projet_titre)}</a>` : U(h.projet_titre)}` : ''}${h.detail ? `<br><span class="hint">${U(tdet(h.detail))}</span>` : ''}</p></div></div>`
      )
      .join('')}</div>` : `<div class="card vide">${t('Aucune activité pour le moment.')}</div>`}`,
    'activite'
  );
}

/* ---------- Événements ---------- */
document.addEventListener('click', async (e) => {
  if (!e.target.closest('.usermenu')) document.querySelectorAll('.udrop').forEach((d) => (d.hidden = true));
  const el = e.target.closest('[data-act]');
  if (!el || !ACT[el.dataset.act]) return;
  try {
    await ACT[el.dataset.act](el);
  } catch (ex) {
    if (ex.status === 401) return sessionExpired();
    toast(ex.message);
  }
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && (e.ctrlKey || e.metaKey) && e.target.matches && e.target.matches('.chat-compose textarea')) e.target.form.requestSubmit();
});

document.addEventListener('submit', async (e) => {
  const rf = e.target.closest('form[data-form="remark"]');
  if (rf) {
    e.preventDefault();
    const texte = rf.querySelector('textarea').value.trim();
    if (!texte) return;
    const rb = rf.querySelector('button');
    rb.disabled = true;
    try {
      await api('POST', `/projects/${CUR.id}/commentaires`, { texte });
      await refresh();
    } catch (ex) {
      if (ex.status === 401) return sessionExpired();
      toast(ex.message);
      rb.disabled = false;
    }
    return;
  }
  const form = e.target.closest('form[data-form="login"], form[data-form="reset"]');
  if (!form) return;
  e.preventDefault();
  const err = form.querySelector('#err');
  const btn = form.querySelector('.btn');
  const body = fdObj(new FormData(form));
  const m = form.dataset.m;
  btn.disabled = true;
  err.classList.add('hidden');
  try {
    if (form.dataset.form === 'reset') {
      if (body.password !== body.password2) throw new Error(t('Les deux mots de passe ne sont pas identiques.'));
      await api('POST', '/reset-password', { token: form.dataset.token, password: body.password });
      form.innerHTML = `<div class="ok-box">${t('Votre mot de passe a été modifié. Vous pouvez maintenant vous connecter.')}</div><button type="button" class="btn" style="width:100%;margin-top:1rem" data-act="gologin">${t('Se connecter')}</button>`;
      return;
    }
    if (m === 'oubli') {
      await api('POST', '/forgot-password', { email: body.email, lang: getLang() });
      form.innerHTML = `<div class="ok-box">${t('Si un compte existe avec cette adresse, un e-mail vient d’être envoyé. Le lien est valable 1 heure. Pensez à vérifier vos courriers indésirables.')}</div><p style="text-align:center;margin:.9rem 0 0"><button type="button" class="lien" data-act="loginmode" data-m="connexion">${t('Retour à la connexion')}</button></p>`;
      return;
    }
    await api('POST', m === 'bureau' ? '/admin-login' : m === 'inscription' ? '/register' : '/login', body);
    ME = await api('GET', '/me');
    location.hash = '#/';
    await render();
  } catch (ex) {
    err.textContent = ex.message;
    err.classList.remove('hidden');
    btn.disabled = false;
  }
});

/* ---------- Routeur ---------- */
async function render() {
  try {
    const route0 = location.hash.replace(/^#\/?/, '').split('/');
    if (route0[0] === 'reinitialiser' && route0[1]) return viewReset(route0[1]);
    if (!ME) {
      try {
        ME = await api('GET', '/me');
      } catch (ex) {
        if (ex.status === 401) return viewLogin();
        throw ex;
      }
    }
    const [r, a, b] = location.hash.replace(/^#\/?/, '').split('/');
    if (r === 'projet' && /^\d+$/.test(a || '')) return await viewProject(Number(a), b);
    if (r === 'membres' && ME.role === 'admin') return await viewMembers();
    if (r === 'activite' && ME.role === 'admin') return await viewActivity();
    CUR = null;
    return await viewHome();
  } catch (ex) {
    if (ex.status === 401) return sessionExpired();
    if (ex.status === 404 && CUR) {
      CUR = null;
      toast(t('Projet introuvable.'));
      location.hash = '#/';
      return;
    }
    $app.innerHTML = `<div class="login"><div class="card"><h2>${t('Oups')}</h2><p>${esc(ex.message)}</p><button class="btn" data-act="reload">${t('Recharger')}</button></div></div>`;
  }
}
window.addEventListener('hashchange', render);
api('GET', '/config')
  .then((c) => {
    MAILCFG = !!c.reset;
  })
  .catch(() => {})
  .finally(render);