/* Boot paspoort · Cloudflare Worker
   1. VRM-koppeling (adres /): haalt je actuele Victron-waarden op bij de VRM API.
      Je VRM-token staat alleen hier als geheime variabele (VRM_TOKEN), nooit in de app.
      Optioneel: VRM_SITE = installatie-ID (idSite). Leeg = eerste installatie op je account.
   2. Synchronisatie (adres /sync/...): bewaart je gegevens zodat al je apparaten dezelfde versie hebben.
      Nodig: een KV-namespace gekoppeld als variabele BP. De app versleutelt alles vooraf met je
      koppelcode; hier staat alleen onleesbare data.
   ALLOW = adres van de app, standaard https://jaapwent.github.io */
const API = 'https://vrmapi.victronenergy.com/v2';
const MAX = 24 * 1024 * 1024;
export default {
  async fetch(req, env) {
    const origin = env.ALLOW || 'https://jaapwent.github.io';
    const cors = { 'Access-Control-Allow-Origin': origin, 'Access-Control-Allow-Methods': 'GET, PUT, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type, X-Mt', 'Access-Control-Expose-Headers': 'X-Ts, X-Mt', 'Cache-Control': 'no-store' };
    if (req.method === 'OPTIONS') return new Response(null, { headers: cors });
    const out = (o, s = 200, h = {}) => new Response(JSON.stringify(o), { status: s, headers: { ...cors, 'Content-Type': 'application/json', ...h } });
    const url = new URL(req.url);

    /* ---------- Synchronisatie ---------- */
    if (url.pathname.startsWith('/sync')) {
      if (!env.BP) return out({ error: 'KV-opslag BP ontbreekt in de Worker' }, 500);
      if (url.pathname === '/sync/ping') return out({ ok: true });
      const m = url.pathname.match(/^\/sync\/([0-9a-f]{64})\/(state|ts|f\/[A-Za-z0-9_.-]{1,80})$/);
      if (!m) return out({ error: 'Onbekend adres' }, 404);
      const [, id, what] = m;
      const key = what === 'ts' ? id + ':state' : id + ':' + what;
      if (req.method === 'GET') {
        const r = await env.BP.getWithMetadata(key, { type: what === 'ts' ? 'stream' : 'arrayBuffer' });
        if (r.value === null) return out({ ts: 0 }, what === 'ts' ? 200 : 404);
        const md = r.metadata || {};
        if (what === 'ts') { try { await r.value.cancel(); } catch (e) {} return out({ ts: md.ts || 0, mt: md.mt || 0 }); }
        return new Response(r.value, { headers: { ...cors, 'Content-Type': 'application/octet-stream', 'X-Ts': String(md.ts || 0), 'X-Mt': String(md.mt || 0) } });
      }
      if (req.method === 'PUT' && what !== 'ts') {
        const body = await req.arrayBuffer();
        if (!body.byteLength || body.byteLength > MAX) return out({ error: 'Te groot of leeg' }, 413);
        const ts = Date.now(), mt = Number(req.headers.get('X-Mt')) || ts;
        await env.BP.put(key, body, { metadata: { ts, mt } });
        return out({ ts, mt });
      }
      return out({ error: 'Niet toegestaan' }, 405);
    }

    /* ---------- VRM-koppeling ---------- */
    if (!env.VRM_TOKEN) return out({ error: 'VRM_TOKEN ontbreekt in de Worker' }, 500);
    const H = { 'X-Authorization': 'Token ' + env.VRM_TOKEN };
    const get = async p => { const r = await fetch(API + p, { headers: H }); if (!r.ok) throw new Error('VRM ' + r.status); return r.json(); };
    try {
      let site = env.VRM_SITE, name = '';
      if (!site) {
        const me = await get('/users/me');
        const ins = await get(`/users/${me.user.id}/installations`);
        if (!ins.records || !ins.records.length) return out({ error: 'Geen installatie gevonden' }, 404);
        site = ins.records[0].idSite; name = ins.records[0].name || '';
      }
      const d = await get(`/installations/${site}/diagnostics?count=1000`);
      const R = d.records || [];
      const val = r => (typeof r.rawValue === 'number' ? r.rawValue : parseFloat(r.rawValue));
      const pick = (re, dev) => { const r = R.find(x => re.test(x.description || '') && (!dev || dev.test(x.Device || ''))); return r ? val(r) : null; };
      const sum = re => { const v = R.filter(x => re.test(x.description || '')).map(val).filter(x => !isNaN(x)); return v.length ? v.reduce((a, b) => a + b, 0) : null; };
      const ts = Math.max(0, ...R.map(x => x.timestamp || 0));
      return out({
        site: name, idSite: site, ts,
        soc: pick(/state of charge/i, /battery|bms|lynx/i) ?? pick(/state of charge/i),
        v: pick(/^voltage$/i, /battery|bms|lynx/i),
        a: pick(/^current$/i, /battery|bms|lynx/i),
        solar: sum(/^pv power$|^pv - (dc|ac)-coupled|solar.*power/i) ?? sum(/^pv.*power/i),
        solarDay: pick(/yield today/i),
        acin: sum(/^input power l\d|^grid l\d|ac input.*power/i),
        load: sum(/^ac consumption l\d/i) ?? sum(/^output power l\d/i),
      });
    } catch (e) { return out({ error: e.message }, 502); }
  }
};
