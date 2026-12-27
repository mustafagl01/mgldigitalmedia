// POST /api/era-callback — "Beni ara" formu: numarayi Mustafa'nin Telegram'ina yollar.
import { cleanHistory, type Ctx, ipOf, json, limited, readBody, sameOrigin } from '../_era';

const one = (v: unknown, n: number) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, n);

export const onRequestPost = async ({ request, env }: Ctx): Promise<Response> => {
  if (!sameOrigin(request)) return json({ error: 'forbidden' }, 403);
  const ip = ipOf(request);
  if (limited(`t1:${ip}`, 3, 600_000)) return json({ error: 'too_many' }, 429);
  if (!env.ERA_TG_TOKEN || !env.ERA_TG_CHAT) return json({ error: 'not_configured' }, 503);

  const body = await readBody(request);
  const phone = String(body?.phone ?? '').replace(/[^\d+]/g, '').slice(0, 20);
  if (!body || phone.replace(/\D/g, '').length < 7) return json({ error: 'bad_phone' }, 400);

  const talk = cleanHistory(body.history, 6, 300)
    .map((m) => `${m.role === 'user' ? 'Müşteri' : 'Era'}: ${one(m.content, 300)}`)
    .join('\n');
  const text = [
    '📞 mgl-ai.com: beni arayın',
    `Numara: ${phone}`,
    `İsim: ${one(body.name, 60) || '(yazmadı)'}`,
    `Dil: ${body.language === 'en' ? 'İngilizce' : 'Türkçe'} | Sayfa: ${one(body.page, 80) || '/'}`,
    talk ? `\nSon konuşma:\n${talk}` : '',
  ].filter(Boolean).join('\n').slice(0, 3900);

  // Once gruptaki konu, olmazsa ozel sohbet: musteri talebi kaybolmasin.
  const targets: Record<string, unknown>[] = [{ chat_id: env.ERA_TG_CHAT }];
  if (env.ERA_TG_GROUP && env.ERA_TG_THREAD) {
    targets.unshift({ chat_id: env.ERA_TG_GROUP, message_thread_id: Number(env.ERA_TG_THREAD) });
  }
  for (const target of targets) {
    try {
      // parse_mode yok: musterinin yazdigi metin bicim olarak yorumlanmasin.
      const res = await fetch(`https://api.telegram.org/bot${env.ERA_TG_TOKEN}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...target, text, disable_web_page_preview: true }),
        signal: AbortSignal.timeout(8_000),
      });
      if (res.ok) return json({ ok: true });
      console.error('era telegram', res.status);
    } catch (e) {
      console.error('era telegram', e instanceof Error ? e.name : 'error');
    }
  }
  return json({ error: 'upstream' }, 502);
};
