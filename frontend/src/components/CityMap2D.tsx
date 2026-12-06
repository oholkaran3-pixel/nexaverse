import type { Building } from "../types";

interface CityMap2DProps {
  buildings: Building[];
  selectedId: string | null;
  onSelectBuilding: (id: string) => void;
}

const STATUS_COLOR: Record<string, string> = {
  optimal: "#34d399",
  moderate: "#fbbf24",
  alert: "#f87171",
};

export function CityMap2D({ buildings, selectedId, onSelectBuilding }: CityMap2DProps) {
  const width = 640;
  const height = 460;

  // Map 3D coordinates (-10..10) into SVG viewport
  const toX = (x: number) => ((x + 11) / 22) * (width - 80) + 40;
  const toY = (z: number) => ((z + 9) / 18) * (height - 80) + 40;

  return (
    <div className="city-map-2d-wrap" aria-label="Interactive 2D City Map">
      <svg viewBox={`0 0 ${width} ${height}`} className="city-map-2d-svg" aria-label="2D Smart City Map">
        {/* Background grid */}
        <defs>
          <pattern id="nexa-grid" width="32" height="32" patternUnits="userSpaceOnUse">
            <path d="M 32 0 L 0 0 0 32" fill="none" stroke="rgba(56, 189, 248, 0.1)" strokeWidth="1" />
          </pattern>
        </defs>
        <rect width={width} height={height} fill="#050816" />
        <rect width={width} height={height} fill="url(#nexa-grid)" />

        {/* Arterial Roads */}
        <line x1="30" y1={height / 2} x2={width - 30} y2={height / 2} stroke="#1e293b" strokeWidth="18" strokeLinecap="round" />
        <line x1={width * 0.35} y1="30" x2={width * 0.35} y2={height - 30} stroke="#1e293b" strokeWidth="14" strokeLinecap="round" />
        <line x1={width * 0.65} y1="30" x2={width * 0.65} y2={height - 30} stroke="#1e293b" strokeWidth="14" strokeLinecap="round" />

        {/* Building Nodes */}
        {buildings.map((b) => {
          const cx = toX(b.position_x);
          const cy = toY(b.position_z);
          const isSelected = b.id === selectedId;
          const color = STATUS_COLOR[b.status] ?? "#22d3ee";

          return (
            <g
              key={b.id}
              transform={`translate(${cx}, ${cy})`}
              onClick={() => onSelectBuilding(b.id)}
              style={{ cursor: "pointer" }}
              role="button"
              tabIndex={0}
              aria-label={`Select ${b.name}`}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  onSelectBuilding(b.id);
                }
              }}
            >
              {isSelected && (
                <circle r="28" fill="none" stroke="#22d3ee" strokeWidth="2" strokeDasharray="4 3" />
              )}
              <circle
                r="18"
                fill="rgba(15, 23, 42, 0.9)"
                stroke={color}
                strokeWidth={isSelected ? "3" : "2"}
              />
              <circle r="6" fill={color} />
              <text
                y="32"
                textAnchor="middle"
                fill="#f8fafc"
                fontSize="11"
                fontWeight="600"
              >
                {b.name}
              </text>
              <text
                y="45"
                textAnchor="middle"
                fill="#94a3b8"
                fontSize="10"
              >
                {b.energy_kwh} kWh • {b.aqi} AQI
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
