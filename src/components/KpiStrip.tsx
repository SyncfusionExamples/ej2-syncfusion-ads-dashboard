import { useMemo } from 'react';
import { Spark } from './Spark';
import { dailyTotals, derive, fmt, fmtChange, relChange, sumTotals, toneFor, type ChannelRow, type MetricKey } from '../data';
import { toneColor, useTheme } from '../theme';

const KPIS: { key: MetricKey; label: string }[] = [
  { key: 'spend', label: 'Spend' },
  { key: 'revenue', label: 'Revenue' },
  { key: 'roas', label: 'ROAS' },
  { key: 'cpa', label: 'CPA' },
  { key: 'purchases', label: 'Purchases' },
  { key: 'ctr', label: 'CTR' },
];

export function KpiStrip({ rows, scope }: { rows: ChannelRow[]; scope: string }) {
  const { c } = useTheme();

  const data = useMemo(() => {
    const cur = derive(sumTotals(rows.map((r) => r.current)));
    const prior = derive(sumTotals(rows.map((r) => r.prior)));
    const perRow = rows.map(dailyTotals);
    const days = perRow[0].map((_, i) => derive(sumTotals(perRow.map((d) => d[i]))));
    return KPIS.map((k) => {
      const change = relChange(cur[k.key], prior[k.key]);
      return { ...k, value: fmt(k.key, cur[k.key]), change, tone: toneFor(k.key, change), series: days.map((d) => d[k.key]) };
    });
  }, [rows]);

  return (
    <section className="kpis" aria-label={`${scope} totals for Nov 16 – 29 compared with Nov 2 – 15`}>
      {data.map((k) => (
        <div className="kpi" key={k.key}>
          <span className="label">{k.label}</span>
          <div className="row">
            <span className="value">{k.value}</span>
            <span className="delta" style={{ color: toneColor(c, k.tone) }}>{fmtChange(k.change)}</span>
          </div>
          <div className="spark" aria-hidden="true">
            <Spark data={k.series} width="100%" height="26px" color={k.tone === 'worse' ? c.worse : c.ink} />
          </div>
        </div>
      ))}
    </section>
  );
}
