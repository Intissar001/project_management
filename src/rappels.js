// Rappel par e-mail : un seul message par période sans mise à jour
import { sendMail } from '../functions/api/[[path]].js';

export async function envoyerRappels(env) {
  if (!env.MAIL_FROM || !(env.BREVO_API_KEY || env.RESEND_API_KEY)) return console.log('Rappels : e-mail non configuré');
  const h = Number(env.RAPPEL_HEURES) || 7;
  const limite = new Date(Date.now() - h * 3600000).toISOString();
  const { results } = await env.DB.prepare(
    `SELECT p.id, p.titre, u.nom, u.email FROM projects p JOIN users u ON u.id=p.user_id
     WHERE u.actif=1 AND p.statut IN ('En cours','En préparation') AND p.updated_at<?
     AND (p.rappel_at IS NULL OR p.rappel_at<p.updated_at) LIMIT 20`
  ).bind(limite).all();
  const url = env.APP_URL || 'https://project-management.intissaraithssain.workers.dev';
  for (const p of results) {
    const lien = `${url}/#/projet/${p.id}`;
    const text = `Bonjour ${p.nom},\n\nLe projet « ${p.titre} » n’a pas été mis à jour depuis plus de ${h} heures.\n${lien}\n\nمرحبًا، لم يتم تحديث المشروع منذ أكثر من ${h} ساعة. المرجو إضافة المستجدات.`;
    const esc = (s) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
    try {
      await sendMail(env, { to: p.email, toName: p.nom, subject: `Rappel : mettez à jour « ${p.titre} »`, text, html: `<p>${esc(text).replace(/\n/g, '<br>')}</p>` });
      await env.DB.prepare('UPDATE projects SET rappel_at=? WHERE id=?').bind(new Date().toISOString(), p.id).run();
    } catch (e) {
      console.error(e.message);
    }
  }
}
