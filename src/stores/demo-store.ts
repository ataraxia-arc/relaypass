import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { Address, CheckoutIntent, SyncIntent } from "../domain/config";
import {
  createInitialState,
  dehydrateState,
  deleteDraft,
  duplicateDraft,
  generateResources,
  hydrateState,
  publishDraft,
  purchase,
  renew,
  retrySync,
  revoke,
  saveDraft,
  tick,
  type DemoState,
  type EngineResult,
} from "../domain/engine";
import type { DraftInput } from "../domain/validate";

interface DemoActions {
  purchase: (member: Address, passId: string) => EngineResult<{ operationId: string; version: number }>;
  renew: (member: Address, passId: string) => EngineResult<{ version: number; expiresAt: number }>;
  revoke: (actor: Address, member: Address, passId: string) => EngineResult<{ version: number }>;
  retrySync: (member: Address, passId: string) => EngineResult<{ version: number }>;
  generate: (member: Address, mode: "standard" | "premium") => EngineResult<{ balance: number; yielded: number }>;
  saveDraft: (issuer: Address, draftId: string | null, input: DraftInput) => ReturnType<typeof saveDraft>;
  deleteDraft: (issuer: Address, draftId: string) => ReturnType<typeof deleteDraft>;
  duplicateDraft: (issuer: Address, draftId: string) => ReturnType<typeof duplicateDraft>;
  publishDraft: (issuer: Address, draftId: string) => ReturnType<typeof publishDraft>;
  setNextSync: (intent: SyncIntent) => void;
  setNextCheckout: (intent: CheckoutIntent) => void;
  advanceDays: (days: number) => void;
  /** Move the demo clock to `deltaMs` after the next stored expiration. `0` is the exact boundary. */
  alignClockToExpiry: (deltaMs: number) => boolean;
  resetClock: () => void;
  tickNow: () => void;
  resetDemo: () => void;
}

export type DemoStore = DemoState & DemoActions;

function snapshot(state: DemoStore): DemoState {
  return {
    schemaVersion: state.schemaVersion,
    seq: state.seq,
    clockOffsetMs: state.clockOffsetMs,
    nextCheckout: state.nextCheckout,
    nextSync: state.nextSync,
    products: state.products,
    memberships: state.memberships,
    entitlements: state.entitlements,
    syncOps: state.syncOps,
    operations: state.operations,
    drafts: state.drafts,
    balances: state.balances,
  };
}

function nowOf(state: DemoState): number {
  return Date.now() + state.clockOffsetMs;
}

const memory = new Map<string, string>();

const storage = {
  getItem: (name: string) => {
    const raw = typeof localStorage === "undefined" ? memory.get(name) : localStorage.getItem(name);
    if (!raw) return null;
    try {
      const parsed = JSON.parse(raw) as { state: unknown; version?: number };
      return { state: hydrateState(parsed.state), version: parsed.version ?? 1 };
    } catch {
      return null;
    }
  },
  setItem: (name: string, value: { state: DemoState; version?: number }) => {
    const raw = JSON.stringify({ state: dehydrateState(value.state), version: value.version ?? 1 });
    if (typeof localStorage === "undefined") memory.set(name, raw);
    else localStorage.setItem(name, raw);
  },
  removeItem: (name: string) => {
    if (typeof localStorage === "undefined") memory.delete(name);
    else localStorage.removeItem(name);
  },
};

export const useDemoStore = create<DemoStore>()(
  persist(
    (set, get) => ({
      ...createInitialState(),
      purchase: (member, passId) => {
        const result = purchase(snapshot(get()), member, passId, nowOf(get()));
        set(result.state);
        return result;
      },
      renew: (member, passId) => {
        const result = renew(snapshot(get()), member, passId, nowOf(get()));
        set(result.state);
        return result;
      },
      revoke: (actor, member, passId) => {
        const result = revoke(snapshot(get()), actor, member, passId, nowOf(get()));
        set(result.state);
        return result;
      },
      retrySync: (member, passId) => {
        const result = retrySync(snapshot(get()), member, passId, nowOf(get()));
        set(result.state);
        return result;
      },
      generate: (member, mode) => {
        const result = generateResources(snapshot(get()), member, mode, nowOf(get()));
        set(result.state);
        return result;
      },
      saveDraft: (issuer, draftId, input) => {
        const result = saveDraft(snapshot(get()), issuer, draftId, input, nowOf(get()));
        set(result.state);
        return result;
      },
      deleteDraft: (issuer, draftId) => {
        const result = deleteDraft(snapshot(get()), issuer, draftId);
        set(result.state);
        return result;
      },
      duplicateDraft: (issuer, draftId) => {
        const result = duplicateDraft(snapshot(get()), issuer, draftId, nowOf(get()));
        set(result.state);
        return result;
      },
      publishDraft: (issuer, draftId) => {
        const result = publishDraft(snapshot(get()), issuer, draftId, nowOf(get()));
        set(result.state);
        return result;
      },
      setNextSync: (intent) => set({ nextSync: intent }),
      setNextCheckout: (intent) => set({ nextCheckout: intent }),
      advanceDays: (days) => set({ clockOffsetMs: get().clockOffsetMs + days * 86_400_000 }),
      alignClockToExpiry: (deltaMs) => {
        const state = get();
        const now = Date.now() + state.clockOffsetMs;
        const expirations = state.memberships.filter((membership) => !membership.revoked).map((membership) => membership.expiresAt);
        if (expirations.length === 0) return false;
        const upcoming = expirations.filter((expiresAt) => expiresAt >= now).sort((a, b) => a - b);
        const target = upcoming[0] ?? expirations.sort((a, b) => b - a)[0]!;
        set({ clockOffsetMs: target + deltaMs - Date.now() });
        return true;
      },
      resetClock: () => set({ clockOffsetMs: 0 }),
      tickNow: () => {
        const current = snapshot(get());
        const next = tick(current, nowOf(current));
        if (next !== current) set(next);
      },
      resetDemo: () => set(createInitialState()),
    }),
    {
      name: "etherpass-demo-v1",
      version: 1,
      storage,
      partialize: snapshot,
    },
  ),
);
