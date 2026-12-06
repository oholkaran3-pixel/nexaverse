import { FormEvent, useState } from "react";
import { Bot, Droplets, Leaf, Send, Sparkles, Trash2, Wind, Zap } from "lucide-react";
import { DEMO_BUILDINGS } from "../data/cityData";
import type { Building } from "../types";

interface AIAssistantProps {
  buildings?: Building[];
  token?: string;
  selectedBuildingId?: string | null;
  onLogAction?: (message: string) => void;
}

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
  time: string;
  recommendations?: string[];
}

const SUGGESTED_QUESTIONS = [
  "What is the current total energy consumption and renewable share?",
  "Which building uses the most water right now?",
  "How is the air quality and environmental status?",
  "How can we improve smart city efficiency?",
];

function buildRuleBasedReply(question: string, buildings: Building[]): { text: string; recommendations: string[] } {
  const q = question.toLowerCase();
  const totalEnergy = buildings.reduce((s, b) => s + b.energy_kwh, 0);
  const totalSolar = buildings.reduce((s, b) => s + b.solar_generation_kw, 0);
  const renewablePct = totalEnergy > 0 ? Math.min(100, Math.round((totalSolar / totalEnergy) * 100)) : 0;
  const totalWater = buildings.reduce((s, b) => s + b.water_liters, 0);
  const avgAqi = buildings.length
    ? Math.round(buildings.reduce((s, b) => s + b.aqi, 0) / buildings.length)
    : 0;
  const avgTemp = buildings.length
    ? (buildings.reduce((s, b) => s + b.temperature_c, 0) / buildings.length).toFixed(1)
    : "0";

  const topEnergy = [...buildings].sort((a, b) => b.energy_kwh - a.energy_kwh)[0];
  const topWater = [...buildings].sort((a, b) => b.water_liters - a.water_liters)[0];
  const highestAqi = [...buildings].sort((a, b) => b.aqi - a.aqi)[0];

  if (q.includes("energy") || q.includes("power") || q.includes("solar") || q.includes("renewable")) {
    return {
      text: `Current simulated city energy demand is ${totalEnergy.toLocaleString()} kWh with ${totalSolar.toLocaleString()} kW of solar generation (${renewablePct}% renewable contribution). Highest consumer: ${topEnergy?.name ?? "N/A"} (${topEnergy?.energy_kwh ?? 0} kWh).`,
      recommendations: [
        `Shift non-critical loads at ${topEnergy?.name ?? "peak nodes"} to off-peak solar hours.`,
        "Increase battery dispatch from clean energy storage during 18:00–21:00.",
      ],
    };
  }

  if (q.includes("water") || q.includes("usage") || q.includes("conservation")) {
    return {
      text: `Total simulated water usage across ${buildings.length} smart nodes is ${totalWater.toLocaleString()} L. Highest water consumer is ${topWater?.name ?? "N/A"} at ${topWater?.water_liters.toLocaleString() ?? 0} L.`,
      recommendations: [
        `Enable closed-loop greywater recirculation at ${topWater?.name ?? "top consumer"}.`,
        "Maintain treatment plant pressure balancing to cut distribution loss.",
      ],
    };
  }

  if (q.includes("air") || q.includes("aqi") || q.includes("environment") || q.includes("temp") || q.includes("pollution")) {
    return {
      text: `Average simulated Air Quality Index is ${avgAqi} AQI (${avgAqi <= 50 ? "Good" : "Moderate"}) with an average temperature of ${avgTemp}°C. Highest localized AQI is at ${highestAqi?.name ?? "N/A"} (${highestAqi?.aqi ?? 0} AQI).`,
      recommendations: [
        `Boost smart-ventilation filtration at ${highestAqi?.name ?? "industrial nodes"}.`,
        "Continue green-corridor monitoring via environmental observatory nodes.",
      ],
    };
  }

  return {
    text: `NexaVerse Demo Summary: ${buildings.length} active smart nodes | ${totalEnergy.toLocaleString()} kWh energy (${renewablePct}% renewable) | ${totalWater.toLocaleString()} L water | ${avgAqi} AQI. Ask about energy, water, air quality, or conservation!`,
    recommendations: [
      "Target 80% renewable share by expanding rooftop solar on commercial hubs.",
      `Review ${topEnergy?.name ?? "peak nodes"} for combined energy and water optimization.`,
    ],
  };
}

const WELCOME_MSG: ChatMessage = {
  id: "welcome",
  role: "assistant",
  time: "Now",
  text: "Hello! I am Nexa AI (Rule-Based Demo Assistant). I analyze your live simulated smart-city telemetry. Ask me about energy, water, air quality, or resource conservation.",
};

export function AIAssistant({ buildings = DEMO_BUILDINGS, onLogAction }: AIAssistantProps) {
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([WELCOME_MSG]);

  const totalEnergy = buildings.reduce((s, b) => s + b.energy_kwh, 0);
  const totalSolar = buildings.reduce((s, b) => s + b.solar_generation_kw, 0);
  const renewablePct = totalEnergy > 0 ? Math.min(100, Math.round((totalSolar / totalEnergy) * 100)) : 0;
  const totalWater = buildings.reduce((s, b) => s + b.water_liters, 0);
  const avgAqi = buildings.length
    ? Math.round(buildings.reduce((s, b) => s + b.aqi, 0) / buildings.length)
    : 0;

  const sendQuestion = (questionText: string) => {
    const trimmed = questionText.trim();
    if (!trimmed) return;
    const now = new Date().toTimeString().slice(0, 5);
    const reply = buildRuleBasedReply(trimmed, buildings);
    setMessages((prev) => [
      ...prev,
      { id: `u-${Date.now()}`, role: "user", time: now, text: trimmed },
      {
        id: `a-${Date.now() + 1}`,
        role: "assistant",
        time: now,
        text: reply.text,
        recommendations: reply.recommendations,
      },
    ]);
    setInput("");
    onLogAction?.(`Nexa AI answered: "${trimmed.slice(0, 42)}${trimmed.length > 42 ? "…" : ""}"`);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    sendQuestion(input);
  };

  return (
    <div className="ai-panel">
      <div className="ai-header">
        <div className="ai-title-group">
          <div className="ai-avatar">
            <Bot size={20} />
          </div>
          <div>
            <h2>Nexa AI Assistant</h2>
            <p>Rule-based demo assistant • Powered by live simulated city telemetry</p>
          </div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
          <span className="demo-pill">Demo Engine</span>
          <button
            type="button"
            className="btn-ghost-sm"
            onClick={() => setMessages([WELCOME_MSG])}
            aria-label="Clear chat"
            title="Clear chat"
          >
            <Trash2 size={15} />
          </button>
        </div>
      </div>

      <div className="ai-telemetry-strip" aria-label="Live telemetry context">
        <span><Zap size={14} /> {totalEnergy.toLocaleString()} kWh</span>
        <span><Leaf size={14} /> {renewablePct}% Renewable</span>
        <span><Droplets size={14} /> {totalWater.toLocaleString()} L</span>
        <span><Wind size={14} /> {avgAqi} AQI</span>
      </div>

      <div className="ai-suggestions" aria-label="Suggested questions">
        {SUGGESTED_QUESTIONS.map((q) => (
          <button
            key={q}
            type="button"
            className="suggestion-chip"
            onClick={() => sendQuestion(q)}
          >
            <Sparkles size={13} />
            <span>{q}</span>
          </button>
        ))}
      </div>

      <div className="ai-messages" role="log" aria-live="polite">
        {messages.map((msg) => (
          <div key={msg.id} className={`chat-bubble ${msg.role}`}>
            <p>{msg.text}</p>
            {msg.recommendations && msg.recommendations.length > 0 && (
              <ul className="ai-recs">
                {msg.recommendations.map((rec) => (
                  <li key={rec}>{rec}</li>
                ))}
              </ul>
            )}
            <span className="chat-time">{msg.time}</span>
          </div>
        ))}
      </div>

      <form onSubmit={handleSubmit} className="ai-input-row">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask Nexa AI about energy, water, AQI, or efficiency..."
          aria-label="Ask Nexa AI"
        />
        <button type="submit" className="btn-primary-neon">
          <Send size={16} />
          <span>Send</span>
        </button>
      </form>
    </div>
  );
}
