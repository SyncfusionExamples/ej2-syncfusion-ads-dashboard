import { memo, useId, useMemo } from 'react';
import { SparklineComponent } from '@syncfusion/ej2-react-charts';

// Two things keep sparklines from going blank:
// 1. Each needs a unique id. Sparkline finds its SVG by element id, so instances
//    without one collide and each new render removes the previous one's drawing.
// 2. Syncfusion treats a new object as a property change and redraws, so every
//    object prop here is module-level or memoized.
const PADDING = { left: 0, right: 0, top: 4, bottom: 4 };
const CONTAINER = { background: 'transparent', border: { width: 0 } };

interface Props {
  data: number[];
  color: string;
  width: string;
  height: string;
  lineWidth?: number;
  band?: [number, number];
  bandColor?: string;
  endMarker?: boolean;
}

export const Spark = memo(function Spark({ data, color, width, height, lineWidth = 1.5, band, bandColor, endMarker }: Props) {
  const id = 'spark-' + useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const points = useMemo(() => data.map((y, x) => ({ x, y })), [data]);
  const lo = band?.[0];
  const hi = band?.[1];
  const bands = useMemo(
    () => (lo !== undefined && hi !== undefined ? [{ startRange: lo, endRange: hi, color: bandColor, opacity: 1 }] : []),
    [lo, hi, bandColor],
  );
  const markers = useMemo(
    () => ({ visible: endMarker ? (['End'] as ('End')[]) : [], size: 4, fill: color, border: { width: 0 } }),
    [endMarker, color],
  );

  return (
    <SparklineComponent
      id={id}
      width={width}
      height={height}
      type="Line"
      valueType="Numeric"
      dataSource={points}
      xName="x"
      yName="y"
      lineWidth={lineWidth}
      fill={color}
      padding={PADDING}
      containerArea={CONTAINER}
      rangeBandSettings={bands}
      markerSettings={markers}
    />
  );
});
