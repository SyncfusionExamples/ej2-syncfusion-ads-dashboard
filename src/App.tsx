import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ToastComponent } from '@syncfusion/ej2-react-notifications';
import { ANOMALIES, ROWS, anomalyByKey, type AnomalyKey, type ChannelFilter } from './data';
import { TopBar } from './components/TopBar';
import { FilterBar } from './components/FilterBar';
import { AttentionFeed } from './components/AttentionFeed';
import { KpiStrip } from './components/KpiStrip';
import { ChannelGrid } from './components/ChannelGrid';
import { Diagnosis } from './components/Diagnosis';

interface Selection {
  anomaly: AnomalyKey | null;
  driver: string | null;
}

export default function App() {
  const [channel, setChannel] = useState<ChannelFilter>('All channels');
  const [sel, setSel] = useState<Selection>({ anomaly: null, driver: null });
  const toast = useRef<ToastComponent>(null);
  const pendingScroll = useRef(false);

  const rows = useMemo(() => (channel === 'All channels' ? ROWS : ROWS.filter((r) => r.group === channel)), [channel]);
  const visibleIds = useMemo(() => new Set(rows.map((r) => r.id)), [rows]);
  const anomalies = useMemo(() => ANOMALIES.filter((a) => visibleIds.has(a.rowId)), [visibleIds]);

  // Click 1: choose an alert (or a highlighted cell). The top driver opens with it.
  const selectAnomaly = useCallback((k: AnomalyKey | null) => {
    pendingScroll.current = k !== null;
    setSel({ anomaly: k, driver: null });
  }, []);
  // Click 2 (optional): choose another driver.
  const selectDriver = useCallback((id: string) => setSel((s) => (s.driver === id ? s : { ...s, driver: id })), []);
  const clear = useCallback(() => setSel({ anomaly: null, driver: null }), []);
  const notify = useCallback((content: string) => toast.current?.show({ content }), []);

  const changeChannel = (c: ChannelFilter) => {
    setChannel(c);
    if (sel.anomaly) {
      const row = anomalyByKey(sel.anomaly).rowId;
      const stillVisible = c === 'All channels' || ROWS.find((r) => r.id === row)?.group === c;
      if (!stillVisible) clear();
    }
  };

  // On a phone the diagnosis sits below the feed, so bring it into view after a tap.
  useEffect(() => {
    if (!pendingScroll.current) return;
    pendingScroll.current = false;
    const el = document.getElementById('ads-diagnosis');
    if (el && el.getBoundingClientRect().top > window.innerHeight * 0.6) {
      const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      el.scrollIntoView({ block: 'start', behavior: reduce ? 'auto' : 'smooth' });
    }
  }, [sel.anomaly]);

  const active = sel.anomaly ? anomalyByKey(sel.anomaly) : null;
  const scope = channel === 'All channels' ? 'All channels' : channel;
  const footnote =
    channel === 'All channels'
      ? 'Display is within its expected range. Google Search revenue is up 8%, above expected.'
      : `Showing ${channel} only.`;

  return (
    <>
      <TopBar alertCount={ANOMALIES.length} onExport={() => notify('Export started. You’ll get a CSV by email.')} />
      <FilterBar channel={channel} onChannel={changeChannel} />

      <div className="body page-pad">
        <AttentionFeed anomalies={anomalies} selected={sel.anomaly} onSelect={selectAnomaly} footnote={footnote} />

        <div className="main">
          <KpiStrip rows={rows} scope={scope} />

          <section className="panel" aria-label={active ? 'Diagnosis' : 'Channel performance'}>
            {active ? (
              <Diagnosis
                anomaly={active}
                driverId={sel.driver ?? active.drivers[0].id}
                onDriver={selectDriver}
                onClear={clear}
                notify={notify}
              />
            ) : (
              <>
                <div className="panel-head section-head">
                  <h2>Channels, last 14 days</h2>
                  <span className="label">Shaded cells are outside their expected range. Select one to see why.</span>
                </div>
                <ChannelGrid rows={rows} totalLabel={channel === 'All channels' ? 'All channels' : `${channel} total`} onSelect={selectAnomaly} />
              </>
            )}
          </section>
        </div>
      </div>

      <ToastComponent ref={toast} position={{ X: 'Right', Y: 'Bottom' }} timeOut={3500} showCloseButton={true} />
    </>
  );
}
