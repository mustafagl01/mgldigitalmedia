import { ArrowRight } from 'lucide-react';
import { useLanguage } from '../../../contexts/LanguageContext';
import { useLocation } from '../../../contexts/LocationContext';
import { formatPrice, formatUnitRate, formatFrom } from '../../../utils/formatPrice';

/**
 * Ana sayfadaki fiyat bandı.
 *
 * Amaç: ziyaretçi fiyatı görmek için fiyat sayfalarına gitmek zorunda kalmasın.
 * Fiyat en güçlü argümanımız — saklanmaz.
 *
 * Bütün rakamlar pricing.ts'ten okunur. Buraya elle rakam YAZILMAZ; yazılırsa
 * fiyat değiştiğinde sayfa kendi kendisiyle çelişir.
 */
export function HomePricing() {
  const { language } = useLanguage();
  const { pricing, region } = useLocation();
  const isTR = language === 'tr';

  const p = pricing.packages;
  const firstPack = pricing.creditPacks.find((x) => x.product === 'voice');

  const columns = [
    {
      titleTR: 'Asistanlar',
      titleEN: 'Assistants',
      headTR: 'Telefon asistanı, tek seferlik kurulum',
      headEN: 'Phone assistant, one-off setup',
      priceLabel: formatPrice(p.voice.setupFee, region),
      subTR: `Dakikalar aylık paketle alınır: ayda ${firstPack?.units} dakika ${formatPrice(firstPack?.price ?? 0, region)}. Kullanılmayan dakikalar sonraki aya devretmez. WhatsApp asistanında tek seferlik kurulum ${formatPrice(p.whatsapp.setupFee, region)}; aylık ${formatPrice(p.whatsapp.price, region)} artı AI yanıtı başına ${formatUnitRate(p.whatsapp.usageRate ?? 0, region)}.`,
      subEN: `Minutes come in monthly packs: ${firstPack?.units} minutes for ${formatPrice(firstPack?.price ?? 0, region)} a month. Unused minutes do not carry over. The WhatsApp assistant is a one-off ${formatPrice(p.whatsapp.setupFee, region)} setup; then ${formatPrice(p.whatsapp.price, region)} a month plus ${formatUnitRate(p.whatsapp.usageRate ?? 0, region)} per AI reply.`,
      href: '/pricing/local#asistan',
    },
    {
      titleTR: 'Otomasyon',
      titleEN: 'Automation',
      headTR: 'Küçük ve büyük işletmeler için',
      headEN: 'For small and large businesses',
      priceLabel: formatFrom(p.automation.setupFee, region, !isTR),
      subTR: `Randevu hatırlatma, tahsilat takibi gibi hazır otomasyonlardan ERP bağlantılı büyük süreçlere kadar. En küçük paket aylık ${formatPrice(p.automation.price, region)}; barındırma, izleme ve destek dahil.`,
      subEN: `From ready-made automations like appointment reminders and payment chasing to ERP-connected core processes. The smallest plan is ${formatPrice(p.automation.price, region)}/month, including hosting, monitoring and support.`,
      href: '/pricing/automation',
    },
    {
      titleTR: 'Web siteleri',
      titleEN: 'Websites',
      headTR: 'Tek seferlik kurulum',
      headEN: 'One-off setup',
      priceLabel: `${formatPrice(p['web-landing'].setupFee, region)} – ${formatPrice(p['web-integrated'].setupFee, region)}`,
      subTR: `Tek sayfadan online sipariş ve ödeme altyapılı siteye kadar. Barındırma ${formatPrice(p['web-landing'].price, region)} / yıl.`,
      subEN: `From a one-page site to online ordering with payments. Hosting ${formatPrice(p['web-landing'].price, region)} a year.`,
      href: '/pricing/local#web',
    },
    {
      titleTR: 'Reklam yönetimi',
      titleEN: 'Ad management',
      headTR: 'Sabit aylık ücret',
      headEN: 'Flat monthly fee',
      priceLabel: `${formatPrice(p['ads-meta'].price, region)} / ${isTR ? 'ay' : 'month'}`,
      subTR: `Meta veya Google. İkisi birden ${formatPrice(p['ads-both'].price, region)}. Reklam bütçeniz doğrudan platforma gider — üzerinden yüzde alınmaz.`,
      subEN: `Meta or Google. Both together ${formatPrice(p['ads-both'].price, region)}. Your ad budget goes straight to the platform — we take no percentage.`,
      href: '/pricing/local#reklam',
    },
  ];

  return (
    <section className="section" id="fiyatlar" style={{ background: 'var(--paper-2)' }}>
      <div className="container">
        <h2 className="h2" style={{ maxWidth: 640 }}>
          {isTR ? 'Fiyatlar açık' : 'The prices are public'}
        </h2>
        <p style={{ marginTop: 12, maxWidth: 620, fontSize: 'var(--t-body-lg)', color: 'var(--fg-2)', lineHeight: 1.6 }}>
          {isTR
            ? 'Teklif beklemeden ne ödeyeceğinizi görün. Gizli kalem yok.'
            : 'See what you would pay without waiting for a quote. No hidden items.'}
        </p>

        <div
          style={{
            marginTop: 32,
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
            gap: 18,
          }}
        >
          {columns.map((c) => (
            <a
              key={c.href}
              href={c.href}
              style={{
                display: 'block',
                textDecoration: 'none',
                color: 'inherit',
                border: '1px solid var(--border)',
                borderRadius: 'var(--r-lg)',
                padding: '22px 24px',
                background: 'var(--paper)',
              }}
            >
              <h3 style={{ fontSize: 16 }}>{isTR ? c.titleTR : c.titleEN}</h3>
              <p
                style={{
                  margin: '12px 0 0',
                  fontFamily: 'var(--font-mono)',
                  fontSize: 11,
                  letterSpacing: '0.12em',
                  textTransform: 'uppercase',
                  color: 'var(--fg-3)',
                }}
              >
                {isTR ? c.headTR : c.headEN}
              </p>
              <strong
                style={{
                  display: 'block',
                  marginTop: 4,
                  fontFamily: 'var(--font-mono)',
                  fontSize: 22,
                  color: 'var(--ember)',
                }}
              >
                {c.priceLabel}
              </strong>
              <p style={{ marginTop: 10, fontSize: 13.5, lineHeight: 1.6, color: 'var(--fg-2)' }}>
                {isTR ? c.subTR : c.subEN}
              </p>
              <span
                style={{
                  marginTop: 12,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  fontSize: 13,
                  fontWeight: 600,
                  color: 'var(--ember)',
                }}
              >
                {isTR ? 'Ayrıntılar' : 'Details'}
                <ArrowRight size={14} aria-hidden="true" />
              </span>
            </a>
          ))}
        </div>

        <p style={{ marginTop: 20, fontSize: 13, color: 'var(--fg-3)', maxWidth: 680, lineHeight: 1.6 }}>
          {isTR
            ? 'Birden fazla sistemi birlikte kurduğumuzda kapsam ve fiyat tek teklifte yazılı olarak belirlenir. Ücretsiz görüşmede hangisinin gerçekten gerektiğini birlikte çıkarırız.'
            : 'When several systems are built together, scope and price are set out in a single written proposal. In the free call we work out which ones you actually need.'}
        </p>
      </div>
    </section>
  );
}
