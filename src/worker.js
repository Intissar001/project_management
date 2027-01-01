// Point d'entrée Cloudflare Workers : /api/* -> serveur, le reste -> site statique
import { onRequest } from '../functions/api/[[path]].js';

import { envoyerRappels } from './rappels.js';

export default {
  async scheduled(event, env, ctx) {
    ctx.waitUntil(envoyerRappels(env));
  },

  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (url.pathname === '/api' || url.pathname.startsWith('/api/')) {
      return onRequest({ request, env, ctx });
    }
    return env.ASSETS.fetch(request);
  },
};
