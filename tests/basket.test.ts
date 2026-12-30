/* npx tsx --test tests/basket.test.ts */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  EMPTY_SELECTION, addAll, computeBasket, decodeSelection, encodeSelection, isIncluded, switchToPackage, toggle,
  type ItemId,
} from '../src/config/basket';
import { quoteMessage } from '../src/config/basketText';
import { REGIONAL_PRICING } from '../src/config/pricing';

const { TR, GB } = REGIONAL_PRICING;
const pick = (...ids: ItemId[]) => addAll(EMPTY_SELECTION, ids);
const totals = (p: typeof TR, ...ids: ItemId[]) => {
  const b = computeBasket(p, pick(...ids));
  return [b.setup, b.monthly, b.yearly];
};

test('boş sepet sıfır', () => {
  assert.deepEqual(totals(TR), [0, 0, 0]);
});

test('Meta + Google birleşik fiyata iner, iki para biriminde', () => {
  assert.deepEqual(totals(GB, 'meta'), [0, 100, 0]);
  assert.deepEqual(totals(GB, 'meta', 'google'), [0, 150, 0]);
  assert.deepEqual(totals(TR, 'meta', 'google'), [0, 10999, 0]);
  const lines = computeBasket(TR, pick('meta', 'google')).lines;
  assert.equal(lines.find((l) => l.id === 'indirim-reklam')?.monthly, -1999);
});

test('müşteri bulma + mail birleşik fiyata iner', () => {
  assert.deepEqual(totals(GB, 'bulma'), [500, 100, 0]);
  assert.deepEqual(totals(TR, 'mail'), [18500, 3500, 0]);
  assert.deepEqual(totals(GB, 'bulma', 'mail'), [950, 149, 0]);
  assert.deepEqual(totals(TR, 'bulma', 'mail'), [35000, 4900, 0]);
});

test('paket içeriği ikinci kez ücretlendirilmez', () => {
  const all = pick('teklif', 'hatirlatma', 'bulma', 'mail', 'whatsapp', 'paket');
  assert.deepEqual([computeBasket(TR, all).setup, computeBasket(TR, all).monthly], [100000, 9900]);
  assert.deepEqual([computeBasket(GB, all).setup, computeBasket(GB, all).monthly], [2950, 399]);
  assert.equal(computeBasket(GB, all).from, true);
  assert.equal(computeBasket(GB, all).lines.length, 1);
  assert.equal(isIncluded(all, 'whatsapp'), true);
  assert.equal(isIncluded(all, 'telefon'), false);
  // Paket çıkarılınca seçilenler geri gelir.
  assert.ok(computeBasket(GB, toggle(all, 'paket')).lines.length > 1);
});

test('paket dışı kalemler pakete eklenir', () => {
  assert.deepEqual(totals(GB, 'paket', 'meta'), [2950, 499, 0]);
});

test('web sitesinde tek seçim; yıllık ücret aylığa karışmaz', () => {
  const sel = pick('tek', 'kurumsal', 'entegre');
  assert.deepEqual(sel.items, ['entegre']);
  const b = computeBasket(GB, sel);
  assert.deepEqual([b.setup, b.monthly, b.yearly], [500, 0, 100]);
  assert.deepEqual(totals(TR, 'kurumsal'), [25999, 0, 6499]);
});

test('telefon: dakika paketi ve isteğe bağlı yazıcı', () => {
  const sel = { ...pick('telefon'), minutes: 500 as const, printer: true };
  assert.deepEqual([computeBasket(GB, sel).setup, computeBasket(GB, sel).monthly], [400, 140]);
  assert.deepEqual([computeBasket(TR, sel).setup, computeBasket(TR, sel).monthly], [25998, 7499]);
  assert.equal(toggle(sel, 'telefon').printer, false);
});

test('başka bir iş: fiyat yok, toplamı değiştirmez', () => {
  assert.deepEqual(totals(TR, 'baska'), [0, 0, 0]);
  assert.equal(computeBasket(TR, pick('baska')).lines[0].kind, 'quoted');
});

test('öneri: ayrı kalemler ilk yılda paketi geçince', () => {
  const all = pick('teklif', 'hatirlatma', 'bulma', 'mail', 'whatsapp');
  const s = computeBasket(TR, all).suggestion;
  // 84.900 + 12 × 11.939 > 100.000 + 12 × 9.900
  assert.deepEqual(s, { itemsFirstYear: 84900 + 12 * 11939, packageFirstYear: 218800 });
  assert.equal(computeBasket(TR, pick('teklif', 'bulma', 'mail')).suggestion, null);
  // GBP'de ayrı kalemlerin hepsi paketten ucuz: öneri çıkmaz.
  assert.equal(computeBasket(GB, all).suggestion, null);
  // Reklam paket dışıdır, öneriyi tetiklemez.
  assert.equal(computeBasket(TR, pick('meta', 'google', 'entegre', 'telefon')).suggestion, null);
  const switched = switchToPackage(all);
  assert.equal(computeBasket(TR, switched).suggestion, null);
  assert.equal(computeBasket(TR, switched).monthly, 9900);
});

test('adres: liste gidip gelir, para birimi yazılmaz', () => {
  const sel = { ...pick('meta', 'telefon', 'entegre'), minutes: 1000 as const, printer: true };
  const q = encodeSelection(sel);
  assert.deepEqual(decodeSelection(`?${q}`), sel);
  assert.doesNotMatch(q, /gbp|try|tl|£|p=|cur/i);
  assert.deepEqual(decodeSelection('?s=uydurma,tek,entegre&dk=7&yazici=1'), { items: ['entegre'], minutes: 200, printer: false });
});

test('WhatsApp mesajı tek para biriminde, toplamlarla', () => {
  const sel = pick('meta', 'google', 'baska', 'kurumsal');
  const tr = quoteMessage(sel, 'TR', false);
  assert.match(tr, /Aylık toplam: ₺10\.999/);
  assert.match(tr, /Kurulum \(bir kere\): ₺25\.999/);
  assert.match(tr, /Yıllık \(2\. yıldan itibaren\): ₺6\.499/);
  assert.match(tr, /Başka bir iş: görüşerek/);
  assert.doesNotMatch(tr, /£/);
  const en = quoteMessage(pick('paket'), 'GB', true);
  assert.match(en, /Monthly total: from £399/);
  assert.match(en, /Setup \(one-off\): from £2,950/);
  assert.doesNotMatch(en, /₺|TL/);
});
