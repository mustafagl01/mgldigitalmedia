import { useEffect, useState } from 'react';
import { REGIONAL_PRICING, type PricingRegionCode, type RegionalPricing } from '../../config/pricing';
import { useLocation } from '../../contexts/LocationContext';
import { formatPrice, ablativeTR } from '../../utils/formatPrice';
import { TAX_NOTE } from '../../content/fiyatSecici';

/* Fiyat seçicinin gösterim parçaları.
   Ziyaretçi yalnız kendi bölgesinin para birimini görür. Sahibinin "ikili" görünümü
   (?gorunum=ikili, cihazda hatırlanır; ?gorunum=normal kapatır) ikisini yan yana gösterir.
   Gizlilik değil kolaylık: iki fiyat listesi zaten sitenin kodunda herkese açık. */

const VIEW_KEY = 'mgl-fiyat-gorunum';

export const CUR_NAME: Record<PricingRegionCode, string> = { GB: '£', TR: 'TL' };

export function useOwnerView() {
  const [dual, setDual] = useState(false);
  useEffect(() => {
    const url = new URL(window.location.href);
    const param = url.searchParams.get('gorunum');
    try {
      if (param === 'ikili') window.localStorage.setItem(VIEW_KEY, 'ikili');
      if (param === 'normal') window.localStorage.removeItem(VIEW_KEY);
      setDual(param === 'ikili' || (param !== 'normal' && window.localStorage.getItem(VIEW_KEY) === 'ikili'));
    } catch {
      setDual(param === 'ikili');
    }
    // Adresten silinir: adres kopyalanıp gönderilirse karşı taraf bu görünümü almasın.
    if (param !== null) {
      url.searchParams.delete('gorunum');
      window.history.replaceState(window.history.state, '', url.pathname + url.search + url.hash);
    }
  }, []);

  const close = () => {
    try { window.localStorage.removeItem(VIEW_KEY); } catch { /* depolama kapalı olabilir */ }
    setDual(false);
  };
  return { dual, close };
}

export type Money = {
  /** Gösterilecek bölgeler: ziyaretçide tek, sahibinde iki. */
  regions: PricingRegionCode[];
  /** Ziyaretçinin bölgesi henüz belli değilken fiyat yazılmaz (yanlış para birimi görünmesin). */
  ready: boolean;
};

export function useMoney(dual: boolean): Money {
  const { region, isLoadingLocation } = useLocation();
  return dual ? { regions: ['GB', 'TR'], ready: true } : { regions: [region], ready: !isLoadingLocation };
}

/** Vergi cümlesi: bölge belli olunca, o bölgenin metni. */
export function taxNotes(money: Money, isEN: boolean): string[] {
  if (!money.ready) return [];
  return money.regions.map((r) => (money.regions.length > 1 ? `${CUR_NAME[r]}: ` : '') + TAX_NOTE[r][isEN ? 'en' : 'tr']);
}

type AmountProps = {
  money: Money;
  value: (pricing: RegionalPricing) => number;
  suffix?: string;
  from?: boolean;
  isEN: boolean;
  /** Kuruş altı birim fiyatlar için (formatUnitRate). */
  format?: (value: number, region: PricingRegionCode) => string;
};

export function formatAmount(value: number, region: PricingRegionCode, from: boolean, isEN: boolean): string {
  const sign = value < 0 ? '−' : '';
  const p = formatPrice(Math.abs(value), region);
  if (!from) return sign + p;
  return isEN ? `from ${sign}${p}` : `${sign}${p}${ablativeTR(value)}`;
}

/** Üstü çizili eski fiyat; ekran okuyucu için önünde açıklaması var. */
export function Was({ label, ...props }: AmountProps & { label: string }) {
  return (
    <s className="pick-was">
      <span className="pick-sr">{label}: </span>
      <Amount {...props} />
    </s>
  );
}

export function Amount({ money, value, suffix, from = false, isEN, format }: AmountProps) {
  if (!money.ready) return <span className="pick-amt" aria-busy="true">…</span>;
  return (
    <span className={`pick-amt ${money.regions.length > 1 ? 'is-dual' : ''}`}>
      {money.regions.map((r) => (
        <span key={r} data-cur={r}>
          {format ? format(value(REGIONAL_PRICING[r]), r) : formatAmount(value(REGIONAL_PRICING[r]), r, from, isEN)}
          {suffix && <small>{suffix}</small>}
        </span>
      ))}
    </span>
  );
}
