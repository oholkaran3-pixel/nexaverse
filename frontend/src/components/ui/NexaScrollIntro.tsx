import { useEffect, useRef, useState } from "react";
import { ArrowDown, Sparkles } from "lucide-react";

interface NexaScrollIntroProps {
  onSkipToContent: () => void;
}

const BEATS = [
  {
    label: "NexaVerse Digital Twin",
    title: "A different point of view.",
    subtitle: "Step inside an autonomous 3D smart-city command ecosystem.",
  },
  {
    label: "Unified Urban Telemetry",
    title: "Every watt, drop & breath.",
    subtitle: "Monitor simulated energy microgrids, water loops, and air quality in real time.",
  },
  {
    label: "Next-Gen Digital Experiences",
    title: "Intelligence at city scale.",
    subtitle: "Explore the 3D city, inspect live charts, and query Nexa AI.",
  },
];

export function NexaScrollIntro({ onSkipToContent }: NexaScrollIntroProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      const el = sectionRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const span = Math.max(1, el.offsetHeight - window.innerHeight);
      const p = Math.min(1, Math.max(0, -rect.top / span));
      setProgress(p);
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  const activeBeat = progress < 0.34 ? 0 : progress < 0.68 ? 1 : 2;
  const beat = BEATS[activeBeat];
  const scale = 1 + progress * 0.28;
  const glowOpacity = 0.25 + Math.sin(progress * Math.PI) * 0.45;

  return (
    <section
      ref={sectionRef}
      className="scroll-intro-run"
      aria-label="NexaVerse scroll introduction"
    >
      <div className="scroll-intro-stage">
        <div
          className="scroll-intro-backdrop"
          style={{ transform: `scale(${scale.toFixed(3)})` }}
          aria-hidden="true"
        >
          <div className="scroll-intro-orb orb-cyan" style={{ opacity: glowOpacity }} />
          <div className="scroll-intro-orb orb-purple" style={{ opacity: glowOpacity }} />
          <div className="scroll-intro-grid" />
        </div>

        <div className="scroll-intro-content">
          <div className="scroll-intro-badge">
            <Sparkles size={13} />
            <span>{beat.label}</span>
          </div>
          <h2 className="scroll-intro-title">{beat.title}</h2>
          <p className="scroll-intro-sub">{beat.subtitle}</p>

          <div className="scroll-intro-progress" aria-hidden="true">
            <div
              className="scroll-intro-progress-bar"
              style={{ width: `${Math.round(progress * 100)}%` }}
            />
          </div>
        </div>

        <div className="scroll-intro-footer">
          <span className="scroll-cue">
            <ArrowDown size={14} />
            <span>Scroll to explore</span>
          </span>
          <button type="button" className="btn-ghost-sm" onClick={onSkipToContent}>
            Skip Intro ↓
          </button>
        </div>
      </div>
    </section>
  );
}
