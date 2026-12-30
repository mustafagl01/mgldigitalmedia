import { useEffect, useRef, useState } from 'react';
import { computeBasket, isIncluded, switchToPackage, PACKAGE_CONTENTS, type Selection } from '../../config/basket';
import { lineName, quoteMessage } from '../../config/basketText';
import { ITEMS } from '../../content/fiyatSecici';
import { REGIONAL_PRICING, type PricingRegionCode, type RegionalPricing } from '../../config/pricing';
import { whatsappLink } from '../pricing/shared';
import { useV3 } from '../../components/v3/parts';
import { Amount, Was, taxNotes, CUR_NAME, type Money } from './fiyatParts';

/* Sepet: telefonda alta yapışık çubuk, geniş ekranda yan sütun. Ödeme yok; liste WhatsApp'a gider. */

type Props = {
  sel: Selection;
  setSel: (s: Selection) => void;
  remove: (id: Selection['items'][number]) => void;
  money: Money;
  dual: boolean;
};

export function FiyatSepeti({ sel, setSel, remove, money, dual }: Props) {
  const { isEN, t } = useV3();
  const lang = isEN ? 'en' : 'tr';
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [ownerCur, setOwnerCur] = useState<PricingRegionCode>('GB');
  const ref = useRef<HTMLElement>(null);
  const count = sel.items.length;
  const msgRegion = dual ? ownerCur : money.regions[0];
  // Toplamlar, gösterilen her para birimi için ayrı hesaplanır (Amount her bölge için çağırır).
  const total = (key: 'setup' | 'monthly' | 'yearly') => (p: RegionalPricing) => computeBasket(p, sel)[key];
  // Satırların yapısı her bölgede aynıdır; yalnız tutarlar değişir.
  const shape = computeBasket(REGIONAL_PRICING[money.regions[0]], sel);

  // Telefonda çubuğun yüksekliği sayfaya bildirilir: son kalemi, alt bilgiyi ve çerez penceresini kapatmasın.
  useEffect(() => {
    const el = ref.current;
    document.body.classList.add('has-pick-bar');
    const set = () => {
      if (el && !el.classList.contains('is-open')) document.body.style.setProperty('--pick-bar-h', `${el.offsetHeight}px`);
    };
    set();
    const ro = new ResizeObserver(set);
    if (el) ro.observe(el);
    return () => {
      ro.disconnect();
      document.body.classList.remove('has-pick-bar');
      document.body.style.removeProperty('--pick-bar-h');
    };
  }, []);

  useEffect(() => { if (!count) setOpen(false); }, [count]);
  useEffect(() => {
    document.body.classList.toggle('pick-open', open);
    return () => document.body.classList.remove('pick-open');
  }, [open]);

  const share = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      window.prompt(t('Adresi kopyalayın', 'Copy the address'), window.location.href);
    }
  };

  const suggestionShows = money.regions.filter((r) => computeBasket(REGIONAL_PRICING[r], sel).suggestion);
  // Kullanım notu: web sitesi ve reklam dışında her işte var (telefonunki dakika paketinde).
  const usage = sel.items.some((id) => !['meta', 'google', 'telefon', 'tek', 'kurumsal', 'entegre'].includes(id));
  const ads = sel.items.some((id) => id === 'meta' || id === 'google');

  const totals = (
    <dl className="pick-totals">
      <div>
        <dt>{t('Aylık toplam', 'Monthly total')}</dt>
        <dd data-total="monthly"><Amount money={money} value={total('monthly')} from={shape.from} isEN={isEN} /></dd>
      </div>
      <div>
        <dt>{t('Kurulum (bir kere)', 'Setup (one-off)')}</dt>
        <dd data-total="setup"><Amount money={money} value={total('setup')} from={shape.from} isEN={isEN} /></dd>
      </div>
      {shape.yearly > 0 && (
        <div>
          <dt>{t('Yıllık (2. yıldan)', 'Yearly (from year 2)')}</dt>
          <dd data-total="yearly"><Amount money={money} value={total('yearly')} isEN={isEN} /></dd>
        </div>
      )}
      {shape.quoted && (
        <p className="pick-totals__note">{t('Görüşmede belirlenecek işler toplama dahil değil.', 'Items priced after we talk are not in the totals.')}</p>
      )}
    </dl>
  );

  return (
    <aside ref={ref} className={`pick-basket ${open ? 'is-open' : ''} ${count ? '' : 'is-empty'}`} aria-label={t('Listeniz', 'Your list')}>
      <div className="pick-basket__head">
        <h2>{t('Listeniz', 'Your list')}{count > 0 && <span> · {count}</span>}</h2>
        {count > 0 && (
          <button type="button" className="pick-basket__toggle" aria-expanded={open} onClick={() => setOpen(!open)}>
            {open ? t('Kapat', 'Close') : t('Listeyi gör', 'View list')}
          </button>
        )}
      </div>

      {count === 0 ? (
        <p className="pick-basket__empty">{t('Henüz bir şey seçmediniz. Kalemlerdeki “Ekle” düğmesine dokunun.', 'Nothing selected yet. Tap “Add” on any item.')}</p>
      ) : (
        <>
          <div className="pick-basket__body">
            <ul className="pick-lines">
              {shape.lines.map((l) => (
                <li key={l.id} className={`pick-line is-${l.kind}`}>
                  <div className="pick-line__top">
                    <strong>{lineName(l, sel, isEN)}</strong>
                    {(l.kind === 'item' || l.kind === 'quoted') && (
                      <button type="button" className="pick-line__remove" onClick={() => remove(l.id as Selection['items'][number])} aria-label={`${t('Çıkar', 'Remove')}: ${lineName(l, sel, isEN)}`}>×</button>
                    )}
                  </div>
                  {l.kind === 'quoted' ? (
                    <div>{t('Görüşmede belirlenir', 'Priced after we talk')}</div>
                  ) : (
                    <div className="pick-line__prices">
                      {l.setup !== 0 && <div><span>{t('Kurulum', 'Setup')}</span><Amount money={money} isEN={isEN} from={l.from} value={(p) => computeBasket(p, sel).lines.find((x) => x.id === l.id)?.setup ?? 0} /></div>}
                      {l.monthly !== 0 && (
                        <div>
                          <span>{l.normalMonthly !== undefined ? t('Aylık · Pakete özel', 'Monthly · with the package') : t('Aylık', 'Monthly')}</span>
                          {l.normalMonthly !== undefined && <Was label={t('Normal fiyat', 'Normal price')} money={money} isEN={isEN} value={(p) => computeBasket(p, sel).lines.find((x) => x.id === l.id)?.normalMonthly ?? 0} />}
                          <Amount money={money} isEN={isEN} from={l.from} value={(p) => computeBasket(p, sel).lines.find((x) => x.id === l.id)?.monthly ?? 0} />
                        </div>
                      )}
                      {l.yearly !== 0 && <div><span>{t('Yıllık (2. yıldan)', 'Yearly (from year 2)')}</span><Amount money={money} isEN={isEN} value={(p) => computeBasket(p, sel).lines.find((x) => x.id === l.id)?.yearly ?? 0} /></div>}
                    </div>
                  )}
                  {l.id === 'paket' && (
                    <p>{t('İçinde', 'Includes')}: {PACKAGE_CONTENTS.filter((id) => isIncluded(sel, id)).map((id) => ITEMS[id].name[lang]).join(', ')}.</p>
                  )}
                  {(l.kind === 'item' || l.kind === 'quoted') && <p className="pick-line__terms">{ITEMS[l.id as Selection['items'][number]].terms[lang]}</p>}
                </li>
              ))}
            </ul>

            {money.ready && suggestionShows.length > 0 && (
              <div className="pick-suggest">
                <strong>{t('Paket daha uygun olabilir', 'The package may cost less')}{dual && ` (${suggestionShows.map((r) => CUR_NAME[r]).join(', ')})`}</strong>
                <p>
                  {sel.items.includes('teklif')
                    ? t('“Uçtan uca otomasyon” paketine teklif hazırlama da dahildir ve aylık toplamınız düşer. Aşağıdaki ilk tutarlar teklif hazırlamayı içermez. Süre taahhüdü yok.', '“End-to-end automation” includes quote preparation and lowers your monthly total. The first figures below do not include quote preparation. No minimum term.')
                    : t('“Uçtan uca otomasyon” paketine geçerseniz ilk yıl toplamınız düşer (paketin başlangıç fiyatıyla). Teklif hazırlama da dahildir. Süre taahhüdü yok.', 'Switching to “End-to-end automation” lowers your first-year total (at the package starting price). Quote preparation is included too. No minimum term.')}
                </p>
                {(['setup', 'monthly'] as const).map((k) => (
                  <div key={k} className="pick-suggest__row">
                    <span>{k === 'setup' ? t('Kurulum', 'Setup') : t('Aylık', 'Monthly')}</span>
                    <Amount money={money} isEN={isEN} value={(p) => computeBasket(p, sel)[k]} />
                    <span aria-hidden="true">→</span>
                    <span className="pick-sr">{t('paketle', 'with the package')}</span>
                    <Amount money={money} isEN={isEN} value={(p) => computeBasket(p, switchToPackage(sel))[k]} />
                  </div>
                ))}
                <button type="button" onClick={() => setSel(switchToPackage(sel))}>{t('Pakete geç', 'Switch to the package')}</button>
              </div>
            )}

            <ul className="pick-notes">
              {usage && <li>{t('Yapay zeka, mesaj ve firma verisi gibi kullanım ücretleri size aittir.', 'You pay usage fees such as AI, messages and business data.')}</li>}
              {sel.items.includes('whatsapp') && <li>{t('WhatsApp yapay zeka cevapları yanıt paketinden ya da yanıt başına ödenir; ikinci bir yapay zeka ücreti yoktur.', 'WhatsApp AI replies are paid from a bundle or per reply; there is no second AI charge for them.')}</li>}
              {ads && <li>{t('Reklam bütçesi ve görsel/video yapay zeka kullanımı size aittir.', 'Ad budget and image/video AI usage are paid by you.')}</li>}
              {taxNotes(money, isEN).map((n) => <li key={n} data-tax>{n}</li>)}
              <li>{t('Ödeme burada alınmaz. Kesin fiyat ve koşullar yazılı teklifte belirtilir.', 'No payment is taken here. Final price and terms are set out in a written quote.')}</li>
            </ul>
          </div>

          {totals}

          {dual && (
            <div className="pick-wacur" role="group" aria-label={t('Mesajın para birimi', 'Message currency')}>
              <span>{t('Mesaj', 'Message')}</span>
              {money.regions.map((r) => (
                <button key={r} type="button" aria-pressed={ownerCur === r} onClick={() => setOwnerCur(r)}>{CUR_NAME[r]}</button>
              ))}
            </div>
          )}

          <div className="pick-basket__actions">
            {money.ready && (
              <a className="btn btn-primary btn-lg pick-send" href={whatsappLink(msgRegion, quoteMessage(sel, msgRegion, isEN))} target="_blank" rel="noopener noreferrer">
                {t('Bu listeyle teklif iste', 'Request a quote for this list')}
              </a>
            )}
            <button type="button" className="pick-share" onClick={share}>{copied ? t('Adres kopyalandı', 'Address copied') : t('Listeyi paylaş', 'Share this list')}</button>
          </div>
        </>
      )}
    </aside>
  );
}
