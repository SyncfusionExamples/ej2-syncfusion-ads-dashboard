import { Spark } from './Spark';
import { derive, fmt, fmtChange, relChange, rowById, type Anomaly, type AnomalyKey } from '../data';
import { useTheme } from '../theme';

interface Props {
  anomalies: Anomaly[];
  selected: AnomalyKey | null;
  onSelect: (k: AnomalyKey | null) => void;
  footnote: string;
}

const METRIC_LABEL = { roas: 'ROAS', cpa: 'CPA' } as const;

export function alertText(a: Anomaly) {
  const row = rowById(a.rowId);
  const cur = derive(row.current)[a.metric];
  const prior = derive(row.prior)[a.metric];
  const change = relChange(cur, prior);
  const dir = change > 0 ? 'up' : 'down';
  const startDay = 2 + a.changeIndex;
  return {
    headline: `${METRIC_LABEL[a.metric]} ${dir} ${fmtChange(Math.abs(change)).replace('+', '')}`,
    detail: `${fmt(a.metric, cur)}, from ${fmt(a.metric, prior)}. Started Nov ${startDay}.`,
    title: `${a.channel} ${METRIC_LABEL[a.metric]} ${change > 0 ? 'rose' : 'fell'} from ${fmt(a.metric, prior)} to ${fmt(a.metric, cur)}`,
    startDay,
  };
}

export function AttentionFeed({ anomalies, selected, onSelect, footnote }: Props) {
  const { c } = useTheme();
  return (
    <section className="feed" aria-labelledby="attn-h">
      <div className="section-head">
        <h2 id="attn-h">Needs attention</h2>
        <span className="label">Sorted by impact</span>
      </div>

      {anomalies.length === 0 && <p className="feed-empty">Nothing outside its expected range for this channel. Choose “All channels” to see every alert.</p>}

      {anomalies.map((a) => {
        const on = selected === a.key;
        const t = alertText(a);
        return (
          <button key={a.key} type="button" className="alert" aria-pressed={on} onClick={() => onSelect(on ? null : a.key)}>
            <span className="channel">{a.channel}</span>
            <span className="spark" aria-hidden="true">
              <Spark
                data={a.series}
                width="96px"
                height="52px"
                lineWidth={1.8}
                color={on ? c.selAccent : c.worse}
                band={a.band}
                bandColor={on ? c.selBand : c.band}
                endMarker={true}
              />
            </span>
            <span className="headline num">{t.headline}</span>
            <span className="detail">{t.detail}</span>
            <span className="impact">{a.impact}</span>
          </button>
        );
      })}

      <p className="feed-foot">{footnote}</p>
    </section>
  );
}
