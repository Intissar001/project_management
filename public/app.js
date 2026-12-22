'use strict';
/* Nissae Souss — Suivi des projets (interface) */

const $app = document.getElementById('app');
let ME = null;
let CUR = null; // projet affiché : { id, tab, D }
let USERS = [];

/* ---------- Utilitaires ---------- */
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const nf = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 2 });
const money = (n) => nf.format(Number(n) || 0) + ' DH';
const fmtDate = (d) => (d ? d.split('-').reverse().join('/') : '—');
const fmtDT = (iso) => {
  if (!iso) return '—';
  const d = new Date(iso);
  return d.toLocaleDateString('fr-FR') + ' à ' + d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
};
const daysSince = (iso) => Math.floor((Date.now() - new Date(iso).getTime()) / 86400000);
const ago = (iso) => {
  const d = daysSince(iso);
  if (d <= 0) return 'aujourd’hui';
  if (d === 1) return 'hier';
  if (d < 30) return `il y a ${d} jours`;
  const m = Math.floor(d / 30);
  return m < 12 ? `il y a ${m} mois` : 'il y a plus d’un an';
};
const val = (v) => (v === null || v === undefined || v === '' ? '—' : esc(v));

function toast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.classList.add('on');
  clearTimeout(toast.h);
  toast.h = setTimeout(() => t.classList.remove('on'), 3200);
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
    throw Object.assign(new Error('Connexion impossible. Vérifiez votre accès à Internet.'), { status: 0 });
  }
  let data = null;
  try {
    data = await res.json();
  } catch {
    /* pas de JSON */
  }
  if (!res.ok) throw Object.assign(new Error((data && data.error) || 'Une erreur est survenue.'), { status: res.status });
  return data;
}

const tagStatut = (s) =>
  `<span class="tag ${{ 'En cours': 'ok', 'Terminé': 'info', 'En pause': 'warn', 'Annulé': 'bad', 'En préparation': 'gris', 'Réalisée': 'ok', 'Prévue': 'gris', 'Reportée': 'warn', 'Annulée': 'bad' }[s] || ''}">${esc(s)}</span>`;
const progBar = (p, label = true) =>
  `${label ? `<div class="prog-l"><span>Avancement</span><b>${Number(p) || 0} %</b></div>` : ''}<div class="prog"><i style="width:${Math.min(100, Number(p) || 0)}%"></i></div>`;

/* ---------- Coquille ---------- */
function shell(inner, active) {
  const admin = ME.role === 'admin';
  const lk = (h, t, k) => `<a href="#/${h}" class="${active === k ? 'on' : ''}">${t}</a>`;
  $app.innerHTML = `
  <header class="topbar"><div class="in">
    <a class="brand" href="#/"><span class="logo">N</span><span>Nissae Souss<small>Suivi des projets</small></span></a>
    <nav class="nav">
      ${lk('', admin ? 'Tableau de bord' : 'Mes projets', 'home')}
      ${admin ? lk('membres', 'Responsables', 'membres') + lk('activite', 'Activité récente', 'activite') : ''}
      <span class="who">${esc(ME.nom)}</span>
      ${admin ? '' : '<button data-act="compte">Mon compte</button>'}
      <button data-act="logout">Déconnexion</button>
    </nav></div></header>
  <main>${inner}</main>`;
  window.scrollTo(0, 0);
}

/* ---------- Connexion ---------- */
function viewLogin(mode = 'connexion') {
  ME = null;
  const tab = (k, t) => `<button type="button" class="${mode === k ? 'on' : ''}" data-act="loginmode" data-m="${k}">${t}</button>`;
  let form = '';
  if (mode === 'connexion')
    form = `<label>Adresse e-mail<input name="email" type="email" autocomplete="username" required></label>
      <label>Mot de passe<input name="password" type="password" autocomplete="current-password" required></label>
      <button class="btn" style="width:100%;margin-top:1rem">Se connecter</button>
      <p style="text-align:center;margin:.9rem 0 0">Première visite ? <button type="button" class="lien" data-act="loginmode" data-m="inscription">Créer mon compte</button></p>`;
  else if (mode === 'inscription')
    form = `<label>Code d’accès de l’association<input name="code" type="password" autocomplete="off" required>
      <span class="hint">Ce code vous a été remis par le bureau.</span></label>
      <label>Nom complet<input name="nom" autocomplete="name" required maxlength="100"></label>
      <label>Adresse e-mail<input name="email" type="email" autocomplete="username" required></label>
      <label>Mot de passe<input name="password" type="password" autocomplete="new-password" minlength="8" required>
      <span class="hint">8 caractères minimum.</span></label>
      <button class="btn" style="width:100%;margin-top:1rem">Créer mon compte</button>
      <p style="text-align:center;margin:.9rem 0 0">Déjà un compte ? <button type="button" class="lien" data-act="loginmode" data-m="connexion">Se connecter</button></p>`;
  else
    form = `<label>Mot de passe du bureau<input name="password" type="password" autocomplete="current-password" required></label>
      <button class="btn acc" style="width:100%;margin-top:1rem">Accéder à tous les projets</button>`;
  $app.innerHTML = `
  <div class="login">
    <div class="tete"><div class="logo">N</div><h1>Nissae Souss</h1>
      <p>Association pour les femmes et les enfants · Taroudant</p><p><b>Suivi des projets</b></p></div>
    <div class="card">
      <div class="seg">${tab('connexion', 'Responsable de projet')}${tab('bureau', 'Bureau')}</div>
      <form data-form="login" data-m="${mode === 'bureau' ? 'bureau' : mode}">${form}<div class="erreur hidden" id="err"></div></form>
    </div></div>`;
}

/* ---------- Accueil ---------- */
async function viewHome() {
  const { projects } = await api('GET', '/projects');
  if (ME.role === 'admin') return viewDashboard(projects);

  const cartes = projects
    .map(
      (p) => `<button class="card projet" data-act="open" data-id="${p.id}">
      <div style="display:flex;justify-content:space-between;gap:.5rem;align-items:start"><h3>${esc(p.titre)}</h3>${tagStatut(p.statut)}</div>
      <div class="meta"><span>${esc(p.categorie)}</span>${p.lieu ? `<span>📍 ${esc(p.lieu)}</span>` : ''}</div>
      ${progBar(p.progression)}
      <div class="meta"><span>${p.nb_activites} activité(s)</span><span>${p.nb_documents} document(s)</span><span>Mis à jour ${ago(p.updated_at)}</span></div>
    </button>`
    )
    .join('');
  shell(
    `<div class="bar"><div><h1>Mes projets</h1><p>Vous seul(e) et le bureau voyez ces projets.</p></div>
      <button class="btn acc" data-act="newproject">+ Nouveau projet</button></div>
    ${projects.length ? `<div class="grid g-projets">${cartes}</div>` : `<div class="card vide"><h2>Aucun projet pour l’instant</h2><p>Créez votre premier projet pour remplir sa fiche technique, suivre ses activités et son budget.</p><button class="btn acc" data-act="newproject">+ Créer mon projet</button></div>`}`,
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
  const resps = [...new Set(projects.map((p) => p.proprietaire))].sort();
  const cats = [...new Set(projects.map((p) => p.categorie))].sort();
  const opt = (arr, cur) => arr.map((x) => `<option ${x === cur ? 'selected' : ''}>${esc(x)}</option>`).join('');
  shell(
    `<div class="bar"><div><h1>Tableau de bord</h1><p>Vue d’ensemble de tous les projets de l’association.</p></div></div>
    <div class="grid g-stats">
      <div class="card stat"><b>${projects.length}</b><span>Projets</span></div>
      <div class="card stat"><b>${actifs}</b><span>En cours</span></div>
      <div class="card stat"><b>${termines}</b><span>Terminés</span></div>
      <div class="card stat"><b style="color:${inactifs ? 'var(--warn)' : 'var(--brand)'}">${inactifs}</b><span>Sans mise à jour depuis 30 j</span></div>
      <div class="card stat"><b style="font-size:1.25rem;line-height:2.2rem">${money(budget)}</b><span>Budget prévu</span></div>
      <div class="card stat"><b style="font-size:1.25rem;line-height:2.2rem">${money(dep)}</b><span>Dépensé</span></div>
    </div>
    <div class="filtres">
      <input type="search" id="f-q" placeholder="Rechercher un projet…" value="${esc(FILTRES.q)}" aria-label="Rechercher">
      <select id="f-statut" aria-label="Statut"><option value="">Tous les statuts</option>${opt(ME.listes.statutsProjet, FILTRES.statut)}</select>
      <select id="f-cat" aria-label="Catégorie"><option value="">Toutes les catégories</option>${opt(cats, FILTRES.cat)}</select>
      <select id="f-resp" aria-label="Responsable"><option value="">Tous les responsables</option>${opt(resps, FILTRES.resp)}</select>
      <select id="f-tri" aria-label="Tri">
        <option value="recent" ${FILTRES.tri === 'recent' ? 'selected' : ''}>Dernière mise à jour</option>
        <option value="ancien" ${FILTRES.tri === 'ancien' ? 'selected' : ''}>Les moins à jour d’abord</option>
        <option value="prog" ${FILTRES.tri === 'prog' ? 'selected' : ''}>Avancement</option>
        <option value="titre" ${FILTRES.tri === 'titre' ? 'selected' : ''}>Titre (A–Z)</option>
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
    titre: (a, b) => a.titre.localeCompare(b.titre, 'fr'),
  };
  list = list.sort(sorters[f.tri]);
  const el = document.getElementById('table-projets');
  if (!list.length) {
    el.innerHTML = `<div class="card vide">${window.__projects.length ? 'Aucun projet ne correspond à ces filtres.' : 'Aucun projet n’a encore été créé. Partagez le lien et le code d’accès aux responsables de projet.'}</div>`;
    return;
  }
  el.innerHTML = `<div class="scroll"><table class="tbl resp"><thead><tr><th>Projet</th><th>Responsable</th><th>Statut</th><th style="min-width:130px">Avancement</th><th>Budget (dépensé / prévu)</th><th>Dernière mise à jour</th></tr></thead><tbody>${list
    .map((p) => {
      const stale = ['En cours', 'En préparation'].includes(p.statut) && daysSince(p.updated_at) >= 30;
      const over = p.budget_prevu && p.depenses > p.budget_prevu;
      return `<tr class="clic" data-act="open" data-id="${p.id}">
      <td data-l="Projet"><b>${esc(p.titre)}</b><br><span class="hint">${esc(p.categorie)}</span></td>
      <td data-l="Responsable">${esc(p.proprietaire)}</td>
      <td data-l="Statut">${tagStatut(p.statut)}</td>
      <td data-l="Avancement">${progBar(p.progression, false)}<span class="hint">${p.progression} %</span></td>
      <td data-l="Budget" class="${over ? 'neg' : ''}">${money(p.depenses)} / ${p.budget_prevu ? money(p.budget_prevu) : '—'}</td>
      <td data-l="Mise à jour">${ago(p.updated_at)}${stale ? '<br><span class="tag warn">À relancer</span>' : ''}</td></tr>`;
    })
    .join('')}</tbody></table></div>`;
}

/* ---------- Projet ---------- */
const TABS = [
  ['fiche', 'Fiche technique'],
  ['activites', 'Activités'],
  ['finances', 'Finances'],
  ['documents', 'Documents'],
  ['equipe', 'Équipe'],
  ['journal', 'Suivi'],
  ['commentaires', 'Remarques du bureau'],
];

async function viewProject(id, tab) {
  if (!CUR || CUR.id !== id) CUR = { id, tab: 'fiche', D: null };
  if (tab && TABS.some((t) => t[0] === tab)) CUR.tab = tab;
  CUR.D = await api('GET', '/projects/' + id);
  drawProject();
}

function drawProject() {
  const { D } = CUR;
  const p = D.project;
  const canEdit = ME.role === 'membre';
  const stale = ['En cours', 'En préparation'].includes(p.statut) && daysSince(p.updated_at) >= 30;
  const counts = { activites: D.activites.length, finances: D.finances.length, documents: D.documents.length, equipe: D.equipe.length, journal: D.journal.length, commentaires: D.commentaires.length };
  shell(
    `<a class="retour" href="#/">← ${ME.role === 'admin' ? 'Tous les projets' : 'Mes projets'}</a>
    <div class="card">
      <div class="bar" style="margin-bottom:.6rem">
        <div><h1 style="margin-bottom:.3rem">${esc(p.titre)}</h1>
          <div class="meta">${tagStatut(p.statut)}<span class="tag acc">${esc(p.categorie)}</span>
          ${ME.role === 'admin' ? `<span>Responsable : <b>${esc(p.proprietaire)}</b>${p.proprietaire_email ? ' · ' + esc(p.proprietaire_email) : ''}</span>` : ''}
          <span>Mis à jour ${ago(p.updated_at)} (${fmtDT(p.updated_at)})</span></div></div>
        <div class="noprint" style="display:flex;gap:.5rem;flex-wrap:wrap">
          ${canEdit ? '<button class="btn acc" data-act="progress">+ Mise à jour</button><button class="btn sec" data-act="editproject">Modifier la fiche</button>' : ''}
          <button class="btn sec" data-act="print">Imprimer</button>
          <button class="btn danger" data-act="delproject">Supprimer</button>
        </div></div>
      ${progBar(p.progression)}
      ${stale && ME.role === 'admin' ? `<div class="alerte">⚠ Ce projet n’a pas été mis à jour depuis ${daysSince(p.updated_at)} jours.</div>` : ''}
    </div>
    <div class="tabs noprint" role="tablist">${TABS.map(
      ([k, t]) => `<button role="tab" class="${CUR.tab === k ? 'on' : ''}" data-act="tab" data-tab="${k}">${t}${counts[k] ? `<span class="n">${counts[k]}</span>` : ''}</button>`
    ).join('')}</div>
    <section class="panneau">${panel(CUR.tab, D, canEdit)}</section>`,
    'home'
  );
  window.scrollTo(0, 0);
}

function panel(tab, D, canEdit) {
  const add = (sec, txt) => (canEdit ? `<button class="btn" data-act="add" data-sec="${sec}">+ ${txt}</button>` : '');
  const head = (t, btn) => `<div class="bar noprint"><h2>${t}</h2>${btn}</div>`;
  const actions = (sec, id, edit = true) =>
    canEdit ? `<div class="act">${edit ? `<button class="btn sec sm" data-act="edit" data-sec="${sec}" data-id="${id}">Modifier</button>` : ''}<button class="btn danger sm" data-act="del" data-sec="${sec}" data-id="${id}">Supprimer</button></div>` : '';
  const empty = (t) => `<div class="card vide">${t}</div>`;
  const p = D.project;

  if (tab === 'fiche') {
    const f = (l, v, large) => `<div class="${large ? 'large' : ''}"><dt>${l}</dt><dd>${val(v)}</dd></div>`;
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
      head('Activités', add('activites', 'Ajouter une activité')) +
      (D.activites.length
        ? `<div class="liste">${D.activites
            .map(
              (a) => `<div class="item"><div class="corps"><b>${esc(a.titre)}</b> ${tagStatut(a.statut)}
        <div class="meta"><span>📅 ${fmtDate(a.date_debut)}${a.date_fin ? ' → ' + fmtDate(a.date_fin) : ''}</span>${a.lieu ? `<span>📍 ${esc(a.lieu)}</span>` : ''}${a.participants != null ? `<span>👥 ${a.participants} participant(s)</span>` : ''}</div>
        ${a.description ? `<p>${esc(a.description)}</p>` : ''}</div>${actions('activites', a.id)}</div>`
            )
            .join('')}</div>`
        : empty('Aucune activité enregistrée.'))
    );
  }

  if (tab === 'finances') {
    const rec = D.finances.filter((x) => x.type === 'recette').reduce((a, x) => a + x.montant, 0);
    const dep = D.finances.filter((x) => x.type === 'depense').reduce((a, x) => a + x.montant, 0);
    const solde = rec - dep;
    const pct = p.budget_prevu ? Math.round((dep / p.budget_prevu) * 100) : null;
    return (
      head('Finances', add('finances', 'Ajouter une opération')) +
      `<div class="grid g-stats">
        <div class="card stat"><b style="font-size:1.25rem">${p.budget_prevu != null ? money(p.budget_prevu) : '—'}</b><span>Budget prévu</span></div>
        <div class="card stat"><b style="font-size:1.25rem" class="pos">${money(rec)}</b><span>Recettes</span></div>
        <div class="card stat"><b style="font-size:1.25rem" class="neg">${money(dep)}</b><span>Dépenses${pct !== null ? ` (${pct} % du budget)` : ''}</span></div>
        <div class="card stat"><b style="font-size:1.25rem" class="${solde < 0 ? 'neg' : 'pos'}">${money(solde)}</b><span>Solde</span></div></div>
      ${pct !== null && pct > 100 ? '<div class="alerte">⚠ Les dépenses dépassent le budget prévu.</div>' : ''}` +
      (D.finances.length
        ? `<div class="scroll"><table class="tbl resp"><thead><tr><th>Date</th><th>Libellé</th><th>Catégorie</th><th class="num">Montant</th><th>Justificatif</th>${canEdit ? '<th></th>' : ''}</tr></thead><tbody>${D.finances
            .map(
              (x) => `<tr><td data-l="Date">${fmtDate(x.date)}</td><td data-l="Libellé">${esc(x.libelle)}</td><td data-l="Catégorie">${val(x.categorie)}</td>
          <td data-l="Montant" class="num ${x.type === 'recette' ? 'pos' : 'neg'}">${x.type === 'recette' ? '+' : '−'} ${money(x.montant)}</td><td data-l="Justificatif">${val(x.justificatif)}</td>
          ${canEdit ? `<td>${actions('finances', x.id)}</td>` : ''}</tr>`
            )
            .join('')}</tbody></table></div>`
        : empty('Aucune opération enregistrée.'))
    );
  }

  if (tab === 'documents') {
    return (
      head('Documents', add('documents', 'Ajouter un document')) +
      (D.documents.length
        ? `<div class="liste">${D.documents
            .map((d) => {
              const lien = d.fichier
                ? `<a href="/api/files/${d.id}" target="_blank" rel="noopener">📎 ${esc(d.nom_fichier || 'Télécharger')}</a> <span class="hint">(${Math.max(1, Math.round((d.taille || 0) / 1024))} Ko)</span>`
                : `<a href="${esc(d.url)}" target="_blank" rel="noopener noreferrer">🔗 Ouvrir le lien</a>`;
              return `<div class="item"><div class="corps"><b>${esc(d.titre)}</b> <span class="tag">${esc(d.type)}</span>
          <div class="meta"><span>${lien}</span><span>Ajouté par ${esc(d.auteur)} le ${fmtDate((d.created_at || '').slice(0, 10))}</span></div></div>${actions('documents', d.id, !d.fichier || true)}</div>`;
            })
            .join('')}</div>`
        : empty('Aucun document. Ajoutez la fiche technique, les conventions, les rapports, les factures…'))
    );
  }

  if (tab === 'equipe') {
    return (
      head('Équipe du projet', add('equipe', 'Ajouter un membre')) +
      (D.equipe.length
        ? `<div class="grid g-projets">${D.equipe
            .map(
              (m) => `<div class="card"><b>${esc(m.nom)}</b><div class="meta"><span>${val(m.role)}</span></div>
        <div class="meta" style="margin-top:.4rem">${m.telephone ? `<span>📞 ${esc(m.telephone)}</span>` : ''}${m.email ? `<span>✉ ${esc(m.email)}</span>` : ''}</div>
        <div style="margin-top:.6rem">${actions('equipe', m.id)}</div></div>`
            )
            .join('')}</div>`
        : empty('Aucun membre d’équipe renseigné.'))
    );
  }

  if (tab === 'journal') {
    return (
      head('Journal de suivi', canEdit ? '<button class="btn" data-act="progress">+ Ajouter une mise à jour</button>' : '') +
      (D.journal.length
        ? `<div class="liste">${D.journal
            .map(
              (j) => `<div class="item"><div class="corps"><div class="meta"><b>${esc(j.auteur)}</b><span>${fmtDT(j.created_at)}</span>${j.progression != null ? `<span class="tag ok">Avancement : ${j.progression} %</span>` : ''}</div><p>${esc(j.texte)}</p></div></div>`
            )
            .join('')}</div>`
        : empty('Aucune mise à jour. Le responsable y raconte l’avancement du projet.'))
    );
  }

  // commentaires
  return (
    head('Remarques du bureau', '<button class="btn" data-act="add" data-sec="commentaires">+ Ajouter une remarque</button>') +
    (D.commentaires.length
      ? `<div class="liste">${D.commentaires
          .map(
            (c) => `<div class="item" style="${c.role === 'bureau' ? 'border-left:4px solid var(--accent)' : ''}"><div class="corps"><div class="meta"><b>${esc(c.auteur)}</b>${c.role === 'bureau' ? '<span class="tag acc">Bureau</span>' : ''}<span>${fmtDT(c.created_at)}</span></div><p>${esc(c.texte)}</p></div>
        ${ME.role === 'admin' || c.role === 'membre' ? `<div class="act"><button class="btn danger sm" data-act="del" data-sec="commentaires" data-id="${c.id}">Supprimer</button></div>` : ''}</div>`
          )
          .join('')}</div>`
      : empty('Aucune remarque pour le moment. Le bureau et le responsable peuvent échanger ici.'))
  );
}

/* ---------- Formulaires (modale) ---------- */
function fieldHtml(f) {
  const v = f.v ?? '';
  const req = f.r ? ' required' : '';
  const hint = f.h ? `<span class="hint">${esc(f.h)}</span>` : '';
  let input;
  if (f.t === 'textarea') input = `<textarea name="${f.n}"${req} ${f.max ? `maxlength="${f.max}"` : ''}>${esc(v)}</textarea>`;
  else if (f.t === 'select') input = `<select name="${f.n}"${req}>${f.o.map((o) => { const [ov, ol] = Array.isArray(o) ? o : [o, o]; return `<option value="${esc(ov)}" ${ov === v ? 'selected' : ''}>${esc(ol)}</option>`; }).join('')}</select>`;
  else if (f.t === 'file') input = `<input type="file" name="${f.n}" accept=".pdf,.jpg,.jpeg,.png,.webp,.gif,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.odt,.ods,.txt,.csv,.zip">`;
  else if (f.t === 'number') input = `<input name="${f.n}" type="number" inputmode="decimal" min="${f.min ?? 0}" ${f.max ? `max="${f.max}"` : ''} step="${f.step || 1}" value="${esc(v)}"${req}>`;
  else input = `<input name="${f.n}" type="${f.t || 'text'}" value="${esc(v)}"${req} ${f.t === 'url' ? 'placeholder="https://…"' : ''} maxlength="${f.max || 300}">`;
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
    <div class="pied"><button type="button" class="btn sec" data-close>Annuler</button><button class="btn">${esc(submitLabel)}</button></div></form>`;
  document.body.appendChild(ov);
  const form = ov.querySelector('form');
  const err = ov.querySelector('.erreur');
  ov.addEventListener('mousedown', (e) => {
    if (e.target === ov) closeModal();
  });
  form.querySelector('[data-close]').onclick = closeModal;
  const first = form.querySelector('input,select,textarea');
  if (first) first.focus();
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!form.reportValidity()) return;
    const btn = form.querySelector('button:not([data-close])');
    btn.disabled = true;
    err.classList.add('hidden');
    try {
      await onSubmit(new FormData(form));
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
document.addEventListener('keydown', (e) => e.key === 'Escape' && closeModal());

const fdObj = (fd) => Object.fromEntries([...fd.entries()].filter(([, v]) => typeof v === 'string'));

function sessionExpired() {
  closeModal();
  toast('Session expirée. Veuillez vous reconnecter.');
  viewLogin();
}

function projectFields(p = {}) {
  const L = ME.listes;
  return [
    { n: 'titre', l: 'Titre du projet *', r: 1, v: p.titre, max: 200 },
    { cols: [{ n: 'categorie', l: 'Catégorie', t: 'select', o: L.categories, v: p.categorie || 'Autre' }, { n: 'statut', l: 'Statut', t: 'select', o: L.statutsProjet, v: p.statut || 'En préparation' }] },
    { n: 'description', l: 'Description', t: 'textarea', v: p.description, max: 4000 },
    { n: 'objectifs', l: 'Objectifs', t: 'textarea', v: p.objectifs, max: 4000 },
    { n: 'public_cible', l: 'Public cible', v: p.public_cible, h: 'Ex. : femmes rurales, enfants de 6 à 12 ans…', max: 500 },
    { cols: [{ n: 'beneficiaires_prevus', l: 'Bénéficiaires prévus', t: 'number', v: p.beneficiaires_prevus }, { n: 'beneficiaires_atteints', l: 'Bénéficiaires atteints', t: 'number', v: p.beneficiaires_atteints }] },
    { n: 'lieu', l: 'Lieu', v: p.lieu },
    { cols: [{ n: 'date_debut', l: 'Date de début', t: 'date', v: p.date_debut }, { n: 'date_fin', l: 'Date de fin prévue', t: 'date', v: p.date_fin }] },
    { cols: [{ n: 'budget_prevu', l: 'Budget prévu (DH)', t: 'number', step: '0.01', v: p.budget_prevu }, { n: 'progression', l: 'Avancement (%)', t: 'number', max: 100, v: p.progression ?? 0 }] },
    { n: 'source_financement', l: 'Sources de financement', v: p.source_financement, h: 'Ex. : INDH, commune, dons, cotisations…', max: 500 },
    { n: 'partenaires', l: 'Partenaires', v: p.partenaires, max: 1000 },
    { cols: [{ n: 'responsable', l: 'Responsable du projet', v: p.responsable }, { n: 'contact', l: 'Contact (téléphone / e-mail)', v: p.contact }] },
    { n: 'indicateurs', l: 'Indicateurs de réussite', t: 'textarea', v: p.indicateurs, max: 3000 },
    { n: 'risques', l: 'Risques et difficultés', t: 'textarea', v: p.risques, max: 3000 },
  ];
}

const SEC = {
  activites: {
    nom: 'activité',
    fields: (a = {}) => [
      { n: 'titre', l: 'Titre de l’activité *', r: 1, v: a.titre, max: 200 },
      { n: 'description', l: 'Description', t: 'textarea', v: a.description },
      { cols: [{ n: 'statut', l: 'Statut', t: 'select', o: ME.listes.statutsActivite, v: a.statut || 'Prévue' }, { n: 'participants', l: 'Participants', t: 'number', v: a.participants }] },
      { cols: [{ n: 'date_debut', l: 'Date de début', t: 'date', v: a.date_debut }, { n: 'date_fin', l: 'Date de fin', t: 'date', v: a.date_fin }] },
      { n: 'lieu', l: 'Lieu', v: a.lieu },
    ],
  },
  finances: {
    nom: 'opération',
    fields: (x = {}) => [
      { n: 'type', l: 'Type', t: 'select', o: [['depense', 'Dépense'], ['recette', 'Recette / financement reçu']], v: x.type || 'depense' },
      { n: 'libelle', l: 'Libellé *', r: 1, v: x.libelle, max: 200 },
      { cols: [{ n: 'montant', l: 'Montant (DH) *', r: 1, t: 'number', step: '0.01', min: 0.01, v: x.montant }, { n: 'date', l: 'Date', t: 'date', v: x.date }] },
      { n: 'categorie', l: 'Catégorie', v: x.categorie, h: 'Ex. : matériel, transport, formation, subvention…' },
      { n: 'justificatif', l: 'Justificatif', v: x.justificatif, h: 'N° de facture, reçu… (le scan peut être ajouté dans Documents)' },
    ],
  },
  equipe: {
    nom: 'membre',
    fields: (m = {}) => [
      { n: 'nom', l: 'Nom *', r: 1, v: m.nom },
      { n: 'role', l: 'Rôle dans le projet', v: m.role, h: 'Ex. : animatrice, formatrice, bénévole…' },
      { cols: [{ n: 'telephone', l: 'Téléphone', v: m.telephone }, { n: 'email', l: 'E-mail', t: 'email', v: m.email }] },
    ],
  },
  commentaires: {
    nom: 'remarque',
    fields: () => [{ n: 'texte', l: 'Votre message *', t: 'textarea', r: 1, max: 2000 }],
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
    openModal('Nouveau projet', projectFields(), 'Créer le projet', async (fd) => {
      const r = await api('POST', '/projects', fdObj(fd));
      toast('Projet créé.');
      CUR = null;
      location.hash = '#/projet/' + r.id;
    });
  },
  editproject() {
    openModal('Modifier la fiche technique', projectFields(CUR.D.project), 'Enregistrer', async (fd) => {
      await api('PUT', '/projects/' + CUR.id, fdObj(fd));
      toast('Fiche enregistrée.');
      await refresh();
    });
  },
  progress() {
    openModal(
      'Mise à jour du projet',
      [
        { n: 'texte', l: 'Où en est le projet ? *', t: 'textarea', r: 1, max: 3000, h: 'Ce qui a été fait, ce qui est prévu, les difficultés…' },
        { n: 'progression', l: 'Avancement global (%)', t: 'number', max: 100, v: CUR.D.project.progression },
      ],
      'Publier la mise à jour',
      async (fd) => {
        await api('POST', `/projects/${CUR.id}/journal`, fdObj(fd));
        toast('Mise à jour enregistrée.');
        CUR.tab = 'journal';
        await refresh();
      }
    );
  },
  async delproject() {
    if (!confirm(`Supprimer définitivement le projet « ${CUR.D.project.titre} » et toutes ses données ? Cette action est irréversible.`)) return;
    await api('DELETE', '/projects/' + CUR.id);
    toast('Projet supprimé.');
    CUR = null;
    location.hash = '#/';
  },
  add(el) {
    const sec = el.dataset.sec;
    if (sec === 'documents') return docModal();
    const s = SEC[sec];
    openModal('Ajouter : ' + s.nom, s.fields(), 'Ajouter', async (fd) => {
      await api('POST', `/projects/${CUR.id}/${sec}`, fdObj(fd));
      toast('Ajouté.');
      await refresh();
    });
  },
  edit(el) {
    const sec = el.dataset.sec;
    const id = Number(el.dataset.id);
    const item = CUR.D[sec].find((x) => x.id === id);
    if (!item) return;
    if (sec === 'documents') return docModal(item);
    openModal('Modifier : ' + SEC[sec].nom, SEC[sec].fields(item), 'Enregistrer', async (fd) => {
      await api('PUT', `/projects/${CUR.id}/${sec}/${id}`, fdObj(fd));
      toast('Modifications enregistrées.');
      await refresh();
    });
  },
  async del(el) {
    if (!confirm('Supprimer cet élément ?')) return;
    await api('DELETE', `/projects/${CUR.id}/${el.dataset.sec}/${el.dataset.id}`);
    toast('Supprimé.');
    await refresh();
  },
  compte() {
    openModal(
      'Mon compte',
      [
        { n: 'ancien', l: 'Mot de passe actuel', t: 'password', r: 1 },
        { n: 'nouveau', l: 'Nouveau mot de passe', t: 'password', r: 1, h: '8 caractères minimum.' },
      ],
      'Changer le mot de passe',
      async (fd) => {
        await api('POST', '/me/password', fdObj(fd));
        toast('Mot de passe modifié.');
      }
    );
  },
  resetpw(el) {
    openModal(
      'Nouveau mot de passe pour ' + el.dataset.nom,
      [{ n: 'password', l: 'Nouveau mot de passe', t: 'text', r: 1, h: '8 caractères minimum. Communiquez-le à la personne, qui pourra ensuite le changer.' }],
      'Réinitialiser',
      async (fd) => {
        await api('POST', `/users/${el.dataset.id}/password`, fdObj(fd));
        toast('Mot de passe réinitialisé.');
      }
    );
  },
  async deluser(el) {
    if (!confirm(`Supprimer le compte de ${el.dataset.nom} ET tous ses projets ? Action irréversible.`)) return;
    await api('DELETE', '/users/' + el.dataset.id);
    toast('Compte supprimé.');
    viewMembers();
  },
};

function docModal(item) {
  const L = ME.listes;
  const editing = !!item;
  const hasFile = editing && item.fichier;
  const fields = [
    { n: 'titre', l: 'Titre du document *', r: 1, v: item?.titre, max: 200 },
    { n: 'type', l: 'Type de document', t: 'select', o: L.typesDoc, v: item?.type || 'Autre' },
  ];
  if (!hasFile) fields.push({ n: 'url', l: 'Lien (Google Drive, OneDrive…)', t: 'url', v: item?.url, h: 'Le lien doit permettre à l’équipe et au bureau d’ouvrir le document.' });
  if (!editing && ME.fichiers) fields.push({ n: 'file', l: 'Ou déposer un fichier (15 Mo max)', t: 'file', h: 'PDF, images, Word, Excel, PowerPoint, texte, CSV, ZIP.' });
  openModal(editing ? 'Modifier le document' : 'Ajouter un document', fields, editing ? 'Enregistrer' : 'Ajouter', async (fd) => {
    if (editing) {
      await api('PUT', `/projects/${CUR.id}/documents/${item.id}`, fdObj(fd));
    } else {
      const file = fd.get('file');
      if (file && file.name) {
        const form = new FormData();
        form.append('file', file);
        form.append('titre', fd.get('titre'));
        form.append('type', fd.get('type'));
        await api('POST', `/projects/${CUR.id}/upload`, undefined, form);
      } else {
        await api('POST', `/projects/${CUR.id}/documents`, fdObj(fd));
      }
    }
    toast('Document enregistré.');
    await refresh();
  });
}

/* ---------- Pages du bureau ---------- */
async function viewMembers() {
  const { users } = await api('GET', '/users');
  shell(
    `<div class="bar"><div><h1>Responsables de projet</h1><p>${users.length} compte(s) créé(s) avec le code d’accès.</p></div></div>
    ${users.length ? `<div class="scroll"><table class="tbl resp"><thead><tr><th>Nom</th><th>E-mail</th><th>Projets</th><th>Inscrit le</th><th></th></tr></thead><tbody>${users
      .map(
        (u) => `<tr><td data-l="Nom"><b>${esc(u.nom)}</b></td><td data-l="E-mail">${esc(u.email)}</td><td data-l="Projets">${u.nb_projets}</td><td data-l="Inscrit le">${fmtDate(u.created_at.slice(0, 10))}</td>
      <td><div class="act"><button class="btn sec sm" data-act="resetpw" data-id="${u.id}" data-nom="${esc(u.nom)}">Mot de passe</button> <button class="btn danger sm" data-act="deluser" data-id="${u.id}" data-nom="${esc(u.nom)}">Supprimer</button></div></td></tr>`
      )
      .join('')}</tbody></table></div>` : '<div class="card vide">Personne ne s’est encore inscrit.</div>'}`,
    'membres'
  );
}

async function viewActivity() {
  const { historique } = await api('GET', '/historique');
  shell(
    `<div class="bar"><div><h1>Activité récente</h1><p>Les 60 dernières modifications, tous projets confondus.</p></div></div>
    ${historique.length ? `<div class="liste">${historique
      .map(
        (h) => `<div class="item"><div class="corps"><div class="meta"><b>${esc(h.acteur)}</b><span>${fmtDT(h.created_at)}</span></div>
      <p><b>${esc(h.action)}</b>${h.projet_titre ? ` · ${h.project_id ? `<a href="#/projet/${h.project_id}">${esc(h.projet_titre)}</a>` : esc(h.projet_titre)}` : ''}${h.detail ? `<br><span class="hint">${esc(h.detail)}</span>` : ''}</p></div></div>`
      )
      .join('')}</div>` : '<div class="card vide">Aucune activité pour le moment.</div>'}`,
    'activite'
  );
}

/* ---------- Événements ---------- */
document.addEventListener('click', async (e) => {
  const el = e.target.closest('[data-act]');
  if (!el || !ACT[el.dataset.act]) return;
  try {
    await ACT[el.dataset.act](el);
  } catch (ex) {
    if (ex.status === 401) return sessionExpired();
    toast(ex.message);
  }
});

document.addEventListener('submit', async (e) => {
  const form = e.target.closest('form[data-form="login"]');
  if (!form) return;
  e.preventDefault();
  const err = form.querySelector('#err');
  const btn = form.querySelector('.btn');
  const body = fdObj(new FormData(form));
  const m = form.dataset.m;
  btn.disabled = true;
  err.classList.add('hidden');
  try {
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
      toast('Projet introuvable.');
      location.hash = '#/';
      return;
    }
    $app.innerHTML = `<div class="login"><div class="card"><h2>Oups</h2><p>${esc(ex.message)}</p><button class="btn" onclick="location.reload()">Recharger</button></div></div>`;
  }
}
window.addEventListener('hashchange', render);
render();
