import { useState } from "react";
import { Canvas } from "@react-three/fiber";
import { Html, OrbitControls } from "@react-three/drei";
import type { Building } from "../types";

interface CityScene3DProps {
  buildings: Building[];
  selectedId: string | null;
  onSelectBuilding: (id: string) => void;
}

const CATEGORY_COLOR: Record<string, string> = {
  residential: "#60a5fa",
  transit: "#a855f7",
  research: "#f59e0b",
  energy: "#22d3ee",
  water: "#38bdf8",
};

function isWebGLAvailable(): boolean {
  try {
    const canvas = document.createElement("canvas");
    return !!(
      window.WebGLRenderingContext &&
      (canvas.getContext("webgl") || canvas.getContext("experimental-webgl"))
    );
  } catch {
    return false;
  }
}

function SmartTree({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.35, 0]}>
        <cylinderGeometry args={[0.1, 0.14, 0.7, 6]} />
        <meshStandardMaterial color="#475569" />
      </mesh>
      <mesh position={[0, 1.0, 0]}>
        <coneGeometry args={[0.55, 1.1, 6]} />
        <meshStandardMaterial color="#10b981" emissive="#059669" emissiveIntensity={0.2} />
      </mesh>
    </group>
  );
}

function SmartBuildingMesh({
  building,
  isSelected,
  onSelect,
}: {
  building: Building;
  isSelected: boolean;
  onSelect: () => void;
}) {
  const [hovered, setHovered] = useState(false);
  const baseColor = CATEGORY_COLOR[building.category] ?? "#38bdf8";
  const h = Math.max(2.2, building.height);

  return (
    <group
      position={[building.position_x, 0, building.position_z]}
      onClick={(e) => {
        e.stopPropagation();
        onSelect();
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHovered(true);
      }}
      onPointerOut={() => setHovered(false)}
    >
      {/* Main structure */}
      <mesh position={[0, h / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[2.2, h, 2.2]} />
        <meshStandardMaterial
          color={isSelected ? "#ffffff" : baseColor}
          emissive={baseColor}
          emissiveIntensity={isSelected ? 0.65 : hovered ? 0.45 : 0.2}
          metalness={0.55}
          roughness={0.25}
        />
      </mesh>

      {/* Rooftop neon crown */}
      <mesh position={[0, h + 0.12, 0]}>
        <boxGeometry args={[1.6, 0.2, 1.6]} />
        <meshStandardMaterial
          color="#22d3ee"
          emissive="#22d3ee"
          emissiveIntensity={isSelected ? 1.2 : 0.5}
        />
      </mesh>

      {/* Selection ring */}
      {isSelected && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.04, 0]}>
          <ringGeometry args={[1.6, 1.95, 32]} />
          <meshBasicMaterial color="#22d3ee" />
        </mesh>
      )}

      {/* Floating building name label */}
      <Html
        position={[0, h + 0.9, 0]}
        center
        distanceFactor={18}
        style={{ pointerEvents: "none" }}
      >
        <div className={`city-3d-label ${isSelected ? "selected" : ""}`}>
          <span>{building.name}</span>
          <small>{building.energy_kwh} kWh</small>
        </div>
      </Html>
    </group>
  );
}

export function CityScene3D({ buildings, selectedId, onSelectBuilding }: CityScene3DProps) {
  const [webglOk] = useState(() => isWebGLAvailable());

  if (!webglOk) {
    return (
      <div className="webgl-fallback">
        <h3>3D WebGL Unavailable</h3>
        <p>
          Your browser or device does not support WebGL. Switch to the{" "}
          <strong>2D City Map</strong> view above to inspect and select all{" "}
          {buildings.length} smart-city nodes.
        </p>
      </div>
    );
  }

  const treePositions: Array<[number, number, number]> = [
    [-9.5, 0, -8],
    [-9.5, 0, 0],
    [-9.5, 0, 8],
    [9.5, 0, -8],
    [9.5, 0, 0],
    [9.5, 0, 8],
    [-3, 0, -0.8],
    [3, 0, -0.8],
  ];

  return (
    <div className="city-canvas-wrap" aria-label="Interactive 3D Smart City">
      <Canvas camera={{ position: [12, 11, 14], fov: 45 }} shadows>
        <color attach="background" args={["#050816"]} />
        <fog attach="fog" args={["#050816", 18, 42]} />

        <ambientLight intensity={0.55} />
        <directionalLight position={[10, 18, 10]} intensity={1.1} color="#e0f2fe" castShadow />
        <pointLight position={[-6, 8, -4]} intensity={1.2} color="#a855f7" />
        <pointLight position={[6, 8, 4]} intensity={1.2} color="#22d3ee" />

        {/* Ground plane */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]} receiveShadow>
          <planeGeometry args={[32, 26]} />
          <meshStandardMaterial color="#0b1124" roughness={0.85} metalness={0.2} />
        </mesh>

        {/* Grid helper */}
        <gridHelper args={[32, 32, "#1e293b", "#111827"]} position={[0, 0.01, 0]} />

        {/* Roads */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, -0.5]}>
          <planeGeometry args={[28, 2.2]} />
          <meshStandardMaterial color="#1e293b" roughness={0.7} />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-3, 0.02, 0]}>
          <planeGeometry args={[1.6, 20]} />
          <meshStandardMaterial color="#1e293b" roughness={0.7} />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[3, 0.02, 0]}>
          <planeGeometry args={[1.6, 20]} />
          <meshStandardMaterial color="#1e293b" roughness={0.7} />
        </mesh>

        {/* Trees */}
        {treePositions.map((pos, idx) => (
          <SmartTree key={idx} position={pos} />
        ))}

        {/* Smart Buildings */}
        {buildings.map((bld) => (
          <SmartBuildingMesh
            key={bld.id}
            building={bld}
            isSelected={bld.id === selectedId}
            onSelect={() => onSelectBuilding(bld.id)}
          />
        ))}

        <OrbitControls
          enablePan
          enableZoom
          enableRotate
          maxPolarAngle={Math.PI / 2.15}
          minDistance={7}
          maxDistance={28}
        />
      </Canvas>
    </div>
  );
}
