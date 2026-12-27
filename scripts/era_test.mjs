/* Era'nin iki API'sini YEREL dener. Yapay zekaya 2 gercek soru gider; Telegram TAKLIT edilir, mesaj gitmez.
   Kullanim: node scripts/era_test.mjs */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { build } from 'esbuild';
const m = {};
for (const l of fs.readFileSync('C:/Users/Pc/Desktop/MGL_SYSTEM/01_ISTIHBARAT/api/.env', 'utf8').split(/\r?\n/)) {
  const x = l.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)$/); if (x) m[x[1]] = x[2].trim().replace(/^["']|["']$/g, '');
}
const env = { ERA_LLM_KEY: m.GLM_API_KEY, ERA_LLM_URL: m.GLM_BASE_URL, ERA_TG_TOKEN: 'taklit', ERA_TG_CHAT: '1' };
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'era-'));
const yukle = async (ad) => { const outfile = path.join(dir, ad + '.mjs'); await build({ entryPoints: [`functions/api/${ad}.ts`], bundle: true, format: 'esm', outfile, logLevel: 'error' }); return (await import(pathToFileURL(outfile))).onRequestPost; };
const chat = await yukle('era-chat'), cb = await yukle('era-callback');
const gercek = globalThis.fetch; let tg = null, tgOk = true;
globalThis.fetch = async (u, o) => { if (String(u).includes('api.telegram.org')) { tg = JSON.parse(o.body); return new Response('{}', { status: tgOk ? 200 : 500 }); } return gercek(u, o); };
const iste = async (f, body, { origin = 'https://mgl-ai.com', ip = String(Math.random()), e = env } = {}) => {
  const headers = { 'Content-Type': 'application/json', 'CF-Connecting-IP': ip }; if (origin) headers.Origin = origin;
  const r = await f({ request: new Request('https://mgl-ai.com/api/x', { method: 'POST', headers, body: typeof body === 'string' ? body : JSON.stringify(body) }), env: e });
  return { s: r.status, j: await r.json() };
};
let kotu = 0; const bak = (ad, ok, ek = '') => { if (!ok) kotu++; console.log(ok ? 'OK  ' : 'HATA', ad, ek); };
let r = await iste(chat, { message: 'Diş kliniğim var, mesai dışında gelen aramaları kaçırıyoruz.', language: 'tr', history: [{ role: 'assistant', content: 'Merhaba, ben Era.' }, { role: 'user', content: 'Diş kliniğim var, mesai dışında gelen aramaları kaçırıyoruz.' }] });
bak('turkce sohbet', r.s === 200 && r.j.reply?.length > 10, '\n     ' + r.j.reply);
r = await iste(chat, { message: 'How much does it cost?', language: 'en', history: [] });
bak('ingilizce sohbet', r.s === 200 && /\b(the|you|your|Mustafa)\b/i.test(r.j.reply), '\n     ' + r.j.reply);
bak('baska siteden istek reddedilir', (await iste(chat, { message: 'x' }, { origin: 'https://kotu.com' })).s === 403);
bak('origin yoksa reddedilir', (await iste(chat, { message: 'x' }, { origin: null })).s === 403);
bak('bos mesaj', (await iste(chat, { message: ' ' })).s === 400);
bak('bozuk govde', (await iste(chat, '{')).s === 400);
bak('ayar yoksa 503', (await iste(chat, { message: 'x' }, { e: {} })).s === 503);
let son; for (let i = 0; i < 11; i++) son = await iste(chat, { message: 'x' }, { ip: 'ayni', e: { ...env, ERA_LLM_URL: 'http://127.0.0.1:9/' } });
bak('11. mesajda hiz siniri', son.s === 429);
r = await iste(cb, { phone: '+44 7700 900123', name: 'Ali <b>', language: 'tr', page: '/', history: [{ role: 'user', content: 'Beni arayın' }] });
bak('geri arama Telegram metni', r.s === 200 && tg.text.includes('+447700900123') && !tg.parse_mode, '\n' + tg.text.replace(/^/gm, '     '));
bak('kisa numara', (await iste(cb, { phone: '123' })).s === 400);
tgOk = false; bak('Telegram hata verirse musteriye "alindi" denmez', (await iste(cb, { phone: '+447700900123' })).s === 502);
tgOk = true; const grup = { ...env, ERA_TG_GROUP: '-100', ERA_TG_THREAD: '3' };
r = await iste(cb, { phone: '+447700900123' }, { e: grup });
bak('grup varsa konuya gider', r.s === 200 && tg.chat_id === '-100' && tg.message_thread_id === 3);
globalThis.fetch = async (u, o) => { tg = JSON.parse(o.body); return new Response('{}', { status: tg.chat_id === '1' ? 200 : 400 }); };
r = await iste(cb, { phone: '+447700900123' }, { e: grup });
bak('konu silinmisse ozel sohbete gider', r.s === 200 && tg.chat_id === '1' && !tg.message_thread_id);
process.exit(kotu ? 1 : 0);
