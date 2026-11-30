// Sample data for Halden Outdoor (fictional). Replace with your reporting API.
// Every rate metric is derived from raw totals so filtered views stay consistent.

export type MetricKey = 'spend' | 'revenue' | 'roas' | 'cpa' | 'purchases' | 'ctr' | 'cpm';
export type Tone = 'worse' | 'better' | 'flat';
export type AnomalyKey = 'meta' | 'pmax' | 'tiktok';
export type ChannelGroup = 'Google Ads' | 'Meta' | 'TikTok' | 'Display';
export type ChannelFilter = 'All channels' | ChannelGroup;

export const CHANNEL_FILTERS: ChannelFilter[] = ['All channels', 'Google Ads', 'Meta', 'TikTok', 'Display'];

export interface Totals {
  spend: number;
  revenue: number;
  purchases: number;
  impressions: number;
  clicks: number;
}

export interface ChannelRow {
  id: string;
  name: string;
  group: ChannelGroup;
  current: Totals;
  prior: Totals;
  /** Alert this row's highlighted cells open. */
  anomaly?: AnomalyKey;
  /** Cells outside their expected range for this row. */
  flags: Partial<Record<MetricKey, Tone>>;
  /** Day index (0–13) in the current period when the change began. */
  changeDay?: number;
}

export interface MetricDef {
  key: MetricKey;
  label: string;
  /** null = neither direction is good or bad (spend). */
  higherIsBetter: boolean | null;
}

export const METRICS: MetricDef[] = [
  { key: 'spend', label: 'Spend', higherIsBetter: null },
  { key: 'revenue', label: 'Revenue', higherIsBetter: true },
  { key: 'roas', label: 'ROAS', higherIsBetter: true },
  { key: 'cpa', label: 'CPA', higherIsBetter: false },
  { key: 'purchases', label: 'Purchases', higherIsBetter: true },
  { key: 'ctr', label: 'CTR', higherIsBetter: true },
  { key: 'cpm', label: 'CPM', higherIsBetter: false },
];

export const PERIOD = {
  current: { start: new Date(2026, 10, 16), end: new Date(2026, 10, 29) },
  prior: { start: new Date(2026, 10, 2), end: new Date(2026, 10, 15) },
  label: 'Nov 16 – 29, 2026',
  priorLabel: 'Nov 2 – 15',
};

export const ROWS: ChannelRow[] = [
  {
    id: 'search', name: 'Google Search', group: 'Google Ads',
    current: { spend: 42180, revenue: 201600, purchases: 1485, impressions: 1980282, clicks: 120797 },
    prior: { spend: 39792, revenue: 186667, purchases: 1388, impressions: 1942969, clicks: 117355 },
    flags: { revenue: 'better', purchases: 'better' },
  },
  {
    id: 'pmax', name: 'Google PMax', group: 'Google Ads', anomaly: 'pmax', changeDay: 7,
    current: { spend: 31900, revenue: 96300, purchases: 666, impressions: 3255102, clicks: 46222 },
    prior: { spend: 31275, revenue: 145909, purchases: 1006, impressions: 3288644, clicks: 46238 },
    flags: { revenue: 'worse', roas: 'worse', cpa: 'worse', purchases: 'worse' },
  },
  {
    id: 'meta', name: 'Meta', group: 'Meta', anomaly: 'meta', changeDay: 4,
    current: { spend: 38400, revenue: 92200, purchases: 932, impressions: 2704225, clicks: 25420 },
    prior: { spend: 36923, revenue: 144063, purchases: 1180, impressions: 2911909, clicks: 39660 },
    flags: { revenue: 'worse', roas: 'worse', cpa: 'worse', purchases: 'worse', ctr: 'worse' },
  },
  {
    id: 'tiktok', name: 'TikTok', group: 'TikTok', anomaly: 'tiktok', changeDay: 5,
    current: { spend: 14600, revenue: 31400, purchases: 280, impressions: 1398467, clicks: 15383 },
    prior: { spend: 13393, revenue: 36512, purchases: 331, impressions: 1886479, clicks: 21166 },
    flags: { roas: 'worse', cpa: 'worse', purchases: 'worse', cpm: 'worse' },
  },
  {
    id: 'display', name: 'Display', group: 'Display',
    current: { spend: 9800, revenue: 13700, purchases: 144, impressions: 3161290, clicks: 5690 },
    prior: { spend: 9899, revenue: 13301, purchases: 143, impressions: 3225480, clicks: 5806 },
    flags: {},
  },
];

// ---------- metric math ----------

export function derive(t: Totals): Record<MetricKey, number> {
  return {
    spend: t.spend,
    revenue: t.revenue,
    roas: t.revenue / t.spend,
    cpa: t.spend / t.purchases,
    purchases: t.purchases,
    ctr: t.clicks / t.impressions,
    cpm: (t.spend / t.impressions) * 1000,
  };
}

export function sumTotals(list: Totals[]): Totals {
  return list.reduce(
    (a, t) => ({
      spend: a.spend + t.spend,
      revenue: a.revenue + t.revenue,
      purchases: a.purchases + t.purchases,
      impressions: a.impressions + t.impressions,
      clicks: a.clicks + t.clicks,
    }),
    { spend: 0, revenue: 0, purchases: 0, impressions: 0, clicks: 0 },
  );
}

export const relChange = (cur: number, prior: number) => cur / prior - 1;

/** Tone for an aggregate: outside ±threshold in the bad or good direction. */
export function toneFor(metric: MetricKey, change: number, threshold = 0.12): Tone {
  const def = METRICS.find((m) => m.key === metric)!;
  if (def.higherIsBetter === null || Math.abs(change) < threshold) return 'flat';
  const good = def.higherIsBetter ? change > 0 : change < 0;
  return good ? 'better' : 'worse';
}

export function fmt(metric: MetricKey, v: number): string {
  switch (metric) {
    case 'spend':
    case 'revenue':
      return '$' + (v / 1000).toFixed(1) + 'k';
    case 'roas':
      return v.toFixed(2);
    case 'cpa':
    case 'cpm':
      return '$' + v.toFixed(2);
    case 'purchases':
      return Math.round(v).toLocaleString('en-US');
    case 'ctr':
      return (v * 100).toFixed(2) + '%';
  }
}

export function fmtChange(c: number): string {
  const pct = Math.round(c * 100);
  if (pct === 0) return '0%';
  return (pct > 0 ? '+' : '−') + Math.abs(pct) + '%';
}

// ---------- daily series for the KPI sparklines ----------

const RAMP = [1, 1.03, 1.05, 1.04, 1.08, 1.1, 1.06, 1.1, 1.13, 1.17, 1.2, 1.3, 1.27, 1.26];

function rng(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const total = (a: number[]) => a.reduce((s, v) => s + v, 0);

/** Days before k run at the prior rate; days from k absorb the rest of the period total. */
function split(sum: number, basis: number[], priorRate: number, k: number): number[] {
  const before = total(basis.slice(0, k)) * priorRate;
  const afterBasis = total(basis.slice(k));
  const rate2 = afterBasis ? Math.max(0, sum - before) / afterBasis : 0;
  return basis.map((b, i) => b * (i < k ? priorRate : rate2));
}

function jitter(arr: number[], rand: () => number, amount: number): number[] {
  return arr.map((v) => v * (1 + (rand() - 0.5) * 2 * amount));
}

export function dailyTotals(row: ChannelRow): Totals[] {
  let seed = 0;
  for (const ch of row.id) seed = (seed * 31 + ch.charCodeAt(0)) | 0;
  const rand = rng(seed);
  const k = row.changeDay ?? 0;
  const { current: c, prior: p } = row;
  const spendRaw = jitter(RAMP, rand, 0.04);
  const spend = spendRaw.map((v) => (v * c.spend) / total(spendRaw));
  const impressions = jitter(split(c.impressions, spend, p.impressions / p.spend, k), rand, 0.03);
  const clicks = jitter(split(c.clicks, impressions, p.clicks / p.impressions, k), rand, 0.03);
  const purchases = jitter(split(c.purchases, spend, p.purchases / p.spend, k), rand, 0.05);
  const revenue = jitter(split(c.revenue, spend, p.revenue / p.spend, k), rand, 0.05);
  return spend.map((s, i) => ({ spend: s, revenue: revenue[i], purchases: purchases[i], impressions: impressions[i], clicks: clicks[i] }));
}

// ---------- alerts and their diagnoses ----------

export interface EvidenceMetric {
  label: string;
  from: string;
  to: string;
  change: string;
  tone: Tone;
}

export interface EvidenceTable {
  title: string;
  columns: string[];
  rows: { cells: string[]; worse: number[] }[];
}

export interface Driver {
  id: string;
  name: string;
  level: 'Campaign' | 'Ad set';
  share: number;
  signal: string;
  cause: string;
  confidence: 'High confidence' | 'Medium confidence';
  explain: string;
  metrics: EvidenceMetric[];
  note?: string;
  table?: EvidenceTable;
  ruledOut: { check: string; result: string }[];
  primaryAction: string;
  assignTo: string[];
}

export interface Anomaly {
  key: AnomalyKey;
  rowId: string;
  metric: 'roas' | 'cpa';
  channel: string;
  crumb: string;
  impact: string;
  summary: string;
  /** 28 days, Nov 2 – 29. */
  series: number[];
  band: [number, number];
  /** Index into series where the change began. */
  changeIndex: number;
  drivers: Driver[];
}

const m = (label: string, from: string, to: string, change: string, tone: Tone): EvidenceMetric => ({ label, from, to, change, tone });

export const ANOMALIES: Anomaly[] = [
  {
    key: 'meta', rowId: 'meta', metric: 'roas', channel: 'Meta', crumb: 'Meta',
    impact: 'About $57.6k revenue below expected',
    summary: 'Spend held steady (+4%) while revenue fell 36%. The drop started on Nov 20, and most of it comes from one prospecting ad set.',
    series: [3.8, 4.0, 3.9, 3.7, 3.9, 4.1, 3.8, 3.9, 4.0, 3.8, 3.9, 4.0, 3.9, 3.8, 3.8, 3.7, 3.6, 3.5, 2.7, 2.3, 2.0, 1.9, 1.8, 1.8, 1.7, 1.8, 1.7, 1.6],
    band: [3.5, 4.3], changeIndex: 18,
    drivers: [
      {
        id: 'm1', name: 'Prospecting – Broad 25–54', level: 'Ad set', share: 71, signal: 'CTR 1.62% → 0.71%',
        cause: 'Likely cause: creative fatigue', confidence: 'High confidence',
        explain: 'The same three ads have served this audience for five weeks. Frequency more than doubled and click-through fell by more than half, while conversion rate after the click held steady.',
        metrics: [m('Frequency', '2.3', '5.8', '+152%', 'worse'), m('Click-through rate', '1.62%', '0.71%', '−56%', 'worse'), m('CPM', '$13.10', '$14.40', '+10%, within range', 'flat'), m('Conversion rate after click', '3.4%', '3.3%', 'Steady', 'flat')],
        table: {
          title: 'Ads in this ad set',
          columns: ['Ad', 'Share of impressions', 'CTR, Nov 2 – 15', 'CTR, Nov 16 – 29'],
          rows: [
            { cells: ['Trail-ready UGC, 15s', '58%', '1.94%', '0.62%'], worse: [3] },
            { cells: ['Down jacket carousel', '27%', '1.41%', '0.78%'], worse: [3] },
            { cells: ['Gift guide static', '15%', '1.12%', '0.96%'], worse: [] },
          ],
        },
        ruledOut: [
          { check: 'Tracking', result: 'Meta purchases match Shopify orders within 3%' },
          { check: 'Budget', result: 'spend changed +4%, in line with plan' },
          { check: 'Landing page', result: 'conversion rate after the click is steady' },
        ],
        primaryAction: 'Open ad set in Meta Ads Manager', assignTo: ['Creative team', 'Media buyer'],
      },
      {
        id: 'm2', name: 'Retargeting – Site visitors 30d', level: 'Ad set', share: 18, signal: 'conversion rate 4.1% → 3.2%',
        cause: 'Likely cause: shrinking audience', confidence: 'Medium confidence',
        explain: 'Fewer new visitors are entering the retargeting pool because prospecting clicks fell. The audience is 31% smaller than two weeks ago, so the same budget reaches the same people more often.',
        metrics: [m('Audience size', '412k', '284k', '−31%', 'worse'), m('Conversion rate', '4.1%', '3.2%', '−22%', 'worse'), m('Frequency', '3.1', '3.6', '+16%, within range', 'flat')],
        ruledOut: [
          { check: 'Tracking', result: 'Meta purchases match Shopify orders within 3%' },
          { check: 'Creative', result: 'CTR steady at 1.9%' },
        ],
        primaryAction: 'Open ad set in Meta Ads Manager', assignTo: ['Media buyer', 'Creative team'],
      },
      {
        id: 'm3', name: 'Advantage+ Shopping – Core', level: 'Campaign', share: 11, signal: 'CPM $11.80 → $14.40',
        cause: 'Likely cause: auction pressure', confidence: 'Medium confidence',
        explain: 'Holiday competition raised the cost of reach. Click-through and conversion rate held steady, so results fell in line with the higher cost.',
        metrics: [m('CPM', '$11.80', '$14.40', '+22%', 'worse'), m('Click-through rate', '1.21%', '1.18%', 'Steady', 'flat'), m('Conversion rate', '3.0%', '2.9%', 'Steady', 'flat')],
        ruledOut: [
          { check: 'Creative fatigue', result: 'frequency 1.8, below the 3.0 alert level' },
          { check: 'Tracking', result: 'Meta purchases match Shopify orders within 3%' },
        ],
        primaryAction: 'Open campaign in Meta Ads Manager', assignTo: ['Media buyer'],
      },
    ],
  },
  {
    key: 'pmax', rowId: 'pmax', metric: 'cpa', channel: 'Performance Max', crumb: 'Google Ads',
    impact: 'Shopify orders are steady. Likely a tracking gap.',
    summary: 'Clicks and spend are steady, but reported purchases halved on Nov 23, the day site release 4.12 went live. Shopify recorded no matching drop in orders.',
    series: [30, 31, 32, 31, 30, 31, 32, 31, 30, 31, 32, 31, 31, 30, 31, 32, 31, 32, 31, 31, 32, 58, 63, 66, 65, 64, 66, 67],
    band: [28, 35], changeIndex: 21,
    drivers: [
      {
        id: 'p1', name: 'PMax – All products', level: 'Campaign', share: 82, signal: 'purchases −51%, clicks +6%',
        cause: 'Likely cause: conversion tracking gap', confidence: 'High confidence',
        explain: 'Since the Nov 23 site release, the Google Ads purchase tag fires on about half of completed checkouts. Clicks, spend and Shopify orders are steady, so the CPA rise is a measurement problem, not a performance one.',
        metrics: [m('Purchases reported by Google Ads', '52/day', '26/day', '−51%', 'worse'), m('Shopify orders from Google', '54/day', '53/day', 'Steady', 'flat'), m('Clicks', '3,940/day', '4,170/day', '+6%', 'flat'), m('Cost per click', '$0.62', '$0.64', '+3%, within range', 'flat')],
        note: 'Smart bidding is learning from the missing purchases and may lower bids. Fix the tag before changing budgets or targets.',
        table: {
          title: 'Purchases reported by Google Ads and recorded by Shopify',
          columns: ['Day', 'Google Ads', 'Shopify', 'Gap'],
          rows: [
            { cells: ['Nov 21', '53', '55', '−4%'], worse: [] },
            { cells: ['Nov 22', '51', '53', '−4%'], worse: [] },
            { cells: ['Nov 23, release 4.12', '31', '56', '−45%'], worse: [3] },
            { cells: ['Nov 24', '25', '54', '−54%'], worse: [3] },
            { cells: ['Nov 25', '26', '52', '−50%'], worse: [3] },
          ],
        },
        ruledOut: [
          { check: 'Auction', result: 'cost per click up 3%, within range' },
          { check: 'Creative', result: 'CTR steady at 1.4%' },
          { check: 'Budget', result: 'spend changed +2%' },
        ],
        primaryAction: 'Open tag diagnostics in Google Ads', assignTo: ['Web team', 'Media buyer'],
      },
      {
        id: 'p2', name: 'Search – Brand', level: 'Campaign', share: 12, signal: 'purchases −18%',
        cause: 'Likely cause: conversion tracking gap', confidence: 'Medium confidence',
        explain: 'The same tag gap, with a smaller effect. More brand searchers finish their purchase in the mobile app, which reports through a separate tag that still works.',
        metrics: [m('Purchases reported by Google Ads', '61/day', '50/day', '−18%', 'worse'), m('Shopify orders from Google', '62/day', '61/day', 'Steady', 'flat'), m('Click-through rate', '18.4%', '18.1%', 'Steady', 'flat')],
        ruledOut: [
          { check: 'Auction', result: 'cost per click steady' },
          { check: 'Budget', result: 'spend changed +1%' },
        ],
        primaryAction: 'Open campaign in Google Ads', assignTo: ['Web team'],
      },
      {
        id: 'p3', name: 'Search – Generic outerwear', level: 'Campaign', share: 6, signal: 'CPC $1.12 → $1.31',
        cause: 'Likely cause: auction pressure', confidence: 'Medium confidence',
        explain: 'More advertisers are bidding on generic outerwear terms this week. Your click-through rate held, so the CPA rise follows the higher cost per click.',
        metrics: [m('Cost per click', '$1.12', '$1.31', '+17%', 'worse'), m('Click-through rate', '5.2%', '5.1%', 'Steady', 'flat'), m('Impression share', '41%', '34%', '−7 pts', 'worse')],
        ruledOut: [
          { check: 'Tracking', result: 'reported purchases match Shopify on this campaign' },
          { check: 'Creative', result: 'CTR steady' },
        ],
        primaryAction: 'Open campaign in Google Ads', assignTo: ['Media buyer'],
      },
    ],
  },
  {
    key: 'tiktok', rowId: 'tiktok', metric: 'cpa', channel: 'TikTok', crumb: 'TikTok',
    impact: 'About $3.3k more paid for these 280 purchases',
    summary: 'The cost of reaching people rose 47% across every TikTok placement from Nov 21. Click-through and conversion rate held steady.',
    series: [40, 41, 39, 40, 42, 40, 41, 39, 40, 41, 40, 42, 41, 40, 41, 40, 42, 41, 41, 55, 57, 58, 59, 60, 58, 59, 57, 61],
    band: [37, 44], changeIndex: 19,
    drivers: [
      {
        id: 't1', name: 'Spark Ads – Gift guide', level: 'Campaign', share: 64, signal: 'CPM $7.10 → $10.44',
        cause: 'Likely cause: auction pressure', confidence: 'High confidence',
        explain: 'Holiday demand raised CPMs across every placement and audience at the same time, which points to the auction rather than your ads. Click-through and conversion rate are unchanged.',
        metrics: [m('CPM', '$7.10', '$10.44', '+47%', 'worse'), m('Click-through rate', '1.12%', '1.10%', 'Steady', 'flat'), m('Conversion rate', '2.5%', '2.4%', 'Steady', 'flat'), m('Frequency', '1.9', '2.0', 'Steady', 'flat')],
        table: {
          title: 'CPM by placement',
          columns: ['Placement', 'Nov 2 – 15', 'Nov 16 – 29', 'Change'],
          rows: [
            { cells: ['For You feed', '$7.30', '$10.70', '+47%'], worse: [3] },
            { cells: ['Search results', '$6.20', '$9.10', '+47%'], worse: [3] },
            { cells: ['Pangle', '$4.10', '$5.90', '+44%'], worse: [3] },
          ],
        },
        ruledOut: [
          { check: 'Creative fatigue', result: 'frequency 2.0 and CTR steady' },
          { check: 'Tracking', result: 'TikTok purchases match Shopify orders within 4%' },
        ],
        primaryAction: 'Open campaign in TikTok Ads Manager', assignTo: ['Media buyer'],
      },
      {
        id: 't2', name: 'Prospecting – Outdoor interests', level: 'Campaign', share: 36, signal: 'CPM $6.80 → $9.70',
        cause: 'Likely cause: auction pressure', confidence: 'Medium confidence',
        explain: 'The same holiday CPM rise as the gift guide campaign. This audience is smaller, so it felt slightly less of the increase.',
        metrics: [m('CPM', '$6.80', '$9.70', '+43%', 'worse'), m('Click-through rate', '0.98%', '0.97%', 'Steady', 'flat'), m('Conversion rate', '2.2%', '2.2%', 'Steady', 'flat')],
        ruledOut: [
          { check: 'Creative fatigue', result: 'frequency 1.7' },
          { check: 'Tracking', result: 'TikTok purchases match Shopify orders within 4%' },
        ],
        primaryAction: 'Open campaign in TikTok Ads Manager', assignTo: ['Media buyer'],
      },
    ],
  },
];

export const rowById = (id: string) => ROWS.find((r) => r.id === id)!;
export const anomalyByKey = (k: AnomalyKey) => ANOMALIES.find((a) => a.key === k)!;

/** Day index → Date for the 28-day diagnosis series (index 0 = Nov 2). */
export const seriesDate = (i: number) => new Date(2026, 10, 2 + i);
