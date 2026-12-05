import { Component, useEffect, useRef, useState, type ReactNode } from "react";
import type { PassVisual } from "./ether-pass-scene";

function PassFallback() {
  return (
    <div className="grid h-full place-items-center px-2" data-scene-fallback="" role="img" aria-label="The Ether Pass">
      <div className="spectral-pass h-52 w-full max-w-lg sm:h-64">
        <span className="spectral-pass-layer back" />
        <span className="spectral-pass-layer mid" />
        <span className="spectral-pass-layer front">
          <span className="spectral-pass-mark">etherpass.</span>
          <span className="spectral-pass-meta">Origin · Reactive · Destination</span>
        </span>
      </div>
    </div>
  );
}

class SceneBoundary extends Component<{ children: ReactNode; fallback: ReactNode; onError: () => void }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: Error) {
    console.error("Ether Pass scene failed", error);
    this.props.onError();
  }

  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

export function HeroCanvas({ visual = "available" }: { visual?: PassVisual }) {
  const host = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(true);
  const [reduced, setReduced] = useState(false);
  const [Scene, setScene] = useState<typeof import("./ether-pass-scene").EtherPassScene | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const node = host.current;
    if (!node) return;
    const observer = new IntersectionObserver(([entry]) => setVisible(entry?.isIntersecting ?? false), { threshold: 0.05 });
    observer.observe(node);
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const applyMotion = () => setReduced(motion.matches);
    applyMotion();
    motion.addEventListener("change", applyMotion);
    const onHide = () => setVisible((current) => (document.hidden ? false : current));
    document.addEventListener("visibilitychange", onHide);
    let cancelled = false;
    const webgl = (() => {
      try {
        const canvas = document.createElement("canvas");
        return Boolean(canvas.getContext("webgl2") || canvas.getContext("webgl"));
      } catch {
        return false;
      }
    })();
    if (!webgl) setFailed(true);
    else {
      import("./ether-pass-scene")
        .then((mod) => {
          if (!cancelled) setScene(() => mod.EtherPassScene);
        })
        .catch(() => {
          if (!cancelled) setFailed(true);
        });
    }
    return () => {
      cancelled = true;
      observer.disconnect();
      motion.removeEventListener("change", applyMotion);
      document.removeEventListener("visibilitychange", onHide);
    };
  }, []);

  const state = failed ? "fallback" : Scene ? "ready" : "pending";

  return (
    <div
      ref={host}
      className="hero-canvas relative h-[min(18rem,calc(100svh-12rem))] w-full sm:h-[min(24rem,calc(100svh-10rem))] lg:h-[min(32rem,calc(100svh-11rem))]"
      data-scene-role="product"
      data-scene-state={state}
      data-motion={reduced ? "reduced" : "full"}
      data-testid="ether-pass-scene"
    >
      {state === "ready" && Scene ? (
        <SceneBoundary fallback={<PassFallback />} onError={() => setFailed(true)}>
          <Scene visual={visual} paused={!visible || document.hidden} />
        </SceneBoundary>
      ) : (
        <PassFallback />
      )}
    </div>
  );
}
