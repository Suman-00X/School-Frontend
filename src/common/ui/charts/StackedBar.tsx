import { Legend } from "./Legend";

/* Parts of a whole in one bar; the legend under it carries the counts */
export function StackedBar({
  segments,
  ariaLabel,
  legend = true
}: {
  segments: { key: string; label: string; value: number; color: string }[];
  ariaLabel: string;
  legend?: boolean;
}) {
  const total = segments.reduce((a, s) => a + s.value, 0);
  return (
    <div className="stack-sm">
      <div
        className="stacked-bar"
        role="img"
        aria-label={`${ariaLabel}: ${segments.map(s => `${s.label} ${s.value}`).join(", ")}`}
      >
        {total > 0 &&
          segments
            .filter(s => s.value > 0)
            .map(s => (
              <span
                key={s.key}
                className="stacked-bar-segment"
                style={{ width: `${(s.value / total) * 100}%`, background: s.color }}
                title={`${s.label}: ${s.value}`}
              />
            ))}
      </div>
      {legend && <Legend items={segments.map(s => ({ label: s.label, color: s.color, value: s.value }))} />}
    </div>
  );
}
