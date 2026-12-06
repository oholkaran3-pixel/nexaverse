interface SeriesPoint {
  label: string;
  primary: number;
  secondary?: number;
}

interface DualLineChartProps {
  title: string;
  subtitle: string;
  data: SeriesPoint[];
  primaryLabel: string;
  secondaryLabel?: string;
  primaryColor?: string;
  secondaryColor?: string;
  unit?: string;
}

export function DualLineChart({
  title,
  subtitle,
  data,
  primaryLabel,
  secondaryLabel,
  primaryColor = "#22d3ee",
  secondaryColor = "#a855f7",
  unit = "",
}: DualLineChartProps) {
  const width = 460;
  const height = 180;
  const padX = 36;
  const padY = 20;

  const allValues = data.flatMap((d) =>
    d.secondary !== undefined ? [d.primary, d.secondary] : [d.primary]
  );
  const maxVal = Math.max(1, ...allValues) * 1.12;
  const minVal = 0;

  const toX = (idx: number) =>
    padX + (idx / Math.max(1, data.length - 1)) * (width - padX * 2);
  const toY = (val: number) =>
    height - padY - ((val - minVal) / (maxVal - minVal)) * (height - padY * 2);

  const primaryPoints = data.map((d, i) => `${toX(i)},${toY(d.primary)}`).join(" ");
  const secondaryPoints =
    secondaryLabel && data.every((d) => d.secondary !== undefined)
      ? data.map((d, i) => `${toX(i)},${toY(d.secondary ?? 0)}`).join(" ")
      : null;

  return (
    <div className="chart-card">
      <div className="chart-header">
        <div>
          <h3>{title}</h3>
          <p>{subtitle}</p>
        </div>
        <div className="chart-legend">
          <span className="legend-item">
            <i style={{ background: primaryColor }} />
            {primaryLabel}
          </span>
          {secondaryLabel && (
            <span className="legend-item">
              <i style={{ background: secondaryColor }} />
              {secondaryLabel}
            </span>
          )}
        </div>
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="svg-chart"
        role="img"
        aria-label={`${title} chart`}
      >
        {[0.25, 0.5, 0.75, 1].map((ratio) => {
          const y = height - padY - ratio * (height - padY * 2);
          return (
            <line
              key={ratio}
              x1={padX}
              y1={y}
              x2={width - padX}
              y2={y}
              stroke="rgba(148, 163, 184, 0.14)"
              strokeDasharray="4 4"
            />
          );
        })}

        <polyline
          fill="none"
          stroke={primaryColor}
          strokeWidth="2.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          points={primaryPoints}
        />

        {secondaryPoints && (
          <polyline
            fill="none"
            stroke={secondaryColor}
            strokeWidth="2.5"
            strokeDasharray="6 4"
            strokeLinecap="round"
            strokeLinejoin="round"
            points={secondaryPoints}
          />
        )}

        {data.map((d, i) => (
          <g key={d.label}>
            <circle cx={toX(i)} cy={toY(d.primary)} r="4" fill={primaryColor}>
              <title>{`${d.label}: ${d.primary}${unit}`}</title>
            </circle>
            {d.secondary !== undefined && (
              <circle cx={toX(i)} cy={toY(d.secondary)} r="3.5" fill={secondaryColor}>
                <title>{`${d.label}: ${d.secondary}${unit}`}</title>
              </circle>
            )}
            <text
              x={toX(i)}
              y={height - 4}
              textAnchor="middle"
              fill="#94a3b8"
              fontSize="10"
            >
              {d.label}
            </text>
          </g>
        ))}
      </svg>
    </div>
  );
}
