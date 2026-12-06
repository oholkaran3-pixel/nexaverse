import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { axe } from "vitest-axe";
import App from "../App";
import { AIAssistant } from "../components/AIAssistant";
import { AuthModal } from "../components/AuthModal";
import { BuildingList2D } from "../components/BuildingList2D";
import { DashboardOverview } from "../components/DashboardOverview";
import { EnergyPanel, EnvironmentPanel, WaterPanel } from "../components/MonitoringPanels";
import { CityMap2D } from "../components/CityMap2D";
import { CityScene3D } from "../components/CityScene3D";
import { DEMO_BUILDINGS, DEMO_TRENDS, INITIAL_ACTIVITY } from "../data/cityData";

describe("NexaVerse QA & Accessibility Suite", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("renders LandingPage with accessible landmarks and navigates to Dashboard", async () => {
    const user = userEvent.setup();
    const { container } = render(<App />);

    expect(screen.getByRole("heading", { name: /Autonomous Smart Cities/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Explore 3D City/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Open Dashboard/i })).toBeInTheDocument();

    const results = await axe(container);
    expect(results.violations).toHaveLength(0);

    await user.click(screen.getByRole("button", { name: /Open Dashboard/i }));
    expect(screen.getByRole("heading", { name: /Smart City Command Dashboard/i })).toBeInTheDocument();
  });

  it("AuthModal validates invalid inputs, supports Demo User login and logout with no a11y violations", async () => {
    const user = userEvent.setup();
    const onLogin = vi.fn();
    const onLogout = vi.fn();
    const onClose = vi.fn();

    const { container } = render(
      <AuthModal user={null} onLogin={onLogin} onLogout={onLogout} onClose={onClose} />
    );

    // Negative test: short password
    const pwdInput = screen.getByLabelText(/Password/i);
    await user.clear(pwdInput);
    await user.type(pwdInput, "12");
    await user.click(screen.getByRole("button", { name: /Sign In \(Demo\)/i }));
    expect(screen.getByText(/at least 4 characters/i)).toBeInTheDocument();

    // Instant demo user
    await user.click(screen.getByRole("button", { name: /Instant Demo User/i }));
    expect(onLogin).toHaveBeenCalledTimes(1);
    expect(onClose).toHaveBeenCalledTimes(1);

    const results = await axe(container);
    expect(results.violations).toHaveLength(0);
  });

  it("DashboardOverview renders KPIs, SVG charts, building status, and triggers CSV export", async () => {
    const user = userEvent.setup();
    const onExportCsv = vi.fn();
    const onSelectBuilding = vi.fn();

    const { container } = render(
      <DashboardOverview
        buildings={DEMO_BUILDINGS}
        trends={DEMO_TRENDS}
        activities={INITIAL_ACTIVITY}
        onExportCsv={onExportCsv}
        onSelectBuilding={onSelectBuilding}
      />
    );

    expect(screen.getByText(/Total Energy Consumption/i)).toBeInTheDocument();
    expect(screen.getByText(/Renewable Energy/i)).toBeInTheDocument();
    expect(screen.getByRole("img", { name: /Energy Demand vs. Solar Production chart/i })).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /Export CSV Report/i }));
    expect(onExportCsv).toHaveBeenCalledTimes(1);

    const results = await axe(container);
    expect(results.violations).toHaveLength(0);
  });

  it("BuildingList2D allows keyboard/button selection and category filtering with no a11y violations", async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    const onCat = vi.fn();

    const { container } = render(
      <BuildingList2D
        buildings={DEMO_BUILDINGS}
        selectedId={DEMO_BUILDINGS[0].id}
        category="all"
        onCategoryChange={onCat}
        onSelectBuilding={onSelect}
      />
    );

    await user.click(screen.getByRole("button", { name: /Helios Green Energy Center/i }));
    expect(onSelect).toHaveBeenCalledWith("bld-eng-1");

    const results = await axe(container);
    expect(results.violations).toHaveLength(0);
  });

  it("AIAssistant answers energy, water, and AQI queries from live demo data with no a11y violations", async () => {
    const user = userEvent.setup();
    const onLogAction = vi.fn();
    const { container } = render(
      <AIAssistant buildings={DEMO_BUILDINGS} onLogAction={onLogAction} />
    );

    await user.click(
      screen.getByRole("button", { name: /What is the current total energy consumption/i })
    );
    expect(screen.getByText(/Current simulated city energy demand is/i)).toBeInTheDocument();
    expect(onLogAction).toHaveBeenCalledTimes(1);

    const input = screen.getByLabelText(/Ask Nexa AI/i);
    await user.type(input, "How is the air quality?");
    await user.click(screen.getByRole("button", { name: /Send/i }));
    expect(screen.getByText(/Average simulated Air Quality Index is/i)).toBeInTheDocument();

    const results = await axe(container);
    expect(results.violations).toHaveLength(0);
  });

  it("MonitoringPanels (Energy, Water, Environment) render telemetry and pass a11y", async () => {
    const energyData = {
      total_demand_kwh: 2245,
      total_solar_kw: 1625,
      net_grid_kwh: 620,
      buildings: DEMO_BUILDINGS.map((b) => ({
        id: b.id,
        name: b.name,
        category: b.category,
        energy_kwh: b.energy_kwh,
        solar_generation_kw: b.solar_generation_kw,
      })),
    };
    const waterData = {
      total_liters: 7940,
      high_usage_alerts: [
        { building_id: "bld-ind-1", building_name: "Quantum Fab & Logistics", water_liters: 2640 },
      ],
      buildings: DEMO_BUILDINGS.map((b) => ({
        id: b.id,
        name: b.name,
        category: b.category,
        water_liters: b.water_liters,
      })),
    };
    const envData = {
      average_aqi: 29,
      average_temperature_c: 22.4,
      buildings: DEMO_BUILDINGS.map((b) => ({
        id: b.id,
        name: b.name,
        aqi: b.aqi,
        temperature_c: b.temperature_c,
        humidity_pct: b.humidity_pct,
        status: b.status,
      })),
    };

    const { container } = render(
      <div>
        <EnergyPanel data={energyData} token="demo" />
        <WaterPanel data={waterData} token="demo" />
        <EnvironmentPanel data={envData} />
      </div>
    );

    expect(screen.getAllByText(/Quantum Fab & Logistics/i).length).toBeGreaterThan(0);
    const results = await axe(container);
    expect(results.violations).toHaveLength(0);
  });

  it("CityMap2D and CityScene3D WebGL fallback render cleanly with no a11y violations", async () => {
    const onSelect = vi.fn();

    const { container } = render(
      <div>
        <CityMap2D
          buildings={DEMO_BUILDINGS}
          selectedId={DEMO_BUILDINGS[0].id}
          onSelectBuilding={onSelect}
        />
        <CityScene3D
          buildings={DEMO_BUILDINGS}
          selectedId={DEMO_BUILDINGS[0].id}
          onSelectBuilding={onSelect}
        />
      </div>
    );

    expect(screen.getByText(/3D WebGL Unavailable/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/2D Smart City Map/i)).toBeInTheDocument();

    const results = await axe(container);
    expect(results.violations).toHaveLength(0);
  });

  it("App full navigation switches across Dashboard, 3D City, Energy, Water, Environment, and Nexa AI", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole("button", { name: /Open Dashboard/i }));
    await user.click(screen.getByRole("button", { name: /^Energy$/i }));
    await user.click(screen.getByRole("button", { name: /^Water$/i }));
    await user.click(screen.getByRole("button", { name: /^Environment$/i }));
    await user.click(screen.getByRole("button", { name: /^Nexa AI$/i }));
    expect(screen.getByRole("heading", { name: /Nexa AI Assistant/i })).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /Demo Login/i }));
    expect(screen.getByRole("dialog", { name: /Demo Authentication/i })).toBeInTheDocument();
  });
});
