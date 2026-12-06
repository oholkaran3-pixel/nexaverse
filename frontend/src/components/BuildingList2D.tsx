import type { Building } from "../types";

interface BuildingList2DProps {
  buildings: Building[];
  selectedId: string | null;
  category: string;
  onCategoryChange: (category: string) => void;
  onSelectBuilding: (id: string) => void;
}

const CATEGORIES = [
  { value: "all", label: "All Zones" },
  { value: "energy", label: "Energy" },
  { value: "water", label: "Water" },
  { value: "research", label: "Research" },
  { value: "residential", label: "Residential" },
  { value: "transit", label: "Transit" },
];

export function BuildingList2D({
  buildings,
  selectedId,
  category,
  onCategoryChange,
  onSelectBuilding,
}: BuildingList2DProps) {
  const selected = buildings.find((b) => b.id === selectedId) ?? buildings[0] ?? null;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
      <div className="card">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "12px", flexWrap: "wrap", marginBottom: "12px" }}>
          <h2 style={{ margin: 0, fontSize: "1.1rem" }}>2D Building Explorer</h2>
          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            <label htmlFor="building-category-filter" style={{ fontSize: "0.85rem", color: "var(--text-secondary)" }}>
              Category
            </label>
            <select
              id="building-category-filter"
              className="select"
              value={category}
              onChange={(e) => onCategoryChange(e.target.value)}
            >
              {CATEGORIES.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <ul
          aria-label="Smart city buildings"
          style={{ listStyle: "none", padding: 0, margin: 0, display: "flex", flexDirection: "column", gap: "8px" }}
        >
          {buildings.map((b) => {
            const isSelected = b.id === selected?.id;
            return (
              <li key={b.id}>
                <button
                  type="button"
                  className={`btn ${isSelected ? "btn-active" : ""}`}
                  style={{ width: "100%", justifyContent: "space-between" }}
                  aria-pressed={isSelected}
                  onClick={() => onSelectBuilding(b.id)}
                >
                  <span>{b.name}</span>
                  <span className={`status-badge status-${b.status}`}>{b.status}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>

      {selected && (
        <section className="card" aria-live="polite" aria-label="Selected building details">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px" }}>
            <h3 style={{ margin: 0 }}>{selected.name}</h3>
            <span className={`status-badge status-${selected.status}`}>{selected.status}</span>
          </div>
          <p style={{ color: "var(--text-secondary)", fontSize: "0.9rem", margin: "8px 0 14px" }}>
            {selected.description}
          </p>
          <div className="kpi-grid" style={{ marginBottom: 0 }}>
            <div className="kpi-card">
              <div className="kpi-label">Energy Demand</div>
              <div className="kpi-value">{selected.energy_kwh} kWh</div>
            </div>
            <div className="kpi-card">
              <div className="kpi-label">Solar Output</div>
              <div className="kpi-value">{selected.solar_generation_kw} kW</div>
            </div>
            <div className="kpi-card">
              <div className="kpi-label">Water Usage</div>
              <div className="kpi-value">{selected.water_liters.toLocaleString()} L</div>
            </div>
            <div className="kpi-card">
              <div className="kpi-label">Air Quality (AQI)</div>
              <div className="kpi-value">{selected.aqi}</div>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
