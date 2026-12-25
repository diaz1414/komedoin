const TYPES = new Set(['tool', 'look', 'bug', 'nice', 'other']);
const TYPE_LABELS = {
  tool: 'Ide alat atau fitur',
  look: 'Tampilan atau warna',
  bug: 'Masalah teknis',
  nice: 'Bagian yang disukai',
  other: 'Lainnya'
};

function json(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
      'x-content-type-options': 'nosniff'
    }
  });
}

async function postFeedback(request, env) {
  const origin = request.headers.get('Origin');
  const fetchSite = request.headers.get('Sec-Fetch-Site');
  try {
    if (origin && new URL(origin).origin !== new URL(request.url).origin) return json({ ok: false }, 403);
  } catch {
    return json({ ok: false }, 403);
  }
  if (fetchSite && fetchSite !== 'same-origin' && fetchSite !== 'none') return json({ ok: false }, 403);
  if (!env.DISCORD_WEBHOOK_URL) return json({ ok: false, error: 'Feedback is not configured.' }, 503);

  let input;
  try {
    const raw = await request.text();
    if (raw.length > 4096) return json({ ok: false }, 413);
    input = JSON.parse(raw);
  } catch {
    return json({ ok: false }, 400);
  }

  const type = String(input?.kind || '');
  const message = String(input?.t || '').trim();
  const context = String(input?.c || '').slice(0, 16);
  const game = String(input?.g || 'KOMEDOIN').replace(/[^a-z0-9_-]/gi, '').slice(0, 24) || 'KOMEDOIN';
  if (!TYPES.has(type) || message.length > 600 || (!message && type !== 'nice')) return json({ ok: false }, 400);

  let webhook;
  try {
    webhook = new URL(env.DISCORD_WEBHOOK_URL);
    if (webhook.protocol !== 'https:' || webhook.hostname !== 'discord.com' || !/^\/api\/webhooks\/\d+\/[A-Za-z\d._-]+\/?$/.test(webhook.pathname)) return json({ ok: false }, 503);
  } catch {
    return json({ ok: false }, 503);
  }

  const payload = {
    username: 'KOMEDOIN Feedback',
    allowed_mentions: { parse: [] },
    embeds: [{
      title: 'Masukan baru',
      description: message || '(Masukan tanpa teks)',
      color: 15919183,
      fields: [
        { name: 'Kategori', value: TYPE_LABELS[type], inline: true },
        { name: 'Halaman', value: context || 'Tidak disebutkan', inline: true },
        { name: 'Game', value: game, inline: true }
      ],
      footer: { text: 'KOMEDOIN • kotak masukan' },
      timestamp: new Date().toISOString()
    }]
  };

  try {
    const response = await fetch(webhook.href, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(payload)
    });
    if (!response.ok) return json({ ok: false }, 502);
    return json({ ok: true });
  } catch {
    return json({ ok: false }, 502);
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/api/koe/post') {
      if (request.method !== 'POST') return json({ ok: false }, 405);
      return postFeedback(request, env);
    }
    return env.ASSETS.fetch(request);
  }
};
