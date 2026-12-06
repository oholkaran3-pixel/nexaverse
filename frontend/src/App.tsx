import { Suspense, lazy, useMemo, useState } from "react";
import {
  Bot,
  Building2,
  Download,
  Droplets,
  Globe,
  Home,
  LayoutDashboard,
  User as UserIcon,
  Wind,
  Zap,
} from "lucide-react";
import { AIAssistant } from "./components/AIAssistant";
import { AuthModal } from "./components/AuthModal";
import { BuildingList2D } from "./components/BuildingList2D";
import { DashboardOverview } from "./components/DashboardOverview";
import { LandingPage } from "./components/LandingPage";
import { EnergyPanel, EnvironmentPanel, WaterPanel } from "./components/MonitoringPanels";
import {
  CITY_PRESETS,
  DEMO_BUILDINGS,
  DEMO_TRENDS,
  appendActivityLog,
  loadActivityLogs,
  type ActivityLog,
} from "./data/cityData";
import type {
  Building,
  BuildingCategory,
  EnergyMonitoringResponse,
  EnvironmentMonitoringResponse,
  User,
  WaterMonitoringResponse,
} from "./types";

const CityScene3D = lazy(() =>
  import("./components/CityScene3D").then((m) => ({ default: m.CityScene3D }))
);
const CityMap2D = lazy(() =>
  import("./components/CityMap2D").then((m) => ({ default: m.CityMap2D }))
);

type WorkspaceTab = "dashboard" | "city" | "energy" | "water" | "environment" | "ai";

const NAV_TABS: Array<{ id: WorkspaceTab; label: string; icon: typeof LayoutDashboard }> = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { id: "city", label: "3D Smart City", icon: Globe },
  { id: "energy", label: "Energy", icon: Zap },
  { id: "water", label: "Water", icon: Droplets },
  { id: "environment", label: "Environment", icon: Wind },
  { id: "ai", label: "Nexa AI", icon: Bot },
];

export function App() {
  const [view, setView] = useState<"landing" | "app">("landing");
  const [activeTab, setActiveTab] = useState<WorkspaceTab>("dashboard");
  const [cityViewMode, setCityViewMode] = useState<"3d" | "map">("3d");
  const [category, setCategory] = useState<string>("all");
  const [cityId, setCityId] = useState<string>(CITY_PRESETS[0].id);
  const [customSites, setCustomSites] = useState<Record<string, Building[]>>({});
  const [showAddSite, setShowAddSite] = useState(false);
  const [newSiteName, setNewSiteName] = useState("");
  const [newSiteCategory, setNewSiteCategory] = useState<BuildingCategory>("energy");
  const [newSiteEnergy, setNewSiteEnergy] = useState(320);
  const [newSiteWater, setNewSiteWater] = useState(950);
  const [selectedId, setSelectedId] = useState<string | null>(DEMO_BUILDINGS[0].id);
  const [showAuthModal, setShowAuthModal] = useState(false);

  const [user, setUser] = useState<User | null>(() => {
    try {
      const raw = localStorage.getItem("nexaverse_demo_user");
      return raw ? (JSON.parse(raw) as User) : null;
    } catch {
      return null;
    }
  });

  const [activities, setActivities] = useState<ActivityLog[]>(() => loadActivityLogs());

  const activeCityBuildings = useMemo(() => {
    const preset = CITY_PRESETS.find((c) => c.id === cityId) ?? CITY_PRESETS[0];
    return [...preset.buildings, ...(customSites[cityId] ?? [])];
  }, [cityId, customSites]);

  const filteredBuildings: Building[] = useMemo(() => {
    if (category === "all") return activeCityBuildings;
    return activeCityBuildings.filter((b) => b.category === category);
  }, [category, activeCityBuildings]);

  const selectedBuilding =
    filteredBuildings.find((b) => b.id === selectedId) ?? filteredBuildings[0] ?? null;

  const energyData: EnergyMonitoringResponse = useMemo(() => {
    const total_demand_kwh = filteredBuildings.reduce((s, b) => s + b.energy_kwh, 0);
    const total_solar_kw = filteredBuildings.reduce((s, b) => s + b.solar_generation_kw, 0);
    return {
      total_demand_kwh,
      total_solar_kw,
      net_grid_kwh: Math.max(0, total_demand_kwh - total_solar_kw),
      buildings: filteredBuildings.map((b) => ({
        id: b.id,
        name: b.name,
        category: b.category,
        energy_kwh: b.energy_kwh,
        solar_generation_kw: b.solar_generation_kw,
      })),
    };
  }, [filteredBuildings]);

  const waterData: WaterMonitoringResponse = useMemo(() => {
    const total_liters = filteredBuildings.reduce((s, b) => s + b.water_liters, 0);
    return {
      total_liters,
      high_usage_alerts: filteredBuildings
        .filter((b) => b.water_liters > 1800)
        .map((b) => ({
          building_id: b.id,
          building_name: b.name,
          water_liters: b.water_liters,
        })),
      buildings: filteredBuildings.map((b) => ({
        id: b.id,
        name: b.name,
        category: b.category,
        water_liters: b.water_liters,
      })),
    };
  }, [filteredBuildings]);

  const envData: EnvironmentMonitoringResponse = useMemo(() => {
    const count = Math.max(1, filteredBuildings.length);
    return {
      average_aqi: Math.round(filteredBuildings.reduce((s, b) => s + b.aqi, 0) / count),
      average_temperature_c: Number(
        (filteredBuildings.reduce((s, b) => s + b.temperature_c, 0) / count).toFixed(1)
      ),
      buildings: filteredBuildings.map((b) => ({
        id: b.id,
        name: b.name,
        aqi: b.aqi,
        temperature_c: b.temperature_c,
        humidity_pct: b.humidity_pct,
        status: b.status,
      })),
    };
  }, [filteredBuildings]);

  const handleLogin = (newUser: User) => {
    setUser(newUser);
    try {
      localStorage.setItem("nexaverse_demo_user", JSON.stringify(newUser));
    } catch {
      // ignore storage errors
    }
    setActivities(appendActivityLog("System", `Demo operator ${newUser.name} signed in.`, "info"));
  };

  const handleLogout = () => {
    setUser(null);
    try {
      localStorage.removeItem("nexaverse_demo_user");
    } catch {
      // ignore
    }
    setActivities(appendActivityLog("System", "Demo operator signed out.", "info"));
  };

  const handleExportCsv = () => {
    const headers = [
      "ID",
      "Name",
      "Category",
      "Energy_kWh",
      "Solar_kW",
      "Water_Liters",
      "AQI",
      "Temp_C",
      "Humidity_Pct",
      "Status",
    ];
    const rows = filteredBuildings.map((b) => [
      b.id,
      `"${b.name}"`,
      b.category,
      b.energy_kwh,
      b.solar_generation_kw,
      b.water_liters,
      b.aqi,
      b.temperature_c,
      b.humidity_pct,
      b.status,
    ]);
    const csv = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "nexaverse-smart-city-report.csv";
    a.click();
    URL.revokeObjectURL(url);
    setActivities(appendActivityLog("System", "Exported smart-city CSV report.", "success"));
  };

  if (view === "landing") {
    return (
      <>
        <LandingPage
          userName={user?.name}
          onExploreCity={() => {
            setActiveTab("city");
            setView("app");
          }}
          onOpenDashboard={() => {
            setActiveTab("dashboard");
            setView("app");
          }}
          onOpenAuth={() => setShowAuthModal(true)}
        />
        {showAuthModal && (
          <AuthModal
            user={user}
            onLogin={handleLogin}
            onLogout={handleLogout}
            onClose={() => setShowAuthModal(false)}
          />
        )}
      </>
    );
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="topbar-left">
          <button
            type="button"
            className="brand-btn"
            onClick={() => setView("landing")}
            title="Back to Landing Page"
          >
            <Globe size={20} className="text-cyan" />
            <span>NexaVerse</span>
          </button>
          <span className="demo-pill">Simulated Demo Data</span>
        </div>

        <nav className="topbar-nav" aria-label="Main navigation">
          {NAV_TABS.map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                className={`nav-tab ${activeTab === tab.id ? "active" : ""}`}
                onClick={() => setActiveTab(tab.id)}
              >
                <Icon size={16} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="topbar-right">
          <button
            type="button"
            className="btn-ghost-sm"
            onClick={() => setView("landing")}
            aria-label="Home"
          >
            <Home size={16} />
          </button>
          <button
            type="button"
            className="btn-ghost-sm"
            onClick={handleExportCsv}
            title="Export CSV"
          >
            <Download size={16} />
          </button>
          <button
            type="button"
            className="btn-outline-neon-sm"
            onClick={() => setShowAuthModal(true)}
          >
            <UserIcon size={15} />
            <span>{user ? user.name : "Demo Login"}</span>
          </button>
        </div>
      </header>

      <main className="workspace-main">
        {activeTab === "dashboard" && (
          <DashboardOverview
            buildings={filteredBuildings}
            trends={DEMO_TRENDS}
            activities={activities}
            onExportCsv={handleExportCsv}
            onSelectBuilding={(id) => {
              setSelectedId(id);
              setActiveTab("city");
            }}
          />
        )}

        {activeTab === "city" && (
          <div className="city-workspace">
            <div className="city-toolbar">
              <div className="city-view-toggle">
                <button
                  type="button"
                  className={cityViewMode === "3d" ? "active" : ""}
                  onClick={() => setCityViewMode("3d")}
                >
                  3D Interactive City
                </button>
                <button
                  type="button"
                  className={cityViewMode === "map" ? "active" : ""}
                  onClick={() => setCityViewMode("map")}
                >
                  2D City Map
                </button>
              </div>

              <div className="filter-group">
                <label htmlFor="city-preset-select">City:</label>
                <select
                  id="city-preset-select"
                  value={cityId}
                  onChange={(e) => {
                    const nextId = e.target.value;
                    setCityId(nextId);
                    const nextPreset = CITY_PRESETS.find((c) => c.id === nextId);
                    if (nextPreset?.buildings[0]) setSelectedId(nextPreset.buildings[0].id);
                  }}
                >
                  {CITY_PRESETS.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  className="btn-outline-neon-sm"
                  onClick={() => setShowAddSite(true)}
                >
                  + Add Site
                </button>
                <label htmlFor="category-filter">Sector:</label>
                <select
                  id="category-filter"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                >
                  <option value="all">All Sectors ({activeCityBuildings.length})</option>
                  <option value="residential">Residential</option>
                  <option value="transit">Commercial &amp; Transit</option>
                  <option value="research">Industrial &amp; Env</option>
                  <option value="energy">Green Energy</option>
                  <option value="water">Water Treatment</option>
                </select>
              </div>
            </div>

            <div className="city-grid">
              <div className="city-viewport-card">
                <Suspense fallback={<div className="loading-box">Loading 3D Smart City…</div>}>
                  {cityViewMode === "3d" ? (
                    <CityScene3D
                      buildings={filteredBuildings}
                      selectedId={selectedBuilding?.id ?? null}
                      onSelectBuilding={setSelectedId}
                    />
                  ) : (
                    <CityMap2D
                      buildings={filteredBuildings}
                      selectedId={selectedBuilding?.id ?? null}
                      onSelectBuilding={setSelectedId}
                    />
                  )}
                </Suspense>
              </div>

              <aside className="city-inspector">
                {selectedBuilding ? (
                  <div className="inspector-card">
                    <div className="inspector-header">
                      <Building2 size={18} />
                      <div>
                        <h3>{selectedBuilding.name}</h3>
                        <span className={`status-badge ${selectedBuilding.status}`}>
                          {selectedBuilding.status}
                        </span>
                      </div>
                    </div>
                    <p className="inspector-desc">{selectedBuilding.description}</p>
                    <div className="inspector-metrics">
                      <div>
                        <span>Energy</span>
                        <strong>{selectedBuilding.energy_kwh} kWh</strong>
                      </div>
                      <div>
                        <span>Solar Gen</span>
                        <strong>{selectedBuilding.solar_generation_kw} kW</strong>
                      </div>
                      <div>
                        <span>Water</span>
                        <strong>{selectedBuilding.water_liters} L</strong>
                      </div>
                      <div>
                        <span>AQI</span>
                        <strong>{selectedBuilding.aqi}</strong>
                      </div>
                      <div>
                        <span>Temp</span>
                        <strong>{selectedBuilding.temperature_c}°C</strong>
                      </div>
                      <div>
                        <span>Humidity</span>
                        <strong>{selectedBuilding.humidity_pct}%</strong>
                      </div>
                    </div>
                  </div>
                ) : null}

                <BuildingList2D
                  buildings={filteredBuildings}
                  selectedId={selectedBuilding?.id ?? null}
                  category={category}
                  onCategoryChange={setCategory}
                  onSelectBuilding={setSelectedId}
                />
              </aside>
            </div>
          </div>
        )}

        {activeTab === "energy" && <EnergyPanel data={energyData} token="demo" />}
        {activeTab === "water" && <WaterPanel data={waterData} token="demo" />}
        {activeTab === "environment" && <EnvironmentPanel data={envData} />}
        {activeTab === "ai" && (
          <AIAssistant
            buildings={filteredBuildings}
            onLogAction={(msg) => setActivities(appendActivityLog("AI", msg, "info"))}
          />
        )}
      </main>

      {showAuthModal && (
        <AuthModal
          user={user}
          onLogin={handleLogin}
          onLogout={handleLogout}
          onClose={() => setShowAuthModal(false)}
        />
      )}

      {showAddSite && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Add New Smart Site">
          <div className="modal-card">
            <div className="modal-header">
              <h2>Add New Smart Site</h2>
              <button type="button" className="icon-btn" onClick={() => setShowAddSite(false)} aria-label="Close">
                ✕
              </button>
            </div>
            <form
              className="auth-form-grid"
              onSubmit={(e) => {
                e.preventDefault();
                if (!newSiteName.trim()) return;
                const count = (customSites[cityId] ?? []).length;
                const created: Building = {
                  id: `custom-${Date.now()}`,
                  name: newSiteName.trim(),
                  category: newSiteCategory,
                  position_x: ((count % 3) - 1) * 5,
                  position_z: count % 2 === 0 ? -1.5 : 1.5,
                  height: 4.2,
                  energy_kwh: Number(newSiteEnergy) || 300,
                  water_liters: Number(newSiteWater) || 900,
                  aqi: 26,
                  temperature_c: 22.5,
                  humidity_pct: 48,
                  solar_generation_kw: 180,
                  status: "optimal",
                  description: `Custom smart-city node added to ${CITY_PRESETS.find((c) => c.id === cityId)?.name ?? "city"}.`,
                };
                setCustomSites((prev) => ({
                  ...prev,
                  [cityId]: [...(prev[cityId] ?? []), created],
                }));
                setSelectedId(created.id);
                setActivities(appendActivityLog("System", `Added new site "${created.name}".`, "success"));
                setNewSiteName("");
                setShowAddSite(false);
              }}
            >
              <label className="field-label">
                <span>Site Name</span>
                <input
                  type="text"
                  value={newSiteName}
                  onChange={(e) => setNewSiteName(e.target.value)}
                  placeholder="e.g. Solar Microgrid Alpha"
                  required
                />
              </label>
              <label className="field-label">
                <span>Sector</span>
                <select
                  value={newSiteCategory}
                  onChange={(e) => setNewSiteCategory(e.target.value as BuildingCategory)}
                >
                  <option value="energy">Green Energy</option>
                  <option value="water">Water Treatment</option>
                  <option value="residential">Residential</option>
                  <option value="transit">Commercial &amp; Transit</option>
                  <option value="research">Industrial &amp; Env</option>
                </select>
              </label>
              <label className="field-label">
                <span>Energy Demand (kWh)</span>
                <input
                  type="number"
                  value={newSiteEnergy}
                  onChange={(e) => setNewSiteEnergy(Number(e.target.value))}
                  min={10}
                />
              </label>
              <label className="field-label">
                <span>Water Usage (L)</span>
                <input
                  type="number"
                  value={newSiteWater}
                  onChange={(e) => setNewSiteWater(Number(e.target.value))}
                  min={10}
                />
              </label>
              <button type="submit" className="btn-primary-neon">
                Add Site to City
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
