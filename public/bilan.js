'use strict';
// Bilan global : recalculé à chaque affichage, sans les remarques du bureau
function bilanHtml(D) {
  const p = D.project;
  const somme = (type) => D.finances.filter((x) => x.type === type).reduce((a, x) => a + x.montant, 0);
  const rec = somme('recette'), dep = somme('depense');
  const stat = (v, l) => `<div class="card stat"><b>${v}</b><span>${t(l)}</span></div>`;
  const bloc = (titre, lignes) => `<section class="card"><h3>${t(titre)}</h3>${lignes.length ? `<ul class="bl">${lignes.join('')}</ul>` : '<p>—</p>'}</section>`;
  const li = (a, b) => `<li><span>${a}</span><small>${b}</small></li>`;
  const infos = [['Description', p.description], ['Objectifs', p.objectifs], ['Public cible', p.public_cible], ['Lieu', p.lieu],
    ['Date de début', fmtDate(p.date_debut)], ['Date de fin prévue', fmtDate(p.date_fin)], ['Responsable du projet', p.responsable], ['Contact', p.contact],
    ['Bénéficiaires prévus', p.beneficiaires_prevus], ['Bénéficiaires atteints', p.beneficiaires_atteints], ['Sources de financement', p.source_financement],
    ['Partenaires', p.partenaires], ['Indicateurs de réussite', p.indicateurs], ['Risques et difficultés', p.risques]];
  const recents = [
    ...D.journal.map((x) => [x.created_at, '📝', x.texte]),
    ...D.activites.map((x) => [x.created_at, '📅', x.titre]),
    ...D.finances.map((x) => [x.created_at, '💰', `${x.libelle} · ${money(x.montant)}`]),
    ...D.documents.map((x) => [x.created_at, '📎', x.titre]),
  ].sort((a, b) => b[0].localeCompare(a[0])).slice(0, 8);
  return `<div class="bilan"><h2>${t('Bilan d’activité')}</h2><p class="hint">${t('Généré le {d}', { d: fmtDT(new Date().toISOString()) })}</p>
    <div class="grid g-stats">${stat((p.progression || 0) + ' %', 'Avancement')}${stat(D.activites.length, 'Activités')}${stat(money(p.budget_prevu), 'Budget prévu')}${stat(money(rec), 'Recettes')}${stat(money(dep), 'Dépenses')}${stat(money(rec - dep), 'Solde')}</div>
    <section class="card"><h3>${t('Informations')}</h3><dl class="fiche">${infos.map(([l, v]) => `<div><dt>${t(l)}</dt><dd dir="auto">${val(v)}</dd></div>`).join('')}</dl></section>
    ${bloc('Dernières mises à jour', recents.map(([d, i, x]) => li(`${i} ${U(x)}`, ago(d))))}
    ${bloc('Activités', D.activites.map((a) => li(U(a.titre), `${fmtDate(a.date_debut)} · ${esc(tv(a.statut))}${a.participants != null ? ' · 👥 ' + a.participants : ''}`)))}
    ${bloc('Finances', D.finances.map((x) => li(U(x.libelle), `${fmtDate(x.date)} · ${x.type === 'recette' ? '+' : '−'} ${money(x.montant)}`)))}
    ${bloc('Documents', D.documents.map((d) => li(U(d.titre), esc(tv(d.type)))))}
    ${bloc('Équipe du projet', D.equipe.map((m) => li(U(m.nom), val(m.role))))}</div>`;
}
