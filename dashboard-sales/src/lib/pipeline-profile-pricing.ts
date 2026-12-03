import type { PipelineProfileDeal } from './pipeline-profile';
import { median, priceNumber } from './price-conversion';

export const profileQuantityFields = {
  cantidad_de_tickets: 'Conversaciones base',
  cantidad_conv_addon_studio_agent: 'Conversaciones add-on Agent',
  cantidad_conv_addon_studio_flows: 'Conversaciones add-on Flows',
  cantidad_licencias_recurrentes: 'Licencias recurrentes',
  cantidad_licencias_spot: 'Licencias puntuales',
  cantidad_minutos_addon_llamada_ia: 'Minutos de llamada IA',
  cantidad_minutos_addon_llamada_humano: 'Minutos de llamada humana',
  cantidad_correos_addon_correos_masivos: 'Correos',
} as const;

type QuantityField = keyof typeof profileQuantityFields;
export const profileQuantityKeys = Object.keys(profileQuantityFields) as QuantityField[];
export type ProfilePricing = {
  currency: string | null;
  mrr: number | null;
  setup: number | null;
  quantities: Partial<Record<QuantityField, number>>;
};

export function readProfilePricing(properties: Record<string, string | null | undefined>): ProfilePricing {
  const currency = properties['deal_currency_code']?.trim().toUpperCase();
  const quantities: ProfilePricing['quantities'] = {};
  for (const field of profileQuantityKeys) {
    const value = priceNumber(properties[field]);
    if (value !== null) quantities[field] = value;
  }
  return {
    currency: currency && /^[A-Z]{3}$/.test(currency) ? currency : null,
    mrr: priceNumber(properties['hs_mrr']),
    setup: priceNumber(properties['otf']),
    quantities,
  };
}

const baseVolumeProducts = new Set([
  'Desk', 'Studio Agent', 'Studio Flows', 'Desk+Studio', 'Desk+Agent+Engage',
  'Desk+Studio+VoC', 'Desk+Agent+VoC+Engage', 'Studio Bot Flow', 'Desk+Flows+Engage',
  'Desk+Flows+VoC', 'Desk+Flows+VoC+Engage', 'Desk+Engage', 'Desk+Voc',
  'Desk+Voc+Engage', 'Desk+Cassper', 'Desk+Agent+Cassper', 'Agent+Cassper',
]);
const quantityProducts: Record<QuantityField, ReadonlySet<string>> = {
  cantidad_de_tickets: baseVolumeProducts,
  cantidad_conv_addon_studio_agent: new Set([
    'Studio Agent', 'Desk+Studio', 'Desk+Studio+VoC', 'Desk+Agent+Engage',
    'Desk+Agent+VoC+Engage', 'Desk+Agent+Cassper', 'Agent+Cassper',
  ]),
  cantidad_conv_addon_studio_flows: new Set([
    'Studio Flows', 'Studio Bot Flow', 'Desk+Flows+Engage', 'Desk+Flows+VoC', 'Desk+Flows+VoC+Engage',
  ]),
  cantidad_licencias_recurrentes: new Set(['Desk (Licencia adicional)']),
  cantidad_licencias_spot: new Set(['Desk (Licencia adicional)']),
  cantidad_minutos_addon_llamada_ia: new Set(['Llamada IA (Bolsa minutos)']),
  cantidad_minutos_addon_llamada_humano: new Set(['Llamada Humano (Bolsa minutos)']),
  cantidad_correos_addon_correos_masivos: new Set(['Correos masivos (bolsa mensajes)']),
};

/** Shared base volumes can describe one recorded package, or only the deal when packages overlap. */
export function profileProductQuantities(product: string, deals: PipelineProfileDeal[]) {
  return profileQuantityKeys.filter(field => quantityProducts[field].has(product)).flatMap(field => {
    const values = deals.flatMap(deal => {
      const eligible = deal.products.filter(item => quantityProducts[field].has(item.key));
      if (eligible.length !== 1 || eligible[0]?.key !== product) return [];
      const value = deal.pricing.quantities[field];
      return value === undefined ? [] : [value];
    });
    const typical = median(values);
    return typical === null ? [] : [{ field, typical, known: values.length }];
  });
}

export function profileMoneyStats(deals: PipelineProfileDeal[], metric: 'mrr' | 'setup' = 'mrr') {
  const byCurrency = new Map<string, number[]>();
  for (const { pricing } of deals) {
    const { currency } = pricing;
    const amount = pricing[metric];
    if (!currency || amount === null) continue;
    const bucket = byCurrency.get(currency) ?? [];
    bucket.push(amount);
    byCurrency.set(currency, bucket);
  }
  return [...byCurrency].sort(([a], [b]) => a.localeCompare(b)).map(([currency, values]) => ({
    currency, known: values.length,
    total: values.reduce((sum, value) => sum + value, 0),
    typical: median(values)!,
  }));
}

export type MrrCluster = {
  key: string;
  currency?: string;
  min?: number;
  max?: number;
  kind: 'zero' | 'range' | 'unknown' | 'no-currency';
  deals: PipelineProfileDeal[];
};

/** Stable within the entire pre-filtered cohort, with no cross-currency comparisons. */
export function profileMrrClusters(deals: PipelineProfileDeal[], reference = deals): MrrCluster[] {
  const missing: MrrCluster[] = [
    { key: 'unknown', kind: 'unknown', deals: deals.filter(deal => deal.pricing.mrr === null) },
    { key: 'no-currency', kind: 'no-currency', deals: deals.filter(deal => deal.pricing.mrr !== null && !deal.pricing.currency) },
  ];
  const groups = profileMoneyStats(deals).flatMap(({ currency }) => {
    const rows = deals.filter(deal => deal.pricing.currency === currency && deal.pricing.mrr !== null);
    const positives = rows.filter(deal => deal.pricing.mrr! > 0);
    const referenceValues = reference.filter(deal => deal.pricing.currency === currency && (deal.pricing.mrr ?? 0) > 0);
    const typical = median(referenceValues.map(deal => deal.pricing.mrr!)) ?? median(positives.map(deal => deal.pricing.mrr!)) ?? 1;
    const unit = 10 ** Math.floor(Math.log10(typical));
    const cuts = currency === 'USD' ? [250, 500, 1000, 2000, 5000] : [unit, 2 * unit, 5 * unit, 10 * unit];
    const zero: MrrCluster = { key: `${currency}:0`, currency, kind: 'zero', deals: rows.filter(deal => deal.pricing.mrr === 0) };
    const ranges: MrrCluster[] = [0, ...cuts].map((min, index) => {
      const max = cuts[index] ?? Infinity;
      return {
        key: `${currency}:${min}:${max}`, currency, kind: 'range', min, max,
        deals: positives.filter(deal => deal.pricing.mrr! >= min && deal.pricing.mrr! < max),
      };
    });
    return [zero, ...ranges];
  });
  return [...groups, ...missing].filter(cluster => cluster.deals.length > 0);
}
