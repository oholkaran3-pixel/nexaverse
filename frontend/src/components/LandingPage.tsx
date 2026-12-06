import { useEffect, useRef, useState } from "react";
import {
  Activity,
  Bot,
  Building2,
  Droplets,
  Globe,
  Leaf,
  Sparkles,
  Zap,
  ArrowRight,
  LayoutDashboard,
} from "lucide-react";
import { Card } from "./ui/Card";
import { NexaScrollIntro } from "./ui/NexaScrollIntro";
import { Spotlight } from "./ui/Spotlight";

interface LandingPageProps {
  onExploreCity: () => void;
  onOpenDashboard: () => void;
  onOpenAuth: () => void;
  userName?: string | null;
}

export function LandingPage({
  onExploreCity,
  onOpenDashboard,
  onOpenAuth,
  userName,
}: LandingPageProps) {
  const featuresRef = useRef<HTMLElement>(null);
  const mainRef = useRef<HTMLElement>(null);
  const [featuresVisible, setFeaturesVisible] = useState(false);

  useEffect(() => {
    const el = featuresRef.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setFeaturesVisible(true);
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setFeaturesVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.15 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const features = [
    {
      icon: Building2,
      title: "Interactive 3D Smart City",
      description:
        "Explore residential, commercial, industrial, energy, water, and environmental nodes in a live Three.js digital twin.",
      accent: "cyan",
    },
    {
      icon: Zap,
      title: "Energy & Microgrid AI",
      description:
        "Monitor real-time simulated consumption, solar generation, renewable share, and automated load-balancing.",
      accent: "purple",
    },
    {
      icon: Droplets,
      title: "Water & Environment",
      description:
        "Track closed-loop water treatment, urban AQI, temperature, humidity, and conservation recommendations.",
      accent: "blue",
    },
    {
      icon: Bot,
      title: "Nexa AI Assistant",
      description:
        "Query city telemetry using our rule-based demo assistant powered by live simulated ecosystem metrics.",
      accent: "cyan",
    },
  ];

  return (
    <div className="landing-shell">
      <header className="landing-nav">
        <div className="brand-mark">
          <div className="brand-orb" aria-hidden="true">
            <Globe size={20} />
          </div>
          <div>
            <span className="brand-name">NexaVerse</span>
            <span className="brand-tag">3D AI Smart Ecosystem</span>
          </div>
        </div>

        <nav className="landing-nav-actions" aria-label="Landing navigation">
          <button type="button" className="btn-ghost" onClick={onExploreCity}>
            3D City
          </button>
          <button type="button" className="btn-ghost" onClick={onOpenDashboard}>
            Dashboard
          </button>
          <button type="button" className="btn-outline-neon" onClick={onOpenAuth}>
            {userName ? `Profile (${userName})` : "Demo Login"}
          </button>
        </nav>
      </header>

      <NexaScrollIntro
        onSkipToContent={() => mainRef.current?.scrollIntoView({ behavior: "smooth" })}
      />

      <main ref={mainRef} className="landing-main">
        <section className="hero-section">
          <div className="hero-copy animate-fade-up">
            <div className="hero-badge">
              <Sparkles size={14} />
              <span>Next-Gen Digital Experiences • Simulated Digital Twin</span>
            </div>
            <h1 className="hero-title">
              Command the Future of{" "}
              <span className="neon-gradient-text">Autonomous Smart Cities</span>
            </h1>
            <p className="hero-subtitle">
              NexaVerse unifies an interactive 3D urban digital twin, real-time simulated
              energy &amp; water telemetry, environmental monitoring, and an intelligent
              city assistant in one holographic command center.
            </p>
            <div className="hero-cta-row">
              <button type="button" className="btn-primary-neon" onClick={onExploreCity}>
                <Globe size={18} />
                <span>Explore 3D City</span>
                <ArrowRight size={16} />
              </button>
              <button type="button" className="btn-secondary-glass" onClick={onOpenDashboard}>
                <LayoutDashboard size={18} />
                <span>Open Dashboard</span>
              </button>
            </div>
            <div className="hero-stats-strip">
              <div className="hero-stat">
                <strong>6</strong>
                <span>Smart Nodes</span>
              </div>
              <div className="hero-stat">
                <strong>72.4%</strong>
                <span>Renewable Grid (Demo)</span>
              </div>
              <div className="hero-stat">
                <strong>29 AQI</strong>
                <span>Air Quality (Good)</span>
              </div>
              <div className="hero-stat">
                <strong>94/100</strong>
                <span>City Efficiency</span>
              </div>
            </div>
          </div>

          <div className="hero-visual" aria-hidden="true">
            <Card className="holo-city-card">
              <Spotlight size={320} />
              <div className="holo-scanline" />
              <div className="holo-rings">
                <div className="holo-ring ring-1" />
                <div className="holo-ring ring-2" />
              </div>
              <div className="holo-towers">
                <div className="holo-tower t1" />
                <div className="holo-tower t2" />
                <div className="holo-tower t3" />
                <div className="holo-tower t4" />
                <div className="holo-tower t5" />
              </div>
              <div className="holo-floating-pill pill-top">
                <Activity size={14} />
                <span>Grid Sync: Optimal</span>
              </div>
              <div className="holo-floating-pill pill-bottom">
                <Leaf size={14} />
                <span>Zero-Carbon Target: 72%</span>
              </div>
            </Card>
          </div>
        </section>

        <section
          ref={featuresRef}
          className={`features-section scroll-reveal ${featuresVisible ? "is-visible" : ""}`}
          aria-label="Core capabilities"
        >
          <div className="section-heading">
            <h2>Ecosystem Modules</h2>
            <p>
              Built for rapid urban intelligence. All telemetry uses clearly labeled
              simulated demo data.
            </p>
          </div>
          <div className="features-grid">
            {features.map((feat, idx) => {
              const Icon = feat.icon;
              return (
                <article
                  key={feat.title}
                  className={`feature-card accent-${feat.accent}`}
                  style={{ transitionDelay: `${idx * 90}ms` }}
                >
                  <div className="feature-icon-wrap">
                    <Icon size={22} />
                  </div>
                  <h3>{feat.title}</h3>
                  <p>{feat.description}</p>
                </article>
              );
            })}
          </div>
        </section>
      </main>
    </div>
  );
}
