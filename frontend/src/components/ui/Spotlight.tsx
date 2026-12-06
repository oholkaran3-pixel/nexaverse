import { useCallback, useEffect, useRef, useState } from "react";

interface SpotlightProps {
  className?: string;
  size?: number;
}

export function Spotlight({ className = "", size = 280 }: SpotlightProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const [hovered, setHovered] = useState(false);

  const handleMouseMove = useCallback((e: MouseEvent) => {
    const parent = ref.current?.parentElement;
    if (!parent) return;
    const rect = parent.getBoundingClientRect();
    setPos({ x: e.clientX - rect.left, y: e.clientY - rect.top });
  }, []);

  useEffect(() => {
    const parent = ref.current?.parentElement;
    if (!parent) return;
    const onEnter = () => setHovered(true);
    const onLeave = () => setHovered(false);
    parent.addEventListener("mousemove", handleMouseMove);
    parent.addEventListener("mouseenter", onEnter);
    parent.addEventListener("mouseleave", onLeave);
    return () => {
      parent.removeEventListener("mousemove", handleMouseMove);
      parent.removeEventListener("mouseenter", onEnter);
      parent.removeEventListener("mouseleave", onLeave);
    };
  }, [handleMouseMove]);

  return (
    <div
      ref={ref}
      aria-hidden="true"
      className={`spotlight-glow ${hovered ? "visible" : ""} ${className}`}
      style={{
        width: size,
        height: size,
        left: pos.x - size / 2,
        top: pos.y - size / 2,
      }}
    />
  );
}
