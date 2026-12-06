import {
  Activity,
  Building2,
  Droplets,
  Gauge,
  Leaf,
  Wind,
  Zap,
  Download,
} from "lucide-react";
import type { Building } from "../types";
import type { ActivityLog, TrendPoint } from "../data/cityData";
import { DualLineChart } from "./Charts";
import { FocusCity, type FocusDay } from "./ui/focus-city";

const FOCUS_DAYS: FocusDay[] = Array.from({ length: 84 }, (_, index) => {
  const date = new Date(Date.UTC(2026, 8, 14 + index));
  const total = 65 + ((index * 37) % 145);
  return {
    date: date.toISOString().slice(0, 10),
    sessions: [
      { id: `${index}-grid`, title: "Grid Load Balancing", minutes: Math.round(total * 0.5), startedAt: "09:00" },
      { id: `${index}-water`, title: "Water Loop Optimization", minutes: Math.round(total * 0.3), startedAt: "13:30" },
      { id: `${index}-aqi`, title: "AQI Telemetry Sync", minutes: total - Math.round(total * 0.8), startedAt: "17:00" },
    ],
  };
});

interface DashboardOverviewProps {
  buildings: Building[];
  trends: TrendPoint[];
  activities: ActivityLog[];
  onExportCsv: () => void;
  onSelectBuilding: (id: string) => void;
}

function EfficiencyGauge({ score }: { score: number }) {
  const radius = 78;
  const circumference = Math.PI * radius;
  const offset = circumference * (1 - Math.min(100, Math.max(0, score)) / 100);

  return (
    <div className="corbel-gauge-wrap" role="img" aria-label={`City efficiency score ${score} of 100`}>
      <svg viewBox="0 0 200 115" className="corbel-gauge-svg">
        <path
          d="M 22 100 A 78 78 0 0 1 178 100"
          fill="none"
          stroke="rgba(148, 163, 184, 0.18)"
          strokeWidth="14"
          strokeLinecap="round"
        />
        <path
          d="M 22 100 A 78 78 0 0 1 178 100"
          fill="none"
          stroke="url(#gaugeGrad)"
          strokeWidth="14"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
        />
        <defs>
          <linearGradient id="gaugeGrad" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#22d3ee" />
            <stop offset="60%" stopColor="#38bdf8" />
            <stop offset="100%" stopColor="#a855f7" />
          </linearGradient>
        </defs>
      </svg>
      <div className="corbel-gauge-center">
        <strong>{score}</strong>
        <span>of 100 pts</span>
      </div>
    </div>
  );
}

const HEATMAP_DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const HEATMAP_ROWS = [
  { label: "00–08h", values: [1, 1, 2, 1, 2, 3, 2] },
  { label: "08–12h", values: [3, 3, 4, 3, 3, 4, 4] },
  { label: "12–16h", values: [4, 3, 4, 4, 3, 4, 4] },
  { label: "16–24h", values: [3, 3, 4, 4, 3, 2, 3] },
];

export function DashboardOverview({
  buildings,
  trends,
  activities,
  onExportCsv,
  onSelectBuilding,
}: DashboardOverviewProps) {
  const totalEnergy = buildings.reduce((sum, b) => sum + b.energy_kwh, 0);
  const totalSolar = buildings.reduce((sum, b) => sum + b.solar_generation_kw, 0);
  const renewablePct = totalEnergy > 0 ? Math.min(100, Math.round((totalSolar / totalEnergy) * 100)) : 0;
  const totalWater = buildings.reduce((sum, b) => sum + b.water_liters, 0);
  const avgAqi = buildings.length
    ? Math.round(buildings.reduce((sum, b) => sum + b.aqi, 0) / buildings.length)
    : 0;
  const optimalCount = buildings.filter((b) => b.status === "optimal").length;
  const efficiencyScore = Math.min(
    99,
    Math.round(renewablePct * 0.45 + (100 - avgAqi) * 0.35 + (optimalCount / Math.max(1, buildings.length)) * 25)
  );

  const kpis = [
    {
      label: "Total Energy Consumption",
      value: `${totalEnergy.toLocaleString()} kWh`,
      sub: "Simulated live load",
      icon: Zap,
      tone: "sky",
      bars: [48, 72, 92],
    },
    {
      label: "Renewable Energy",
      value: `${renewablePct}%`,
      sub: `${totalSolar.toLocaleString()} kW solar gen`,
      icon: Leaf,
      tone: "mint",
      bars: [55, 68, renewablePct],
    },
    {
      label: "Total Water Usage",
      value: `${totalWater.toLocaleString()} L`,
      sub: "Closed-loop grid (Demo)",
      icon: Droplets,
      tone: "lemon",
      bars: [62, 80, 74],
    },
    {
      label: "Air Quality (AQI)",
      value: `${avgAqi} AQI`,
      sub: avgAqi <= 50 ? "Good • Simulated" : "Moderate • Simulated",
      icon: Wind,
      tone: "coral",
      bars: [35, 29, avgAqi],
    },
    {
      label: "Active Smart Buildings",
      value: `${buildings.length} / ${buildings.length}`,
      sub: `${optimalCount} optimal status`,
      icon: Building2,
      tone: "sky",
      bars: [80, 90, 100],
    },
    {
      label: "City Efficiency Score",
      value: `${efficiencyScore} / 100`,
      sub: "AI-indexed composite",
      icon: Gauge,
      tone: "mint",
      bars: [74, 81, efficiencyScore],
    },
  ];

  return (
    <div className="dashboard-overview">
      <div className="section-bar">
        <div>
          <h2>Smart City Command Dashboard</h2>
          <p className="muted-note">
            All metrics, charts, and building statuses use clearly labeled simulated demo data.
          </p>
        </div>
        <button type="button" className="btn-secondary-glass" onClick={onExportCsv}>
          <Download size={16} />
          <span>Export CSV Report</span>
        </button>
      </div>

      <div className="kpi-grid">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div key={kpi.label} className={`kpi-card corbel-tile tone-${kpi.tone}`}>
              <div className="kpi-top">
                <span className="kpi-label">{kpi.label}</span>
                <Icon size={18} />
              </div>
              <div className="corbel-kpi-body">
                <div>
                  <strong className="kpi-value">{kpi.value}</strong>
                  <span className="kpi-sub">{kpi.sub}</span>
                </div>
                <div className="corbel-minibars" aria-hidden="true">
                  {kpi.bars.map((h, idx) => (
                    <span key={idx} style={{ height: `${Math.min(100, Math.max(18, h))}%` }} />
                  ))}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="corbel-mid-grid">
        <div className="panel-card corbel-gauge-card">
          <div className="panel-card-header">
            <h3>City Performance Score</h3>
            <span className="demo-pill">Composite</span>
          </div>
          <EfficiencyGauge score={efficiencyScore} />
          <p className="muted-note" style={{ textAlign: "center" }}>
            Combined index of renewable share, air quality, and optimal node health.
          </p>
        </div>

        <div className="panel-card">
          <div className="panel-card-header">
            <h3>Grid Load &amp; Activity Heatmap</h3>
            <span className="demo-pill">4-Week Pattern</span>
          </div>
          <div className="corbel-heatmap" role="img" aria-label="Grid load heatmap by day and time">
            <span />
            {HEATMAP_DAYS.map((d) => (
              <span key={d} className="heatmap-day">{d}</span>
            ))}
            {HEATMAP_ROWS.map((row) => (
              <div key={row.label} className="contents">
                <span className="heatmap-time">{row.label}</span>
                {row.values.map((lvl, idx) => (
                  <span key={idx} className={`heatmap-cell lvl-${lvl}`} />
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="charts-grid">
        <DualLineChart
          title="Energy Demand vs. Solar Production"
          subtitle="Hourly simulated telemetry (kWh)"
          primaryLabel="Consumption"
          secondaryLabel="Solar Gen"
          primaryColor="#22d3ee"
          secondaryColor="#a855f7"
          unit=" kWh"
          data={trends.map((t) => ({
            label: t.time,
            primary: t.energyConsumption,
            secondary: t.energyProduction,
          }))}
        />
        <DualLineChart
          title="Water Usage vs. Reserve Availability"
          subtitle="Hourly simulated telemetry (Liters)"
          primaryLabel="Usage"
          secondaryLabel="Available"
          primaryColor="#38bdf8"
          secondaryColor="#10b981"
          unit=" L"
          data={trends.map((t) => ({
            label: t.time,
            primary: t.waterUsage,
            secondary: t.waterAvailable,
          }))}
        />
        <DualLineChart
          title="Environmental AQI & Temperature"
          subtitle="Hourly simulated telemetry"
          primaryLabel="AQI"
          secondaryLabel="Temp (°C)"
          primaryColor="#a855f7"
          secondaryColor="#f59e0b"
          data={trends.map((t) => ({
            label: t.time,
            primary: t.aqi,
            secondary: t.temperature,
          }))}
        />
      </div>

      <div style={{ marginBottom: "1.5rem" }}>
        <FocusCity
          days={FOCUS_DAYS}
          title="Smart Grid Focus City"
          description="Isometric 3D/2D view of daily automated grid optimization."
          theme="dark"
        />
      </div>

      <div className="dashboard-bottom-grid">
        <div className="panel-card">
          <div className="panel-card-header">
            <h3>Building Status</h3>
            <span className="demo-pill">Simulated</span>
          </div>
          <div className="status-table">
            {buildings.map((b) => (
              <button
                key={b.id}
                type="button"
                className="status-row"
                onClick={() => onSelectBuilding(b.id)}
              >
                <div>
                  <strong>{b.name}</strong>
                  <small>{b.category}</small>
                </div>
                <div className="status-metrics">
                  <span>{b.energy_kwh} kWh</span>
                  <span>{b.water_liters} L</span>
                  <span className={`status-badge ${b.status}`}>{b.status}</span>
                </div>
              </button>
            ))}
          </div>
        </div>

        <div className="panel-card">
          <div className="panel-card-header">
            <h3>Recent Activity</h3>
            <Activity size={16} />
          </div>
          <ul className="activity-list">
            {activities.map((act) => (
              <li key={act.id} className={`activity-item sev-${act.severity}`}>
                <span className="activity-time">{act.timestamp}</span>
                <div>
                  <strong>{act.module}</strong>
                  <p>{act.message}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
