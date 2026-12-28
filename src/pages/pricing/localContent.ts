import type { PackageTierKey } from '../../config/pricing';

/* Web, reklam ve AI asistan fiyat sayfası metinleri (eski /packages içeriğinden sadeleştirildi, 2026-10-19).
   Fiyat rakamı burada yok, pricing.ts'den okunur. */

type L = { tr: string; en: string };
type LL = { tr: string[]; en: string[] };

export type LocalTierContent = {
  key: PackageTierKey;
  subtitle: L;
  included: LL;
  excluded?: LL;
};

export const WEB_TIERS: LocalTierContent[] = [
  {
    key: 'web-landing',
    subtitle: { tr: 'Tek sayfa, tek amaç: ziyaretçiyi size ulaşmaya yönlendirmek.', en: 'One page, one goal: get visitors to contact you.' },
    included: {
      tr: ['Tek sayfa tasarım ve yazım', 'Mobil öncelikli, hızlı yükleme', 'İletişim / randevu formu', 'Google İşletme Profili ve Maps kurulumu', 'Kurumsal e-posta kurulumu', 'Domain bağlantısı ve SSL'],
      en: ['Single-page design and copy', 'Mobile-first, fast loading', 'Contact / booking form', 'Google Business Profile and Maps setup', 'Business email setup', 'Domain connection and SSL'],
    },
  },
  {
    key: 'web-site',
    subtitle: { tr: 'Beş sayfalık tam site: işletmenizi anlatır, yerel aramada görünürlüğünüzü destekler.', en: 'A full five-page site that explains your business and supports local search visibility.' },
    included: {
      tr: ['Beş sayfa tasarım ve yazım', 'İletişim ve randevu formları', 'Google İşletme Profili, Maps ve yerel SEO', 'Teknik SEO ve sosyal medya paylaşım önizlemesi', 'Kurumsal e-posta kurulumu', 'Üç revizyon turu'],
      en: ['Five pages designed and written', 'Contact and booking forms', 'Google Business Profile, Maps and local SEO', 'Technical SEO and social share card', 'Business email setup', 'Three revision rounds'],
    },
  },
  {
    key: 'web-integrated',
    subtitle: { tr: 'Siteye entegre çalışan sistem: online sipariş, rezervasyon ve/veya ödeme; dahil olan işlevler yazılı kapsamda belirtilir.', en: 'A working system on top of the site: online ordering, bookings and/or payments; the included functions are listed in the written scope.' },
    included: {
      tr: ['Kurumsal sitedeki her şey', 'Online sipariş, rezervasyon ve randevu', 'QR menü', 'Ödeme entegrasyonu (Stripe / iyzico)', 'Sipariş yazıcısı veya WhatsApp / Telegram bildirimi', 'Telefonun ana ekranına uygulama gibi eklenebilir (PWA)'],
      en: ['Everything in the business website', 'Online ordering, reservations and appointments', 'QR menu', 'Payment integration (Stripe / iyzico)', 'Order printer or WhatsApp / Telegram notifications', 'Installable as an app (PWA)'],
    },
  },
];

export const ADS_TIERS: LocalTierContent[] = [
  {
    key: 'ads-meta',
    subtitle: { tr: 'Facebook ve Instagram reklamlarının kurulumu ve günlük yönetimi.', en: 'Setup and day-to-day management of Facebook and Instagram ads.' },
    included: {
      tr: ['Kampanya kurulumu ve hedefleme', 'Kreatif üretimi ve test', 'Sürekli optimizasyon', 'Aylık rapor'],
      en: ['Campaign setup and targeting', 'Creative production and testing', 'Ongoing optimisation', 'Monthly report'],
    },
  },
  {
    key: 'ads-google',
    subtitle: { tr: 'Google Arama ve Performance Max kampanyalarının kurulumu ve yönetimi.', en: 'Setup and management of Google Search and Performance Max campaigns.' },
    included: {
      tr: ['Anahtar kelime araştırması', 'Kampanya kurulumu ve dönüşüm takibi', 'Sürekli optimizasyon', 'Aylık rapor'],
      en: ['Keyword research', 'Campaign setup and conversion tracking', 'Ongoing optimisation', 'Monthly report'],
    },
  },
  {
    key: 'ads-both',
    subtitle: { tr: 'Meta ve Google birlikte: tek ekip, tek rapor, daha düşük toplam ücret.', en: 'Meta and Google together: one team, one report, a lower total fee.' },
    included: {
      tr: ['Meta ve Google kampanyalarının tamamı', 'Platformlar arası bütçe dağılımı', 'Kreatif üretimi ve test', 'Tek birleşik aylık rapor'],
      en: ['All Meta and Google campaigns', 'Budget split across platforms', 'Creative production and testing', 'One combined monthly report'],
    },
  },
];

export const ASSISTANTS: LocalTierContent[] = [
  {
    key: 'voice',
    subtitle: { tr: 'Telefonu açar, soruyu cevaplar, randevuyu veya siparişi alır.', en: 'Answers the phone, handles questions, takes the booking or order.' },
    included: {
      tr: ['7/24 telefon karşılama', 'Randevu ve sipariş alma', 'Takvim ile canlı senkron', 'Mevcut numaranızın yönlendirilmesi', 'Türkçe ve İngilizce', 'İsteğe bağlı çağrı kaydı ve yazılı özet'],
      en: ['24/7 call answering', 'Bookings and orders taken', 'Live calendar sync', 'Your existing number forwarded', 'Turkish and English', 'Optional call recording and written summary'],
    },
    excluded: { tr: ['İşletme telefon hattı aboneliği'], en: ['Business phone line subscription'] },
  },
  {
    key: 'whatsapp',
    subtitle: { tr: 'Müşteriniz WhatsApp’tan yazar, asistan cevaplar. Kurulum ücreti yok.', en: 'Your customer messages on WhatsApp, the assistant replies. No setup fee.' },
    included: {
      tr: ['7/24 otomatik yanıt', 'Randevu ve sipariş alma', 'Sık sorulan soruların cevaplanması', 'Türkçe ve İngilizce', 'Canlı devralma: istediğiniz an konuşmayı siz devralırsınız'],
      en: ['24/7 automatic replies', 'Bookings and orders taken', 'FAQ handling', 'Turkish and English', 'Live takeover: step into the conversation whenever you want'],
    },
    excluded: { tr: ['Meta WhatsApp Business Platform kullanılırsa Meta\u2019nın mesaj ücretleri', 'İşletme telefon hattı'], en: ['Meta\u2019s messaging charges, where the WhatsApp Business Platform is used', 'Business phone line'] },
  },
];

export const LOCAL_FAQS = {
  tr: [
    { question: 'Reklam bütçesi ücrete dahil mi?', answer: 'Hayır. Reklam bütçesi doğrudan Meta veya Google’a, kendi kartınızdan ödenir. Yönetim ücreti sabittir; bütçe üzerinden yüzde alınmaz.' },
    { question: 'Sözleşme süresi var mı?', answer: 'Reklam yönetimi ve WhatsApp asistanı aylıktır, istediğiniz zaman durdurabilirsiniz. Telefon asistanının dakika paketi de aylıktır; sonraki ay başlamadan iptal edebilirsiniz. Web sitesi tek seferlik satın alınır ve sizin olur.' },
    { question: 'Yıllık ücret neleri kapsar?', answer: 'Web sitelerinde yıllık ücret barındırma, SSL, güvenlik güncellemeleri ve bakımı kapsar. Ayrı bir bakım paketi gerekmez.' },
    { question: 'Dakika ve yanıt paketleri nasıl işler?', answer: 'Sesli asistanda dakikalar aylık paketle alınır. Paket her ay banka havalesiyle yenilenir, otomatik çekim yapılmaz; kullanılmayan dakikalar sonraki aya devretmez. WhatsApp asistanında AI yanıtı ön ödemeli paketle yüklenir; yanıt paketleri bitene kadar geçerlidir, ay sonunda yanmaz. WhatsApp asistanını paket almadan da kullanabilirsiniz; o zaman standart birim fiyat uygulanır.' },
    { question: 'Sesli ve WhatsApp asistanını birlikte alırsam?', answer: 'İkisi ayrı fiyatlanır. Telefon asistanında kurulum ve aylık dakika paketi, WhatsApp asistanında aylık ücret ve yanıt kullanımı vardır.' },
  ],
  en: [
    { question: 'Is the ad budget included?', answer: 'No. Your ad budget is paid directly to Meta or Google from your own card. The management fee is flat; we take no percentage of your spend.' },
    { question: 'Is there a contract term?', answer: 'Ads management and the WhatsApp assistant are monthly and can be stopped any time. The phone assistant minute pack is monthly too; you can cancel before the next month starts. A website is a one-off purchase and it is yours.' },
    { question: 'What does the yearly fee cover?', answer: 'For websites, the yearly fee covers hosting, SSL, security updates and maintenance. No separate care plan is needed.' },
    { question: 'How do minute and reply bundles work?', answer: 'Voice minutes come in monthly packs. You renew each month by bank transfer, nothing is taken automatically, and unused minutes do not carry over. WhatsApp AI replies are loaded with prepaid bundles; reply bundles stay valid until used up and do not expire at the end of the month. You can also use the WhatsApp assistant without a bundle at the standard unit rate.' },
    { question: 'What if I take both the voice and WhatsApp assistant?', answer: 'They are priced separately. The phone assistant is setup plus a monthly minute pack; the WhatsApp assistant is a monthly fee plus replies.' },
  ],
};
