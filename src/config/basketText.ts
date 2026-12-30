/* WhatsApp'a hazır mesaj: sepetteki liste + toplamlar, tek para biriminde. */
import { computeBasket, isIncluded, PACKAGE_CONTENTS, type Line, type Selection } from './basket';
import { REGIONAL_PRICING, type PricingRegionCode } from './pricing';
import { ITEMS } from '../content/fiyatSecici';
import { formatPrice, ablativeTR } from '../utils/formatPrice';

export function lineName(line: Line, sel: Selection, isEN: boolean): string {
  const lang = isEN ? 'en' : 'tr';
  if (line.id === 'indirim-reklam') return isEN ? 'Discount: Meta + Google together' : 'İndirim: Meta + Google birlikte';
  if (line.id === 'yazici') return isEN ? 'Order printer' : 'Sipariş yazıcısı';
  const name = ITEMS[line.id].name[lang];
  if (line.id === 'telefon') return `${name} (${sel.minutes.toLocaleString(isEN ? 'en-GB' : 'tr-TR')} ${isEN ? 'minutes a month' : 'dakika/ay'})`;
  return name;
}

export function quoteMessage(sel: Selection, region: PricingRegionCode, isEN: boolean): string {
  const basket = computeBasket(REGIONAL_PRICING[region], sel);
  const t = (tr: string, en: string) => (isEN ? en : tr);
  const money = (v: number, from?: boolean) => {
    const p = (v < 0 ? '-' : '') + formatPrice(Math.abs(v), region);
    if (!from) return p;
    return isEN ? `from ${p}` : `${p}${ablativeTR(v)}`;
  };

  const rows = basket.lines.map((l) => {
    if (l.kind === 'quoted') return `- ${lineName(l, sel, isEN)}: ${t('görüşmede belirlenir', 'priced after we talk')}`;
    const parts = [
      l.setup ? `${t('kurulum', 'setup')} ${money(l.setup, l.from)}` : '',
      l.monthly ? `${t('aylık', 'monthly')} ${money(l.monthly, l.from)}${l.normalMonthly !== undefined ? ` (${t('pakete özel', 'with the package')})` : ''}` : '',
      l.yearly ? `${t('yıllık (2. yıldan)', 'yearly (from year 2)')} ${money(l.yearly)}` : '',
    ].filter(Boolean);
    const inside = l.id === 'paket'
      ? ` (${t('içinde', 'includes')}: ${PACKAGE_CONTENTS.filter((id) => isIncluded(sel, id)).map((id) => ITEMS[id].name[isEN ? 'en' : 'tr']).join(', ')})`
      : '';
    return `- ${lineName(l, sel, isEN)}${inside}: ${parts.join(', ')}`;
  });

  return [
    t('Merhaba, fiyat sayfanızdan bu listeyle teklif istiyorum:', 'Hi, I would like a quote for this list from your pricing page:'),
    ...rows,
    '',
    `${t('Aylık toplam', 'Monthly total')}: ${money(basket.monthly, basket.from)}`,
    `${t('Kurulum (bir kere)', 'Setup (one-off)')}: ${money(basket.setup, basket.from)}`,
    ...(basket.yearly ? [`${t('Yıllık (2. yıldan itibaren)', 'Yearly (from year 2)')}: ${money(basket.yearly)}`] : []),
    ...(basket.quoted ? [t('Görüşmede belirlenecek işler toplama dahil değil.', 'Items priced after we talk are not in the totals.')] : []),
    t('Kullanım ücretleri bu toplama dahil değil.', 'Usage fees are not in these totals.'),
  ].join('\n');
}
