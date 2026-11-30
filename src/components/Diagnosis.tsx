import { useMemo, useRef } from 'react';
import { BreadcrumbComponent, BreadcrumbItemsDirective, BreadcrumbItemDirective, type BreadcrumbClickEventArgs } from '@syncfusion/ej2-react-navigations';
import {
  ChartComponent, SeriesCollectionDirective, SeriesDirective, Inject as ChartInject,
  LineSeries, DateTime, Tooltip, Crosshair, Legend, StripLine,
} from '@syncfusion/ej2-react-charts';
import { ListViewComponent, type SelectEventArgs } from '@syncfusion/ej2-react-lists';
import { GridComponent, ColumnsDirective, ColumnDirective, type QueryCellInfoEventArgs } from '@syncfusion/ej2-react-grids';
import { ButtonComponent } from '@syncfusion/ej2-react-buttons';
import { DropDownButtonComponent, type MenuEventArgs } from '@syncfusion/ej2-react-splitbuttons';
import { seriesDate, type Anomaly, type Driver } from '../data';
import { toneColor, useTheme } from '../theme';
import { alertText } from './AttentionFeed';

interface Props {
  anomaly: Anomaly;
  driverId: string;
  onDriver: (id: string) => void;
  onClear: () => void;
  notify: (message: string) => void;
}

const METRIC_LABEL = { roas: 'ROAS', cpa: 'CPA' } as const;

// Stable template: ListView re-renders items from it.
function driverTemplate(d: Driver) {
  return (
    <div className="driver">
      <span>
        <span className="name">{d.name}</span>
        <span className="meta">{d.level}, {d.signal}</span>
      </span>
      <span className="share">
        <span className="track" aria-hidden="true"><span className="fill" style={{ width: d.share + '%' }} /></span>
        <span className="pct num">{d.share}%</span>
      </span>
    </div>
  );
}

export function Diagnosis({ anomaly: a, driverId, onDriver, onClear, notify }: Props) {
  const { c, dark } = useTheme();
  const list = useRef<ListViewComponent>(null);
  const metric = METRIC_LABEL[a.metric];
  const text = alertText(a);
  const driver = a.drivers.find((d) => d.id === driverId) ?? a.drivers[0];

  const chart = useMemo(() => {
    const before = a.series.slice(0, a.changeIndex).map((y, i) => ({ x: seriesDate(i), y }));
    const after = a.series.slice(a.changeIndex - 1).map((y, j) => ({ x: seriesDate(a.changeIndex - 1 + j), y }));
    const halfDayBefore = (i: number) => new Date(2026, 10, 2 + i, -12);
    return { before, after, changeAt: halfDayBefore(a.changeIndex), splitAt: halfDayBefore(14) };
  }, [a]);

  const evidenceRows = useMemo(
    () => (driver.table?.rows ?? []).map((r, i) => ({ id: i, c0: r.cells[0], c1: r.cells[1], c2: r.cells[2], c3: r.cells[3], worse: r.worse })),
    [driver],
  );

  const onCrumb = (e: BreadcrumbClickEventArgs) => {
    if (e.item.text === 'All channels') {
      e.cancel = true;
      e.event?.preventDefault();
      onClear();
    }
  };

  const markWorse = (args: QueryCellInfoEventArgs) => {
    const row = args.data as { worse: number[] };
    const idx = Number((args.column?.field ?? 'c0').slice(1));
    if (row.worse.includes(idx)) args.cell?.classList.add('worse-cell');
  };

  return (
    <div className="diag" id="ads-diagnosis">
      <BreadcrumbComponent enableNavigation={true} overflowMode="Wrap" itemClick={onCrumb} aria-label="Breadcrumb">
        <BreadcrumbItemsDirective>
          <BreadcrumbItemDirective text="All channels" url="#overview" />
          <BreadcrumbItemDirective text={a.crumb} />
          <BreadcrumbItemDirective text={metric} />
          <BreadcrumbItemDirective text={driver.name} />
        </BreadcrumbItemsDirective>
      </BreadcrumbComponent>

      <div className="diag-head">
        <h2>{text.title}</h2>
        <p>{a.summary}</p>
      </div>

      <div className="trend">
        <ChartComponent
          key={a.key + (dark ? '-dark' : '-light')}
          id={'trend-' + a.key}
          height="270px"
          width="100%"
          theme={dark ? 'Tailwind3Dark' : 'Tailwind3'}
          background="transparent"
          description={`Daily ${a.channel} ${metric} from Nov 2 to 29. It stayed inside the expected range until Nov ${text.startDay}, then moved outside it.`}
          chartArea={{ border: { width: 0 } }}
          primaryXAxis={{
            valueType: 'DateTime',
            labelFormat: 'MMM d',
            intervalType: 'Days',
            interval: 7,
            edgeLabelPlacement: 'Shift',
            majorGridLines: { width: 0 },
            majorTickLines: { width: 0 },
            lineStyle: { color: c.rule },
            labelStyle: { color: c.muted, size: '11px' },
            stripLines: [
              { start: chart.splitAt, size: 1, sizeType: 'Pixel', color: c.rule, zIndex: 'Behind' },
              {
                start: chart.changeAt, size: 2, sizeType: 'Pixel', color: c.worse, dashArray: '4,3', zIndex: 'Over',
                text: `Change began Nov ${text.startDay}`, rotation: 0, horizontalAlignment: 'End', verticalAlignment: 'Start',
                textStyle: { color: c.worse, size: '12px', fontWeight: '650' },
              },
            ],
          }}
          primaryYAxis={{
            labelFormat: a.metric === 'roas' ? 'n1' : 'c0',
            rangePadding: 'Round',
            lineStyle: { width: 0 },
            majorTickLines: { width: 0 },
            majorGridLines: { color: c.gridLine },
            labelStyle: { color: c.muted, size: '11px' },
            stripLines: [
              {
                start: a.band[0], end: a.band[1], color: c.band, zIndex: 'Behind',
                text: 'Expected range', horizontalAlignment: 'Start', verticalAlignment: 'End',
                textStyle: { color: c.muted, size: '11px' },
              },
            ],
          }}
          tooltip={{ enable: true, shared: true, header: '${point.x}', format: '${series.name}: <b>${point.y}</b>' }}
          crosshair={{ enable: true, lineType: 'Vertical', line: { color: c.rule } }}
          legendSettings={{ visible: true, position: 'Top', alignment: 'Far', textStyle: { color: c.muted, size: '12px' } }}
        >
          <ChartInject services={[LineSeries, DateTime, Tooltip, Crosshair, Legend, StripLine]} />
          <SeriesCollectionDirective>
            <SeriesDirective dataSource={chart.before} xName="x" yName="y" type="Line" name="Before change" fill={c.ink} width={2} marker={{ visible: false }} />
            <SeriesDirective dataSource={chart.after} xName="x" yName="y" type="Line" name="After change" fill={c.worse} width={3} marker={{ visible: false }} />
          </SeriesCollectionDirective>
        </ChartComponent>
      </div>

      <section className="drivers" aria-labelledby="drv-h">
        <div className="section-head">
          <h3 id="drv-h">What drove the change</h3>
          <span className="label">Share of the {metric} change</span>
        </div>
        <ListViewComponent
          key={a.key}
          ref={list}
          cssClass="driver-list"
          dataSource={a.drivers as unknown as { [key: string]: object }[]}
          fields={{ id: 'id', text: 'name' }}
          template={driverTemplate}
          select={(e: SelectEventArgs) => onDriver((e.data as unknown as Driver).id)}
          actionComplete={() => list.current?.selectItem({ id: driverId } as never)}
        />
      </section>

      <section className="evidence" aria-labelledby="ev-h">
        <div>
          <div className="cause">
            <h3 id="ev-h">{driver.cause}</h3>
            <span className="conf">{driver.confidence}</span>
          </div>
          <p className="explain">{driver.explain}</p>
        </div>

        <div className="ev-metrics">
          {driver.metrics.map((m) => (
            <div className="ev-metric" key={m.label}>
              <span className="label">{m.label}</span>
              <span className="fromto num">{m.from} → {m.to}</span>
              <span className="chg" style={{ color: toneColor(c, m.tone) }}>{m.change}</span>
            </div>
          ))}
        </div>

        {driver.note && <p className="note">{driver.note}</p>}

        {driver.table && (
          <div>
            <h4 className="subhead">{driver.table.title}</h4>
            <GridComponent
              key={driver.id}
              cssClass="evidence-grid"
              dataSource={evidenceRows}
              gridLines="Horizontal"
              allowSelection={false}
              queryCellInfo={markWorse}
              width="100%"
            >
              <ColumnsDirective>
                {driver.table.columns.map((label, i) => (
                  <ColumnDirective key={label} field={'c' + i} headerText={label} textAlign={i ? 'Right' : 'Left'} minWidth={i ? 90 : 170} width={i ? 120 : 220} />
                ))}
              </ColumnsDirective>
            </GridComponent>
          </div>
        )}

        <div>
          <h4 className="subhead">Checked and ruled out</h4>
          <ul className="ruled">
            {driver.ruledOut.map((r) => (
              <li key={r.check}>
                <span className="e-icons e-circle-check" aria-hidden="true" />
                <span><b>{r.check}:</b> {r.result}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="actions">
          <ButtonComponent isPrimary={true} iconCss="e-icons e-open-link" iconPosition="Right" onClick={() => notify(`Opening ${driver.name}`)}>
            {driver.primaryAction}
          </ButtonComponent>
          <DropDownButtonComponent
            cssClass="e-outline"
            content="Assign to"
            items={driver.assignTo.map((t) => ({ text: t }))}
            select={(e: MenuEventArgs) => notify(`Assigned to ${e.item.text?.toLowerCase()}`)}
          />
          <ButtonComponent cssClass="e-flat" onClick={() => notify('Alert snoozed until Dec 7')}>
            Snooze for 7 days
          </ButtonComponent>
        </div>
      </section>
    </div>
  );
}
