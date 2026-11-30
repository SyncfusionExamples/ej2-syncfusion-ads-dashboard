import { useMemo, useRef } from 'react';
import {
  GridComponent, ColumnsDirective, ColumnDirective, AggregatesDirective, AggregateDirective,
  AggregateColumnsDirective, AggregateColumnDirective, Inject, Sort, Freeze, Aggregate,
} from '@syncfusion/ej2-react-grids';
import { derive, fmt, fmtChange, relChange, sumTotals, toneFor, METRICS, type AnomalyKey, type ChannelRow, type MetricKey, type Tone } from '../data';

type GridRow = Record<MetricKey, number> & { id: string; name: string; row: ChannelRow };

interface Props {
  rows: ChannelRow[];
  totalLabel: string;
  onSelect: (k: AnomalyKey) => void;
}

const LABEL: Record<MetricKey, string> = Object.fromEntries(METRICS.map((m) => [m.key, m.label])) as Record<MetricKey, string>;
const toneClass = (t: Tone) => 't-' + t;

export function ChannelGrid({ rows, totalLabel, onSelect }: Props) {
  const data: GridRow[] = useMemo(
    () => rows.map((r) => ({ id: r.id, name: r.name, row: r, ...derive(r.current) })),
    [rows],
  );

  // Footer templates read the latest totals through a ref, so they stay correct after filtering.
  const totals = useRef({ cur: derive(sumTotals([])), prior: derive(sumTotals([])), label: '' });
  totals.current = {
    cur: derive(sumTotals(rows.map((r) => r.current))),
    prior: derive(sumTotals(rows.map((r) => r.prior))),
    label: totalLabel,
  };

  const templates = useMemo(() => {
    const cell = (metric: MetricKey) => (props: GridRow) => {
      const r = props.row;
      const cur = derive(r.current)[metric];
      const change = relChange(cur, derive(r.prior)[metric]);
      const tone = r.flags[metric] ?? 'flat';
      if (tone === 'worse' && r.anomaly) {
        const key = r.anomaly;
        return (
          <button
            type="button"
            className="cell-btn"
            onClick={() => onSelect(key)}
            aria-label={`${r.name} ${LABEL[metric]} ${fmt(metric, cur)}, ${fmtChange(change)}. Show diagnosis.`}
          >
            <span className="v">{fmt(metric, cur)}</span>
            <span className="d">{fmtChange(change)}</span>
          </button>
        );
      }
      return (
        <div className="cell">
          <span className="v">{fmt(metric, cur)}</span>
          <span className={'d ' + toneClass(tone)}>{fmtChange(change)}</span>
        </div>
      );
    };
    const footer = (metric: MetricKey) => () => {
      const { cur, prior } = totals.current;
      const change = relChange(cur[metric], prior[metric]);
      return (
        <div className="cell">
          <span className="v" style={{ fontWeight: 600 }}>{fmt(metric, cur[metric])}</span>
          <span className={'d ' + toneClass(toneFor(metric, change))}>{fmtChange(change)}</span>
        </div>
      );
    };
    const cells = Object.fromEntries(METRICS.map((m) => [m.key, cell(m.key)])) as Record<MetricKey, (p: GridRow) => React.JSX.Element>;
    const footers = Object.fromEntries(METRICS.map((m) => [m.key, footer(m.key)])) as Record<MetricKey, () => React.JSX.Element>;
    return { cells, footers, nameFooter: () => <span className="total-name">{totals.current.label}</span> };
  }, [onSelect]);

  return (
    <GridComponent
      cssClass="channel-grid"
      dataSource={data}
      allowSorting={true}
      allowSelection={false}
      gridLines="Horizontal"
      rowHeight={56}
      width="100%"
      enableHover={true}
    >
      <ColumnsDirective>
        <ColumnDirective field="name" headerText="Channel" width={160} freeze="Left" isPrimaryKey={true} />
        {METRICS.map((m) => (
          <ColumnDirective key={m.key} field={m.key} headerText={m.label} width={112} textAlign="Right" template={templates.cells[m.key]} />
        ))}
      </ColumnsDirective>
      <AggregatesDirective>
        <AggregateDirective>
          <AggregateColumnsDirective>
            <AggregateColumnDirective field="name" type="Custom" customAggregate={() => 0} footerTemplate={templates.nameFooter} />
            {METRICS.map((m) => (
              <AggregateColumnDirective key={m.key} field={m.key} type="Custom" customAggregate={() => 0} footerTemplate={templates.footers[m.key]} />
            ))}
          </AggregateColumnsDirective>
        </AggregateDirective>
      </AggregatesDirective>
      <Inject services={[Sort, Freeze, Aggregate]} />
    </GridComponent>
  );
}
