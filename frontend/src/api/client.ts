import type {
  AIQueryResponse,
  AuthResponse,
  Building,
  EnergyMonitoringResponse,
  EnergySimulationResult,
  EnvironmentMonitoringResponse,
  User,
  WaterMonitoringResponse,
  WaterSimulationResult,
} from "../types";

const API_BASE = "/api";

async function request<T>(path: string, options: RequestInit = {}, token?: string | null): Promise<T> {
  const headers = new Headers(options.headers);
  if (!headers.has("Content-Type") && !(options.body instanceof FormData)) {
    headers.set("Content-Type", "application/json");
  }
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  const res = await fetch(`${API_BASE}${path}`, { ...options, headers });
  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const data = (await res.json()) as { detail?: string | Array<{ msg?: string }> };
      if (typeof data.detail === "string") {
        message = data.detail;
      } else if (Array.isArray(data.detail) && data.detail[0]?.msg) {
        message = data.detail[0].msg;
      }
    } catch {
      // keep default message
    }
    throw new Error(message);
  }
  return (await res.json()) as T;
}

export const api = {
  register: (name: string, email: string, password: string) =>
    request<AuthResponse>("/auth/register", {
      method: "POST",
      body: JSON.stringify({ name, email, password }),
    }),

  login: (email: string, password: string) =>
    request<AuthResponse>("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    }),

  logout: (token: string) =>
    request<{ message: string }>("/auth/logout", { method: "POST" }, token),

  me: (token: string) => request<User>("/auth/me", {}, token),

  getBuildings: (token: string, category = "all") =>
    request<Building[]>(`/buildings?category=${encodeURIComponent(category)}`, {}, token),

  getEnergy: (token: string, category = "all") =>
    request<EnergyMonitoringResponse>(`/monitoring/energy?category=${encodeURIComponent(category)}`, {}, token),

  simulateEnergy: (token: string, solar_boost_pct: number, hvac_optimization_pct: number, building_id?: string) =>
    request<EnergySimulationResult>(
      "/monitoring/energy/simulate",
      {
        method: "POST",
        body: JSON.stringify({ solar_boost_pct, hvac_optimization_pct, building_id: building_id || null }),
      },
      token
    ),

  getWater: (token: string, category = "all") =>
    request<WaterMonitoringResponse>(`/monitoring/water?category=${encodeURIComponent(category)}`, {}, token),

  simulateWater: (token: string, recycling_rate_pct: number, leak_reduction_pct: number, building_id?: string) =>
    request<WaterSimulationResult>(
      "/monitoring/water/simulate",
      {
        method: "POST",
        body: JSON.stringify({ recycling_rate_pct, leak_reduction_pct, building_id: building_id || null }),
      },
      token
    ),

  getEnvironment: (token: string) =>
    request<EnvironmentMonitoringResponse>("/monitoring/environment", {}, token),

  queryAI: (token: string, query: string, building_id?: string) =>
    request<AIQueryResponse>(
      "/ai/query",
      {
        method: "POST",
        body: JSON.stringify({ query, building_id: building_id || null }),
      },
      token
    ),

  exportReport: async (token: string, format: "json" | "csv"): Promise<Blob> => {
    const res = await fetch(`${API_BASE}/reports/export?format=${format}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) {
      throw new Error("Failed to export report");
    }
    return await res.blob();
  },
};
