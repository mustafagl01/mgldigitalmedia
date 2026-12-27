/* Era'nin (sohbet + geri arama) Cloudflare Pages ayarlarini merkezi .env'den yazar. Sir YAZDIRMAZ.
   Yeni ayar bir SONRAKI yayinda gecerli olur.  Kullanim: node scripts/era_ayar.mjs [AD ...] */
import fs from 'node:fs';
const env = {};
for (const l of fs.readFileSync('C:/Users/Pc/Desktop/MGL_SYSTEM/01_ISTIHBARAT/api/.env', 'utf8').split(/\r?\n/)) {
  const m = l.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)$/); if (m) env[m[1]] = m[2].trim().replace(/^["']|["']$/g, '');
}
const H = { 'X-Auth-Email': env.CLOUDFLARE_EMAIL, 'X-Auth-Key': env.CLOUDFLARE_API_KEY, 'Content-Type': 'application/json' };
const cf = async (y, method = 'GET', body) => {
  const r = await fetch('https://api.cloudflare.com/client/v4' + y, { method, headers: H, body: body && JSON.stringify(body) });
  const j = await r.json(); if (!j.success) throw new Error(JSON.stringify(j.errors)); return j.result;
};
const degerler = { ERA_LLM_KEY: env.GLM_API_KEY, ERA_LLM_URL: env.GLM_BASE_URL, ERA_TG_TOKEN: env.TELEGRAM_BOT_TOKEN, ERA_TG_CHAT: env.TELEGRAM_CHAT_ID, ERA_TG_GROUP: env.TELEGRAM_GRUP_ID, ERA_TG_THREAD: env.TELEGRAM_KONU_ONEMLI };
const secilen = process.argv.slice(2); // ad verilirse yalniz onlar yazilir
for (const k of Object.keys(degerler)) if (secilen.length && !secilen.includes(k)) delete degerler[k];
for (const [k, v] of Object.entries(degerler)) if (!v) throw new Error(k + ' icin merkezi env bos');
const hesap = (await cf('/accounts'))[0].id;
const yol = `/accounts/${hesap}/pages/projects/mgldigitalmedia`;
const env_vars = Object.fromEntries(Object.entries(degerler).map(([k, value]) => [k, { type: 'secret_text', value }]));
await cf(yol, 'PATCH', { deployment_configs: { production: { env_vars } } });
const p = await cf(yol);
console.log('canli ayarlar:', Object.entries(p.deployment_configs.production.env_vars).map(([k, v]) => `${k} (${v.type})`).join(', '));
