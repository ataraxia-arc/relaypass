import { useEffect, useState } from "react";
import { useAccount } from "wagmi";
import type { Address } from "../domain/config";
import { useDemoStore } from "../stores/demo-store";
import { useSession } from "../stores/session";

export function useHydrated() {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const mark = () => {
      if (useDemoStore.persist.hasHydrated() && useSession.persist.hasHydrated()) setReady(true);
    };
    mark();
    const stopDemo = useDemoStore.persist.onFinishHydration(mark);
    const stopSession = useSession.persist.onFinishHydration(mark);
    return () => {
      stopDemo();
      stopSession();
    };
  }, []);
  return ready;
}

export function useNow(interval = 1000) {
  const offset = useDemoStore((state) => state.clockOffsetMs);
  const [wall, setWall] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setWall(Date.now()), interval);
    return () => window.clearInterval(id);
  }, [interval]);
  return wall + offset;
}

export function useDemoClock() {
  const hydrated = useHydrated();
  useEffect(() => {
    if (!hydrated) return;
    useDemoStore.getState().tickNow();
    const id = window.setInterval(() => useDemoStore.getState().tickNow(), 500);
    return () => window.clearInterval(id);
  }, [hydrated]);
}

export function useActor() {
  const hydrated = useHydrated();
  const account = useAccount();
  const address = (account.address ?? null) as Address | null;
  const issuer = "0x7ccD0278e50E2aB1DD54021AE370f26ECDB210Ef";
  if (!hydrated) {
    return {
      ready: false,
      mode: "live" as "demo" | "live",
      address: null as Address | null,
      kind: "none" as const,
      label: "Loading",
      isIssuer: false,
    };
  }

  return {
    ready: true,
    mode: "live" as "demo" | "live",
    address,
    kind: address ? ("wallet" as const) : ("none" as const),
    label: address ? `${address.slice(0, 6)}…${address.slice(-4)}` : "No wallet",
    isIssuer: address?.toLowerCase() === issuer.toLowerCase(),
  };
}
