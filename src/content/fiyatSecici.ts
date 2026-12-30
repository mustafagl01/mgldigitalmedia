/* Fiyat seçici metinleri. Rakam yok: hepsi pricing.ts'den. */
import type { ItemId } from '../config/basket';
import type { PricingRegionCode } from '../config/pricing';

type L = { tr: string; en: string };

/** `text`: kalemde ne var, nerede biter. `usage`: müşterinin ayrıca ödediği kullanım. */
export type Item = { name: L; text: L; terms: L; usage?: L };

const AD_USAGE: L = {
  tr: 'Reklam bütçesi ve yapay zekayla görsel/video üretimi size aittir.',
  en: 'You pay the ad budget and any AI-made images and video.',
};
const DEMO_TERMS: L = {
  tr: 'Canlı demo · 14 gün içinde kurulum ücreti iadesi · en az 3 ay',
  en: 'Live demo · setup fee refundable within 14 days · 3-month minimum',
};
const REFUND_TERMS: L = {
  tr: '14 gün içinde kurulum ücreti iadesi · en az 3 ay',
  en: 'Setup fee refundable within 14 days · 3-month minimum',
};
const STOP_TERMS: L = { tr: 'Aylık · istediğiniz zaman durdurabilirsiniz', en: 'Monthly · stop any time' };
const SEPARATE_TERMS: L = {
  tr: 'Süre ve deneme koşulları teklifte yazılır',
  en: 'Term and trial conditions are set out in the written quote',
};
const WEB_TERMS: L = { tr: 'Tek seferlik · ilk yıl barındırma dahil', en: 'One-off · first year of hosting included' };
const MESSAGE_USAGE: L = {
  tr: 'Yapay zeka kullanımı ve WhatsApp mesajları size aittir.',
  en: 'You pay for AI usage and WhatsApp messages.',
};

/** Fatura ve vergi notu ziyaretçinin bölgesine göre değişir (dile göre değil). VAT kaydı alınırsa GB metni güncellenir. */
export const TAX_NOTE: Record<PricingRegionCode, L> = {
  TR: {
    tr: 'Faturanız İngiltere’deki şirketimizden KDV’siz kesilir. Türkiye’deki vergi beyanı firmanıza aittir.',
    en: 'Your invoice is issued by our UK company without VAT. Any tax return due in Turkey is your company’s responsibility.',
  },
  GB: {
    tr: 'VAT kaydımız yoktur, fiyatlara VAT eklenmez.',
    en: 'We are not VAT registered, so no VAT is added to our prices.',
  },
};

/** İşe özel iş: yalnız adı gösterilir, fiyatı görüşmede belirlenir. */
const custom = (tr: string, en: string): Item => ({
  name: { tr, en },
  text: { tr: '', en: '' },
  terms: { tr: 'Süre ve koşullar yazılı teklifte', en: 'Term and conditions are set out in the written quote' },
});

export const ITEMS: Record<ItemId, Item> = {
  paket: {
    name: { tr: 'Uçtan uca otomasyon', en: 'End-to-end automation' },
    text: {
      tr: 'Tekliften müşteri bulmaya kadar bütün süreç tek pakette.',
      en: 'The whole process, from quotes to finding customers, in one package.',
    },
    terms: { tr: 'Tek süreçle 14 gün ücretsiz deneme · süre taahhüdü yok', en: 'Free 14-day trial on one process · no minimum term' },
    usage: {
      tr: 'Kullanım ücretleri, kullanılan servislere göre değişir ve size aittir.',
      en: 'Usage fees depend on the services used, and you pay them.',
    },
  },
  whatsapp: {
    name: { tr: 'WhatsApp asistanı', en: 'WhatsApp assistant' },
    text: {
      tr: 'Verdiğiniz bilgilere göre soruları cevaplar. Stoğa bakma veya sipariş alma işe özeldir.',
      en: 'Answers questions from the information you give us. Stock checks or order taking are custom work.',
    },
    terms: STOP_TERMS,
    // Yapay zeka cevabını MGL satıyor (yanıt paketi); ikinci kez ödetilmiyor.
    usage: {
      tr: 'Yapay zeka cevapları yanıt paketinden ya da yanıt başına ödenir. Resmî WhatsApp hattı seçilirse Meta mesaj ücreti size aittir.',
      en: 'AI replies are paid from a reply bundle or per reply. If you choose the official WhatsApp route, you pay Meta’s message fees.',
    },
  },
  instagram: {
    name: { tr: 'Instagram asistanı', en: 'Instagram assistant' },
    text: {
      tr: 'Instagram mesajındaki soruları verdiğiniz bilgilere göre cevaplar. Sipariş alma işe özeldir.',
      en: 'Answers Instagram messages from the information you give us. Order taking is custom work.',
    },
    terms: STOP_TERMS,
    usage: {
      tr: 'Yapay zeka cevapları ve varsa Meta mesaj ücretleri size aittir.',
      en: 'You pay for AI replies and any Meta message fees.',
    },
  },
  telefon: {
    name: { tr: 'Telefon asistanı', en: 'Phone assistant' },
    text: {
      tr: 'Siz açamadığınızda telefonu açar, soruyu cevaplar, randevu veya sipariş alır.',
      en: 'Answers the phone when you cannot, handles questions and takes bookings or orders.',
    },
    terms: {
      tr: 'Dakika paketi aylık, havaleyle yenilenir · sonraki ay başlamadan iptal · kalan dakika devretmez',
      en: 'Monthly minute pack, renewed by bank transfer · cancel before the next month · unused minutes do not carry over',
    },
    usage: { tr: 'Arama kullanımı dakika paketiyle karşılanır.', en: 'Call usage is covered by the minute pack.' },
  },
  reklamtalep: {
    name: { tr: 'Reklam formuna otomatik dönüş', en: 'Automatic reply to ad forms' },
    text: {
      tr: 'Formu dolduran kişiye otomatik mail veya WhatsApp gider, cevap gelmezse takip edilir. CRM bağlantısı işe özeldir.',
      en: 'Whoever fills in your ad form gets an automatic email or WhatsApp, with a follow-up if there is no reply. A CRM link is custom work.',
    },
    terms: DEMO_TERMS,
    usage: MESSAGE_USAGE,
  },
  hatirlatma: {
    name: { tr: 'Teklif ve ödeme hatırlatma', en: 'Quote and payment reminders' },
    text: {
      tr: 'Listenizdeki cevapsız teklife ve geciken ödemeye hatırlatma gider. Muhasebe programına bağlantı işe özeldir.',
      en: 'Reminders go out for unanswered quotes and late payments on your list. A link to accounting software is custom work.',
    },
    terms: DEMO_TERMS,
    usage: MESSAGE_USAGE,
  },
  yorum: {
    name: { tr: 'Google yorumlarına cevap', en: 'Replies to Google reviews' },
    text: {
      tr: 'Yeni Google yorumlarınıza cevap hazırlanır. Tek işletme sayfası içindir.',
      en: 'Replies are prepared for your new Google reviews. Covers one business profile.',
    },
    terms: REFUND_TERMS,
    usage: { tr: 'Yapay zeka kullanımı size aittir.', en: 'You pay for AI usage.' },
  },
  bulma: {
    name: { tr: 'Müşteri bulma', en: 'Lead finding' },
    text: {
      tr: 'Size uygun firmalar iletişim bilgileriyle liste olarak verilir. Mail gönderimi ayrı kalemdir.',
      en: 'You get a list of businesses that fit you, with contact details. Sending email is a separate item.',
    },
    terms: SEPARATE_TERMS,
    usage: { tr: 'Firma verisi ve adres doğrulama ücretleri size aittir.', en: 'You pay for business data and address checks.' },
  },
  mail: {
    name: { tr: 'Tanıtım ve takip maili', en: 'Outreach and follow-up email' },
    text: {
      tr: 'Firmalara sizi tanıtan mail gider, cevap vermeyene takip maili atılır. Firma listesi ayrı kalemdir.',
      en: 'Introductory emails go out, with follow-ups for those who do not reply. The business list is a separate item.',
    },
    terms: SEPARATE_TERMS,
    usage: { tr: 'Yapay zeka kullanımı ve mail hesapları size aittir.', en: 'You pay for AI usage and the mail accounts.' },
  },
  meta: {
    name: { tr: 'Meta reklam yönetimi', en: 'Meta ads management' },
    text: { tr: 'Facebook ve Instagram reklamlarınız kurulur ve yönetilir.', en: 'Your Facebook and Instagram ads are set up and managed.' },
    terms: STOP_TERMS,
    usage: AD_USAGE,
  },
  google: {
    name: { tr: 'Google reklam yönetimi', en: 'Google ads management' },
    text: { tr: 'Google’da sizi arayanlara çıkan reklamlar kurulur ve yönetilir.', en: 'Ads shown to people searching on Google are set up and managed.' },
    terms: STOP_TERMS,
    usage: AD_USAGE,
  },
  tek: {
    name: { tr: 'Tek sayfa site', en: 'One-page website' },
    text: { tr: 'Tek sayfada işinizi anlatır, ziyaretçiyi size ulaştırır.', en: 'One page that explains your business and gets visitors to contact you.' },
    terms: WEB_TERMS,
  },
  kurumsal: {
    name: { tr: 'Kurumsal site', en: 'Business website' },
    text: { tr: 'Beş sayfalık tam site; yerel aramada görünmenizi destekler.', en: 'A full five-page site that supports your local search visibility.' },
    terms: WEB_TERMS,
  },
  entegre: {
    name: { tr: 'Entegrasyonlu site', en: 'Integrated website' },
    text: { tr: 'Online sipariş, rezervasyon veya ödeme alan site.', en: 'A site that takes online orders, bookings or payments.' },
    terms: WEB_TERMS,
  },
  teklif: custom('Teklif hazırlama', 'Preparing quotes'),
  siparis: custom('Sipariş alma', 'Taking orders'),
  fatura: custom('Fatura ve irsaliyeyi Excel’e ya da programa işleme', 'Entering invoices and delivery notes into Excel or your software'),
  stok: custom('Stok azalınca uyarı', 'Low-stock alerts'),
  sevkiyat: custom('Sevkiyat bilgisini müşteriye yazma', 'Telling customers where their shipment is'),
  rapor: custom('Her sabah satış özeti', 'A sales summary every morning'),
  tedarikci: custom('Tedarikçi fiyatlarını karşılaştırma', 'Comparing supplier prices'),
  basvuru: custom('İş başvurularını ayıklama', 'Sorting job applications'),
  baska: custom('Başka bir iş', 'Something else'),
};

/** Paket kartındaki içerik satırları (kalem başına bir kısa cümle). */
export const PACKAGE_ROWS: { title: L; text: L }[] = [
  {
    title: { tr: 'Teklif hazırlama', en: 'Quote preparation' },
    text: { tr: 'Gelen listeden onayınıza hazır taslak çıkar.', en: 'A draft quote from each request, ready to approve.' },
  },
  {
    title: { tr: 'Teklifin iletilmesi ve takibi', en: 'Sending and following up quotes' },
    text: { tr: 'Teklif gider; cevapsız teklif ve geciken ödeme hatırlatılır.', en: 'Quotes go out; unanswered quotes and late payments are chased.' },
  },
  {
    title: { tr: 'WhatsApp asistanı', en: 'WhatsApp assistant' },
    text: { tr: 'Yazan müşterinin sorularını cevaplar.', en: 'Answers your customers’ questions.' },
  },
  {
    title: { tr: 'Reklam formuna otomatik dönüş', en: 'Automatic reply to ad forms' },
    text: { tr: 'Formu dolduran kişiye otomatik mesaj gider ve takip edilir.', en: 'Form leads get an automatic message and a follow-up.' },
  },
  {
    title: { tr: 'Müşteri bulma', en: 'Lead finding' },
    text: { tr: 'Size uygun firmaların listesi hazırlanır.', en: 'A list of businesses that fit you.' },
  },
  {
    title: { tr: 'Tanıtım ve takip maili', en: 'Outreach and follow-up email' },
    text: { tr: 'Firmalara sizi tanıtan mail ve takip maili gider.', en: 'Introductory and follow-up emails to those businesses.' },
  },
  {
    title: { tr: 'Yönetim paneli', en: 'Management panel' },
    text: { tr: 'Teklifleri ve talepleri tek ekrandan görürsünüz.', en: 'See your quotes and leads on one screen.' },
  },
];

export type Group = {
  key: string;
  /** Sayfanın üç bölümünden hangisinin başladığını yazar. */
  part?: L;
  title: L;
  items: ItemId[];
  note?: L;
  more?: { href: string; label: L };
};

export const GROUPS: Group[] = [
  {
    key: 'asistan',
    part: { tr: 'Sabit fiyatlı işler', en: 'Fixed-price jobs' },
    title: { tr: 'Asistan', en: 'Assistants' },
    items: ['whatsapp', 'instagram', 'telefon'],
    more: { href: '/asistanlar', label: { tr: 'Asistan ayrıntıları', en: 'Assistant details' } },
  },
  {
    key: 'otomasyon',
    title: { tr: 'Otomasyon', en: 'Automation' },
    items: ['reklamtalep', 'hatirlatma', 'yorum'],
    note: {
      tr: 'Aylık ücrete barındırma, izleme, arıza müdahalesi ve destek dahildir.',
      en: 'The monthly fee covers hosting, monitoring, fixes and support.',
    },
    more: { href: '/otomasyon', label: { tr: 'Otomasyon ayrıntıları', en: 'Automation details' } },
  },
  { key: 'musteri', title: { tr: 'Yeni müşteri', en: 'New customers' }, items: ['bulma', 'mail'] },
  {
    key: 'reklam',
    title: { tr: 'Reklam', en: 'Advertising' },
    items: ['meta', 'google'],
    note: { tr: 'Reklam bütçesinden yüzde almayız.', en: 'We take no percentage of your ad spend.' },
    more: { href: '/web-ve-reklam#reklam', label: { tr: 'Reklam ayrıntıları', en: 'Advertising details' } },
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
  {
    key: 'paket',
    part: { tr: 'Hepsi bir arada', en: 'All in one' },
    title: { tr: 'Uçtan uca paket', en: 'End-to-end package' },
    items: ['paket'],
  },
];

/** Üçüncü bölüm: fiyatı işe göre belirlenen örnekler. */
export const CUSTOM_GROUPS: { title: L; items: ItemId[] }[] = [
  { title: { tr: 'Satış', en: 'Sales' }, items: ['teklif', 'siparis'] },
  { title: { tr: 'Evrak', en: 'Paperwork' }, items: ['fatura'] },
  { title: { tr: 'Üretim ve depo', en: 'Production and warehouse' }, items: ['stok', 'sevkiyat'] },
  { title: { tr: 'Yönetim', en: 'Management' }, items: ['rapor', 'tedarikci'] },
  { title: { tr: 'Personel', en: 'Staff' }, items: ['basvuru'] },
];
