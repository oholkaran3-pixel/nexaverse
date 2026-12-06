"""Data-driven AI Assistant engine for NexaVerse Smart Ecosystem."""

from typing import Any


def generate_ai_response(
    query: str,
    buildings: list[dict[str, Any]],
    building_id: str | None = None,
) -> dict[str, Any]:
    """Analyze live smart-city telemetry to answer user queries and provide recommendations."""
    q = query.lower().strip()
    if not buildings:
        return {
            "answer": "No building telemetry is currently available in the ecosystem.",
            "recommendations": ["Verify IoT sensor ingestion pipeline."],
            "referenced_buildings": [],
            "source": "fallback",
        }

    target_building = None
    if building_id:
        target_building = next((b for b in buildings if b["id"] == building_id), None)

    if target_building:
        b = target_building
        net_energy = round(b["energy_kwh"] - b["solar_generation_kw"], 1)
        recs = []
        if b["aqi"] > 50:
            recs.append(f"Activate high-efficiency air filtration in {b['name']} (current AQI: {b['aqi']}).")
        if b["energy_kwh"] > 1500:
            recs.append(f"Shift non-critical HVAC loads in {b['name']} to off-peak solar hours.")
        if b["water_liters"] > 10000:
            recs.append(f"Increase greywater recycling loop capacity at {b['name']}.")
        if not recs:
            recs.append(f"{b['name']} is operating within optimal parameters. Maintain current schedule.")
        return {
            "answer": (
                f"{b['name']} ({b['category']}) is currently '{b['status']}'. "
                f"Energy demand is {b['energy_kwh']} kWh with {b['solar_generation_kw']} kW solar generation "
                f"(net {net_energy} kWh), water usage is {b['water_liters']} L, and AQI is {b['aqi']}."
            ),
            "recommendations": recs,
            "referenced_buildings": [b["id"]],
            "source": "nexaverse-ai-engine",
        }

    total_energy = round(sum(b["energy_kwh"] for b in buildings), 1)
    total_solar = round(sum(b["solar_generation_kw"] for b in buildings), 1)
    total_water = round(sum(b["water_liters"] for b in buildings), 1)
    avg_aqi = round(sum(b["aqi"] for b in buildings) / len(buildings), 1)
    alert_buildings = [b for b in buildings if b["status"] == "alert"]
    highest_energy = max(buildings, key=lambda b: b["energy_kwh"])
    highest_water = max(buildings, key=lambda b: b["water_liters"])

    if "energy" in q or "solar" in q or "power" in q:
        solar_ratio = round((total_solar / total_energy) * 100, 1) if total_energy else 0.0
        return {
            "answer": (
                f"District energy demand is {total_energy} kWh with {total_solar} kW solar generation "
                f"({solar_ratio}% renewable offset). Highest consumer: {highest_energy['name']} ({highest_energy['energy_kwh']} kWh)."
            ),
            "recommendations": [
                f"Dispatch battery storage from Helios Solar Grid Hub to {highest_energy['name']}.",
                "Enable automated HVAC setback during peak tariff windows.",
            ],
            "referenced_buildings": [highest_energy["id"], "helios-grid-hub"],
            "source": "nexaverse-ai-engine",
        }

    if "water" in q or "leak" in q or "reclaim" in q:
        return {
            "answer": (
                f"Total ecosystem water consumption is {total_water} L. "
                f"Highest usage is at {highest_water['name']} ({highest_water['water_liters']} L)."
            ),
            "recommendations": [
                f"Route reclaimed greywater from AquaPulse Reclamation to {highest_water['name']}.",
                "Run acoustic leak-detection sweep on high-flow mains.",
            ],
            "referenced_buildings": [highest_water["id"], "aqua-pulse-plant"],
            "source": "nexaverse-ai-engine",
        }

    if "air" in q or "aqi" in q or "environment" in q or "alert" in q or "status" in q:
        alert_names = ", ".join(b["name"] for b in alert_buildings) if alert_buildings else "None"
        recs = [
            f"Prioritize ventilation & traffic-flow throttling near {b['name']} (AQI {b['aqi']})."
            for b in alert_buildings
        ] or ["All zones report acceptable air quality. Continue passive monitoring."]
        return {
            "answer": (
                f"Average district AQI is {avg_aqi}. Active alert zones: {alert_names}."
            ),
            "recommendations": recs,
            "referenced_buildings": [b["id"] for b in alert_buildings] or [buildings[0]["id"]],
            "source": "nexaverse-ai-engine",
        }

    return {
        "answer": (
            f"NexaVerse Ecosystem Summary: {len(buildings)} active smart buildings. "
            f"Total Energy: {total_energy} kWh | Solar: {total_solar} kW | Water: {total_water} L | Avg AQI: {avg_aqi}."
        ),
        "recommendations": [
            f"Inspect {highest_energy['name']} for peak energy optimization.",
            f"Monitor {alert_buildings[0]['name']} for elevated AQI." if alert_buildings else "Ecosystem operating nominally.",
        ],
        "referenced_buildings": [highest_energy["id"]],
        "source": "nexaverse-ai-engine",
    }
