import { useRef } from 'react';
import { DateRangePickerComponent } from '@syncfusion/ej2-react-calendars';
import { ChipListComponent, ChipsDirective, ChipDirective, type ClickEventArgs } from '@syncfusion/ej2-react-buttons';
import { DropDownListComponent } from '@syncfusion/ej2-react-dropdowns';
import { CHANNEL_FILTERS, PERIOD, type ChannelFilter } from '../data';

const ATTRIBUTION = ['7-day click, 1-day view', '7-day click', '1-day click', '28-day click'];

const today = new Date(2026, 10, 29);
const daysAgo = (n: number) => new Date(today.getFullYear(), today.getMonth(), today.getDate() - n);
const PRESETS = [
  { label: 'Last 7 days', start: daysAgo(6), end: today },
  { label: 'Last 14 days', start: daysAgo(13), end: today },
  { label: 'Last 30 days', start: daysAgo(29), end: today },
];

interface Props {
  channel: ChannelFilter;
  onChannel: (c: ChannelFilter) => void;
}

export function FilterBar({ channel, onChannel }: Props) {
  const chips = useRef<ChipListComponent>(null);

  const handleChip = (e: ClickEventArgs) => {
    const idx = e.index ?? 0;
    onChannel(CHANNEL_FILTERS[idx]);
    // Single selection: clicking the active chip shouldn't leave nothing selected.
    requestAnimationFrame(() => {
      if (chips.current && !chips.current.getSelectedChips()) chips.current.select(idx);
    });
  };

  return (
    <div className="filters page-pad" role="region" aria-label="Filters">
      <DateRangePickerComponent
        width="260px"
        format="MMM d, yyyy"
        startDate={PERIOD.current.start}
        endDate={PERIOD.current.end}
        presets={PRESETS}
        placeholder="Date range"
        allowEdit={false}
        showClearButton={false}
      />
      <span className="compare">compared with {PERIOD.priorLabel}</span>

      <ChipListComponent
        ref={chips}
        selection="Single"
        selectedChips={[CHANNEL_FILTERS.indexOf(channel)]}
        click={handleChip}
        aria-label="Channels"
      >
        <ChipsDirective>
          {CHANNEL_FILTERS.map((c) => (
            <ChipDirective key={c} text={c} />
          ))}
        </ChipsDirective>
      </ChipListComponent>

      <div className="field">
        <label htmlFor="attribution">Attribution</label>
        <DropDownListComponent id="attribution" dataSource={ATTRIBUTION} value={ATTRIBUTION[0]} width="220px" popupWidth="220px" />
      </div>
    </div>
  );
}
