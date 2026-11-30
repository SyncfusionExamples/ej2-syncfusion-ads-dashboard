# Ads performance dashboard (Syncfusion EJ2 for React)

A paid-media dashboard for marketing managers and paid media teams. It is built so that a drop in ROAS or a spike in CPA can be traced to its root cause in two clicks or fewer:

1. **Click 1.** Pick an alert in "Needs attention", or any shaded cell in the channel table. The diagnosis opens with the top driver's evidence already showing.
2. **Click 2 (optional).** Pick another driver to see its evidence instead.

Color is used only for change: orange is worse than expected, blue is better, and everything else is navy ink.

## Run it

```sh
npm install
cp .env.example .env   # add your Syncfusion license key
npm run dev
```

| Script | What it does |
| --- | --- |
| `npm run dev` | Starts the Vite dev server |
| `npm run build` | Runs the type check, then a production build into `dist/` |
| `npm run build:single` | Builds one self-contained HTML file into `dist-single/` (for sharing a preview) |
| `npm run typecheck` | Runs the type check only |

Requires Node 20 or later. All versions in `package.json` are pinned exactly to Syncfusion 35.1, React 19.3 and Vite 8.3.

## License key

Syncfusion components are commercial. Without a key, a trial banner appears at the top of the page. Put your key in `.env`:

```
VITE_SYNCFUSION_LICENSE=your-key
```

Keys come from your Syncfusion account (paid, trial or community license). The key must match the installed major version (35).

## Telemetry

Syncfusion 35 includes usage telemetry, which sends component names, framework and OS to Azure Application Insights. `src/main.tsx` turns it off with `Telemetry.disable()`. To allow it, set `VITE_SYNCFUSION_TELEMETRY=on`.

## Where each Syncfusion component is used

| Area | Components |
| --- | --- |
| Top bar | `AppBarComponent`, `DropDownButtonComponent` (account switcher), `ButtonComponent` (Export) |
| Filters | `DateRangePickerComponent` (with presets), `ChipListComponent` (channel filter, single select), `DropDownListComponent` (attribution window) |
| Alert cards and KPI strip | `SparklineComponent` (alert cards show the expected range with `rangeBandSettings`) |
| Channel table | `GridComponent` with `Sort`, `Freeze` (channel column pinned) and `Aggregate` (totals footer that recalculates when filtered) |
| Diagnosis | `BreadcrumbComponent`, `ChartComponent` (`LineSeries`, `DateTime`, `StripLine` for the expected range and change date, `Tooltip`, `Crosshair`, `Legend`), `ListViewComponent` (drivers), `GridComponent` (evidence table), `ButtonComponent`, `DropDownButtonComponent` (Assign to) |
| Feedback | `ToastComponent` |

Styling uses the Tailwind 3 theme (`@syncfusion/ej2-tailwind3-theme`). Only the stylesheets for the components above are imported. The theme's CSS variables are remapped to this design's tokens in `src/styles.css`.

## Project structure

```
src/
  main.tsx              license, telemetry, root render
  App.tsx               state: channel filter, selected alert, selected driver
  theme.tsx             light/dark palette and provider (toggles Syncfusion's e-dark-mode)
  data.ts               sample data, metric math, alert and diagnosis content
  styles.css            theme imports, token overrides, layout
  components/
    TopBar.tsx          AppBar
    FilterBar.tsx       DateRangePicker, ChipList, DropDownList
    AttentionFeed.tsx   alert cards
    KpiStrip.tsx        totals with daily sparklines
    Spark.tsx           Sparkline wrapper (see notes)
    ChannelGrid.tsx     channel table
    Diagnosis.tsx       chart, drivers, evidence, actions
```

## Connecting real data

All figures come from `src/data.ts`. Each channel row holds raw `spend`, `revenue`, `purchases`, `impressions` and `clicks` for the current and prior period. ROAS, CPA, CTR, CPM and every change percentage are derived from those, so totals stay correct under any filter. To go live, replace these:

- **`ROWS`**: raw totals from your reporting API or warehouse.
- **`flags`, `anomaly`, `changeDay` on each row**: the output of your anomaly detection (which cells are outside their expected range, and when the change began).
- **`ANOMALIES`**: alert content, daily series, expected band, and ranked drivers with their evidence.

The date range picker and attribution dropdown are wired as controls, but the sample data does not change with them.

## Light and dark

The page follows the operating system setting. It also follows `data-theme="light"` or `data-theme="dark"` on `<html>` if a host page sets it. `ThemeProvider` toggles Syncfusion's `e-dark-mode` class on `<body>`, and passes chart colors that match the CSS tokens.

## Notes on Syncfusion behavior found while building

- **Sparklines need unique ids.** Sparkline finds its SVG by element id. Instances without an `id` collide, so each new render erases the previous one and only the last sparkline on the page stays drawn. `Spark.tsx` assigns one with `useId()`.
- **Object props count as changes.** Syncfusion treats a new object (for example `padding={{...}}`) as a property change and redraws. `Spark.tsx` keeps every object prop module-level or memoized.
- **Grid `rowHeight` collapses multi-line cells.** Setting `rowHeight` makes the Grid apply `line-height: 0` to cells, including buttons inside them, which stacks two-line content on top of itself. `styles.css` resets it for the table's cells.
- **Grid templates and stale values.** The table's footer templates read totals through a ref, so they stay current after the channel filter changes.

## Hosting on Azure Linux App Service

The app is served from the base path `/ej2-syncfusion-ads-dashboard/`.

- `vite.config.ts` sets `base` so built assets load from that path.
- `server.js` serves `dist/` under the base path. It redirects `/ej2-syncfusion-ads-dashboard` to the path with a trailing slash. Unknown routes fall back to `index.html`. `/healthz` returns `ok`.
- Build with `npm run build`, then start with `npm start` (set this as the App Service startup command). The server reads the `PORT` setting that App Service provides.
- In the Google Load Balancer, route the path `/ej2-syncfusion-ads-dashboard/*` to the App Service backend without rewriting the path. Use `/healthz` for the health check.
