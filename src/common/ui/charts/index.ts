import "./charts.css";

/* Plain SVG/CSS charts, drawn with the design tokens so they read in day and night mode.
   - <ColumnChart>  columns over categories, one or more series side by side (months, classes)
   - <LineChart>    a line (with an optional area wash) over an ordered x axis (days)
   - <BarList>      horizontal bars with the value at the tip (sections, methods, subjects)
   - <StackedBar>   parts of a whole in one bar (delivery: sent, pending, failed)
   - <StatTile>     a KPI: label, value, hint, optional meter; same height loading or loaded
   - <Legend>       series keys; always shown for two or more series
   Series colours: seriesColor(0..3), in that order (never cycled). Pass a token for a status. */

export { seriesColor, formatCompact, type ChartSeries } from "./scales";
export { Legend } from "./Legend";
export { ColumnChart, type ColumnDatum } from "./ColumnChart";
export { LineChart, type LineDatum } from "./LineChart";
export { BarList, type BarListItem } from "./BarList";
export { StackedBar } from "./StackedBar";
export { StatTile, StatTiles, type StatTone } from "./StatTile";
