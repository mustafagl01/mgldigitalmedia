/**
 * Fiyat seçici sepet hesabı (/fiyatlandirma). Saf fonksiyonlar: React yok, rakam yok.
 * Bütün tutarlar pricing.ts'den gelen RegionalPricing'den okunur.
 */
import type { PackageTierKey, RegionalPricing } from './pricing';

/** İşe özel işler: liste fiyatı yok, "görüşmede belirlenir". */
export const CUSTOM_IDS = [
  'teklif', 'siparis', 'fatura', 'stok', 'sevkiyat', 'rapor', 'tedarikci', 'basvuru', 'baska',
] as const;

export const ITEM_IDS = [
  'paket',
  'whatsapp', 'instagram', 'telefon',
  'reklamtalep', 'hatirlatma', 'yorum',
  'bulma', 'mail',
  'meta', 'google',
  'tek', 'kurumsal', 'entegre',
  ...CUSTOM_IDS,
] as const;
export type ItemId = (typeof ITEM_IDS)[number];

export const isCustom = (id: ItemId) => (CUSTOM_IDS as readonly string[]).includes(id);

/** "Uçtan uca otomasyon" içinde gelen, ayrıca ücret alınmayan kalemler. */
export const PACKAGE_CONTENTS: ItemId[] = ['teklif', 'hatirlatma', 'whatsapp', 'reklamtalep', 'bulma', 'mail'];
export const WEB_ITEMS: ItemId[] = ['tek', 'kurumsal', 'entegre'];

export const MINUTE_PACKS = [200, 500, 1000] as const;
export type Minutes = (typeof MINUTE_PACKS)[number];

export type Selection = { items: ItemId[]; minutes: Minutes; printer: boolean };

export const EMPTY_SELECTION: Selection = { items: [], minutes: 200, printer: false };

export type Amount = { setup: number; monthly: number; yearly: number };

export type Line = Amount & {
  id: ItemId | 'indirim-reklam' | 'yazici';
  kind: 'item' | 'discount' | 'quoted' | 'extra';
  /** Fiyat "…den başlayan". */
  from?: boolean;
  /** Paketle birlikte indirimli satırda, paketsiz aylık fiyat (üstü çizili gösterilir). */
  normalMonthly?: number;
};

/** Şimdiki seçimin toplamı ile pakete geçilince çıkacak toplam. */
export type Suggestion = { current: Amount; withPackage: Amount };

export type Basket = Amount & {
  lines: Line[];
  from: boolean;
  /** Sepette fiyatı görüşmede belirlenecek iş var; toplama dahil değil. */
  quoted: boolean;
  suggestion: Suggestion | null;
};

export const isIncluded = (sel: Selection, id: ItemId) =>
  sel.items.includes('paket') && PACKAGE_CONTENTS.includes(id);

/** Ekle / çıkar. Web sitesinde yalnız biri seçili kalır. */
export function toggle(sel: Selection, id: ItemId): Selection {
  if (sel.items.includes(id)) {
    return { ...sel, items: sel.items.filter((x) => x !== id), printer: id === 'telefon' ? false : sel.printer };
  }
  const rest = WEB_ITEMS.includes(id) ? sel.items.filter((x) => !WEB_ITEMS.includes(x)) : sel.items;
  return { ...sel, items: ITEM_IDS.filter((x) => x === id || rest.includes(x)) };
}

export function addAll(sel: Selection, ids: ItemId[]): Selection {
  return ids.reduce((s, id) => (s.items.includes(id) ? s : toggle(s, id)), sel);
}

const amount = (setup = 0, monthly = 0, yearly = 0): Amount => ({ setup, monthly, yearly });

const TIER: Partial<Record<ItemId, PackageTierKey>> = {
  paket: 'automation-complex',
  hatirlatma: 'automation',
  reklamtalep: 'automation',
  meta: 'ads-meta',
  google: 'ads-google',
  whatsapp: 'whatsapp',
  tek: 'web-landing',
  kurumsal: 'web-site',
  entegre: 'web-integrated',
};

/** Tek kalemin liste fiyatı (indirimsiz, paketten bağımsız). İşe özel işlerde fiyat yok (sıfır). */
export function itemAmount(pricing: RegionalPricing, id: ItemId, minutes: Minutes = 200): Amount {
  if (isCustom(id)) return amount();
  if (id === 'bulma' || id === 'mail') {
    return amount(pricing.outreach.setupFee, pricing.outreach.price);
  }
  if (id === 'instagram') return amount(pricing.extras.instagram.setupFee, pricing.extras.instagram.price);
  if (id === 'yorum') return amount(pricing.extras.reviews.setupFee, pricing.extras.reviews.price);
  if (id === 'telefon') {
    const pack = pricing.creditPacks.find((p) => p.product === 'voice' && p.units === minutes);
    return amount(pricing.packages.voice.setupFee, pack?.price ?? 0);
  }
  const tier = pricing.packages[TIER[id]!];
  if (tier.priceUnit === 'year') return amount(tier.setupFee, 0, tier.price);
  return amount(tier.setupFee, tier.price);
}

/** Meta + Google birlikte alınınca otomatik indirim (negatif tutar). */
export function adsDiscount(pricing: RegionalPricing): Amount {
  const p = pricing.packages;
  return amount(0, p['ads-both'].price - p['ads-meta'].price - p['ads-google'].price);
}

const isAd = (id: ItemId) => id === 'meta' || id === 'google';

/** Paket seçiliyken reklam kaleminin ve ikili indirimin paket fiyatı. */
function adLine(pricing: RegionalPricing, id: 'meta' | 'google' | 'indirim-reklam') {
  const { single, both } = pricing.packageAds;
  if (id === 'indirim-reklam') {
    return { monthly: both - single * 2, normalMonthly: adsDiscount(pricing).monthly };
  }
  return { monthly: single, normalMonthly: itemAmount(pricing, id).monthly };
}

/** Paketin sabit fiyatlı kalemleri tek tek alınsaydı ne tutardı (teklif hazırlamanın liste fiyatı yok). */
export function separateTotal(pricing: RegionalPricing): Amount {
  const b = computeBasket(pricing, addAll(EMPTY_SELECTION, PACKAGE_CONTENTS));
  return amount(b.setup, b.monthly, b.yearly);
}

const sum = (lines: Amount[]): Amount =>
  lines.reduce((t, l) => amount(t.setup + l.setup, t.monthly + l.monthly, t.yearly + l.yearly), amount());

const firstYear = (a: Amount) => a.setup + a.monthly * 12;

export function computeBasket(pricing: RegionalPricing, sel: Selection): Basket {
  const has = (id: ItemId) => sel.items.includes(id) && !isIncluded(sel, id);
  const lines: Line[] = [];

  for (const id of ITEM_IDS) {
    if (!has(id)) continue;
    if (isCustom(id)) {
      lines.push({ id, kind: 'quoted', ...amount() });
      continue;
    }
    lines.push({
      id,
      kind: 'item',
      from: TIER[id] ? pricing.packages[TIER[id]!].priceFrom : false,
      ...itemAmount(pricing, id, sel.minutes),
      ...(isAd(id) && sel.items.includes('paket') ? adLine(pricing, id as 'meta' | 'google') : {}),
    });
    if (id === 'google' && has('meta')) {
      lines.push({
        id: 'indirim-reklam',
        kind: 'discount',
        ...adsDiscount(pricing),
        ...(sel.items.includes('paket') ? adLine(pricing, 'indirim-reklam') : {}),
      });
    }
    if (id === 'telefon' && sel.printer) {
      lines.push({ id: 'yazici', kind: 'extra', ...amount(pricing.thermalPrinterPrice) });
    }
  }

  const total = sum(lines);

  // Öneri: pakete geçmek aylığı düşürüyorsa ve ya ilk yıl toplamı da düşüyorsa ya da seçimde
  // teklif hazırlama varsa (liste fiyatı olmadığı için toplamda görünmez, pakete dahildir).
  let suggestion: Suggestion | null = null;
  if (!sel.items.includes('paket')) {
    const next = computeBasket(pricing, switchToPackage(sel));
    const cheaper = firstYear(next) < firstYear(total) || sel.items.includes('teklif');
    if (cheaper && next.monthly < total.monthly) {
      suggestion = { current: total, withPackage: amount(next.setup, next.monthly, next.yearly) };
    }
  }

  return {
    lines,
    ...total,
    from: lines.some((l) => l.from),
    quoted: lines.some((l) => l.kind === 'quoted'),
    suggestion,
  };
}

/** Öneri kabul edilince: paket eklenir; kapsadığı kalemler "pakete dahil" olur. */
export const switchToPackage = (sel: Selection) => addAll(sel, ['paket']);

/* ── Adres satırıyla paylaşım. Para birimi bilerek adreste YOK. ── */

export function encodeSelection(sel: Selection): string {
  if (!sel.items.length) return '';
  const q = [`s=${sel.items.join(',')}`];
  if (sel.items.includes('telefon')) {
    if (sel.minutes !== 200) q.push(`dk=${sel.minutes}`);
    if (sel.printer) q.push('yazici=1');
  }
  return q.join('&');
}

export function decodeSelection(search: string): Selection {
  const q = new URLSearchParams(search);
  const wanted = (q.get('s') ?? '').split(',').filter((x): x is ItemId => (ITEM_IDS as readonly string[]).includes(x));
  const dk = Number(q.get('dk'));
  const base: Selection = {
    items: [],
    minutes: (MINUTE_PACKS as readonly number[]).includes(dk) ? (dk as Minutes) : 200,
    printer: false,
  };
  const sel = addAll(base, wanted);
  return { ...sel, printer: q.get('yazici') === '1' && sel.items.includes('telefon') };
}
