/* npx tsx --test tests/basket.test.ts */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  CUSTOM_IDS, EMPTY_SELECTION, PACKAGE_CONTENTS, addAll, computeBasket, decodeSelection, encodeSelection, isIncluded,
  separateTotal, switchToPackage, toggle, type ItemId,
} from '../src/config/basket';
import { quoteMessage } from '../src/config/basketText';
import { REGIONAL_PRICING } from '../src/config/pricing';

const { TR, GB } = REGIONAL_PRICING;
const pick = (...ids: ItemId[]) => addAll(EMPTY_SELECTION, ids);
const round = (v: number) => Math.round(v * 100) / 100;
const totals = (p: typeof TR, ...ids: ItemId[]) => {
  const b = computeBasket(p, pick(...ids));
  return [b.setup, round(b.monthly), b.yearly];
};
const FIVE = PACKAGE_CONTENTS.filter((id) => id !== 'teklif');

test('boş sepet sıfır', () => {
  assert.deepEqual(totals(TR), [0, 0, 0]);
});

test('sabit fiyatlı işler, iki para biriminde', () => {
  const expected: [ItemId, number[], number[]][] = [
    ['whatsapp', [200, 9.9], [12999, 649]],
    ['instagram', [200, 9.9], [12999, 649]],
    ['yorum', [200, 25], [12999, 1490]],
    ['reklamtalep', [200, 25], [12999, 1490]],
    ['hatirlatma', [200, 25], [12999, 1490]],
    ['bulma', [300, 55], [19500, 3500]],
    ['mail', [300, 55], [19500, 3500]],
  ];
  for (const [id, gb, tr] of expected) {
    assert.deepEqual(totals(GB, id), [...gb, 0], id);
    assert.deepEqual(totals(TR, id), [...tr, 0], id);
  }
});

test('müşteri bulma + mail için özel fiyat yok: ikisi toplanır', () => {
  assert.deepEqual(totals(GB, 'bulma', 'mail'), [600, 110, 0]);
  assert.deepEqual(totals(TR, 'bulma', 'mail'), [39000, 7000, 0]);
  assert.equal(computeBasket(TR, pick('bulma', 'mail')).lines.length, 2);
});

test('Meta + Google birleşik fiyata iner, iki para biriminde', () => {
  assert.deepEqual(totals(GB, 'meta'), [0, 100, 0]);
  assert.deepEqual(totals(GB, 'meta', 'google'), [0, 150, 0]);
  assert.deepEqual(totals(TR, 'meta', 'google'), [0, 10999, 0]);
  const lines = computeBasket(TR, pick('meta', 'google')).lines;
  assert.equal(lines.find((l) => l.id === 'indirim-reklam')?.monthly, -1999);
});

test('paket içeriği ikinci kez ücretlendirilmez', () => {
  const all = pick(...PACKAGE_CONTENTS, 'paket');
  assert.deepEqual([computeBasket(TR, all).setup, computeBasket(TR, all).monthly], [100000, 9900]);
  assert.deepEqual([computeBasket(GB, all).setup, computeBasket(GB, all).monthly], [1500, 150]);
  assert.equal(computeBasket(GB, all).from, true);
  assert.equal(computeBasket(GB, all).quoted, false);
  assert.equal(computeBasket(GB, all).lines.length, 1);
  assert.equal(isIncluded(all, 'teklif'), true);
  assert.equal(isIncluded(all, 'instagram'), false);
  // Paket çıkarılınca seçilenler geri gelir.
  assert.ok(computeBasket(GB, toggle(all, 'paket')).lines.length > 1);
});

test('paket dışı kalemler pakete eklenir', () => {
  assert.deepEqual(totals(GB, 'paket', 'telefon'), [1700, 210, 0]);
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

test('işe özel işler: toplama sıfır ekler, "toplama dahil değil" notu düşer', () => {
  for (const p of [TR, GB]) {
    assert.deepEqual(totals(p, ...CUSTOM_IDS), [0, 0, 0]);
    const b = computeBasket(p, pick('whatsapp', 'teklif', 'stok'));
    assert.deepEqual([b.setup, b.monthly], [p.packages.whatsapp.setupFee, p.packages.whatsapp.price]);
    assert.equal(b.quoted, true);
    assert.deepEqual(b.lines.map((l) => l.kind), ['item', 'quoted', 'quoted']);
  }
  const msg = quoteMessage(pick('teklif', 'stok'), 'TR', false);
  assert.match(msg, /Teklif hazırlama: görüşmede belirlenir/);
  assert.match(msg, /Stok azalınca uyarı: görüşmede belirlenir/);
  assert.match(msg, /toplama dahil değil/);
  assert.doesNotMatch(quoteMessage(pick('whatsapp'), 'TR', false), /görüşmede/);
});

test('paketin aylığı, beş sabit kalemin tek tek aylığından ucuz; kurulum için böyle bir iddia yok', () => {
  for (const [p, setup, monthly] of [[TR, 77997, 10629], [GB, 1200, 169.9]] as const) {
    const separate = separateTotal(p);
    assert.deepEqual([separate.setup, round(separate.monthly)], [setup, monthly]);
    assert.deepEqual(totals(p, ...FIVE), [setup, monthly, 0]);
    const paket = computeBasket(p, pick('paket'));
    assert.ok(paket.monthly < separate.monthly, `${p.region} aylık`);
    // Kurulumda paket daha yüksek: fark teklif hazırlamadır (liste fiyatı yok).
    assert.ok(paket.setup > separate.setup, `${p.region} kurulum`);
    assert.ok(p.packageAds.single < p.packages['ads-meta'].price);
    assert.ok(p.packageAds.single < p.packages['ads-google'].price);
    assert.ok(p.packageAds.both < p.packages['ads-both'].price);
  }
});

test('paketle birlikte reklam paket fiyatına iner', () => {
  assert.deepEqual(totals(TR, 'paket', 'meta'), [100000, 14900, 0]);
  assert.deepEqual(totals(TR, 'paket', 'google'), [100000, 14900, 0]);
  assert.deepEqual(totals(TR, 'paket', 'meta', 'google'), [100000, 18400, 0]);
  assert.deepEqual(totals(GB, 'paket', 'meta'), [1500, 225, 0]);
  assert.deepEqual(totals(GB, 'paket', 'meta', 'google'), [1500, 265, 0]);
  const meta = computeBasket(TR, pick('paket', 'meta')).lines.find((l) => l.id === 'meta');
  assert.deepEqual([meta?.monthly, meta?.normalMonthly], [5000, 6499]);
  assert.match(quoteMessage(pick('paket', 'meta'), 'TR', false), /₺5\.000 \(pakete özel\)/);
});

test('öneri: yalnız paket aylığı düşürüyor ve avantajlıysa', () => {
  for (const p of [TR, GB]) {
    // Beş sabit iş tek başına: ilk yılda paket daha pahalı, öneri yok.
    assert.equal(computeBasket(p, pick(...FIVE)).suggestion, null, p.region);
    // Teklif hazırlama da istenince paket önerilir.
    const s = computeBasket(p, pick(...PACKAGE_CONTENTS)).suggestion;
    assert.ok(s, p.region);
    assert.ok(s.withPackage.monthly < s.current.monthly);
    // Reklamdaki paket indirimi karşılaştırmaya girer.
    const withAds = computeBasket(p, pick(...FIVE, 'meta', 'google')).suggestion;
    assert.equal(withAds?.withPackage.monthly, p.packages['automation-complex'].price + p.packageAds.both);
    assert.equal(computeBasket(p, switchToPackage(pick(...PACKAGE_CONTENTS))).suggestion, null);
    assert.equal(computeBasket(p, pick('teklif')).suggestion, null);
    assert.equal(computeBasket(p, pick('meta', 'google', 'entegre', 'telefon')).suggestion, null);
  }
});

test('adres: liste gidip gelir, para birimi yazılmaz', () => {
  const sel = { ...pick('meta', 'telefon', 'entegre', 'stok'), minutes: 1000 as const, printer: true };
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
  assert.match(tr, /Başka bir iş: görüşmede belirlenir/);
  assert.doesNotMatch(tr, /£/);
  const en = quoteMessage(pick('paket'), 'GB', true);
  assert.match(en, /Monthly total: from £150/);
  assert.match(en, /Setup \(one-off\): from £1,500/);
  assert.doesNotMatch(en, /₺|TL/);
});
