import { useState } from "react";
import { api } from "../api/client";
import type {
  EnergyMonitoringResponse,
  EnergySimulationResult,
  EnvironmentMonitoringResponse,
  WaterMonitoringResponse,
  WaterSimulationResult,
} from "../types";

export function EnergyPanel({
  token,
  data,
}: {
  token: string;
  data: EnergyMonitoringResponse | null;
}) {
  const [solarBoost, setSolarBoost] = useState(15);
  const [hvacOpt, setHvacOpt] = useState(10);
  const [simResult, setSimResult] = useState<EnergySimulationResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSimulate = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await api.simulateEnergy(token, solarBoost, hvacOpt);
      setSimResult(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Simulation failed");
    } finally {
      setLoading(false);
    }
  };

  if (!data) return <p>Loading energy telemetry…</p>;

  return (
    <section aria-label="Energy Monitoring">
      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-label">Total Demand</div>
          <div className="kpi-value">{data.total_demand_kwh} kWh</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Solar Generation</div>
          <div className="kpi-value">{data.total_solar_kw} kW</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Net Grid Load</div>
          <div className="kpi-value">{data.net_grid_kwh} kWh</div>
        </div>
      </div>

      <div className="grid-2">
        <div className="card">
          <h2>Building Energy Breakdown</h2>
          <table className="data-table">
            <thead>
              <tr>
                <th>Building</th>
                <th>Category</th>
                <th>Demand (kWh)</th>
                <th>Solar (kW)</th>
              </tr>
            </thead>
            <tbody>
              {data.buildings.map((b) => (
                <tr key={b.id}>
                  <td>{b.name}</td>
                  <td>{b.category}</td>
                  <td>{b.energy_kwh}</td>
                  <td>{b.solar_generation_kw}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="card">
          <h2>Energy Optimization Simulator</h2>
          {error && (
            <div className="error-banner" role="alert">
              {error}
            </div>
          )}
          <form onSubmit={handleSimulate}>
            <div className="form-group">
              <label htmlFor="solar-boost-range">Solar Capacity Boost: {solarBoost}%</label>
              <input
                id="solar-boost-range"
                type="range"
                min={0}
                max={100}
                value={solarBoost}
                onChange={(e) => setSolarBoost(Number(e.target.value))}
              />
            </div>
            <div className="form-group">
              <label htmlFor="hvac-opt-range">HVAC Optimization: {hvacOpt}%</label>
              <input
                id="hvac-opt-range"
                type="range"
                min={0}
                max={50}
                value={hvacOpt}
                onChange={(e) => setHvacOpt(Number(e.target.value))}
              />
            </div>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? "Simulating…" : "Run Energy Simulation"}
            </button>
          </form>

          {simResult && (
            <div className="kpi-card" style={{ marginTop: "16px" }} aria-live="polite">
              <div className="kpi-label">Projected Savings</div>
              <div className="kpi-value">{simResult.estimated_savings_kwh} kWh</div>
              <p style={{ margin: "6px 0 0", fontSize: "0.85rem", color: "var(--text-secondary)" }}>
                Demand: {simResult.baseline_demand_kwh} → {simResult.projected_demand_kwh} kWh | Solar:{" "}
                {simResult.baseline_solar_kw} → {simResult.projected_solar_kw} kW
              </p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

export function WaterPanel({
  token,
  data,
}: {
  token: string;
  data: WaterMonitoringResponse | null;
}) {
  const [recyclingRate, setRecyclingRate] = useState(25);
  const [leakReduction, setLeakReduction] = useState(15);
  const [simResult, setSimResult] = useState<WaterSimulationResult | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSimulate = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await api.simulateWater(token, recyclingRate, leakReduction);
      setSimResult(res);
    } finally {
      setLoading(false);
    }
  };

  if (!data) return <p>Loading water telemetry…</p>;

  return (
    <section aria-label="Water Monitoring">
      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-label">Total Water Usage</div>
          <div className="kpi-value">{data.total_liters.toLocaleString()} L</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">High-Usage Alerts</div>
          <div className="kpi-value">{data.high_usage_alerts.length}</div>
        </div>
      </div>

      <div className="grid-2">
        <div className="card">
          <h2>Building Water Consumption</h2>
          <table className="data-table">
            <thead>
              <tr>
                <th>Building</th>
                <th>Category</th>
                <th>Usage (Liters)</th>
              </tr>
            </thead>
            <tbody>
              {data.buildings.map((b) => (
                <tr key={b.id}>
                  <td>{b.name}</td>
                  <td>{b.category}</td>
                  <td>{b.water_liters.toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="card">
          <h2>Water Conservation Simulator</h2>
          <form onSubmit={handleSimulate}>
            <div className="form-group">
              <label htmlFor="recycling-range">Greywater Recycling Rate: {recyclingRate}%</label>
              <input
                id="recycling-range"
                type="range"
                min={0}
                max={80}
                value={recyclingRate}
                onChange={(e) => setRecyclingRate(Number(e.target.value))}
              />
            </div>
            <div className="form-group">
              <label htmlFor="leak-range">Leak Reduction: {leakReduction}%</label>
              <input
                id="leak-range"
                type="range"
                min={0}
                max={50}
                value={leakReduction}
                onChange={(e) => setLeakReduction(Number(e.target.value))}
              />
            </div>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? "Simulating…" : "Run Water Simulation"}
            </button>
          </form>

          {simResult && (
            <div className="kpi-card" style={{ marginTop: "16px" }} aria-live="polite">
              <div className="kpi-label">Projected Water Saved</div>
              <div className="kpi-value">{simResult.saved_liters.toLocaleString()} L</div>
              <p style={{ margin: "6px 0 0", fontSize: "0.85rem", color: "var(--text-secondary)" }}>
                {simResult.baseline_liters.toLocaleString()} L → {simResult.projected_liters.toLocaleString()} L
              </p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

export function EnvironmentPanel({ data }: { data: EnvironmentMonitoringResponse | null }) {
  if (!data) return <p>Loading environmental telemetry…</p>;

  return (
    <section aria-label="Environmental Monitoring">
      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-label">Average District AQI</div>
          <div className="kpi-value">{data.average_aqi}</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Average Temperature</div>
          <div className="kpi-value">{data.average_temperature_c} °C</div>
        </div>
      </div>

      <div className="card">
        <h2>Zone Environmental Readings</h2>
        <table className="data-table">
          <thead>
            <tr>
              <th>Building</th>
              <th>AQI</th>
              <th>Temp (°C)</th>
              <th>Humidity (%)</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {data.buildings.map((b) => (
              <tr key={b.id}>
                <td>{b.name}</td>
                <td>{b.aqi}</td>
                <td>{b.temperature_c}</td>
                <td>{b.humidity_pct}</td>
                <td>
                  <span className={`status-badge status-${b.status}`}>{b.status}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
