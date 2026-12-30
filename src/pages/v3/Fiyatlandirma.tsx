import { useEffect, useState } from 'react';
import { Seo, breadcrumbSchema } from '../../components/seo/Seo';
import { KapanisBandi, useV3 } from '../../components/v3/parts';
import {
  EMPTY_SELECTION, MINUTE_PACKS, addAll, decodeSelection, encodeSelection, isIncluded, itemAmount, separateTotal, toggle,
  type ItemId, type Selection,
} from '../../config/basket';
import { type RegionalPricing } from '../../config/pricing';
import { formatUnitRate } from '../../utils/formatPrice';
import { GROUPS, ITEMS, PACKAGE_ROWS } from '../../content/fiyatSecici';
import { Amount, Was, useMoney, useOwnerView, type Money } from './fiyatParts';
import { FiyatSepeti } from './FiyatSepeti';
import '../../styles/fiyat-secici.css';

/* /fiyatlandirma: bütün fiyatlar tek sayfada, kalem kalem seçilir. /pricing ve /packages buraya 301 alır.
   Rakamlar yalnız pricing.ts'den. Ödeme yok; liste WhatsApp'tan teklif isteği olarak gider. */

export default function Fiyatlandirma() {
  const { isEN, t } = useV3();
  const lang = isEN ? 'en' : 'tr';
  const { dual, close } = useOwnerView();
  const money = useMoney(dual);
  const [sel, setSel] = useState<Selection>(() =>
    typeof window === 'undefined' ? EMPTY_SELECTION : decodeSelection(window.location.search),
  );

  // Seçim adrese yazılır; adres paylaşılınca aynı liste açılır. Para birimi adrese girmez.
  useEffect(() => {
    const url = new URL(window.location.href);
    ['s', 'dk', 'yazici'].forEach((k) => url.searchParams.delete(k));
    const own = encodeSelection(sel);
    const rest = url.searchParams.toString();
    const q = [own, rest].filter(Boolean).join('&');
    window.history.replaceState(window.history.state, '', url.pathname + (q ? `?${q}` : '') + url.hash);
  }, [sel]);

  const flip = (id: ItemId) => setSel((s) => toggle(s, id));

  return (
    <>
      <Seo
        title={t('Fiyatlandırma · MGL Digital Media', 'Pricing · MGL Digital Media')}
        description={t('Bütün fiyatlar tek sayfada: otomasyon, reklam, asistan ve web sitesi. İstediğiniz kalemleri seçin, toplamı görün, teklif isteyin.', 'Every price on one page: automation, ads, assistants and websites. Pick what you need, see the total, request a quote.')}
        path="/fiyatlandirma"
        locale={isEN ? 'en_GB' : 'tr_TR'}
        jsonLd={[breadcrumbSchema([{ name: t('Ana Sayfa', 'Home'), path: '/' }, { name: t('Fiyatlandırma', 'Pricing'), path: '/fiyatlandirma' }])]}
      />

      <div className="v3-wrap pick">
        <header className="pick-intro">
          {dual && (
            <div className="pick-owner">
              <span>{t('Sana özel görünüm', 'Your private view')}</span>
              <button type="button" onClick={close}>{t('Kapat', 'Close')}</button>
            </div>
          )}
          <div className="v3-tag">{t('Fiyatlandırma', 'Pricing')}</div>
          <h1 className="v3-h1">{t('Fiyatlar açık.', 'Prices are public.')}<br /><span className="soft">{t('İhtiyacınız olanı seçin.', 'Pick what you need.')}</span></h1>
          <p className="v3-lede">{t('Kalemleri ekleyin, aylık ve kurulum toplamını görün, listeyi WhatsApp’tan gönderip teklif isteyin.', 'Add items, see the monthly and setup totals, then send the list on WhatsApp to request a quote.')}</p>
        </header>

        <div className="pick-layout">
          <div className="pick-groups">
            {GROUPS.map((g) => (
              <section key={g.key} className="pick-group" aria-labelledby={`g-${g.key}`}>
                <h2 id={`g-${g.key}`}>{g.title[lang]}</h2>
                {g.note && <p className="pick-group__note">{g.note[lang]}</p>}
                <div className="pick-items">
                  {g.items.map((id) => (
                    <ItemCard key={id} id={id} sel={sel} setSel={setSel} flip={flip} money={money} />
                  ))}
                </div>
                {g.key === 'otomasyon' && <Combo ids={['bulma', 'mail']} sel={sel} setSel={setSel} money={money} />}
                {g.key === 'reklam' && <Combo ids={['meta', 'google']} sel={sel} setSel={setSel} money={money} />}
                {g.more && <a className="pick-more" href={(isEN ? '/en' : '') + g.more.href}>{g.more.label[lang]} →</a>}
              </section>
            ))}
          </div>
          <FiyatSepeti sel={sel} setSel={setSel} remove={flip} money={money} dual={dual} />
        </div>
      </div>
      <KapanisBandi />
    </>
  );
}

type CardProps = { sel: Selection; setSel: (s: Selection) => void; money: Money };

function Combo({ ids, sel, setSel, money }: CardProps & { ids: ['bulma', 'mail'] | ['meta', 'google'] }) {
  const { isEN, t } = useV3();
  const mail = ids[0] === 'bulma';
  const inPackage = sel.items.includes('paket');
  if (!mail || !inPackage) {
    const both = ids.every((id) => sel.items.includes(id));
    const setup = (p: RegionalPricing) => p.outreach.both.setupFee;
    const normal = (p: RegionalPricing) => (mail ? p.outreach.both.price : p.packages['ads-both'].price);
    const monthly = (p: RegionalPricing) => (mail || !inPackage ? normal(p) : p.packageAds.both);
    return (
      <div className="pick-combo">
        <div>
          <strong>{mail ? t('Müşteri bulma + tanıtım maili birlikte', 'Lead finding + outreach email together') : t('Meta + Google birlikte', 'Meta + Google together')}</strong>
          <div className="pick-prices">
            {mail && <div><span>{t('Kurulum', 'Setup')}</span><Amount money={money} value={setup} isEN={isEN} /></div>}
            <div>
              <span>{!mail && inPackage ? t('Aylık · Pakete özel', 'Monthly · with the package') : t('Aylık', 'Monthly')}</span>
              {!mail && inPackage && <Was label={t('Normal fiyat', 'Normal price')} money={money} value={normal} isEN={isEN} />}
              <Amount money={money} value={monthly} isEN={isEN} />
            </div>
          </div>
          <p>{t('İkisi seçilince indirim kendiliğinden düşer.', 'The discount applies automatically when both are picked.')}</p>
        </div>
        <button type="button" className="pick-add" disabled={both} onClick={() => setSel(addAll(sel, ids))}>
          {both ? t('Eklendi', 'Added') : t('İkisini ekle', 'Add both')}
        </button>
      </div>
    );
  }
  return null;
}

function ItemCard({ id, sel, setSel, flip, money }: CardProps & { id: ItemId; flip: (id: ItemId) => void }) {
  const { isEN, t } = useV3();
  const lang = isEN ? 'en' : 'tr';
  const item = ITEMS[id];
  const added = sel.items.includes(id);
  const included = isIncluded(sel, id);
  const from = id === 'paket';
  const part = (key: 'setup' | 'monthly' | 'yearly') => (p: RegionalPricing) => itemAmount(p, id, sel.minutes)[key];
  const isWeb = id === 'tek' || id === 'kurumsal' || id === 'entegre';
  const isAd = id === 'meta' || id === 'google';
  const special = isAd && sel.items.includes('paket');

  return (
    <article className={`pick-item ${added && !included ? 'is-added' : ''} ${included ? 'is-included' : ''} ${id === 'paket' ? 'is-package' : ''}`} data-item={id}>
      <div className="pick-item__info">
        <h3>{item.name[lang]}</h3>
        <p>{item.text[lang]}</p>
        <p className="pick-item__terms">{item.terms[lang]}</p>
      </div>

      {id === 'paket' && <PackageDetail money={money} />}

      {id !== 'baska' && (
        <div className="pick-prices">
          {id === 'paket' ? null : !isAd && id !== 'whatsapp' ? (
            <div><span>{t('Kurulum', 'Setup')}</span><Amount money={money} value={part('setup')} from={from} isEN={isEN} /></div>
          ) : (
            <div><span>{t('Kurulum', 'Setup')}</span><b>{t('Yok', 'None')}</b></div>
          )}
          {isWeb ? (
            <div><span>{t('Yıllık barındırma (2. yıldan)', 'Yearly hosting (from year 2)')}</span><Amount money={money} value={part('yearly')} isEN={isEN} /></div>
          ) : special ? (
            <div>
              <span>{t('Aylık · Pakete özel', 'Monthly · with the package')}</span>
              <Was label={t('Normal fiyat', 'Normal price')} money={money} value={part('monthly')} isEN={isEN} />
              <Amount money={money} value={(p) => p.packageAds.single} isEN={isEN} />
            </div>
          ) : id !== 'paket' && (
            <div><span>{id === 'telefon' ? t('Aylık dakika paketi', 'Monthly minute pack') : t('Aylık', 'Monthly')}</span><Amount money={money} value={part('monthly')} from={from} isEN={isEN} /></div>
          )}
          {id === 'paket' && (
            <>
              <div><span>{t('Kurulum', 'Setup')}</span><Amount money={money} value={part('setup')} from isEN={isEN} /></div>
              <div><span>{t('Aylık', 'Monthly')}</span><Amount money={money} value={part('monthly')} from isEN={isEN} /></div>
              <div className="pick-saving">
                <span>{t('Kazanç: kurulum', 'You save: setup')}</span>
                <Amount money={money} isEN={isEN} value={(p) => separateTotal(p).setup - itemAmount(p, 'paket').setup} />
              </div>
              <div className="pick-saving">
                <span>{t('Kazanç: aylık', 'You save: monthly')}</span>
                <Amount money={money} isEN={isEN} value={(p) => separateTotal(p).monthly - itemAmount(p, 'paket').monthly} />
              </div>
              <p className="pick-prices__note">
                {t('Kazanç paketin başlangıç fiyatına göredir. Paketle Meta reklam yönetimi', 'Savings are against the starting price. With the package, Meta ads management is')}{' '}
                <Amount money={money} isEN={isEN} value={(p) => p.packageAds.single} />{t(', Meta + Google', ', Meta + Google')}{' '}
                <Amount money={money} isEN={isEN} value={(p) => p.packageAds.both} /> {t('(aylık).', '(a month).')}
              </p>
            </>
          )}
        </div>
      )}

      {id === 'whatsapp' && (
        <p className="pick-item__extra">
          {t('Kullanım ayrıca: yanıt başına paketsiz', 'Usage is extra: per reply without a bundle')}{' '}
          <Amount money={money} isEN={isEN} value={(p) => p.packages.whatsapp.usageRate ?? 0} format={formatUnitRate} />
        </p>
      )}

      {id === 'telefon' && (
        <div className="pick-options">
          <fieldset>
            <legend>{t('Aylık dakika', 'Minutes a month')}</legend>
            {MINUTE_PACKS.map((m) => (
              <button key={m} type="button" aria-pressed={sel.minutes === m} onClick={() => setSel({ ...sel, minutes: m })}>
                {m.toLocaleString(isEN ? 'en-GB' : 'tr-TR')}
              </button>
            ))}
          </fieldset>
          <label>
            <input
              type="checkbox"
              checked={sel.printer}
              onChange={(e) => setSel({ ...addAll(sel, ['telefon']), printer: e.target.checked })}
            />
            <span>{t('Sipariş yazıcısı da istiyorum', 'Add an order printer')} · <Amount money={money} value={(p) => p.thermalPrinterPrice} isEN={isEN} /></span>
          </label>
        </div>
      )}

      {included ? (
        <div className="pick-included">{t('Pakete dahil', 'Included in the package')}</div>
      ) : (
        <button type="button" className="pick-add" aria-pressed={added} onClick={() => flip(id)}>
          {added ? t('Eklendi ✓', 'Added ✓') : t('Ekle', 'Add')}
        </button>
      )}
    </article>
  );
}

/** Paket kartı: içindeki kalemler ve tek tek alınsa ne tutacağı. */
function PackageDetail({ money }: { money: Money }) {
  const { isEN, t } = useV3();
  const lang = isEN ? 'en' : 'tr';
  return (
    <>
      <ul className="pick-inside">
        {PACKAGE_ROWS.map((r) => (
          <li key={r.title.tr}><strong>{r.title[lang]}</strong> <span>{r.text[lang]}</span></li>
        ))}
      </ul>
      <div className="pick-separate">
        <strong>{t('Tek tek alınsa', 'Bought one by one')}</strong>
        <div><span>{t('Kurulum', 'Setup')}</span><Was label={t('Tek tek alınsa', 'Bought one by one')} money={money} value={(p) => separateTotal(p).setup} isEN={isEN} /></div>
        <div><span>{t('Aylık', 'Monthly')}</span><Was label={t('Tek tek alınsa', 'Bought one by one')} money={money} value={(p) => separateTotal(p).monthly} isEN={isEN} /></div>
      </div>
    </>
  );
}
