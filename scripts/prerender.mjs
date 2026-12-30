/**
 * prerender.mjs v2 - Static HTML pre-render for mgl-ai.com
 * Blog markdown content injected via noscript for GEO crawlers.
 * Perplexity/GPTBot/ClaudeBot can read real blog text without JS.
 */

import { readFileSync, writeFileSync, mkdirSync, existsSync, readdirSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, '..');
const DIST = join(ROOT, 'dist');
const CONTENT_DIR = join(ROOT, 'src', 'content', 'blog');
const ACCOUNTING_CONTENT_FILE = join(ROOT, 'src', 'content', 'accounting-automation.json');
const SITE_URL = 'https://mgl-ai.com';
const DEFAULT_OG = `${SITE_URL}/00bc7320-6f8f-42ae-a0b7-0c24b609e70f.png`;

// Minimal markdown to HTML (zero deps)
function mdToHtml(md) {
  let html = md.replace(/^---[\s\S]*?---\n?/, '');
  html = html.replace(/```[\w]*\n([\s\S]*?)```/g, '<pre><code>$1</code></pre>');
  html = html.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
  html = html.replace(/\*(.+?)\*/g, '<em>$1</em>');
  html = html.replace(/`([^`]+)`/g, '<code>$1</code>');
  html = html.replace(/^### (.+)$/gm, '<h3>$1</h3>');
  html = html.replace(/^## (.+)$/gm, '<h2>$1</h2>');
  html = html.replace(/^# (.+)$/gm, '<h1>$1</h1>');
  html = html.replace(/^\s*[-*+] (.+)$/gm, '<li>$1</li>');
  html = html.replace(/^\s*\d+\. (.+)$/gm, '<li>$1</li>');
  html = html.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2">$1</a>');
  const blocks = html.split(/\n{2,}/);
  const cells = (row) => row.trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim());
  return blocks.map(b => {
    b = b.trim(); if (!b) return '';
    if (/^<(h[1-6]|pre|hr)/.test(b)) return b;
    // GFM tablo: bot sürümünde de gerçek <table> olsun (rakamlar okunabilsin)
    const rows = b.split('\n');
    if (rows.length >= 2 && rows[0].startsWith('|') && /^\|?\s*:?-{2,}/.test(rows[1])) {
      const head = cells(rows[0]).map((c) => `<th scope="col">${c}</th>`).join('');
      const body = rows.slice(2).map((r) => `<tr>${cells(r).map((c) => `<td>${c}</td>`).join('')}</tr>`).join('');
      return `<table><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table>`;
    }
    if (b.startsWith('>')) return '<blockquote><p>' + b.replace(/^>\s?/gm, '').replace(/\n/g, ' ') + '</p></blockquote>';
    if (b.includes('<li>')) return '<ul>' + b + '</ul>';
    return '<p>' + b.replace(/\n/g, ' ') + '</p>';
  }).filter(Boolean).join('\n');
}

function parseFrontmatter(raw) {
  const lines = raw.split('\n');
  let s = -1, e = -1;
  for (let i = 0; i < lines.length; i++) {
    if (/^---[ \t]*$/.test(lines[i])) { if (s === -1) s = i; else { e = i; break; } }
  }
  if (s === -1 || e === -1) return { data: {}, content: raw };
  const data = {};
  lines.slice(s+1, e).forEach(l => {
    const m = l.match(/^(\w+)\s*:\s*"?([^"\n]+)"?/);
    if (m) data[m[1]] = m[2].trim();
  });
  return { data, content: lines.slice(e+1).join('\n').trimStart() };
}

function loadBlogContent() {
  const map = {};
  if (!existsSync(CONTENT_DIR)) return map;
  readdirSync(CONTENT_DIR).filter(f => f.endsWith('.md')).forEach(file => {
    const slug = file.replace('.md', '');
    try {
      const raw = readFileSync(join(CONTENT_DIR, file), 'utf-8');
      const { data, content } = parseFrontmatter(raw);
      map[slug] = { title: data.title || '', description: data.description || '', date: data.date || '', content };
    } catch(e) { console.warn('[WARN] Cannot read:', file); }
  });
  return map;
}

const ROUTE_SEEDS = [
  { path: '/whatsapp-ai-asistan', lang: 'tr', title: 'WhatsApp AI Asistan | MGL Digital Media', description: 'WhatsApp AI asistan ile musteri sorularini 7/24 yanitlayin.', keywords: 'whatsapp ai asistan, whatsapp bot, evolution api, n8n' },
  { path: '/sesli-ai', lang: 'tr', title: 'Sesli AI Telefon Asistani | MGL Digital Media', description: 'Retell AI ile sesli AI telefon asistani. 7/24.', keywords: 'sesli ai, voice ai, retell ai, telefon asistani' },
  { path: '/surec-otomasyonu', lang: 'tr', title: 'Sirketinize Ozel Surec Otomasyonu | MGL Digital Media', description: 'Teklif, siparis, evrak ve raporlama gibi tekrarlanan isleri mevcut e-posta, Excel ve ERP duzeninizle otomatiklestiriyoruz. Tek surecle 14 gun ucretsiz deneme.', keywords: 'surec otomasyonu, is sureci otomasyonu, teklif otomasyonu, siparis otomasyonu' },
  { path: '/n8n-otomasyon', lang: 'tr', title: 'n8n Otomasyon Ajansi | MGL Digital Media', description: 'n8n ile is akislarinizi otomatize edin.', keywords: 'n8n otomasyon, workflow, crm entegrasyon' },
  { path: '/lead-uretimi', lang: 'tr', title: 'AI ile Lead Uretimi | MGL Digital Media', description: 'Google Maps, Apollo tabanli lead uretim pipeline.', keywords: 'lead uretimi, lead generation, apollo, google maps' },
  { path: '/ai-musteri-bulma-mail-takip', lang: 'tr', title: 'AI Musteri Bulma ve E-posta Takip Sistemi | MGL AI', description: 'Hedef isletmeleri bulan, sitelerini inceleyen, ilgili e-postalar hazirlayan ve cevaplari tek panelde takip eden MGL yonetilen hizmeti.', keywords: 'AI musteri bulma sistemi, otomatik musteri bulma, e-posta takip sistemi, yonetilen cold email' },
  { path: '/accounting-automation-uk', lang: 'en', title: 'AI Automation for Accounting and Tax Firms UK | MGL AI', description: 'Custom AI automation for UK accounting and tax firms: Companies House deadline monitoring, document collection, client reminders, receivables follow-up and CRM reporting.', keywords: 'AI automation for accounting firms UK, accounting deadline reminder system, Companies House deadline automation, accountant document collection automation' },
  { path: '/n8n-vs-zapier', lang: 'tr', title: 'N8N vs Zapier: 2026 | MGL', description: 'N8N ve Zapier karsilastirmasi.', keywords: 'n8n vs zapier, otomasyon karsilastirma, kobi' },
  { path: '/whatsapp-cloud-api-vs-baileys', lang: 'en', title: 'WhatsApp Cloud API vs Baileys/Evolution API | MGL', description: 'Comparison of WhatsApp Cloud API vs Baileys.', keywords: 'whatsapp cloud api, baileys, evolution api' },
  { path: '/voiceflow-vs-retell-ai', lang: 'en', title: 'Voiceflow vs Retell AI: 2026 | MGL', description: 'Comparison of Voiceflow and Retell AI.', keywords: 'voiceflow vs retell ai, voice agent platform' },
  { path: '/uk-ai-agencies-comparison', lang: 'en', title: 'UK AI Agencies Comparison 2026 | MGL', description: 'Comparison of UK AI automation agencies.', keywords: 'uk ai agency, ai automation agency london' },
  { path: '/services', lang: 'tr', title: 'Hizmetler | MGL Digital Media', description: 'WhatsApp AI, sesli asistan, n8n otomasyon, lead uretimi.', keywords: 'ai hizmetleri, otomasyon, whatsapp bot' },
  { path: '/pricing', lang: 'en', title: 'Pricing | MGL Digital Media', description: 'Two price lists for businesses of any size: automation, and websites, ads and AI assistants.', keywords: 'ai agency pricing, automation pricing' },
  { path: '/pricing/automation', lang: 'en', title: 'Automation Pricing | MGL', description: 'Automation plans for businesses of any size and sector, starting with a free 14-day trial.', keywords: 'automation pricing, business process automation, quote automation, appointment reminder automation' },
  { path: '/pricing/local', lang: 'en', title: 'Websites, Ads and AI Assistants Pricing | MGL', description: 'Websites, ads management and AI assistants for businesses of any size.', keywords: 'website price, ads management price, ai receptionist price' },
  { path: '/solutions', lang: 'tr', title: 'Sektore Ozel AI Cozumleri | MGL Digital Media', description: 'Klinik, emlak, e-ticaret icin AI otomasyon.', keywords: 'sektore ozel ai, klinik otomasyonu' },
  { path: '/solutions/klinik', lang: 'tr', title: 'Klinik Cagri Otomasyonu ve AI Resepsiyonist | MGL AI', description: 'Klinikler icin mesai disi cagri, WhatsApp, randevu, hatirlatma ve insan ekibe aktarim otomasyonu.', keywords: 'klinik otomasyonu, mesai disi cagri cevaplama, AI resepsiyonist, randevu asistani' },
  { path: '/solutions/emlak', lang: 'tr', title: 'Emlak Lead ve Musteri Takip Otomasyonu | MGL AI', description: 'Emlak ofisleri icin cevapsiz cagri, ilan sorusu, musteri kriteri, randevu ve CRM takip otomasyonu.', keywords: 'emlak otomasyonu, emlak musteri takip sistemi, cevapsiz cagri WhatsApp, emlak AI asistani' },
  { path: '/solutions/eticaret', lang: 'tr', title: 'E-ticaret Musteri Hizmetleri ve Sepet Otomasyonu | MGL AI', description: 'E-ticaret firmalari icin WhatsApp destek, siparis sorulari, sepet kurtarma ve CRM otomasyonu.', keywords: 'eticaret otomasyonu, sepet terk otomasyonu, WhatsApp musteri hizmetleri, siparis takip botu' },
  { path: '/solutions/guzellik', lang: 'tr', title: 'Guzellik Salonu Randevu ve Hatirlatma Otomasyonu | MGL AI', description: 'Guzellik salonlari icin 7/24 randevu, WhatsApp yaniti, hatirlatma, yorum ve musteri takip otomasyonu.', keywords: 'guzellik salonu otomasyonu, randevu asistani, WhatsApp randevu botu' },
  { path: '/solutions/restoran', lang: 'tr', title: 'Restoran WhatsApp Rezervasyon Otomasyonu | MGL AI', description: 'Restoran ve kafeler icin rezervasyon, telefon ve WhatsApp yaniti, hatirlatma ve yorum otomasyonu.', keywords: 'restoran rezervasyon otomasyonu, WhatsApp rezervasyon, restoran AI asistani' },
  { path: '/sorunlar/mesai-disi-arama-cevaplama', lang: 'tr', title: 'Mesai Disi Telefonlara Cevap Veren Yapay Zeka | MGL AI', description: 'Mesai disi veya yogunlukta cevapsiz kalan aramalari karsilayan, bilgi veren ve randevu olusturan AI sesli asistan.', keywords: 'mesai disi telefona cevap veren yapay zeka, telefonlara bakan yapay zeka, AI cagri asistani fiyati' },
  { path: '/sorunlar/randevu-hatirlatma-sistemi', lang: 'tr', title: 'Otomatik Randevu Hatirlatma ve Rezervasyon Sistemi | MGL AI', description: 'Randevuyu kaydeden, WhatsApp/SMS/eposta ile hatirlatan, iptal ve yeniden planlamayi isleyen otomasyon.', keywords: 'otomatik randevu hatirlatma, WhatsApp randevu teyit sistemi, randevu alan yapay zeka' },
  { path: '/sorunlar/tahsilat-otomasyonu', lang: 'tr', title: 'Odemeyen Musteriyi Otomatik Takip Eden Tahsilat Sistemi | MGL AI', description: 'Vadesi gecen alacaklari Excel veya CRMden okuyup eposta, SMS, WhatsApp ya da sesli aramayla takip eden tahsilat otomasyonu.', keywords: 'odemeyen musteriyi otomatik arayan sistem, alacak takip otomasyonu, otomatik odeme hatirlatma' },
  { path: '/sorunlar/evrak-toplama-ve-takip', lang: 'tr', title: 'Musteriden Otomatik Evrak Isteme ve Takip Sistemi | MGL AI', description: 'Eksik evrak listesini musteriye gonderen, gelen dosyayi kaydeden, eksikleri hatirlatan belge takip otomasyonu.', keywords: 'musteriden otomatik evrak isteme, eksik belge takip sistemi, WhatsApp evrak toplama' },
  { path: '/sorunlar/excelden-otomatik-mail-whatsapp', lang: 'tr', title: 'Excelden Otomatik Mail ve WhatsApp Gonderme | MGL AI', description: 'Tablodaki tarihi ve durumu sistem okusun, dogru islemi kendisi baslatsin. Excel ve Google Sheets otomasyonu.', keywords: 'Excelden otomatik mail gonderme, Google Sheets WhatsApp otomasyonu, tablodaki tarihe gore mesaj gonderme' },
  { path: '/legal', lang: 'tr', title: 'Gizlilik, Çerezler ve Veri Koruma | MGL', description: 'MGL Digital Media LTD\'nin talepleri, demo verilerini, hesapları, ödemeleri ve çerez tercihlerini nasıl işlediği.', keywords: 'MGL gizlilik, çerez politikası, veri koruma' },
  { path: '/blog', lang: 'tr', title: 'Blog - AI Otomasyon | MGL Digital Media', description: 'AI otomasyon ve dijital pazarlama rehberleri.', keywords: 'ai blog, otomasyon blog, n8n rehber' },
  { path: '/blog/whatsapp-ai-asistan-isletme-otomasyonu-2026', lang: 'tr', title: 'WhatsApp AI Asistan ile Isletme Otomasyonu: 2026 | MGL', description: 'WhatsApp AI asistan nedir, nasil kurulur?', keywords: 'whatsapp ai asistan, evolution api, n8n', ogType: 'article', blogSlug: 'whatsapp-ai-asistan-isletme-otomasyonu-2026' },
  { path: '/blog/n8n-vs-zapier-turkce-rehber', lang: 'tr', title: 'N8N vs Zapier: 2026 Turkce Rehber | MGL', description: 'N8N ve Zapier Turkce karsilastirmasi.', keywords: 'n8n vs zapier, n8n turkce', ogType: 'article', blogSlug: 'n8n-vs-zapier-turkce-rehber' },
  { path: '/blog/sesli-ai-telefon-asistani-rehberi', lang: 'tr', title: 'Sesli AI Telefon Asistani: Tam Rehber (2026) | MGL', description: 'Sesli AI asistan nedir?', keywords: 'sesli ai asistan, retell ai, voice ai', ogType: 'article', blogSlug: 'sesli-ai-telefon-asistani-rehberi' },
  { path: '/blog/kobi-icin-ai-otomasyon-2026', lang: 'tr', title: 'KOBIler icin AI Otomasyon: 2026 Yol Haritasi | MGL', description: 'KOBIler icin AI otomasyona nasil baslanir?', keywords: 'kobi ai otomasyon, yapay zeka kobi', ogType: 'article', blogSlug: 'kobi-icin-ai-otomasyon-2026' },
  { path: '/blog/dis-klinigi-fiyat-ve-randevu-sikayetleri', lang: 'tr', title: 'Diş Kliniği Fiyat ve Randevu Şikayetleri: 86 Yorum | MGL', description: 'İstanbul diş kliniklerine yazılmış 86 olumsuz yorumu saydık: otomasyonla çözülebilen en büyük sorun fiyat (16), ardından randevu (9) ve geç dönüş (5).', keywords: 'diş kliniği şikayet, randevu hatırlatma, diş kliniği fiyat, hasta iletişimi otomasyonu', ogType: 'article', blogSlug: 'dis-klinigi-fiyat-ve-randevu-sikayetleri' },
  { path: '/blog/dental-practice-appointment-complaints-london', lang: 'en', title: 'Dental Practice Appointment Complaints in London: 106 Reviews | MGL', description: 'We counted 106 negative reviews of London dental practices. Appointment handling appears in 41. What automation can fix, and where it backfires.', keywords: 'dental practice no-shows, dental appointment reminders, NHS missed appointment, patient communication', ogType: 'article', blogSlug: 'dental-practice-appointment-complaints-london' },
  { path: '/blog/how-to-set-up-whatsapp-ai-agent-uk', lang: 'en', title: 'How to Plan a WhatsApp AI Agent for a UK Business | MGL', description: 'A practical guide to connection options, workflows, privacy, testing and measurement for a UK WhatsApp AI assistant.', keywords: 'whatsapp ai agent uk, whatsapp automation planning, n8n uk', ogType: 'article', blogSlug: 'how-to-set-up-whatsapp-ai-agent-uk' },
];

const ENGLISH_META = {
  '/whatsapp-ai-asistan': ['WhatsApp AI Assistant for Business | MGL', 'An AI assistant that answers WhatsApp enquiries, captures customer details and hands suitable conversations to your team.'],
  '/sesli-ai': ['Voice AI Phone Assistant | MGL', 'A voice AI assistant that answers calls, handles common questions and sends structured call summaries to your team.'],
  '/surec-otomasyonu': ['Custom Business Process Automation | MGL', 'We automate repetitive internal work such as quotes, orders, documents and reporting around your existing email, Excel and ERP. One process, 14-day free trial.'],
  '/n8n-otomasyon': ['n8n Automation Agency | MGL', 'Monitored n8n workflows for documents, reporting, follow-up and data transfer across your business tools.'],
  '/lead-uretimi': ['B2B Lead Research and Data Workflow | MGL', 'Build verified, deduplicated business prospect lists from relevant public and licensed data sources.'],
  '/ai-musteri-bulma-mail-takip': ['Managed Lead Research and Email Follow-up | MGL', 'A managed system for prospect research, verified data, relevant email drafts and controlled follow-up.'],
  '/services': ['AI, Automation, Web and Advertising Services | MGL', 'Clear pricing and scope for AI assistants, n8n automation, websites, SEO and fixed-fee advertising management.'],
  '/pricing': ['Pricing · MGL Digital Media', 'Two price lists for businesses of any size: automation, and websites, ads and AI assistants.'],
  '/pricing/automation': ['Automation Pricing · MGL', 'Automation for businesses of any size and sector: Starter, Business and Custom plans, starting with a free 14-day trial.'],
  '/pricing/local': ['Websites, Ads and AI Assistants Pricing · MGL', 'Clear prices for businesses of any size: websites with the first year of hosting included, flat-fee Meta and Google ads management, and AI phone and WhatsApp assistants.'],
  '/solutions': ['AI Automation by Business Need | MGL', 'Practical AI and automation systems for clinics, property, e-commerce, beauty and hospitality businesses.'],
  '/solutions/klinik': ['AI Reception and Enquiry Automation for Clinics | MGL', 'Handle out-of-hours calls and messages, capture appointment requests and pass clinical questions to a human.'],
  '/solutions/emlak': ['AI Enquiry and Follow-up Automation for Estate Agents | MGL', 'Capture property criteria, viewing requests and call summaries, then pass structured information to the agent.'],
  '/solutions/eticaret': ['AI Customer Service Automation for E-commerce | MGL', 'Answer product and order questions, route returns and support consent-based basket follow-up.'],
  '/solutions/guzellik': ['AI Booking and Reminder Automation for Salons | MGL', 'Capture appointment requests, send reminders and notify the team about changes or cancellations.'],
  '/solutions/restoran': ['AI Reservation Assistant for Restaurants | MGL', 'Handle phone and WhatsApp reservation requests, confirmations, reminders and special notes.'],
  '/sorunlar/mesai-disi-arama-cevaplama': ['AI That Answers Calls After Hours | MGL', 'An AI voice assistant that answers calls missed after hours or during rush, gives information and books appointments.'],
  '/sorunlar/randevu-hatirlatma-sistemi': ['Automatic Appointment Reminder and Booking System | MGL', 'A system that books the appointment, reminds by WhatsApp, SMS or email, and handles cancellations and rescheduling.'],
  '/sorunlar/tahsilat-otomasyonu': ['Automated Follow-up for Overdue Payments | MGL', 'Automation that reads overdue invoices from Excel or your CRM and follows up by email, SMS, WhatsApp or voice call.'],
  '/sorunlar/evrak-toplama-ve-takip': ['Automated Document Requests and Tracking | MGL', 'Automation that sends customers their missing-document list, logs incoming files and chases what is still missing.'],
  '/sorunlar/excelden-otomatik-mail-whatsapp': ['Automatic Email and WhatsApp from Excel | MGL', 'Automatic email, WhatsApp, SMS and tasks generated from Excel and Google Sheets rows.'],
  '/legal': ['Privacy, Cookies and Data Protection | MGL', 'How MGL Digital Media LTD handles enquiries, demos, account data, payments, cookies and your privacy rights.'],
  '/blog': ['AI and Automation Guides | MGL', 'Practical guides on AI assistants, n8n workflows, WhatsApp automation and digital operations.'],
  '/n8n-vs-zapier': ['n8n vs Zapier: Practical Comparison | MGL', 'Compare n8n and Zapier by hosting, control, pricing model, maintenance and suitable use cases.'],
  '/whatsapp-cloud-api-vs-baileys': ['WhatsApp Cloud API vs Baileys and Evolution API | MGL', 'A practical comparison of official WhatsApp Cloud API and device-linked alternatives for business automation.'],
  '/voiceflow-vs-retell-ai': ['Voiceflow vs Retell AI: Voice Agent Comparison | MGL', 'Compare Voiceflow and Retell AI for phone agents, orchestration, latency, control and business fit.'],
  '/uk-ai-agencies-comparison': ['How to Compare UK AI Automation Agencies | MGL', 'A transparent framework for comparing UK AI agencies by scope, proof, ownership, support and total cost.'],
};

const TURKISH_META = {
  '/pricing': ['Fiyatlar · MGL Digital Media', 'Her ölçekteki işletme için iki fiyat listesi: otomasyon; web sitesi, reklam ve AI asistan.'],
  '/pricing/automation': ['Otomasyon Fiyatları · MGL', 'Her sektör ve ölçekteki işletme için otomasyon: Başlangıç, İşletme ve Özel paketler, 14 gün ücretsiz denemeyle başlar.'],
  '/pricing/local': ['Web Sitesi, Reklam ve AI Asistan Fiyatları · MGL', 'Her ölçekteki işletme için net fiyatlar: ilk yıl barındırması dahil web siteleri, sabit ücretli Meta ve Google reklam yönetimi, AI telefon ve WhatsApp asistanları.'],
  '/whatsapp-cloud-api-vs-baileys': ['WhatsApp Cloud API ve Baileys Karşılaştırması | MGL', 'İşletme otomasyonu için resmî WhatsApp Cloud API ile cihaz bağlantılı alternatifleri karşılaştırın.'],
  '/voiceflow-vs-retell-ai': ['Voiceflow ve Retell AI Karşılaştırması | MGL', 'Telefon asistanı projeleri için Voiceflow ve Retell AI platformlarını karşılaştırın.'],
  '/uk-ai-agencies-comparison': ['UK AI Ajanslarını Karşılaştırma Rehberi | MGL', 'AI ajanslarını kapsam, kanıt, sahiplik, destek ve toplam maliyete göre değerlendirin.'],
};

// v3 (konsey 2026-10-19): yeni sayfalar; eski adresler public/_redirects ile 301.
const V3_REDIRECTED = new Set(['/whatsapp-ai-asistan', '/sesli-ai', '/surec-otomasyonu', '/n8n-otomasyon', '/services', '/solutions', '/pricing', '/pricing/automation', '/pricing/local', '/packages',
  '/sorunlar/mesai-disi-arama-cevaplama', '/sorunlar/randevu-hatirlatma-sistemi', '/sorunlar/tahsilat-otomasyonu', '/sorunlar/evrak-toplama-ve-takip', '/sorunlar/excelden-otomatik-mail-whatsapp']);
const V3_SEEDS = [
  { path: '/otomasyon', tr: ['Otomasyon Paketleri · MGL', 'Her sektör ve ölçekteki işletme için otomasyon: Hazır, Bağlantılı, Kapsamlı ve Özel paketler. İşi sistem yürütür, kararı siz verirsiniz.'], en: ['Automation Plans · MGL', 'Automation for businesses of any size and sector: Ready-made, Connected, Complex and Custom plans. The system does the work, you make the call.'] },
  { path: '/otomasyon/talep-yakalama', tr: ['Talep Yakalama Otomasyonu · MGL', 'Formdan veya tek kanaldan gelen talep tabloya işlenir, ekibinize anında haber gider. Sabit fiyatlı hazır otomasyon.'], en: ['Lead Capture Automation · MGL', 'Enquiries from a form or one channel go into your sheet and your team is alerted instantly. A fixed-price ready-made automation.'] },
  { path: '/otomasyon/randevu-hatirlatma', tr: ['Randevu Hatırlatma Otomasyonu · MGL', 'Randevudan 24 ve 2 saat önce WhatsApp, SMS veya e-posta hatırlatması; onay ve iptaller tabloya yazılır.'], en: ['Appointment Reminder Automation · MGL', 'Reminders 24 and 2 hours before each booking by WhatsApp, SMS or email; confirmations and cancellations logged.'] },
  { path: '/otomasyon/odeme-takibi', tr: ['Ödeme Takibi Otomasyonu · MGL', 'Vadesi geçen faturalara 1, 7 ve 14. günde nazik hatırlatma; ilk mesaj onayınızla gider.'], en: ['Payment Chaser Automation · MGL', 'Polite reminders on days 1, 7 and 14 past due; the first one goes with your approval.'] },
  { path: '/otomasyon/evrak-toplama', tr: ['Evrak Toplama Otomasyonu · MGL', 'Müşteriye tek yükleme linki, eksik evrak için en fazla 3 hatırlatma, dosyalar tek klasörde.'], en: ['Document Collection Automation · MGL', 'One upload link, up to 3 reminders for missing documents, files in one folder.'] },
  { path: '/otomasyon/yorum-isteme', tr: ['Google Yorum İsteme Otomasyonu · MGL', 'İş tamamlanınca müşteriye Google yorum linki ve tek hatırlatma; seçici yorum isteme yok.'], en: ['Review Request Automation · MGL', 'When a job is done the customer gets your Google review link and one reminder; no review gating.'] },
  { path: '/ureticiler', tr: ['Üretici ve Distribütörler için Teklif ve Sipariş Otomasyonu · MGL', 'Gelen teklif taleplerini ve siparişleri okuyan, ürün kodlarınızla eşleyen ve onayınıza taslak hazırlayan sistem. 14 gün ücretsiz deneme.'], en: ['Quote and Order Automation for Manufacturers · MGL', 'Reads incoming quote requests and orders, matches your product codes and prepares drafts for approval. Free 14-day trial.'] },
  { path: '/asistanlar', tr: ['AI Telefon ve WhatsApp Asistanı · MGL', 'Mesai dışında telefonu açan, mesajlara cevap veren ve randevu alan AI asistan. Dakika paketleri aylık; yanıt paketleri yanmaz.'], en: ['AI Phone and WhatsApp Assistant · MGL', 'An AI assistant that answers calls and messages after hours and takes bookings. Monthly minute packs; reply bundles never expire.'] },
  { path: '/web-ve-reklam', tr: ['Web Sitesi ve Reklam Yönetimi · MGL', 'İlk yıl barındırması dahil web siteleri ve sabit ücretli Meta ve Google reklam yönetimi.'], en: ['Websites and Ads Management · MGL', 'Websites with the first year of hosting included and flat-fee Meta and Google ads management.'] },
  { path: '/fiyatlandirma', tr: ['Fiyatlandırma · MGL Digital Media', 'Otomasyon paketleri, web sitesi, reklam yönetimi ve AI asistan fiyatları; paketler işin karmaşıklığına göre.'], en: ['Pricing · MGL Digital Media', 'Automation plans, websites, ads management and AI assistant pricing; plans set by job complexity.'] },
  { path: '/isler', tr: ['Yaptığımız İşler · MGL Digital Media', 'Yayındaki müşteri siteleri: kafe, inşaat, danışmanlık, anaokulu, catering ve daha fazlası.'], en: ['Our Work · MGL Digital Media', 'Live client websites: cafés, builders, consultancy, nurseries, catering and more.'] },
  { path: '/hakkimizda', tr: ['Hakkımızda · MGL Digital Media', 'İngiltere’de kayıtlı (16007414), kurucu Mustafa Gül’ün yönettiği otomasyon ve web şirketi.'], en: ['About · MGL Digital Media', 'A founder-led automation and web company registered in England (16007414).'] },
  { path: '/iletisim', tr: ['İletişim · MGL Digital Media', 'WhatsApp, telefon veya e-postayla ulaşın. UK +44 7482 670606, TR +90 531 829 97 01.'], en: ['Contact · MGL Digital Media', 'Reach us on WhatsApp, phone or email. UK +44 7482 670606, TR +90 531 829 97 01.'] },
  { path: '/gizlilik-ve-guvenlik', tr: ['Gizlilik ve Güvenlik · MGL', 'Onay noktaları, veri işleme, NDA, KVKK/GDPR, deneme ve iade şartları.'], en: ['Privacy and Security · MGL', 'Approval points, data handling, NDA, GDPR/KVKK, trial and refund terms.'] },
];
for (const v of V3_SEEDS) {
  ROUTE_SEEDS.push({ path: v.path, lang: 'tr', title: v.tr[0], description: v.tr[1] });
  TURKISH_META[v.path] = v.tr;
  ENGLISH_META[v.path] = v.en;
}
for (let i = ROUTE_SEEDS.length - 1; i >= 0; i--) if (V3_REDIRECTED.has(ROUTE_SEEDS[i].path)) ROUTE_SEEDS.splice(i, 1);

const ROUTES = ROUTE_SEEDS.flatMap((seed) => {
  const isTurkishBlogPost = seed.blogSlug && seed.lang === 'tr';
  const isEnglishOnly = seed.path === '/accounting-automation-uk' || (seed.blogSlug && seed.lang === 'en');
  if (isTurkishBlogPost) return [{ ...seed, path: `${seed.path}/`, lang: 'tr' }];
  if (isEnglishOnly) return [{ ...seed, path: `/en${seed.path}/`, lang: 'en' }];

  const english = ENGLISH_META[seed.path] || [seed.title, seed.description];
  const turkish = TURKISH_META[seed.path] || [seed.title, seed.description];
  return [
    { ...seed, path: `${seed.path}/`, lang: 'tr', title: turkish[0], description: turkish[1], basePath: `${seed.path}/` },
    { ...seed, path: `/en${seed.path}/`, lang: 'en', title: english[0], description: english[1], basePath: `${seed.path}/` },
  ];
});

ROUTES.push({ path: '/en/', basePath: '/', lang: 'en', title: 'MGL Digital Media · Websites, ads, AI assistants and automation', description: 'Automation, websites, ads management and AI assistants for small businesses and manufacturers. The system prepares the work; approval stays with you. UK and Türkiye.' });

const STATIC_ROUTE_CONTENT = {
  '/whatsapp-ai-asistan': {
    heading: 'Müşterilere WhatsApp üzerinden otomatik cevap veren yapay zeka asistanı',
    answer: 'MGL AI; işletmenin ürün, hizmet, çalışma saati ve kurallarına göre WhatsApp mesajlarını yanıtlayan, müşteri bilgisini alan, randevu oluşturabilen ve gerektiğinde konuşmayı personele aktaran asistanlar kurar.',
    bullets: ['7/24 sık sorulan sorulara yanıt', 'Randevu ve lead toplama', 'CRM, takvim ve ekip bildirimi', 'Belirsiz konuşmalarda insan devri'],
  },
  '/asistanlar': {
    heading: 'Mesai dışında telefona cevap veren yapay zeka asistanı',
    answer: 'Sesli AI asistan gelen çağrıyı karşılayabilir, arama sebebini öğrenebilir, uygun saatleri kontrol edebilir, randevu talebi oluşturabilir ve görüşme özetini ekibe gönderebilir. Hassas veya kapsam dışı konular personele aktarılır.',
    bullets: ['Gelen çağrı karşılama', 'Randevu ve geri arama talebi', 'Görüşme özeti', 'İnsan ekibe yönlendirme'],
  },
  '/ureticiler': {
    heading: 'Şirketinize özel, her gün tekrarlanan işleri otomatikleştiriyoruz',
    answer: 'MGL AI teklif hazırlama, sipariş girişi, evrak kontrolü, raporlama, servis talepleri ve takip hatırlatmaları gibi tekrarlanan iç işleri şirketin mevcut e-posta, Excel ve ERP düzeniyle çalışan otomasyonlarla hızlandırır. Tek bir süreçle ve gerçek veriyle 14 gün ücretsiz denemeyle başlanır; onay her zaman müşteride kalır.',
    bullets: ['Teklif hazırlama ve ürün kodu eşleştirme', 'Sipariş girişi ve evrak kontrolü', 'Raporlama ve takip hatırlatmaları', 'Tek süreçle 14 gün ücretsiz deneme'],
    updated: '16 Ekim 2026',
    sections: [
      { heading: 'Kimler için', items: ['Rulman, hidrolik, pnömatik, bağlantı elemanı ve conta distribütörleri', 'Yapı malzemesi ve elektrik toptancıları', 'Çok kalemli teklif talebi (RFQ) alan üreticiler', 'Siparişi e-posta, PDF veya WhatsApp ile alan tedarikçiler'] },
      { heading: 'Nasıl çalışır', items: ['1. Gelen talep okunur: e-posta, WhatsApp mesajı, Excel veya PDF liste.', '2. Her satır firmanın kendi fiyat ve stok listesiyle eşleştirilir; muadil kod varsa önerilir.', '3. Eksik ölçü, marka veya belirsiz kod işaretlenir; gerekirse müşteriye sorulacak soru hazırlanır.', '4. Kontrol edilecek taslak teklif çıkar; fiyatı ve onayı satış ekibi verir.', '5. Cevapsız kalan teklif için hatırlatma zamanlanır.'] },
      { heading: 'Ne yapmıyoruz', items: ['Fiyat kararını sistem vermez; onay her zaman sizde.', 'Mevcut ERP veya Excel düzeninizi değiştirmenizi istemeyiz.', 'Uydurma başarı rakamı vermeyiz; sonuç 14 günün sonunda birlikte ölçülür.'] },
    ],
    faqs: [
      { question: 'Teklif hazırlama otomasyonu nedir?', answer: 'Teklif hazırlama otomasyonu, müşteriden gelen dağınık talep listesini (e-posta, WhatsApp mesajı, Excel veya PDF) firmanın kendi fiyat ve stok listesiyle satır satır eşleştiren, eşleşmeyen ya da eksik bilgili satırları işaretleyen ve satış ekibinin kontrol edip onaylayacağı taslak teklifi hazırlayan iş akışıdır. Amaç satış ekibini değiştirmek değil, her gün tekrarlanan kod arama, fiyat bakma ve tabloya aktarma işini üstlerinden almaktır. Fiyat, iskonto ve son onay kararı her zaman firmada kalır. Distribütör ve toptancılarda en çok zaman alan kısım genellikle muadil kod bulma ve stok-fiyat kontrolüdür; iş akışı bu adımları hızlandırır ve teklifin hangi satırında insan kararı gerektiğini gösterir.' },
      { question: 'Distribütörler WhatsApp ile gelen kod listelerini nasıl otomatik teklife çevirir?', answer: 'WhatsApp Business hattına ya da e-posta kutusuna gelen kod listesi iş akışına düşer. Liste satırlara ayrılır, her kod firmanın Excel veya ERP çıktısındaki fiyat-stok tablosunda aranır, bulunamayan kodlar için muadil eşleştirme denenir. Ölçüsü veya markası eksik satırlar ayrıca işaretlenir ve müşteriye sorulacak kısa soru taslağı hazırlanır. Sonunda satış ekibine onaya hazır bir taslak teklif gelir; ekip fiyatı kontrol eder, gerekirse düzeltir ve gönderir. Mevcut düzen değişmez; sistem sadece en çok zaman alan eşleştirme ve kontrol adımlarını üstlenir. Başlangıç için tek bir gerçek listeyle 14 günlük ücretsiz deneme yapılır.' },
      { question: 'Kurulum ne kadar sürer ve nasıl başlanır?', answer: 'Başlangıç tek bir süreçle yapılır: genellikle teklif hazırlama ya da sipariş girişi. Firma bir gerçek talep listesi ve fiyat-stok dosyasını paylaşır, iş akışı bu veriyle kurulur ve 14 gün boyunca ücretsiz denenir. Deneme sonunda hangi adımın ne kadar hızlandığı, hangi satırlarda insan kararı gerektiği birlikte ölçülür; devam edilip edilmeyeceğine firma karar verir. Uzun sözleşme yoktur. Kurulum ve aylık ücret, sürecin kapsamına göre deneme sonunda netleştirilir. Hizmeti İngiltere’de kayıtlı MGL Digital Media Ltd (şirket no 16007414) verir; iletişim Türkçe yürür.' },
    ],
  },
  // Fiyat rakamları src/config/pricing.ts ile aynı olmalı (bu dosya TS import edemiyor). Değişirse ikisini birden güncelle.
  '/otomasyon': {
    heading: 'Otomasyon fiyatları',
    answer: 'MGL AI her sektörden küçük ve büyük işletmeler için tekrarlanan işlerin otomasyonunu dört paketle sunar. Paketler şirket büyüklüğüne göre değil, işin karmaşıklığına göre ayrılır. Hazır otomasyon: 14.900 TL kurulum + 1.490 TL/ay (randevu hatırlatma, ödeme takibi, evrak toplama, talep yakalama veya yorum isteme; en az 3 ay, 14 gün para iade). Bağlantılı: 35.000 TL kurulum + 4.900 TL/ay (2-3 iş akışı, CRM ve bulut programları; en az 6 ay, 14 gün ücretsiz deneme). Kapsamlı: 100.000 TL’den başlayan kurulum + 9.900 TL/ay (ERP, belge okuma, çok dil; süre taahhüdü yok). Özel: birden fazla departman ve SLA için görüşme sonrası teklif. UK: £349 + £49/ay, £950 + £149/ay, £2.950’den + £399/ay.',
    bullets: ['Hazır otomasyon: 14.900 TL + 1.490 TL/ay', 'Bağlantılı: 35.000 TL + 4.900 TL/ay', 'Kapsamlı: 100.000 TL’den + 9.900 TL/ay', 'Özel: görüşme sonrası teklif'],
  },
  '/web-ve-reklam': {
    heading: 'Web sitesi, reklam yönetimi ve AI asistan fiyatları',
    answer: 'MGL AI her ölçekteki işletme için sabit fiyatlı web, reklam ve AI asistan hizmetleri sunar. Web siteleri tek seferlik kurulumla satın alınır ve ilk yıl barındırma dahildir. Meta veya Google reklam yönetimi aylık sabit ücretlidir; reklam bütçesi doğrudan platforma ödenir, bütçeden yüzde alınmaz. UK\'de tek kanal £100/ay, Meta ve Google birlikte £150/ay. Sesli AI asistan tek seferlik kurulum ve aylık dakika paketiyle, WhatsApp AI asistanı aylık sistem ücreti ve kullanımla çalışır; WhatsApp yanıt paketleri bitene kadar geçerlidir.',
    bullets: ['Web siteleri: tek seferlik kurulum, ilk yıl barındırma dahil', 'Reklam yönetimi: sabit aylık ücret, bütçeden yüzde yok', 'Sesli asistan: tek seferlik kurulum + aylık dakika paketi', 'WhatsApp asistanı: kurulum yok, aylık ücret + yanıt paketi'],
  },
  '/n8n-otomasyon': {
    heading: 'İşletmedeki tekrar eden işleri birbirine bağlayan n8n otomasyonu',
    answer: 'MGL AI; e-posta, CRM, Excel, Google Sheets, takvim, ödeme ve mesajlaşma araçları arasında çalışan n8n iş akışları kurar. Amaç elle veri taşımayı, unutulan takibi ve tekrar eden bildirim işini azaltmaktır.',
    bullets: ['Excel ve Google Sheets akışları', 'CRM ve e-posta senkronizasyonu', 'Zamanlanmış bildirim ve raporlar', 'API bağlantıları ve insan onayı'],
  },
  '/lead-uretimi': {
    heading: 'İşletmeler için hedef müşteri listesi ve takip sistemi',
    answer: 'MGL AI; hedef sektör ve bölgeye göre kamuya açık işletme kaynaklarından aday listesi oluşturma, tekrarları temizleme, iletişim bilgisini doğrulama ve sonucu CRM ya da tabloya aktarma akışları geliştirir.',
    bullets: ['Sektör ve bölge bazlı arama', 'Tekrar temizleme', 'Kaynak ve iletişim doğrulama', 'CRM veya tablo çıktısı'],
  },
  '/ai-musteri-bulma-mail-takip': {
    heading: 'AI ile hedef işletme bulma, site inceleme ve e-posta takip sistemi',
    answer: 'MGL AI hedef sektör ve bölgelerdeki işletmeleri araştırır, web sitelerindeki doğrulanabilir sinyalleri inceler, ilgili e-posta taslakları hazırlar ve kontrollü gönderim takvimiyle süreci yönetir. Müşteri gönderimleri, cevapları ve sıcak leadleri güvenli panelden izler; canlı kontroller MGL tarafından yürütülür.',
    bullets: ['Hedef işletme ve iletişim araştırması', 'Gerçek site sinyaline dayalı mesaj', 'Kontrollü gönderim ve takip', 'Cevap, bounce ve ret takibi', 'Müşteriye özel sonuç paneli'],
  },
  '/solutions': {
    heading: 'Sektöre göre değil, işletmenin gerçek sorununa göre AI otomasyon',
    answer: 'MGL AI klinik, muhasebe, emlak, e-ticaret, güzellik ve restoran işletmelerinin müşteri iletişimi, randevu, belge, tahsilat, takip ve raporlama süreçlerini mevcut araçlarına bağlanan otomasyonlarla düzenler.',
    bullets: ['Klinik ve randevu otomasyonu', 'Muhasebe ve evrak takibi', 'Emlak lead takibi', 'E-ticaret ve müşteri desteği', 'Restoran rezervasyonu'],
  },
  '/solutions/klinik': {
    heading: 'Klinikler için mesai dışı çağrı ve randevu otomasyonu',
    answer: 'Sistem telefon, WhatsApp veya web üzerinden gelen hasta adayını karşılar; klinik bilgi sınırları içinde soruları yanıtlar, ilgilendiği hizmeti ve uygun zamanı alır, randevu oluşturur veya personele aktarır. Tıbbi tavsiye vermez.',
    bullets: ['Mesai dışı çağrı ve mesaj yanıtı', 'Takvimden randevu oluşturma', 'Hatırlatma ve yeniden planlama', 'Klinik sorularda insan devri'],
  },
  '/solutions/emlak': {
    heading: 'Emlak ofisleri için cevapsız çağrı ve müşteri takip otomasyonu',
    answer: 'Sistem ilan sorularına yanıt verir, müşterinin bütçe ve bölge kriterlerini toplar, görüşme veya gösterim talebini kaydeder ve emlak danışmanına CRM özeti gönderir.',
    bullets: ['Cevapsız çağrı sonrası otomatik dönüş', 'İlan ve kriter toplama', 'Gösterim randevusu', 'CRM ve danışman bildirimi'],
  },
  '/solutions/eticaret': {
    heading: 'E-ticaret için sipariş sorusu, WhatsApp destek ve sepet takibi',
    answer: 'MGL AI e-ticaret işletmeleri için sipariş durumu, ürün soruları, iade yönlendirmesi ve izinli sepet hatırlatmalarını mağaza, CRM ve mesajlaşma kanallarına bağlayan sistemler kurar.',
    bullets: ['Sipariş ve ürün sorularına yanıt', 'İade süreci yönlendirmesi', 'İzinli sepet hatırlatması', 'İnsan destek ekibine aktarım'],
  },
  '/solutions/guzellik': {
    heading: 'Güzellik salonları için WhatsApp randevu ve müşteri hatırlatma sistemi',
    answer: 'Sistem hizmet, uzman ve saat bilgisini kullanarak randevu talebi alır, takvime işler, müşteriye hatırlatma gönderir ve iptal ya da değişiklikleri ekibe bildirir.',
    bullets: ['WhatsApp randevu alma', 'Otomatik hatırlatma', 'İptal ve değişiklik yönetimi', 'Hizmet sonrası yorum talebi'],
  },
  '/solutions/restoran': {
    heading: 'Restoranlar için telefon ve WhatsApp rezervasyon asistanı',
    answer: 'Sistem müsaitlik kurallarına göre rezervasyon talebi alabilir, kişi sayısı ve saati kaydedebilir, onay ve hatırlatma gönderebilir, özel talepleri personele iletebilir.',
    bullets: ['Telefon ve WhatsApp rezervasyonu', 'Onay ve hatırlatma', 'Özel talepleri personele iletme', 'Çalışma saati dışı yanıt'],
  },
};

function escHtml(s) { return String(s).replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); }
function escRegex(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }

function replaceMetaContent(html, attrType, attrValue, newContent) {
  const re = new RegExp(`(<meta\\s+${escRegex(attrType)}="${escRegex(attrValue)}"\\s+content=")[^"]*("\\s*/?>)`, 'g');
  const re2 = new RegExp(`(<meta\\s+content="[^"]*"\\s+${escRegex(attrType)}="${escRegex(attrValue)}"\\s*/?>)`, 'g');
  if (re.test(html)) return html.replace(re, `$1${escHtml(newContent)}$2`);
  if (re2.test(html)) return html.replace(re2, m => m.replace(/content="[^"]*"/, `content="${escHtml(newContent)}"`));
  return html;
}

function injectMeta(html, route) {
  const { path, lang = 'tr', title, description, keywords = '', ogType = 'website' } = route;
  const locale = lang === 'en' ? 'en_GB' : 'tr_TR';
  const canonicalUrl = `${SITE_URL}${path}`;
  const basePath = route.basePath || (lang === 'en' ? path.replace(/^\/en/, '') : path);
  const trUrl = `${SITE_URL}${basePath}`;
  const enUrl = `${SITE_URL}${basePath === '/' ? '/en/' : `/en${basePath}`}`;
  let out = html;
  out = out.replace(/<html([^>]*)lang="[^"]*"/, `<html$1lang="${lang}"`);
  out = out.replace(/<title>[^<]*<\/title>/, `<title>${escHtml(title)}</title>`);
  out = replaceMetaContent(out, 'name', 'description', description);
  if (keywords) out = replaceMetaContent(out, 'name', 'keywords', keywords);
  out = out.replace(/<link rel="canonical"[^>]*>/, `<link rel="canonical" href="${canonicalUrl}" />`);
  out = out.replace(/\s*<link rel="alternate" hreflang="[^"]*" href="[^"]*"[^>]*>/g, '');
  out = out.replace('</head>', `<link rel="alternate" hreflang="tr" href="${trUrl}" />\n<link rel="alternate" hreflang="en-gb" href="${enUrl}" />\n<link rel="alternate" hreflang="x-default" href="${trUrl}" />\n</head>`);
  out = replaceMetaContent(out, 'property', 'og:type', ogType);
  out = replaceMetaContent(out, 'property', 'og:locale', locale);
  out = replaceMetaContent(out, 'property', 'og:locale:alternate', lang === 'en' ? 'tr_TR' : 'en_GB');
  out = replaceMetaContent(out, 'property', 'og:url', canonicalUrl);
  out = replaceMetaContent(out, 'property', 'og:title', title);
  out = replaceMetaContent(out, 'property', 'og:description', description);
  out = replaceMetaContent(out, 'property', 'og:image', DEFAULT_OG);
  out = replaceMetaContent(out, 'property', 'og:image:alt', title);
  out = replaceMetaContent(out, 'name', 'twitter:title', title);
  out = replaceMetaContent(out, 'name', 'twitter:description', description);
  out = replaceMetaContent(out, 'name', 'twitter:image', DEFAULT_OG);
  if (route.noindex) out = replaceMetaContent(out, 'name', 'robots', 'noindex, nofollow');
  return out;
}

function injectBlogContent(html, route, blogMap) {
  if (!route.blogSlug) return html;
  const post = blogMap[route.blogSlug];
  if (!post || !post.content) return html;
  const articleHtml = mdToHtml(post.content);
  const dateStr = post.date ? `<time datetime="${post.date}">${post.date}</time>` : '';
  const noscriptBlock = `<noscript id="ssr-blog-content">
<article style="font-family:system-ui,sans-serif;max-width:760px;margin:0 auto;padding:2rem 1.5rem;line-height:1.7;color:#1a1a1a;">
<h1 style="font-size:1.75rem;font-weight:700;margin-bottom:0.5rem;">${escHtml(post.title || route.title)}</h1>
${dateStr ? `<p style="color:#666;margin-bottom:2rem;">${dateStr}</p>` : ''}
${articleHtml}
</article>
</noscript>`;
  const withoutHome = html.replace(/\s*<noscript id="ssr-home-content">[\s\S]*?<\/noscript>/, '');
  return withoutHome.replace(/(<body[^>]*>)/, `$1\n${noscriptBlock}`);
}

function accountingStaticContent() {
  const data = JSON.parse(readFileSync(ACCOUNTING_CONTENT_FILE, 'utf-8'));
  return {
    heading: data.heading,
    answer: `${data.answer} ${data.fit}`,
    bullets: data.capabilities.map((item) => `${item.title}: ${item.body}`),
    sections: [
      { heading: 'Example workflow', items: data.workflow },
      { heading: 'Supported connections', items: data.integrations },
      { heading: 'Control and safeguards', items: data.safeguards },
    ],
    faqs: data.faqs,
    sources: data.sources,
    updated: data.updated,
  };
}

function injectStaticRouteContent(html, route) {
  const normalizedPath = (route.basePath || route.path.replace(/^\/en/, '')).replace(/\/$/, '') || '/';
  const content = normalizedPath === '/accounting-automation-uk'
    ? accountingStaticContent()
    : (route.lang === 'tr' ? STATIC_ROUTE_CONTENT[normalizedPath] : null);
  if (!content) return html;

  const bullets = (content.bullets || []).map((item) => `<li>${escHtml(item)}</li>`).join('');
  const sections = (content.sections || []).map((section) => (
    `<section><h2>${escHtml(section.heading)}</h2><ul>${section.items.map((item) => `<li>${escHtml(item)}</li>`).join('')}</ul></section>`
  )).join('');
  const faqs = (content.faqs || []).map((item) => (
    `<section><h3>${escHtml(item.question)}</h3><p>${escHtml(item.answer)}</p></section>`
  )).join('');
  const sources = (content.sources || []).map((source) => (
    `<li><a href="${escHtml(source.url)}">${escHtml(source.label)}</a></li>`
  )).join('');
  const sourceBlock = sources ? `<section><h2>Primary references</h2><ul>${sources}</ul></section>` : '';
  const tr = route.lang === 'tr';
  const updated = content.updated ? `<p>${tr ? `Son güncelleme ${escHtml(content.updated)} · Mustafa Gül, MGL Digital Media Ltd.` : `Reviewed ${escHtml(content.updated)} by Mustafa Gul, MGL Digital Media Ltd.`}</p>` : '';
  const faqBaslik = faqs ? `<h2>${tr ? 'Sık sorulan sorular' : 'Frequently asked questions'}</h2>` : '';
  const noscriptBlock = `<noscript id="ssr-route-content"><article style="font-family:system-ui,sans-serif;max-width:900px;margin:0 auto;padding:2rem 1.5rem;line-height:1.7;color:#1a1a1a"><h1>${escHtml(content.heading)}</h1><p>${escHtml(content.answer)}</p>${updated}<h2>${tr ? 'Neler yapılır' : 'Capabilities'}</h2><ul>${bullets}</ul>${sections}${faqBaslik}${faqs}${sourceBlock}<p>${tr ? 'Hizmet veren' : 'Provider'}: MGL Digital Media Ltd, UK Company No. 16007414. <a href="https://mgl-ai.com/">mgl-ai.com</a></p></article></noscript>`;

  let out = html.replace(/\s*<noscript id="ssr-home-content">[\s\S]*?<\/noscript>/, '');
  out = out.replace(/(<body[^>]*>)/, `$1\n${noscriptBlock}`);

  if (normalizedPath === '/accounting-automation-uk') {
    const data = JSON.parse(readFileSync(ACCOUNTING_CONTENT_FILE, 'utf-8'));
    const schema = {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'Service',
          name: 'AI automation for accounting and tax firms',
          description: data.answer,
          provider: { '@id': `${SITE_URL}/#organization` },
          areaServed: { '@type': 'Country', name: 'United Kingdom' },
          url: `${SITE_URL}${route.path}`,
        },
        {
          '@type': 'FAQPage',
          mainEntity: data.faqs.map((item) => ({
            '@type': 'Question',
            name: item.question,
            acceptedAnswer: { '@type': 'Answer', text: item.answer },
          })),
        },
      ],
    };
    out = out.replace('</head>', `<script type="application/ld+json">${JSON.stringify(schema)}</script>\n</head>`);
  }
  return out;
}

const indexPath = join(DIST, 'index.html');
if (!existsSync(indexPath)) { console.error('ERROR: dist/index.html not found.'); process.exit(1); }

const baseHtml = readFileSync(indexPath, 'utf-8');
const blogMap = loadBlogContent();
console.log(`\nPrerender starting - ${ROUTES.length} routes | Blog posts: ${Object.keys(blogMap).length}\n`);

let ok = 0, fail = 0;
for (const route of ROUTES) {
  try {
    let injected = injectMeta(baseHtml, route);
    injected = injectBlogContent(injected, route, blogMap);
    injected = injectStaticRouteContent(injected, route);
    const routeDir = join(DIST, route.path);
    mkdirSync(routeDir, { recursive: true });
    writeFileSync(join(routeDir, 'index.html'), injected, 'utf-8');
    const hasBlog = route.blogSlug && injected.includes('ssr-blog-content');
    console.log(`  [OK] ${route.path}${hasBlog ? ' +blog-content' : ''}`);
    ok++;
  } catch (err) {
    console.error(`  [FAIL] ${route.path} - ${err.message}`);
    fail++;
  }
}

const sitemapEntries = [{ path: '/', basePath: '/', lang: 'tr' }, ...ROUTES.filter((route) => !route.noindex)];
const sitemapGroups = new Map();
for (const route of sitemapEntries) {
  const basePath = route.basePath || (route.lang === 'en' ? route.path.replace(/^\/en/, '') : route.path);
  const key = basePath === '/' ? '/' : `/${basePath.replace(/^\/+|\/+$/g, '')}/`;
  const group = sitemapGroups.get(key) || {};
  group[route.lang] = route.path;
  sitemapGroups.set(key, group);
}
const sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${[...sitemapGroups.entries()].flatMap(([basePath, langs]) => {
  const alternatives = [
    langs.tr ? `<xhtml:link rel="alternate" hreflang="tr" href="${SITE_URL}${langs.tr}" />` : '',
    langs.en ? `<xhtml:link rel="alternate" hreflang="en-gb" href="${SITE_URL}${langs.en}" />` : '',
    `<xhtml:link rel="alternate" hreflang="x-default" href="${SITE_URL}${langs.tr || langs.en}" />`,
  ].filter(Boolean).join('');
  return Object.values(langs).map((path) => `<url><loc>${SITE_URL}${path}</loc><lastmod>2026-09-03</lastmod><changefreq>${basePath === '/' ? 'weekly' : 'monthly'}</changefreq>${alternatives}</url>`);
}).join('\n')}
</urlset>\n`;
writeFileSync(join(DIST, 'sitemap.xml'), sitemapXml, 'utf-8');
console.log(`Sitemap: ${sitemapEntries.length} localized URLs`);
console.log(`\nDone: ${ok} OK, ${fail} FAIL\n`);
if (fail > 0) process.exit(1);
