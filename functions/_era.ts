// Era sohbeti ve geri arama formunun ortak parcalari (Cloudflare Pages Functions).
// Sirlar Cloudflare Pages ortam ayarlarinda durur: ERA_LLM_KEY, ERA_LLM_URL, ERA_TG_TOKEN, ERA_TG_CHAT,
// istege bagli ERA_TG_GROUP + ERA_TG_THREAD (gruptaki konu; yazilamazsa ERA_TG_CHAT'e gider).
// Repo PUBLIC: bu dosyaya anahtar yazma.

export interface Env {
  ERA_LLM_KEY?: string;
  ERA_LLM_URL?: string;
  ERA_LLM_MODEL?: string;
  ERA_TG_TOKEN?: string;
  ERA_TG_CHAT?: string;
  ERA_TG_GROUP?: string;
  ERA_TG_THREAD?: string;
}
export interface Ctx {
  request: Request;
  env: Env;
}

export const json = (data: unknown, status = 200): Response =>
  new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
  });

// Yalniz kendi sitemizden gelen istek kabul edilir.
export function sameOrigin(request: Request): boolean {
  const origin = request.headers.get('Origin');
  if (!origin) return false;
  try {
    return new URL(origin).host === new URL(request.url).host;
  } catch {
    return false;
  }
}

// Basit hiz siniri. Bellek her Cloudflare ornegi icin ayridir; kaba kotuye kullanimi keser.
const hits = new Map<string, number[]>();
export function limited(key: string, max: number, windowMs: number): boolean {
  const now = Date.now();
  if (hits.size > 5000) hits.clear();
  const recent = (hits.get(key) || []).filter((t) => now - t < windowMs);
  if (recent.length >= max) return true;
  recent.push(now);
  hits.set(key, recent);
  return false;
}

export const ipOf = (request: Request) => request.headers.get('CF-Connecting-IP') || 'yok';

export async function readBody(request: Request): Promise<Record<string, unknown> | null> {
  const raw = await request.text();
  if (raw.length > 40000) return null;
  try {
    const b = JSON.parse(raw);
    return b && typeof b === 'object' && !Array.isArray(b) ? b : null;
  } catch {
    return null;
  }
}

export interface Turn {
  role: 'user' | 'assistant';
  content: string;
}
export function cleanHistory(value: unknown, turns: number, chars: number): Turn[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((m) => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string')
    .slice(-turns)
    .map((m) => ({ role: m.role, content: m.content.slice(0, chars) }));
}
