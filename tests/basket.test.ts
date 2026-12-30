/* npx tsx --test tests/basket.test.ts */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  EMPTY_SELECTION, PACKAGE_CONTENTS, addAll, computeBasket, decodeSelection, encodeSelection, isIncluded, separateTotal, switchToPackage, toggle,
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
  assert.deepEqual(totals(GB, 'bulma'), [800, 120, 0]);
  assert.deepEqual(totals(TR, 'mail'), [25000, 3500, 0]);
  assert.deepEqual(totals(GB, 'bulma', 'mail'), [1450, 219, 0]);
  assert.deepEqual(totals(TR, 'bulma', 'mail'), [45000, 5900, 0]);
});

test('paket içeriği ikinci kez ücretlendirilmez', () => {
  const all = pick(...PACKAGE_CONTENTS, 'paket');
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
  assert.deepEqual(totals(GB, 'paket', 'telefon'), [3150, 459, 0]);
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

test('paket tek tek almaktan ucuz: kurulumda da aylıkta da, iki para biriminde', () => {
  const round = (v: number) => Math.round(v * 100) / 100;
  for (const [p, setup, monthly] of [[TR, 109800, 14429], [GB, 3098, 475.9]] as const) {
    const separate = separateTotal(p);
    assert.deepEqual([separate.setup, round(separate.monthly)], [setup, monthly]);
    const paket = computeBasket(p, pick('paket'));
    assert.ok(separate.setup > paket.setup, `${p.region} kurulum`);
    assert.ok(separate.monthly > paket.monthly, `${p.region} aylık`);
    // Birlikte indirimleri de her zaman tek tek almaktan ucuz.
    assert.ok(p.outreach.both.setupFee < p.outreach.single.setupFee * 2);
    assert.ok(p.outreach.both.price < p.outreach.single.price * 2);
    assert.ok(p.packageAds.single < p.packages['ads-meta'].price);
    assert.ok(p.packageAds.single < p.packages['ads-google'].price);
    assert.ok(p.packageAds.both < p.packages['ads-both'].price);
  }
});

test('reklamdan gelen talepler: hazır otomasyon fiyatı, pakete dahil', () => {
  assert.deepEqual(totals(TR, 'reklamtalep'), [14900, 1490, 0]);
  assert.deepEqual(totals(GB, 'reklamtalep'), [349, 49, 0]);
  assert.equal(isIncluded(pick('paket', 'reklamtalep'), 'reklamtalep'), true);
});

test('paketle birlikte reklam paket fiyatına iner', () => {
  assert.deepEqual(totals(TR, 'paket', 'meta'), [100000, 14900, 0]);
  assert.deepEqual(totals(TR, 'paket', 'google'), [100000, 14900, 0]);
  assert.deepEqual(totals(TR, 'paket', 'meta', 'google'), [100000, 18400, 0]);
  assert.deepEqual(totals(GB, 'paket', 'meta'), [2950, 474, 0]);
  assert.deepEqual(totals(GB, 'paket', 'google'), [2950, 474, 0]);
  assert.deepEqual(totals(GB, 'paket', 'meta', 'google'), [2950, 514, 0]);
  const meta = computeBasket(TR, pick('paket', 'meta')).lines.find((l) => l.id === 'meta');
  assert.deepEqual([meta?.monthly, meta?.normalMonthly], [5000, 6499]);
  assert.equal(computeBasket(TR, pick('meta')).lines[0].normalMonthly, undefined);
  assert.match(quoteMessage(pick('paket', 'meta'), 'TR', false), /₺5\.000 \(pakete özel\)/);
});

test('öneri: paket seçilenlerden ucuzsa, iki para biriminde', () => {
  for (const p of [TR, GB]) {
    const all = pick(...PACKAGE_CONTENTS);
    const s = computeBasket(p, all).suggestion;
    assert.ok(s, p.region);
    assert.ok(s.current.setup > s.withPackage.setup && s.current.monthly > s.withPackage.monthly);
    assert.equal(computeBasket(p, switchToPackage(all)).suggestion, null);
    // Küçük seçimde paket pahalı: öneri yok.
    assert.equal(computeBasket(p, pick('teklif', 'hatirlatma')).suggestion, null);
    // Reklam ve web tek başına paketi ucuz yapmaz.
    assert.equal(computeBasket(p, pick('meta', 'google', 'entegre', 'telefon')).suggestion, null);
    // Reklamdaki paket indirimi karşılaştırmaya girer.
    const withAds = computeBasket(p, addAll(all, ['meta', 'google'])).suggestion;
    assert.equal(withAds?.withPackage.monthly, p.packages['automation-complex'].price + p.packageAds.both);
  }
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
