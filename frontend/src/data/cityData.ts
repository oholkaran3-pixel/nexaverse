import type { Building } from "../types";

export interface TrendPoint {
  time: string;
  energyConsumption: number;
  energyProduction: number;
  renewablePct: number;
  waterUsage: number;
  waterAvailable: number;
  aqi: number;
  temperature: number;
  humidity: number;
}

export interface ActivityLog {
  id: string;
  timestamp: string;
  module: "Energy" | "Water" | "Environment" | "System" | "AI";
  message: string;
  severity: "info" | "success" | "warning";
}

export const DEMO_BUILDINGS: Building[] = [
  {
    id: "bld-res-1",
    name: "Aurora Residences",
    category: "residential",
    position_x: -6,
    position_z: -5,
    height: 4.5,
    energy_kwh: 310,
    water_liters: 1420,
    aqi: 28,
    temperature_c: 22.4,
    humidity_pct: 48,
    solar_generation_kw: 140,
    status: "optimal",
    description: "Smart residential tower with rooftop solar arrays and greywater recycling.",
  },
  {
    id: "bld-com-1",
    name: "Nexus Commerce Hub",
    category: "transit",
    position_x: 0,
    position_z: -5,
    height: 6.2,
    energy_kwh: 540,
    water_liters: 1850,
    aqi: 34,
    temperature_c: 23.1,
    humidity_pct: 46,
    solar_generation_kw: 210,
    status: "optimal",
    description: "Commercial & transit hub with automated HVAC and EV fast-charging bays.",
  },
  {
    id: "bld-ind-1",
    name: "Quantum Fab & Logistics",
    category: "research",
    position_x: 6,
    position_z: -5,
    height: 3.8,
    energy_kwh: 780,
    water_liters: 2640,
    aqi: 49,
    temperature_c: 25.0,
    humidity_pct: 42,
    solar_generation_kw: 120,
    status: "moderate",
    description: "High-tech industrial & research facility with automated load-balancing.",
  },
  {
    id: "bld-eng-1",
    name: "Helios Green Energy Center",
    category: "energy",
    position_x: -6,
    position_z: 4,
    height: 4.0,
    energy_kwh: 190,
    water_liters: 620,
    aqi: 22,
    temperature_c: 21.8,
    humidity_pct: 45,
    solar_generation_kw: 890,
    status: "optimal",
    description: "Primary solar & microgrid storage hub supplying clean power to NexaVerse.",
  },
  {
    id: "bld-wat-1",
    name: "AquaPure Treatment Center",
    category: "water",
    position_x: 0,
    position_z: 4,
    height: 3.2,
    energy_kwh: 260,
    water_liters: 980,
    aqi: 24,
    temperature_c: 21.2,
    humidity_pct: 58,
    solar_generation_kw: 110,
    status: "optimal",
    description: "Closed-loop water purification and smart-grid pressure distribution plant.",
  },
  {
    id: "bld-env-1",
    name: "Gaia Environmental Station",
    category: "research",
    position_x: 6,
    position_z: 4,
    height: 5.0,
    energy_kwh: 165,
    water_liters: 430,
    aqi: 19,
    temperature_c: 20.9,
    humidity_pct: 50,
    solar_generation_kw: 155,
    status: "optimal",
    description: "Atmospheric telemetry & urban air-quality monitoring observatory.",
  },
];

export const DEMO_TRENDS: TrendPoint[] = [
  { time: "06:00", energyConsumption: 1650, energyProduction: 820, renewablePct: 49, waterUsage: 5400, waterAvailable: 14200, aqi: 26, temperature: 19.5, humidity: 54 },
  { time: "09:00", energyConsumption: 2120, energyProduction: 1480, renewablePct: 68, waterUsage: 7200, waterAvailable: 13800, aqi: 31, temperature: 21.8, humidity: 49 },
  { time: "12:00", energyConsumption: 2410, energyProduction: 1920, renewablePct: 79, waterUsage: 8100, waterAvailable: 13400, aqi: 34, temperature: 24.2, humidity: 44 },
  { time: "15:00", energyConsumption: 2350, energyProduction: 1790, renewablePct: 76, waterUsage: 7940, waterAvailable: 13100, aqi: 32, temperature: 24.8, humidity: 43 },
  { time: "18:00", energyConsumption: 2580, energyProduction: 1120, renewablePct: 58, waterUsage: 8650, waterAvailable: 12900, aqi: 29, temperature: 22.9, humidity: 47 },
  { time: "21:00", energyConsumption: 1980, energyProduction: 640, renewablePct: 52, waterUsage: 6400, waterAvailable: 13500, aqi: 25, temperature: 21.0, humidity: 51 },
];

export const INITIAL_ACTIVITY: ActivityLog[] = [
  {
    id: "act-1",
    timestamp: "11:42",
    module: "Energy",
    message: "Helios Green Energy Center reached 72% renewable grid contribution.",
    severity: "success",
  },
  {
    id: "act-2",
    timestamp: "11:30",
    module: "Water",
    message: "AquaPure Treatment Center balanced pressure across Sector B.",
    severity: "info",
  },
  {
    id: "act-3",
    timestamp: "11:15",
    module: "Environment",
    message: "Quantum Fab AQI elevated to 49 (moderate) — ventilation boosted.",
    severity: "warning",
  },
  {
    id: "act-4",
    timestamp: "10:55",
    module: "System",
    message: "All 6 smart-city digital twin nodes synchronized.",
    severity: "success",
  },
];

const ACTIVITY_KEY = "nexaverse_demo_activity";

export function loadActivityLogs(): ActivityLog[] {
  try {
    const raw = localStorage.getItem(ACTIVITY_KEY);
    if (!raw) return INITIAL_ACTIVITY;
    const parsed = JSON.parse(raw) as ActivityLog[];
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : INITIAL_ACTIVITY;
  } catch {
    return INITIAL_ACTIVITY;
  }
}

export function appendActivityLog(
  module: ActivityLog["module"],
  message: string,
  severity: ActivityLog["severity"] = "info"
): ActivityLog[] {
  const now = new Date();
  const timestamp = now.toTimeString().slice(0, 5);
  const next: ActivityLog[] = [
    { id: `act-${Date.now()}`, timestamp, module, message, severity },
    ...loadActivityLogs(),
  ].slice(0, 12);
  try {
    localStorage.setItem(ACTIVITY_KEY, JSON.stringify(next));
  } catch {
    // ignore storage quota errors
  }
  return next;
}

export interface CityPreset {
  id: string;
  name: string;
  country: string;
  buildings: Building[];
}

export const CITY_PRESETS: CityPreset[] = [
  {
    id: "nexaverse-core",
    name: "NexaVerse Core",
    country: "Digital Twin",
    buildings: DEMO_BUILDINGS,
  },
  {
    id: "singapore-marina",
    name: "Singapore – Marina Bay",
    country: "Singapore",
    buildings: [
      { id: "sg-1", name: "Marina Solar Gardens", category: "energy", position_x: -6, position_z: 4, height: 4.4, energy_kwh: 210, water_liters: 580, aqi: 21, temperature_c: 29.2, humidity_pct: 72, solar_generation_kw: 960, status: "optimal", description: "Supertree-inspired vertical solar & cooling canopy." },
      { id: "sg-2", name: "NEWater Reclamation Hub", category: "water", position_x: 0, position_z: 4, height: 3.4, energy_kwh: 290, water_liters: 1120, aqi: 23, temperature_c: 28.5, humidity_pct: 74, solar_generation_kw: 140, status: "optimal", description: "High-grade membrane water recycling facility." },
      { id: "sg-3", name: "Punggol Eco-Residences", category: "residential", position_x: -6, position_z: -5, height: 5.2, energy_kwh: 340, water_liters: 1380, aqi: 24, temperature_c: 28.8, humidity_pct: 70, solar_generation_kw: 185, status: "optimal", description: "Smart-metered tropical residential district." },
      { id: "sg-4", name: "Jurong Smart Logistics", category: "research", position_x: 6, position_z: -5, height: 4.0, energy_kwh: 720, water_liters: 2350, aqi: 42, temperature_c: 30.1, humidity_pct: 68, solar_generation_kw: 150, status: "moderate", description: "Automated port & industrial microgrid." },
    ],
  },
  {
    id: "tokyo-shibuya",
    name: "Tokyo – Shibuya Eco",
    country: "Japan",
    buildings: [
      { id: "tyo-1", name: "Shibuya Transit Nexus", category: "transit", position_x: 0, position_z: -5, height: 6.4, energy_kwh: 610, water_liters: 1920, aqi: 27, temperature_c: 21.4, humidity_pct: 52, solar_generation_kw: 240, status: "optimal", description: "Regenerative rail & EV transit hub." },
      { id: "tyo-2", name: "Odaiba Hydrogen Grid", category: "energy", position_x: -6, position_z: 4, height: 4.2, energy_kwh: 180, water_liters: 510, aqi: 19, temperature_c: 20.8, humidity_pct: 54, solar_generation_kw: 840, status: "optimal", description: "Clean hydrogen & solar peak-shaving station." },
      { id: "tyo-3", name: "Roppongi Smart Towers", category: "residential", position_x: -6, position_z: -5, height: 5.6, energy_kwh: 390, water_liters: 1510, aqi: 25, temperature_c: 21.0, humidity_pct: 50, solar_generation_kw: 165, status: "optimal", description: "Seismic-smart residential & office complex." },
      { id: "tyo-4", name: "Tokyo Bay Env Lab", category: "research", position_x: 6, position_z: 4, height: 4.6, energy_kwh: 220, water_liters: 640, aqi: 18, temperature_c: 20.2, humidity_pct: 56, solar_generation_kw: 190, status: "optimal", description: "Coastal air & thermal island observatory." },
    ],
  },
  {
    id: "dubai-sustainable",
    name: "Dubai – Sustainable City",
    country: "UAE",
    buildings: [
      { id: "dxb-1", name: "Al Maktoum Solar Array", category: "energy", position_x: -6, position_z: 4, height: 4.5, energy_kwh: 160, water_liters: 480, aqi: 36, temperature_c: 34.5, humidity_pct: 32, solar_generation_kw: 1180, status: "optimal", description: "High-yield desert photovoltaic microgrid." },
      { id: "dxb-2", name: "Desalination & Reuse", category: "water", position_x: 0, position_z: 4, height: 3.6, energy_kwh: 420, water_liters: 1640, aqi: 34, temperature_c: 33.8, humidity_pct: 38, solar_generation_kw: 260, status: "moderate", description: "Solar-powered reverse osmosis water plant." },
      { id: "dxb-3", name: "Oasis Net-Zero Villas", category: "residential", position_x: -6, position_z: -5, height: 3.8, energy_kwh: 290, water_liters: 1190, aqi: 31, temperature_c: 32.0, humidity_pct: 35, solar_generation_kw: 280, status: "optimal", description: "Passive-cooled residential cluster." },
    ],
  },
];
