# Fiyat seçici tarayıcı denetimi.
# Kullanım: npx vite preview --port 4317  (ayrı pencerede), sonra
#           python tests/fiyat_denetim.py http://localhost:4317 <ekran-goruntusu-klasoru>
import json, re, sys, urllib.parse
from pathlib import Path
from playwright.sync_api import sync_playwright

BASE = sys.argv[1].rstrip('/')
OUT = Path(sys.argv[2]); OUT.mkdir(parents=True, exist_ok=True)
fails = []

def check(cond, label):
    if not cond:
        fails.append(label)

# Ziyaretçinin görmemesi gereken para birimi izleri
OTHER = {'TR': r'£|GBP', 'GB': r'₺|\bTRY\b|\bTL\b'}

MEASURE = """() => {
  const vw = document.documentElement.clientWidth;
  const res = { overflow: document.documentElement.scrollWidth - vw, outside: [], small: [], overlap: [] };
  const shown = (e) => { const r = e.getBoundingClientRect(); const s = getComputedStyle(e); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden'; };
  for (const e of document.querySelectorAll('.pick *, .cookie-consent *')) {
    if (!shown(e)) continue;
    const r = e.getBoundingClientRect();
    if (r.right > vw + 1 || r.left < -1) res.outside.push(e.className || e.tagName);
  }
  for (const e of document.querySelectorAll('.pick button, .pick a, .pick label, .cookie-consent button')) {
    if (!shown(e)) continue;
    const r = e.getBoundingClientRect();
    if (r.height < 43.5 || r.width < 43.5) res.small.push(`${e.className || e.tagName} ${Math.round(r.width)}x${Math.round(r.height)} ${e.textContent.slice(0,20)}`);
  }
  for (const box of document.querySelectorAll('.pick-item, .pick-combo, .pick-line, .pick-totals, .pick-basket__head, .pick-basket__actions, .pick-intro')) {
    const leaves = [...box.querySelectorAll('h1,h2,h3,p,button,a,legend,strong,b,dt,[data-cur],.pick-prices span:not(.pick-amt)')].filter(shown);
    for (let i = 0; i < leaves.length; i++) for (let j = i + 1; j < leaves.length; j++) {
      const A = leaves[i], B = leaves[j];
      if (A.contains(B) || B.contains(A)) continue;
      const a = A.getBoundingClientRect(), b = B.getBoundingClientRect();
      const x = Math.min(a.right, b.right) - Math.max(a.left, b.left), y = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
      if (x > 2 && y > 2) res.overlap.push(`${A.textContent.slice(0,25)} / ${B.textContent.slice(0,25)}`);
    }
  }
  return res;
}"""

def open_page(browser, country, width, path, height=None):
    ctx = browser.new_context(viewport={'width': width, 'height': height or (800 if width < 1000 else 900)},
                              has_touch=width < 1000, device_scale_factor=2 if width < 1000 else 1,
                              timezone_id='Europe/Istanbul' if country == 'TR' else 'Europe/London',
                              locale='tr-TR' if country == 'TR' else 'en-GB')
    ctx.route('**/api/location', lambda r: r.fulfill(status=200, content_type='application/json',
              headers={'access-control-allow-origin': '*'}, body=json.dumps({'country': country})))
    ctx.route(re.compile(r'googletagmanager|facebook|google-analytics'), lambda r: r.abort())
    page = ctx.new_page()
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.goto(BASE + path, wait_until='networkidle')
    page.wait_for_selector('.pick-item')
    page.wait_for_timeout(400)
    return ctx, page, errors

def measure(page, tag):
    m = page.evaluate(MEASURE)
    check(m['overflow'] <= 0, f"{tag}: yatay taşma {m['overflow']}px")
    for k in ('outside', 'small', 'overlap'):
        check(not m[k], f"{tag}: {k} {m[k][:4]}")

def bottom_clear(page, tag, width):
    """Sayfa sonunda çubuk hiçbir şeyi örtmüyor; çerez penceresi çubuğun üstünde."""
    page.evaluate("window.scrollTo({top: document.documentElement.scrollHeight, behavior: 'instant'})")
    page.wait_for_timeout(300)
    if width < 1000:
        r = page.evaluate("""() => {
          const bar = document.querySelector('.pick-basket').getBoundingClientRect();
          const footer = document.querySelector('footer').getBoundingClientRect();
          const c = document.querySelector('.cookie-consent');
          return { bar: bar.top, footer: footer.bottom, cookie: c ? c.getBoundingClientRect().bottom : null };
        }""")
        check(r['footer'] <= r['bar'] + 1, f"{tag}: çubuk sayfa sonunu örtüyor {r}")
        check(r['cookie'] is None or r['cookie'] <= r['bar'] + 1, f"{tag}: çubuk çerez penceresini örtüyor {r}")
        # Son kalem çubuğun ve çerez penceresinin üstüne kaydırılabiliyor
        gap = page.evaluate("""() => {
          const items = document.querySelectorAll('.pick-item'); const last = items[items.length - 1];
          const c = document.querySelector('.cookie-consent');
          const limit = (c || document.querySelector('.pick-basket')).getBoundingClientRect().top;
          window.scrollBy({top: last.getBoundingClientRect().bottom - limit + 8, behavior: 'instant'});
          return limit - last.getBoundingClientRect().bottom;
        }""")
        check(gap >= 0, f"{tag}: son kalem örtülü {gap}")
        # Sohbet düğmesi sepetin üstüne binmiyor
        hit = page.evaluate("""() => { const f = document.querySelector('button[data-over-dark]'); if (!f) return false;
          const a = f.getBoundingClientRect(), b = document.querySelector('.pick-basket').getBoundingClientRect(); return a.bottom > b.top + 1; }""")
        check(not hit, f"{tag}: sohbet düğmesi sepetin üstünde")
    else:
        # Geniş ekran: yan sütun kaydırınca görünür kalıyor, sohbet düğmesi üstüne binmiyor
        page.evaluate("window.scrollTo({top: 1800, behavior: 'instant'})")
        page.wait_for_timeout(400)
        r = page.evaluate("""() => { const b = document.querySelector('.pick-basket').getBoundingClientRect();
          const f = document.querySelector('button[data-over-dark]')?.getBoundingClientRect();
          return { top: b.top, fab: !!f && f.left < b.right && f.right > b.left && f.top < b.bottom && f.bottom > b.top }; }""")
        check(60 <= r['top'] <= 130, f"{tag}: yan sütun yapışmıyor {r}")
        check(not r['fab'], f"{tag}: sohbet düğmesi sütunun üstünde")
    page.evaluate("window.scrollTo({top: 0, behavior: 'instant'})")

def currency_clean(page, country, tag):
    text = page.evaluate("document.body.innerText")
    hrefs = page.evaluate("[...document.querySelectorAll('a[href*=\"wa.me\"]')].map(a => a.href)")
    blob = text + ' ' + ' '.join(urllib.parse.unquote(h) for h in hrefs)
    hit = re.search(OTHER[country], blob)
    check(not hit, f"{tag}: diğer para birimi görünüyor: {blob[max(0, hit.start()-40):hit.end()+20] if hit else ''}")

def tap(page, selector):
    # Alt çubuk ve çerez penceresi sabit; hedef önce üst başlığın hemen altına kaydırılır (ziyaretçi de öyle yapar).
    page.eval_on_selector(selector, "e => window.scrollBy({top: e.getBoundingClientRect().top - 140, behavior: 'instant'})")
    page.click(selector)

def fill(page):
    for item in ['whatsapp', 'instagram', 'telefon', 'reklamtalep', 'hatirlatma', 'yorum', 'bulma', 'mail', 'meta', 'google', 'entegre']:
        tap(page, f'[data-item="{item}"] .pick-add')
    for item in ['teklif', 'stok', 'baska']:
        tap(page, f'.pick-chip[data-item="{item}"]')
    tap(page, '[data-item="telefon"] label')

with sync_playwright() as p:
    browser = p.chromium.launch()
    for country in ('TR', 'GB'):
        for path in ('/fiyatlandirma/', '/en/fiyatlandirma/'):
            for width in (360, 390, 1280):
                tag = f"{country} {path} {width}"
                ctx, page, errors = open_page(browser, country, width, path)
                measure(page, tag + ' boş')
                bottom_clear(page, tag + ' boş+çerez', width)
                currency_clean(page, country, tag + ' boş')
                fill(page)
                measure(page, tag + ' dolu')
                bottom_clear(page, tag + ' dolu+çerez', width)
                currency_clean(page, country, tag + ' dolu')
                if width < 1000:
                    page.click('.pick-basket__toggle'); page.wait_for_timeout(300)
                    measure(page, tag + ' liste açık')
                    page.click('.pick-basket__toggle')
                page.click('.cookie-consent .btn-ghost'); page.wait_for_timeout(300)
                bottom_clear(page, tag + ' dolu', width)
                check(not errors, f"{tag}: JS hatası {errors[:2]}")
                ctx.close()

    # Paylaşılan adres para birimi taşımaz; fazladan parametre de zorlayamaz
    ctx, page, _ = open_page(browser, 'TR', 390, '/fiyatlandirma/?s=meta,google&p=gb&cur=GBP')
    check('₺10.999' in page.inner_text('.pick-totals'), 'paylaşılan adres: TL toplam yok')
    currency_clean(page, 'TR', 'paylaşılan adres')
    check('gorunum' not in page.url, 'adreste görünüm kaldı')
    ctx.close()

    # Pakete geçiş önerisi
    ctx, page, _ = open_page(browser, 'TR', 390, '/fiyatlandirma/?s=teklif,hatirlatma,reklamtalep,bulma,mail,whatsapp')
    page.click('.pick-basket__toggle')
    page.click('.pick-suggest button')
    check(page.locator('.pick-chip[data-item="teklif"]:disabled').count() == 1, 'öneri: pakete geçmedi')
    check('₺9.900' in page.inner_text('.pick-totals'), 'öneri: paket toplamı yanlış')
    ctx.close()

    # Paket kartı, paketle reklam fiyatı ve iki para biriminde öneri
    for country, width in [(c, w) for c in ('TR', 'GB') for w in (360, 390, 1280)]:
        tag = f"paket {country} {width}"
        ctx, page, errors = open_page(browser, country, width, '/fiyatlandirma/?s=paket,meta')
        card = page.inner_text('[data-item="paket"]')
        for part in (['₺10.629', '₺100.000', '₺9.900'] if country == 'TR' else ['£169.90', '£1,500', '£150']):
            check(part in card, f'{tag}: kartta {part} yok')
        check(re.search('Teklif hazırlama dahil|Quote preparation included', card), f'{tag}: "teklif hazırlama dahil" yok')
        check(not re.search('Kazanç|You save|77\\.997|£1,200', card), f'{tag}: kurulum kazancı iddiası var')
        total = '₺14.900' if country == 'TR' else '£225'
        check(total in page.inner_text('.pick-totals'), f'{tag}: meta toplamı yanlış')
        check(page.locator('[data-item="meta"] .pick-was').count() == 1, f'{tag}: üstü çizili fiyat yok')
        if width < 1000:
            page.click('.pick-basket__toggle'); page.wait_for_timeout(300)
        check(re.search('pakete özel|with the package', page.inner_text('.pick-lines'), re.I), f'{tag}: sepette Pakete özel yok')
        measure(page, tag + ' liste')
        if width < 1000:
            page.click('.pick-basket__toggle')
        tap(page, '[data-item="google"] .pick-add')
        check(('₺18.400' if country == 'TR' else '£265') in page.inner_text('.pick-totals'), f'{tag}: meta+google toplamı yanlış')
        measure(page, tag + ' meta+google')
        page.goto(BASE + '/fiyatlandirma/?s=teklif,hatirlatma,reklamtalep,bulma,mail,whatsapp', wait_until='networkidle')
        page.wait_for_selector('.pick-item')
        if width < 1000:
            page.click('.pick-basket__toggle'); page.wait_for_timeout(300)
        check(page.locator('.pick-suggest').count() == 1, f'{tag}: öneri yok')
        measure(page, tag + ' öneri')
        check(not errors, f"{tag}: JS hatası {errors[:2]}")
        ctx.close()

    # Sahibine özel görünüm
    for width in (360, 390, 1280):
        tag = f"sahip {width}"
        ctx, page, errors = open_page(browser, 'GB', width, '/fiyatlandirma/?gorunum=ikili')
        check(page.locator('.pick-owner').count() == 1, tag + ': etiket yok')
        check('gorunum' not in page.url, tag + ': adreste gorunum kaldı')
        check(page.locator('[data-item="meta"] [data-cur]').count() == 2, tag + ': iki fiyat yok')
        fill(page)
        measure(page, tag + ' dolu')
        if width < 1000:
            page.click('.pick-basket__toggle'); page.wait_for_timeout(300)
            measure(page, tag + ' liste açık')
        for total in ('monthly', 'setup', 'yearly'):
            check(page.locator(f'[data-total="{total}"] [data-cur]').count() == 2, f'{tag}: {total} iki toplam yok')
        link = lambda: urllib.parse.unquote(page.get_attribute('.pick-send', 'href'))
        check('447482670606' in link() and '₺' not in link(), tag + ': £ mesajı yanlış')
        page.click('.pick-wacur button:has-text("TL")')
        check('905318299701' in link() and '£' not in link() and '₺' in link(), tag + ': TL mesajı yanlış')
        measure(page, tag + ' TL mesaj')
        if width < 1000:
            page.click('.pick-basket__toggle')
        bottom_clear(page, tag, width)
        page.goto(BASE + '/fiyatlandirma/', wait_until='networkidle')
        check(page.locator('.pick-owner').count() == 1, tag + ': cihazda hatırlanmadı')
        page.click('.pick-owner button')
        check(page.locator('.pick-owner').count() == 0, tag + ': Kapat çalışmadı')
        page.reload(wait_until='networkidle')
        check(page.locator('.pick-owner').count() == 0, tag + ': kapatma hatırlanmadı')
        currency_clean(page, 'GB', tag + ' kapalı')
        page.goto(BASE + '/fiyatlandirma/?gorunum=ikili', wait_until='networkidle')
        page.goto(BASE + '/fiyatlandirma/?gorunum=normal', wait_until='networkidle')
        check(page.locator('.pick-owner').count() == 0, tag + ': ?gorunum=normal kapatmadı')
        check(not errors, f"{tag}: JS hatası {errors[:2]}")
        ctx.close()

    # Ekran görüntüleri: paket kartı ve paket + Meta sepeti
    for name, path in [('390-TL-paket', '/fiyatlandirma/?s=paket,meta'), ('390-sahip-paket', '/fiyatlandirma/?s=paket,meta&gorunum=ikili')]:
        ctx, page, _ = open_page(browser, 'TR', 390, path, 844)
        page.click('.cookie-consent .btn-ghost')
        page.wait_for_timeout(800)
        page.screenshot(path=str(OUT / f'{name}-ust.png'))
        page.evaluate("document.querySelector('[data-item=\"paket\"]').scrollIntoView({block: 'start', behavior: 'instant'})")
        page.evaluate("window.scrollBy({top: -80, behavior: 'instant'})")
        page.wait_for_timeout(400)
        page.screenshot(path=str(OUT / f'{name}-kart.png'))
        page.set_viewport_size({'width': 390, 'height': 1300})
        page.evaluate("document.querySelector('[data-item=\"paket\"]').scrollIntoView({block: 'start', behavior: 'instant'})")
        page.evaluate("window.scrollBy({top: -80, behavior: 'instant'})")
        page.wait_for_timeout(400)
        page.screenshot(path=str(OUT / f'{name}-kart-uzun.png'))
        page.set_viewport_size({'width': 390, 'height': 844})
        page.click('.pick-basket__toggle'); page.wait_for_timeout(300)
        page.screenshot(path=str(OUT / f'{name}-sepet.png'))
        ctx.close()

    # Bölüm görüntüleri (390 TL, uzun ekran) ve özel işli sepet
    ctx, page, errors = open_page(browser, 'TR', 390, '/fiyatlandirma/', 1500)
    page.click('.cookie-consent .btn-ghost')
    for name, group in [('1-sabit', 'asistan'), ('1-sabit-otomasyon', 'otomasyon'), ('2-paket', 'paket'), ('3-ozel', 'ozel')]:
        page.evaluate(f"document.querySelector('[data-group=\"{group}\"]').scrollIntoView({{block: 'start', behavior: 'instant'}})")
        page.evaluate("window.scrollBy({top: -80, behavior: 'instant'})")
        page.wait_for_timeout(500)
        page.screenshot(path=str(OUT / f'390-TL-{name}.png'))
    page.set_viewport_size({'width': 390, 'height': 844})
    for selector in ['[data-item="whatsapp"] .pick-add', '.pick-chip[data-item="stok"]']:
        tap(page, selector)
    page.click('.pick-basket__toggle'); page.wait_for_timeout(300)
    page.screenshot(path=str(OUT / '390-TL-sepet-ozel.png'))
    check('toplama dahil değil' in page.inner_text('.pick-totals'), 'özel iş: toplam notu yok')
    check('Stok azalınca' in urllib.parse.unquote(page.get_attribute('.pick-send', 'href')), 'özel iş: mesajda yok')
    check('s=whatsapp,stok' in urllib.parse.unquote(page.url), 'özel iş: paylaşım adresinde yok')
    ctx.close()

    # Ekran görüntüleri
    for name, country, width, path in [
        ('390-TL', 'TR', 390, '/fiyatlandirma/'), ('390-GBP', 'GB', 390, '/en/fiyatlandirma/'),
        ('1280', 'GB', 1280, '/fiyatlandirma/'), ('390-sahip', 'GB', 390, '/fiyatlandirma/?gorunum=ikili'),
    ]:
        ctx, page, _ = open_page(browser, country, width, path, 844 if width < 1000 else 900)
        page.click('.cookie-consent .btn-ghost')
        for item in ['whatsapp', 'meta', 'google', 'entegre']:
            tap(page, f'[data-item="{item}"] .pick-add')
        page.evaluate("window.scrollTo({top: 0, behavior: 'instant'})")
        page.wait_for_timeout(800)
        page.screenshot(path=str(OUT / f'{name}.png'))
        page.evaluate("document.querySelector('[data-item=\"meta\"]').scrollIntoView({block: 'start', behavior: 'instant'})")
        page.evaluate("window.scrollBy({top: -190, behavior: 'instant'})")
        page.wait_for_timeout(500)
        page.screenshot(path=str(OUT / f'{name}-orta.png'))
        if width < 1000:
            page.click('.pick-basket__toggle'); page.wait_for_timeout(300)
            page.screenshot(path=str(OUT / f'{name}-liste.png'))
        ctx.close()
    browser.close()

print(f'{len(fails)} sorun')
for f in fails[:60]:
    print('-', f)
sys.exit(1 if fails else 0)
