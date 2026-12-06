export type BuildingCategory = "energy" | "water" | "research" | "residential" | "transit";
export type BuildingStatus = "optimal" | "moderate" | "alert";
export type TabId = "city" | "energy" | "water" | "environment" | "ai";

export interface User {
  id: number;
  name: string;
  email: string;
  role: string;
}

export interface AuthResponse {
  access_token: string;
  token_type: string;
  user: User;
}

export interface Building {
  id: string;
  name: string;
  category: BuildingCategory;
  position_x: number;
  position_z: number;
  height: number;
  energy_kwh: number;
  water_liters: number;
  aqi: number;
  temperature_c: number;
  humidity_pct: number;
  solar_generation_kw: number;
  status: BuildingStatus;
  description: string;
}

export interface EnergyMonitoringResponse {
  total_demand_kwh: number;
  total_solar_kw: number;
  net_grid_kwh: number;
  buildings: Array<{
    id: string;
    name: string;
    category: BuildingCategory;
    energy_kwh: number;
    solar_generation_kw: number;
  }>;
}

export interface EnergySimulationResult {
  baseline_demand_kwh: number;
  projected_demand_kwh: number;
  baseline_solar_kw: number;
  projected_solar_kw: number;
  estimated_savings_kwh: number;
}

export interface WaterMonitoringResponse {
  total_liters: number;
  high_usage_alerts: Array<{
    building_id: string;
    building_name: string;
    water_liters: number;
  }>;
  buildings: Array<{
    id: string;
    name: string;
    category: BuildingCategory;
    water_liters: number;
  }>;
}

export interface WaterSimulationResult {
  baseline_liters: number;
  projected_liters: number;
  saved_liters: number;
}

export interface EnvironmentMonitoringResponse {
  average_aqi: number;
  average_temperature_c: number;
  buildings: Array<{
    id: string;
    name: string;
    aqi: number;
    temperature_c: number;
    humidity_pct: number;
    status: BuildingStatus;
  }>;
}

export interface AIQueryResponse {
  answer: string;
  recommendations: string[];
  referenced_buildings: string[];
  source: "nexaverse-ai-engine" | "fallback";
}
