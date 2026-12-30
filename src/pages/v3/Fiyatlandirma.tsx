import { useEffect, useState } from 'react';
import { Seo, breadcrumbSchema } from '../../components/seo/Seo';
import { KapanisBandi, useV3 } from '../../components/v3/parts';
import {
  EMPTY_SELECTION, MINUTE_PACKS, addAll, decodeSelection, encodeSelection, isIncluded, itemAmount, separateTotal, toggle,
  type ItemId, type Selection,
} from '../../config/basket';
import { type RegionalPricing } from '../../config/pricing';
import { formatUnitRate } from '../../utils/formatPrice';
import { CUSTOM_GROUPS, GROUPS, ITEMS, PACKAGE_ROWS } from '../../content/fiyatSecici';
import { Amount, Was, taxNotes, useMoney, useOwnerView, type Money } from './fiyatParts';
import { FiyatSepeti } from './FiyatSepeti';
import '../../styles/fiyat-secici.css';

/* /fiyatlandirma: bütün fiyatlar tek sayfada, kalem kalem seçilir. /pricing ve /packages buraya 301 alır.
   Sıra: sabit fiyatlı işler, uçtan uca paket, işe özel otomasyonlar.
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
        description={t('Sabit fiyatlı işler, uçtan uca paket ve işe özel otomasyonlar tek sayfada. İstediğiniz kalemleri seçin, toplamı görün, teklif isteyin.', 'Fixed-price jobs, an end-to-end package and custom automations on one page. Pick what you need, see the total, request a quote.')}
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
          <p className="pick-usage-note">{t('Yapay zeka, mesaj ve veri gibi kullanım ücretleri fiyatlara dahil değildir, size aittir. Her kalemin altında yazar.', 'Usage fees such as AI, messages and data are not in these prices; you pay them. Each item says which.')}{taxNotes(money, isEN).map((n) => <span key={n} data-tax> {n}</span>)}</p>
        </header>

        <div className="pick-layout">
          <div className="pick-groups">
            {GROUPS.map((g) => (
              <section key={g.key} className="pick-group" data-group={g.key} aria-labelledby={`g-${g.key}`}>
                {g.part && <p className="pick-part">{g.part[lang]}</p>}
                <h2 id={`g-${g.key}`}>{g.title[lang]}</h2>
                {g.note && <p className="pick-group__note">{g.note[lang]}</p>}
                <div className="pick-items">
                  {g.items.map((id) => (
                    <ItemCard key={id} id={id} sel={sel} setSel={setSel} flip={flip} money={money} />
                  ))}
                </div>
                {g.key === 'reklam' && <AdsCombo sel={sel} setSel={setSel} money={money} />}
                {g.more && <a className="pick-more" href={(isEN ? '/en' : '') + g.more.href}>{g.more.label[lang]} →</a>}
              </section>
            ))}
            <CustomSection sel={sel} flip={flip} />
          </div>
          <FiyatSepeti sel={sel} setSel={setSel} remove={flip} money={money} dual={dual} />
        </div>
      </div>
      <KapanisBandi />
    </>
  );
}

type CardProps = { sel: Selection; setSel: (s: Selection) => void; money: Money };

function AdsCombo({ sel, setSel, money }: CardProps) {
  const { isEN, t } = useV3();
  const inPackage = sel.items.includes('paket');
  const both = sel.items.includes('meta') && sel.items.includes('google');
  const normal = (p: RegionalPricing) => p.packages['ads-both'].price;
  const monthly = (p: RegionalPricing) => (inPackage ? p.packageAds.both : normal(p));
  return (
    <div className="pick-combo">
      <div>
        <strong>{t('Meta + Google birlikte', 'Meta + Google together')}</strong>
        <div className="pick-prices">
          <div>
            <span>{inPackage ? t('Aylık · Pakete özel', 'Monthly · with the package') : t('Aylık', 'Monthly')}</span>
            {inPackage && <Was label={t('Normal fiyat', 'Normal price')} money={money} value={normal} isEN={isEN} />}
            <Amount money={money} value={monthly} isEN={isEN} />
          </div>
        </div>
        <p>{t('İkisi seçilince indirim kendiliğinden düşer.', 'The discount applies automatically when both are picked.')}</p>
      </div>
      <button type="button" className="pick-add" disabled={both} onClick={() => setSel(addAll(sel, ['meta', 'google']))}>
        {both ? t('Eklendi', 'Added') : t('İkisini ekle', 'Add both')}
      </button>
    </div>
  );
}

function ItemCard({ id, sel, setSel, flip, money }: CardProps & { id: ItemId; flip: (id: ItemId) => void }) {
  const { isEN, t } = useV3();
  const lang = isEN ? 'en' : 'tr';
  const item = ITEMS[id];
  const added = sel.items.includes(id);
  const included = isIncluded(sel, id);
  const isPackage = id === 'paket';
  const part = (key: 'setup' | 'monthly' | 'yearly') => (p: RegionalPricing) => itemAmount(p, id, sel.minutes)[key];
  const isWeb = id === 'tek' || id === 'kurumsal' || id === 'entegre';
  const isAd = id === 'meta' || id === 'google';
  const special = isAd && sel.items.includes('paket');

  return (
    <article className={`pick-item ${added && !included ? 'is-added' : ''} ${included ? 'is-included' : ''} ${isPackage ? 'is-package' : ''}`} data-item={id}>
      <div className="pick-item__info">
        <h3>{item.name[lang]}</h3>
        <p>{item.text[lang]}</p>
        <p className="pick-item__terms">{item.terms[lang]}</p>
      </div>

      {isPackage && <PackageDetail money={money} />}

      <div className="pick-prices">
        {isAd ? (
          <div><span>{t('Kurulum', 'Setup')}</span><b>{t('Yok', 'None')}</b></div>
        ) : (
          <div><span>{t('Kurulum', 'Setup')}</span><Amount money={money} value={part('setup')} from={isPackage} isEN={isEN} /></div>
        )}
        {isWeb ? (
          <div><span>{t('Yıllık barındırma (2. yıldan)', 'Yearly hosting (from year 2)')}</span><Amount money={money} value={part('yearly')} isEN={isEN} /></div>
        ) : special ? (
          <div>
            <span>{t('Aylık · Pakete özel', 'Monthly · with the package')}</span>
            <Was label={t('Normal fiyat', 'Normal price')} money={money} value={part('monthly')} isEN={isEN} />
            <Amount money={money} value={(p) => p.packageAds.single} isEN={isEN} />
          </div>
        ) : (
          <div><span>{id === 'telefon' ? t('Aylık dakika paketi', 'Monthly minute pack') : t('Aylık', 'Monthly')}</span><Amount money={money} value={part('monthly')} from={isPackage} isEN={isEN} /></div>
        )}
        {isPackage && (
          <p className="pick-prices__note">
            {t('Paketle Meta reklam yönetimi', 'With the package, Meta ads management is')}{' '}
            <Amount money={money} isEN={isEN} value={(p) => p.packageAds.single} />{t(', Meta + Google', ', Meta + Google')}{' '}
            <Amount money={money} isEN={isEN} value={(p) => p.packageAds.both} /> {t('(aylık).', '(a month).')}
          </p>
        )}
      </div>

      {item.usage && (
        <p className="pick-item__usage">
          {item.usage[lang]}
          {id === 'whatsapp' && (
            <>
              {' '}{t('Paketsiz yanıt:', 'Per reply without a bundle:')}{' '}
              <Amount money={money} isEN={isEN} value={(p) => p.packages.whatsapp.usageRate ?? 0} format={formatUnitRate} />
            </>
          )}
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

/** Paket kartı: teklif hazırlama vurgusu, içindeki kalemler ve aylık karşılaştırma. */
function PackageDetail({ money }: { money: Money }) {
  const { isEN, t } = useV3();
  const lang = isEN ? 'en' : 'tr';
  return (
    <>
      <p className="pick-badge">{t('Teklif hazırlama dahil', 'Quote preparation included')}</p>
      <ul className="pick-inside">
        {PACKAGE_ROWS.map((r) => (
          <li key={r.title.tr}><strong>{r.title[lang]}</strong> <span>{r.text[lang]}</span></li>
        ))}
      </ul>
      <div className="pick-separate">
        <strong>{t('Teklif hazırlama hariç beş iş tek tek alınsa', 'The five other jobs, bought one by one')}</strong>
        <div><span>{t('Aylık', 'Monthly')}</span><Was label={t('Tek tek alınsa', 'Bought one by one')} money={money} value={(p) => separateTotal(p).monthly} isEN={isEN} /></div>
        <p>{t('Teklif hazırlamanın liste fiyatı yoktur; tek başına istenirse işe göre fiyatlanır.', 'Quote preparation has no list price; on its own it is priced to the job.')}</p>
      </div>
    </>
  );
}

/** Üçüncü bölüm: fiyatı işe göre belirlenen işler. Seçilen iş sepete "görüşmede belirlenir" diye girer. */
function CustomSection({ sel, flip }: { sel: Selection; flip: (id: ItemId) => void }) {
  const { isEN, t } = useV3();
  const lang = isEN ? 'en' : 'tr';
  return (
    <section className="pick-group" data-group="ozel" aria-labelledby="g-ozel">
      <p className="pick-part">{t('Size göre', 'Made for you')}</p>
      <h2 id="g-ozel">{t('İşe özel otomasyonlar', 'Custom automations')}</h2>
      <p className="pick-group__note">{t('İşinize göre fiyatlanır. Süre ve koşullar yazılı teklifte. Kullanım ücretleri, kullanılan servislere göre değişir ve size aittir.', 'Priced to your job. Term and conditions are set out in the written quote. Usage fees depend on the services used, and you pay them.')}</p>
      <div className="pick-custom">
        {CUSTOM_GROUPS.map((g) => (
          <div key={g.title.tr} className="pick-custom__group">
            <h3>{g.title[lang]}</h3>
            {g.items.map((id) => (
              <CustomButton key={id} id={id} sel={sel} flip={flip} />
            ))}
          </div>
        ))}
        <div className="pick-custom__group pick-custom__other">
          <p>{t('Bunlar yalnız örnek. Elle yaptığınız başka bir iş varsa anlatın, bakalım.', 'These are just examples. If there is another job you do by hand, tell us and we will take a look.')}</p>
          <CustomButton id="baska" sel={sel} flip={flip} />
        </div>
      </div>
    </section>
  );
}

function CustomButton({ id, sel, flip }: { id: ItemId; sel: Selection; flip: (id: ItemId) => void }) {
  const { isEN, t } = useV3();
  const added = sel.items.includes(id);
  const included = isIncluded(sel, id);
  return (
    <button type="button" className="pick-chip" data-item={id} aria-pressed={added || included} disabled={included} onClick={() => flip(id)}>
      <span>{ITEMS[id].name[isEN ? 'en' : 'tr']}</span>
      <small>{included ? t('Pakete dahil', 'In the package') : added ? t('Eklendi ✓', 'Added ✓') : t('Ekle', 'Add')}</small>
    </button>
  );
}
