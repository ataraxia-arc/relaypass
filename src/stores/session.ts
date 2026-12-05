import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { AppMode, DemoIdentity } from "../domain/config";

interface SessionState {
  mode: AppMode;
  demoIdentity: DemoIdentity["id"];
}

interface SessionStore extends SessionState {
  setMode: (mode: AppMode) => void;
  setDemoIdentity: (demoIdentity: DemoIdentity["id"]) => void;
}

function readSession(raw: string | null): { state: SessionState; version: number } | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as { state?: Partial<SessionState>; version?: number };
    const mode = parsed.state?.mode === "live" ? "live" : "demo";
    const identity = parsed.state?.demoIdentity;
    const demoIdentity = identity === "issuer" || identity === "other" ? identity : "member";
    return { state: { mode, demoIdentity }, version: parsed.version ?? 0 };
  } catch {
    return null;
  }
}

const storage = {
  getItem: (name: string) => {
    const raw = typeof localStorage === "undefined" ? null : localStorage.getItem(name);
    return readSession(raw);
  },
  setItem: (name: string, value: { state: SessionState; version?: number }) => {
    if (typeof localStorage === "undefined") return;
    localStorage.setItem(name, JSON.stringify(value));
  },
  removeItem: (name: string) => {
    if (typeof localStorage === "undefined") return;
    localStorage.removeItem(name);
  },
};

export const useSession = create<SessionStore>()(
  persist(
    (set) => ({
      mode: "demo",
      demoIdentity: "member",
      setMode: (mode) => set({ mode }),
      setDemoIdentity: (demoIdentity) => set({ demoIdentity }),
    }),
    { name: "etherpass-session-v1", storage },
  ),
);