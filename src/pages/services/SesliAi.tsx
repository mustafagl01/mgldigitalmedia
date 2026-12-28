import React from 'react';
import { Seo, serviceSchema, faqSchema, breadcrumbSchema } from '../../components/seo/Seo';
import { useLanguage } from '../../contexts/LanguageContext';
import { REGIONAL_PRICING } from '../../config/pricing';
import { formatPrice } from '../../utils/formatPrice';

const CALENDAR_URL = 'https://calendar.app.google/FZnTjsWGfCy33WF36';
const TR = REGIONAL_PRICING.TR;
const GB = REGIONAL_PRICING.GB;
const PACKS_TR = TR.creditPacks.filter((x) => x.product === 'voice');
const PACKS_GB = GB.creditPacks.filter((x) => x.product === 'voice');
const LIST_TR = PACKS_TR.map((x) => `${x.units.toLocaleString('tr-TR')} dakika ${formatPrice(x.price, 'TR')}`).join(', ');
const LIST_GB = PACKS_GB.map((x) => `${x.units.toLocaleString('en-GB')} minutes ${formatPrice(x.price, 'GB')}`).join(', ');

const FAQS_TR = [
  { question: 'Sesli AI Türkçe konuşabiliyor mu?', answer: 'Evet. Retell AI, Türkçe konuşma tanıma (ASR) ve ElevenLabs ses sentezi (TTS) ile doğal Türkçe konuşma sağlar.' },
  { question: 'Yanıt süresi ne kadar?', answer: 'İyi yapılandırılmış Retell AI kurulumunda ilk yanıt 0.8-1.5 saniye. Bir insan operatörün "Merhaba" demesinden daha hızlı.' },
  { question: 'Asistan randevu alabiliyor mu?', answer: 'Evet. n8n entegrasyonu ile Google Calendar, Calendly veya özel takvim sistemlerine gerçek zamanlı bağlanır; müşteri uygun saati söyleyince anında randevu oluşturur.' },
  { question: 'Çalışma saatleri dışındaki aramaları karşılayabilir mi?', answer: 'Evet. Mesai dışı aramalar AI asistan tarafından karşılanır, randevu alınır veya ertesi gün için kayıt tutulur.' },
  { question: 'Müşteriler robotla konuştuğunu anlıyor mu?', answer: 'ElevenLabs sesiyle oldukça doğal konuşma üretilir. Yasal ve etik açıdan aramanın başında "AI asistanla konuşuyorsunuz" bilgisi verilmesini öneriyoruz.' },
  { question: 'Mevcut telefon numaram korunur mu?', answer: 'Evet. Mevcut +90 numaranıza yönlendirme yapılır; müşteriler aynı numarayı aramaya devam eder.' },
  { question: 'Ücretlendirme nasıl?', answer: `Kurulum ${formatPrice(TR.packages.voice.setupFee, 'TR')}, bir kez ödenir. Sipariş yazıcısı isterseniz ${formatPrice(TR.thermalPrinterPrice, 'TR')}. Dakikalar aylık paketle alınır: ayda ${LIST_TR}. Paket her ay banka havalesiyle yenilenir, otomatik çekim yapılmaz; sonraki ay başlamadan iptal edebilirsiniz. Kullanılmayan dakikalar sonraki aya devretmez. Ses, telefon ve AI model/API maliyeti dakika fiyatına dahildir.` },
];

const FAQS_EN = [
  { question: 'Does the voice AI support Turkish?', answer: 'Yes. Retell AI with ElevenLabs voice synthesis delivers natural Turkish speech recognition and synthesis.' },
  { question: 'What is the response latency?', answer: 'A well-configured Retell AI setup responds in 0.8-1.5 seconds — faster than a human picking up and saying "Hello".' },
  { question: 'Can it book appointments?', answer: 'Yes. Via n8n integration it connects to Google Calendar, Calendly or custom booking systems in real-time; bookings are created instantly when the caller provides their preferred slot.' },
  { question: 'Can it handle after-hours calls?', answer: 'Yes. After-hours calls are handled by the AI agent — appointments booked, information given, or messages logged for follow-up.' },
  { question: 'Will callers know they\'re talking to AI?', answer: 'ElevenLabs produces very natural speech. We recommend (and configure) the agent to identify itself as AI at the start of the call — both ethically and legally.' },
  { question: 'Can I keep my existing phone number?', answer: 'Yes. Call forwarding is set up from your existing number, so customers keep calling the same number they know.' },
  { question: 'How is it priced?', answer: `Setup is ${formatPrice(GB.packages.voice.setupFee, 'GB')}, paid once. An order printer is ${formatPrice(GB.thermalPrinterPrice, 'GB')} if you want one. Minutes come in monthly packs: ${LIST_GB}, each per month. You renew by bank transfer, nothing is taken automatically, and you can cancel before the next month starts. Unused minutes do not carry over. Voice, telephony and AI model/API usage are included in the minutes.` },
];

const PROCESS_TR = [
  { step: 1, title: 'Senaryo Tasarımı', desc: 'Aramanızın akışı, asistanın kişiliği, yapabileceği eylemler ve fallback mantığı belirlenir.' },
  { step: 2, title: 'Retell AI Kurulumu', desc: 'Agent oluşturulur, ses seçilir, Türkçe konfigürasyon yapılır, telefon numarası bağlanır.' },
  { step: 3, title: 'Araç Entegrasyonu', desc: 'n8n üzerinde takvim, CRM ve bilgi tabanı araçları bağlanır; gerçek zamanlı veri erişimi sağlanır.' },
  { step: 4, title: 'Test & Kalibrasyon', desc: 'Farklı aksan ve senaryolarla kapsamlı test, yanıt kalitesi kalibrasyonu, canlıya alma.' },
];

const PROCESS_EN = [
  { step: 1, title: 'Scenario Design', desc: 'Call flow, agent persona, available actions and fallback logic are defined.' },
  { step: 2, title: 'Retell AI Setup', desc: 'Agent created, voice selected, language configured, phone number connected.' },
  { step: 3, title: 'Tool Integration', desc: 'Calendar, CRM and knowledge base tools connected via n8n for real-time data access.' },
  { step: 4, title: 'Test & Go Live', desc: 'Comprehensive testing with different accents and scenarios, response quality calibration, launch.' },
];

export default function SesliAi() {
  const { language } = useLanguage();
  const isEN = language === 'en';

  const faqs = isEN ? FAQS_EN : FAQS_TR;
  const process = isEN ? PROCESS_EN : PROCESS_TR;

  const breadcrumb = breadcrumbSchema([
    { name: isEN ? 'Home' : 'Ana Sayfa', path: '/' },
    { name: isEN ? 'Voice AI' : 'Sesli AI', path: '/sesli-ai' },
  ]);

  const svc = serviceSchema({
    name: isEN ? 'Voice AI Phone Agent' : 'Sesli AI Telefon Asistanı',
    description: isEN
      ? 'AI voice agent powered by Retell AI and ElevenLabs. Handles inbound calls 24/7, books appointments, answers FAQs in Turkish and English.'
      : 'Retell AI ve ElevenLabs ile çalışan sesli AI asistan. Gelen aramaları 7/24 karşılar, randevu alır, Türkçe ve İngilizce SSS yanıtlar.',
    path: '/sesli-ai',
    category: 'AI Voice Agent',
    offers: [
      { name: 'Sesli AI Kurulumu', price: TR.packages.voice.setupFee, priceCurrency: 'TRY' },
      { name: 'Voice AI Setup', price: GB.packages.voice.setupFee, priceCurrency: 'GBP' },
      ...PACKS_TR.map((x) => ({ name: `Sesli AI, aylık ${x.units} dakika`, price: x.price, priceCurrency: 'TRY' })),
      ...PACKS_GB.map((x) => ({ name: `Voice AI, ${x.units} minutes per month`, price: x.price, priceCurrency: 'GBP' })),
    ],
  });

  return (
    <>
      <Seo
        title={
          isEN
            ? 'Voice AI Phone Agent for UK & Turkish Businesses · MGL'
            : 'Sesli AI Telefon Asistanı — 7/24 Otomatik Çağrı Merkezi · MGL'
        }
        description={
          isEN
            ? `Managed voice assistant powered by Retell AI. ${formatPrice(GB.packages.voice.setupFee, 'GB')} one-off setup, monthly minute packs from ${formatPrice(PACKS_GB[0].price, 'GB')} a month.`
            : `Retell AI destekli yönetilen sesli asistan. Tek seferlik kurulum ${formatPrice(TR.packages.voice.setupFee, 'TR')}, aylık dakika paketleri ${formatPrice(PACKS_TR[0].price, 'TR')} ile başlar.`
        }
        path="/sesli-ai"
        locale={isEN ? 'en_GB' : 'tr_TR'}
        keywords={
          isEN
            ? ['voice ai uk', 'ai phone agent', 'retell ai', 'voice receptionist', 'ai call handling']
            : ['sesli ai türkiye', 'ai telefon asistanı', 'retell ai türkçe', 'sesli asistan kurulumu', 'otomatik çağrı merkezi']
        }
        jsonLd={[svc, faqSchema(faqs), breadcrumb]}
      />

      {/* Hero */}
      <section style={{ background: 'var(--ink)', color: 'var(--paper)', padding: 'clamp(3rem,8vw,5rem) 1.5rem', textAlign: 'center' }}>
        <div style={{ maxWidth: 720, margin: '0 auto' }}>
          <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>📞</div>
          <h1 style={{ fontSize: 'clamp(1.8rem,5vw,3rem)', fontWeight: 800, lineHeight: 1.15, marginBottom: '1rem' }}>
            {isEN ? 'AI Voice Agent for Your Business' : 'İşletmeniz için Sesli AI Asistan'}
          </h1>
          <p style={{ fontSize: '1.1rem', opacity: 0.8, lineHeight: 1.65, marginBottom: '2rem', maxWidth: 560, margin: '0 auto 2rem' }}>
            {isEN
              ? 'Handle inbound calls around the clock. Answer common questions, capture requests and book available slots with a route to a person when needed.'
              : 'Gelen aramaları günün her saati karşılayın. Sık sorulan soruları yanıtlayın, talepleri kaydedin ve gerektiğinde bir kişiye aktarın.'}
          </p>
          <a
            href={CALENDAR_URL}
            target="_blank"
            rel="noopener noreferrer"
            style={{
              display: 'inline-block',
              padding: '0.85rem 2.25rem',
              background: 'var(--paper)',
              color: 'var(--ink)',
              borderRadius: 8,
              textDecoration: 'none',
              fontWeight: 700,
              fontSize: '1rem',
            }}
          >
            {isEN ? 'Book Free Demo Call' : 'Ücretsiz Demo Ara'}
          </a>
        </div>
      </section>

      {/* Stats */}
      <section style={{ display: 'flex', justifyContent: 'center', flexWrap: 'wrap', borderBottom: '1px solid var(--border)' }}>
        {[
          { v: isEN ? 'Low latency' : 'Düşük gecikme', l: isEN ? 'Configured and tested per project' : 'Projeye göre test edilir' },
          { v: '7/24', l: isEN ? 'Always on' : 'Kesintisiz' },
          { v: isEN ? 'TR + EN' : 'TR + EN', l: isEN ? 'Languages' : 'Diller' },
          { v: '3-7 ' + (isEN ? 'days' : 'gün'), l: isEN ? 'Deployment' : 'Kurulum' },
        ].map((s) => (
          <div key={s.v} style={{ padding: '1.5rem 2.5rem', textAlign: 'center', borderRight: '1px solid var(--border)' }}>
            <div style={{ fontSize: '1.8rem', fontWeight: 800, color: 'var(--ink)' }}>{s.v}</div>
            <div style={{ fontSize: '0.8rem', color: 'var(--muted)', marginTop: '0.25rem' }}>{s.l}</div>
          </div>
        ))}
      </section>

      <div style={{ maxWidth: 960, margin: '0 auto', padding: '0 1.5rem' }}>

        {/* Technology */}
        <section style={{ padding: '4rem 0 2rem' }}>
          <h2 style={{ fontSize: 'clamp(1.3rem,3vw,1.8rem)', fontWeight: 800, color: 'var(--ink)', marginBottom: '0.75rem' }}>
            {isEN ? 'Powered by Retell AI + ElevenLabs' : 'Retell AI + ElevenLabs altyapısı'}
          </h2>
          <p style={{ color: 'var(--muted)', lineHeight: 1.7, maxWidth: 680, marginBottom: '2rem' }}>
            {isEN
              ? 'Retell AI handles real-time speech recognition and conversation management. ElevenLabs provides the natural-sounding voice. n8n connects your calendar, CRM and knowledge base — so the agent can actually do things, not just talk.'
              : 'Retell AI gerçek zamanlı konuşma tanıma ve konuşma yönetimini üstlenir. ElevenLabs doğal ses sağlar. n8n ise takvim, CRM ve bilgi tabanını bağlar; asistan sadece konuşmaz, gerçek işlemler yapar.'}
          </p>
        </section>

        {/* Process */}
        <section style={{ padding: '2rem 0' }}>
          <h2 style={{ fontSize: 'clamp(1.3rem,3vw,1.8rem)', fontWeight: 800, color: 'var(--ink)', marginBottom: '2rem' }}>
            {isEN ? 'Deployment process' : 'Kurulum süreci'}
          </h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(200px,1fr))', gap: '1.25rem' }}>
            {process.map((s) => (
              <div key={s.step} style={{ padding: '1.5rem', background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 10 }}>
                <div style={{ width: 36, height: 36, borderRadius: '50%', background: 'var(--ink)', color: 'var(--paper)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: '0.9rem', marginBottom: '0.75rem' }}>
                  {s.step}
                </div>
                <h3 style={{ fontWeight: 700, color: 'var(--ink)', marginBottom: '0.4rem', fontSize: '1rem' }}>{s.title}</h3>
                <p style={{ color: 'var(--muted)', fontSize: '0.875rem', lineHeight: 1.6, margin: 0 }}>{s.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Comparison: AI vs Human */}
        <section style={{ padding: '2rem 0' }}>
          <h2 style={{ fontSize: 'clamp(1.3rem,3vw,1.8rem)', fontWeight: 800, color: 'var(--ink)', marginBottom: '1.5rem' }}>
            {isEN ? 'AI Agent vs Human Receptionist' : 'AI Asistan vs İnsan Resepsiyonist'}
          </h2>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.9rem' }}>
              <thead>
                <tr>
                  <th style={{ padding: '0.75rem 1rem', background: 'var(--surface)', border: '1px solid var(--border)', textAlign: 'left', color: 'var(--ink)' }}>
                    {isEN ? 'Feature' : 'Özellik'}
                  </th>
                  <th style={{ padding: '0.75rem 1rem', background: 'var(--surface)', border: '1px solid var(--border)', textAlign: 'left', color: 'var(--ink)' }}>
                    {isEN ? 'AI Voice Agent' : 'AI Sesli Asistan'}
                  </th>
                  <th style={{ padding: '0.75rem 1rem', background: 'var(--surface)', border: '1px solid var(--border)', textAlign: 'left', color: 'var(--ink)' }}>
                    {isEN ? 'Human Receptionist' : 'İnsan Resepsiyonist'}
                  </th>
                </tr>
              </thead>
              <tbody>
                {(isEN
                  ? [
                      ['Availability', '24/7/365', 'Working hours only'],
                      ['Response time', '< 1.5 seconds', 'Variable, after rings'],
                      ['Simultaneous calls', 'Scales with plan capacity', 'Usually 1 per person'],
                      ['Cost', `${formatPrice(GB.packages.voice.setupFee, 'GB')} once, then from ${formatPrice(PACKS_GB[0].price, 'GB')} a month`, '£1,500-2,500+ a month'],
                      ['Sick days / holidays', 'None', 'Yes'],
                      ['Consistency', 'Follows the approved call flow', 'Varies by person and workload'],
                    ]
                  : [
                      ['Müsaitlik', '7/24/365', 'Sadece mesai saatleri'],
                      ['Yanıt süresi', '< 1.5 saniye', 'Değişken, zil sonrası'],
                      ['Eş zamanlı arama', 'Paket kapasitesiyle ölçeklenir', 'Genellikle kişi başına 1'],
                      ['Maliyet', `${formatPrice(TR.packages.voice.setupFee, 'TR')} bir kez, sonra aylık ${formatPrice(PACKS_TR[0].price, 'TR')} ile başlar`, 'Ücret ve çalışma modeline göre değişir'],
                      ['Hastalık/izin', 'Yok', 'Var'],
                      ['Tutarlılık', 'Onaylı görüşme akışını izler', 'Kişiye ve yoğunluğa göre değişir'],
                    ]
                ).map(([feat, ai, human]) => (
                  <tr key={feat}>
                    <td style={{ padding: '0.6rem 1rem', border: '1px solid var(--border)', fontWeight: 600, color: 'var(--ink)' }}>{feat}</td>
                    <td style={{ padding: '0.6rem 1rem', border: '1px solid var(--border)', color: 'var(--body)' }}>✅ {ai}</td>
                    <td style={{ padding: '0.6rem 1rem', border: '1px solid var(--border)', color: 'var(--muted)' }}>{human}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* FAQ */}
        <section style={{ padding: '2rem 0' }}>
          <h2 style={{ fontSize: 'clamp(1.3rem,3vw,1.8rem)', fontWeight: 800, color: 'var(--ink)', marginBottom: '1.5rem' }}>
            {isEN ? 'Frequently asked questions' : 'Sıkça sorulan sorular'}
          </h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            {faqs.map((faq, i) => (
              <details key={i} style={{ border: '1px solid var(--border)', borderRadius: 8, padding: '0.875rem 1.25rem', background: 'var(--surface)' }}>
                <summary style={{ fontWeight: 600, cursor: 'pointer', color: 'var(--ink)', fontSize: '0.975rem' }}>{faq.question}</summary>
                <p style={{ marginTop: '0.75rem', color: 'var(--muted)', lineHeight: 1.65, fontSize: '0.9rem' }}>{faq.answer}</p>
              </details>
            ))}
          </div>
        </section>

        {/* CTA */}
        <section style={{ padding: '2rem 0 5rem', textAlign: 'center' }}>
          <div style={{ background: 'var(--ink)', color: 'var(--paper)', borderRadius: 16, padding: 'clamp(2rem,5vw,3.5rem) 2rem' }}>
            <h2 style={{ fontSize: 'clamp(1.3rem,3vw,2rem)', fontWeight: 800, marginBottom: '0.75rem' }}>
              {isEN ? 'Hear the AI agent for yourself' : 'AI asistanı kendiniz deneyin'}
            </h2>
            <p style={{ opacity: 0.8, marginBottom: '2rem', maxWidth: 480, margin: '0 auto 2rem', lineHeight: 1.65 }}>
              {isEN
                ? 'Book a free demo call. We\'ll show you exactly what your AI receptionist would sound and act like.'
                : 'Ücretsiz demo görüşmesi alın. AI resepsiyonistinizin nasıl konuşacağını ve davranacağını gösterelim.'}
            </p>
            <a href={CALENDAR_URL} target="_blank" rel="noopener noreferrer"
              style={{ display: 'inline-block', padding: '0.9rem 2.5rem', background: 'var(--paper)', color: 'var(--ink)', borderRadius: 8, textDecoration: 'none', fontWeight: 700, fontSize: '1rem' }}>
              {isEN ? 'Book Free Demo' : 'Ücretsiz Demo →'}
            </a>
          </div>
        </section>
      </div>
    </>
  );
}
