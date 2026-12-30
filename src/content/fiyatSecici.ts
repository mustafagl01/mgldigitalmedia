/* Fiyat seçici metinleri. Rakam yok: hepsi pricing.ts'den. */
import type { ItemId } from '../config/basket';

type L = { tr: string; en: string };

export const ITEMS: Record<ItemId, { name: L; text: L; terms: L }> = {
  paket: {
    name: { tr: 'Uçtan uca otomasyon', en: 'End-to-end automation' },
    text: {
      tr: 'Teklif hazırlama, teklif takibi, WhatsApp asistanı, müşteri bulma ve tanıtım maili tek pakette.',
      en: 'Quote preparation, quote follow-up, WhatsApp assistant, lead finding and outreach email in one package.',
    },
    terms: { tr: 'Tek süreçle 14 gün ücretsiz deneme · en az 12 ay', en: 'Free 14-day trial on one process · 12-month minimum' },
  },
  teklif: {
    name: { tr: 'Teklif hazırlama', en: 'Quote preparation' },
    text: {
      tr: 'Gelen talep listesi fiyatlarınızla eşleştirilir, onayınıza hazır taslak teklif çıkar.',
      en: 'Incoming request lists are matched to your prices and a draft quote is ready for your approval.',
    },
    terms: { tr: '14 gün ücretsiz deneme · en az 6 ay', en: 'Free 14-day trial · 6-month minimum' },
  },
  hatirlatma: {
    name: { tr: 'Teklif ve ödeme hatırlatma', en: 'Quote and payment reminders' },
    text: {
      tr: 'Cevap gelmeyen teklife ve geciken ödemeye nazik hatırlatma gider.',
      en: 'Polite reminders go out for unanswered quotes and late payments.',
    },
    terms: { tr: 'Canlı demo · 14 gün içinde kurulum ücreti iadesi · en az 3 ay', en: 'Live demo · setup fee refundable within 14 days · 3-month minimum' },
  },
  bulma: {
    name: { tr: 'Müşteri bulma', en: 'Lead finding' },
    text: {
      tr: 'Size uygun firmalar aranır, iletişim bilgileriyle liste hâlinde önünüze gelir.',
      en: 'Businesses that fit you are researched and delivered as a list with contact details.',
    },
    terms: { tr: 'Süre ve deneme koşulları teklifte yazılır', en: 'Term and trial conditions are set out in the written quote' },
  },
  mail: {
    name: { tr: 'Tanıtım ve takip maili', en: 'Outreach and follow-up email' },
    text: {
      tr: 'Firmalara sizi tanıtan mail hazırlanır, cevap vermeyene takip maili gider.',
      en: 'Introductory emails are written for each business, with follow-ups for those who do not reply.',
    },
    terms: { tr: 'Süre ve deneme koşulları teklifte yazılır', en: 'Term and trial conditions are set out in the written quote' },
  },
  baska: {
    name: { tr: 'Başka bir iş', en: 'Something else' },
    text: {
      tr: 'Listede olmayan bir işiniz varsa ekleyin, birlikte konuşup fiyat verelim.',
      en: 'Have a task that is not listed? Add this and we will talk it through and price it.',
    },
    terms: { tr: 'Fiyatı görüşerek belirlenir', en: 'Priced after a conversation' },
  },
  meta: {
    name: { tr: 'Meta reklam yönetimi', en: 'Meta ads management' },
    text: { tr: 'Facebook ve Instagram reklamlarınız kurulur ve yönetilir.', en: 'Your Facebook and Instagram ads are set up and managed.' },
    terms: { tr: 'Aylık · istediğiniz zaman durdurabilirsiniz', en: 'Monthly · stop any time' },
  },
  google: {
    name: { tr: 'Google reklam yönetimi', en: 'Google ads management' },
    text: { tr: 'Google’da sizi arayanlara çıkan reklamlar kurulur ve yönetilir.', en: 'Ads shown to people searching on Google are set up and managed.' },
    terms: { tr: 'Aylık · istediğiniz zaman durdurabilirsiniz', en: 'Monthly · stop any time' },
  },
  whatsapp: {
    name: { tr: 'WhatsApp asistanı', en: 'WhatsApp assistant' },
    text: { tr: 'Müşteriniz WhatsApp’tan yazar, asistan cevaplar ve randevu veya sipariş alır.', en: 'Your customer messages on WhatsApp; the assistant replies and takes bookings or orders.' },
    terms: { tr: 'Aylık · istediğiniz zaman durdurabilirsiniz', en: 'Monthly · stop any time' },
  },
  telefon: {
    name: { tr: 'Telefon asistanı', en: 'Phone assistant' },
    text: { tr: 'Siz açamadığınızda telefonu açar, soruyu cevaplar, randevu veya sipariş alır.', en: 'Answers the phone when you cannot, handles questions and takes bookings or orders.' },
    terms: {
      tr: 'Dakika paketi aylık, havaleyle yenilenir · sonraki ay başlamadan iptal · kalan dakika devretmez',
      en: 'Monthly minute pack, renewed by bank transfer · cancel before the next month · unused minutes do not carry over',
    },
  },
  tek: {
    name: { tr: 'Tek sayfa site', en: 'One-page website' },
    text: { tr: 'Tek sayfada işinizi anlatır, ziyaretçiyi size ulaştırır.', en: 'One page that explains your business and gets visitors to contact you.' },
    terms: { tr: 'Tek seferlik · ilk yıl barındırma dahil', en: 'One-off · first year of hosting included' },
  },
  kurumsal: {
    name: { tr: 'Kurumsal site', en: 'Business website' },
    text: { tr: 'Beş sayfalık tam site; yerel aramada görünmenizi destekler.', en: 'A full five-page site that supports your local search visibility.' },
    terms: { tr: 'Tek seferlik · ilk yıl barındırma dahil', en: 'One-off · first year of hosting included' },
  },
  entegre: {
    name: { tr: 'Entegrasyonlu site', en: 'Integrated website' },
    text: { tr: 'Online sipariş, rezervasyon veya ödeme alan site.', en: 'A site that takes online orders, bookings or payments.' },
    terms: { tr: 'Tek seferlik · ilk yıl barındırma dahil', en: 'One-off · first year of hosting included' },
  },
};

export type Group = { key: string; title: L; items: ItemId[]; note?: L; more?: { href: string; label: L } };

export const GROUPS: Group[] = [
  { key: 'paket', title: { tr: 'Hazır paket', en: 'Ready package' }, items: ['paket'] },
  {
    key: 'otomasyon',
    title: { tr: 'Otomasyon', en: 'Automation' },
    items: ['teklif', 'hatirlatma', 'bulma', 'mail', 'baska'],
    note: {
      tr: 'Aylık ücrete barındırma, izleme, arıza müdahalesi ve destek dahildir. SMS veya resmî WhatsApp mesaj ücretleri kendi hesabınızdan ödenir.',
      en: 'The monthly fee covers hosting, monitoring, fixes and support. SMS and official WhatsApp message charges are paid from your own account.',
    },
    more: { href: '/otomasyon', label: { tr: 'Otomasyon ayrıntıları', en: 'Automation details' } },
  },
  {
    key: 'reklam',
    title: { tr: 'Reklam', en: 'Advertising' },
    items: ['meta', 'google'],
    note: {
      tr: 'Reklam bütçesi ve görsel/video için yapay zeka kullanım ücretleri size aittir. Bütçeden yüzde almayız.',
      en: 'The ad budget and AI usage fees for images and video are paid by you. We take no percentage of your spend.',
    },
    more: { href: '/web-ve-reklam#reklam', label: { tr: 'Reklam ayrıntıları', en: 'Advertising details' } },
  },
  {
    key: 'asistan',
    title: { tr: 'Asistan', en: 'Assistants' },
    items: ['whatsapp', 'telefon'],
    more: { href: '/asistanlar', label: { tr: 'Asistan ayrıntıları', en: 'Assistant details' } },
  },
  {
    key: 'web',
    title: { tr: 'Web sitesi', en: 'Website' },
    items: ['tek', 'kurumsal', 'entegre'],
    note: {
      tr: 'Bunlardan biri seçilir. Yıllık barındırma ücreti ikinci yıldan başlar ve aylık toplama karışmaz.',
      en: 'Choose one. The yearly hosting fee starts in year two and is never mixed into the monthly total.',
    },
    more: { href: '/web-ve-reklam#web', label: { tr: 'Web sitesi ayrıntıları', en: 'Website details' } },
  },
];
