import { Canvas, useFrame } from "@react-three/fiber";
import { RoundedBox, Environment, Lightformer } from "@react-three/drei";
import { Bloom, EffectComposer } from "@react-three/postprocessing";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";

export type PassVisual = "available" | "activating" | "active" | "expired" | "revoked";

function FacePlate({ quiet }: { quiet: boolean }) {
  const texture = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 1280;
    canvas.height = 800;
    const context = canvas.getContext("2d");
    if (!context) return null;
    context.clearRect(0, 0, 1280, 800);
    context.fillStyle = quiet ? "rgba(232,234,240,0.72)" : "rgba(245,247,250,0.92)";
    context.font = "600 92px Inter Tight, Inter, sans-serif";
    context.fillText("etherpass.", 88, 390);
    context.fillStyle = quiet ? "rgba(167,170,183,0.8)" : "rgba(3,242,216,0.95)";
    context.font = "500 28px Inter, sans-serif";
    context.fillText("ORIGIN", 90, 470);
    context.fillStyle = quiet ? "rgba(167,170,183,0.55)" : "rgba(63,102,237,0.95)";
    context.fillText("REACTIVE", 280, 470);
    context.fillStyle = quiet ? "rgba(167,170,183,0.4)" : "rgba(225,92,194,0.95)";
    context.fillText("DESTINATION", 520, 470);
    const map = new THREE.CanvasTexture(canvas);
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 8;
    return map;
  }, [quiet]);
  if (!texture) return null;
  return (
    <mesh position={[0, 0, 0.045]}>
      <planeGeometry args={[1.92, 1.2]} />
      <meshBasicMaterial map={texture} transparent toneMapped={false} />
    </mesh>
  );
}

function Sheet({
  color,
  position,
  quiet,
  face,
}: {
  color: string;
  position: [number, number, number];
  quiet: boolean;
  face?: boolean;
}) {
  return (
    <group position={position}>
      <RoundedBox args={[2.28, 1.42, 0.055]} radius={0.09} smoothness={6} castShadow>
        <meshPhysicalMaterial
          color={quiet ? "#9aa1b2" : color}
          emissive={quiet ? "#1c1f28" : color}
          emissiveIntensity={quiet ? 0.05 : face ? 0.22 : 0.55}
          metalness={0.22}
          roughness={0.14}
          transmission={quiet ? 0.08 : face ? 0.42 : 0.5}
          thickness={0.45}
          ior={1.45}
          iridescence={quiet ? 0 : 1}
          iridescenceIOR={1.35}
          iridescenceThicknessRange={quiet ? [0, 0] : [80, 420]}
          clearcoat={1}
          clearcoatRoughness={0.08}
          transparent
          opacity={0.96}
        />
      </RoundedBox>
      <mesh position={[0, 0, 0]}>
        <boxGeometry args={[2.3, 1.44, 0.008]} />
        <meshStandardMaterial color={quiet ? "#6d7382" : "#e7ebf3"} metalness={0.92} roughness={0.22} />
      </mesh>
      {face ? <FacePlate quiet={quiet} /> : null}
    </group>
  );
}

function EtherPassObject({ visual, reduced }: { visual: PassVisual; reduced: boolean }) {
  const group = useRef<THREE.Group>(null);
  const pointer = useRef({ x: 0, y: 0 });
  const quiet = visual === "expired" || visual === "revoked";
  const live = visual === "active" || visual === "activating";

  useEffect(() => {
    if (reduced) return;
    const onMove = (event: PointerEvent) => {
      pointer.current.y = (event.clientX / window.innerWidth - 0.5) * 0.34;
      pointer.current.x = (event.clientY / window.innerHeight - 0.5) * 0.16;
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, [reduced]);

  useFrame(({ clock }) => {
    const node = group.current;
    if (!node) return;
    const t = clock.elapsedTime;
    const breathe = reduced ? 0 : Math.sin(t * 0.7) * 0.045;
    const split = reduced ? 0 : live ? 0.06 + Math.sin(t * 1.2) * 0.02 : Math.sin(t * 0.55) * 0.02;
    const targetX = reduced ? -0.18 : -0.2 + pointer.current.x;
    const targetY = reduced ? 0.42 : 0.48 + pointer.current.y;
    node.rotation.x += (targetX - node.rotation.x) * 0.07;
    node.rotation.y += (targetY - node.rotation.y) * 0.07;
    node.position.y += (breathe - node.position.y) * 0.08;
    const sheets = node.children;
    const offsets = [
      [-0.28, 0.12, -0.42 - split],
      [-0.04, 0.02, -0.02],
      [0.22, -0.08, 0.4 + split],
    ];
    sheets.forEach((sheet, index) => {
      const next = offsets[index];
      if (!next) return;
      sheet.position.x += (next[0]! - sheet.position.x) * 0.08;
      sheet.position.y += (next[1]! - sheet.position.y) * 0.08;
      sheet.position.z += (next[2]! - sheet.position.z) * 0.08;
    });
  });

  return (
    <group ref={group} rotation={[-0.18, 0.46, 0.02]}>
      <Sheet color="#E15CC2" position={[-0.28, 0.12, -0.42]} quiet={quiet} />
      <Sheet color="#7A61E9" position={[-0.04, 0.02, -0.02]} quiet={quiet} />
      <Sheet color="#03F2D8" position={[0.22, -0.08, 0.4]} quiet={quiet} face />
    </group>
  );
}

export function EtherPassScene({ visual = "available", paused = false }: { visual?: PassVisual; paused?: boolean }) {
  const [mobile, setMobile] = useState(false);
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const width = window.matchMedia("(max-width: 768px)");
    const apply = () => {
      const stored = window.localStorage.getItem("etherpass-motion") === "reduce";
      setReduced(motion.matches || stored);
      setMobile(width.matches);
    };
    apply();
    motion.addEventListener("change", apply);
    width.addEventListener("change", apply);
    window.addEventListener("etherpass-motion", apply);
    return () => {
      motion.removeEventListener("change", apply);
      width.removeEventListener("change", apply);
      window.removeEventListener("etherpass-motion", apply);
    };
  }, []);

  const quiet = visual === "expired" || visual === "revoked";

  return (
    <Canvas
      dpr={mobile ? [1, 1.25] : [1, 1.5]}
      camera={{ position: [0, 0.05, 5.7], fov: 30 }}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      frameloop={paused || reduced ? "demand" : "always"}
      style={{ width: "100%", height: "100%", background: "transparent" }}
    >
      <ambientLight intensity={0.55} />
      <directionalLight position={[4.2, 5.4, 6]} intensity={2.1} color="#f7f8fb" />
      <directionalLight position={[-4.5, 1.2, 2.4]} intensity={quiet ? 0.05 : 1.15} color="#02CFEC" />
      <directionalLight position={[3.2, -1.4, 3.2]} intensity={quiet ? 0.05 : 0.85} color="#B05ED9" />
      <spotLight position={[0, 3.2, 2.4]} angle={0.55} penumbra={0.8} intensity={quiet ? 0.2 : 1.4} color="#F5F7FA" />
      {!mobile && !reduced ? (
        <Environment resolution={128} environmentIntensity={0.65}>
          <Lightformer form="rect" intensity={2} position={[0, 2.4, 2]} scale={[5, 2, 1]} color="#f5f7fa" />
          <Lightformer form="rect" intensity={1.4} position={[-3.2, 0.6, 1]} scale={[2, 3, 1]} color="#02CFEC" />
          <Lightformer form="rect" intensity={1.1} position={[3.2, -0.2, 1]} scale={[2, 3, 1]} color="#E15CC2" />
        </Environment>
      ) : null}
      <EtherPassObject visual={visual} reduced={reduced} />
      {!mobile && !reduced ? (
        <EffectComposer enableNormalPass={false} multisampling={0}>
          <Bloom intensity={0.18} luminanceThreshold={0.82} mipmapBlur />
        </EffectComposer>
      ) : null}
    </Canvas>
  );
}
