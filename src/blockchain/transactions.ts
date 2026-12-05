import type { Address } from "../domain/config.ts";

export type TxPhase =
  | "idle"
  | "preparing"
  | "wallet-disconnected"
  | "incorrect-network"
  | "switching-network"
  | "checking-balance"
  | "simulating"
  | "awaiting-approval"
  | "user-rejected"
  | "submitted"
  | "pending-confirmation"
  | "confirmed"
  | "reverted"
  | "replaced"
  | "cancelled"
  | "confirmation-delayed"
  | "rpc-unavailable"
  | "result-unknown";

export type TxEvent =
  | "prepare"
  | "disconnect"
  | "wrong-network"
  | "switch"
  | "check-balance"
  | "simulate"
  | "simulation-failed"
  | "request-approval"
  | "reject"
  | "submit"
  | "pending"
  | "confirm"
  | "revert"
  | "replace"
  | "cancel"
  | "delay"
  | "rpc-down"
  | "unknown"
  | "reset";

const NEXT: Record<TxEvent, TxPhase> = {
  prepare: "preparing",
  disconnect: "wallet-disconnected",
  "wrong-network": "incorrect-network",
  switch: "switching-network",
  "check-balance": "checking-balance",
  simulate: "simulating",
  "simulation-failed": "reverted",
  "request-approval": "awaiting-approval",
  reject: "user-rejected",
  submit: "submitted",
  pending: "pending-confirmation",
  confirm: "confirmed",
  revert: "reverted",
  replace: "replaced",
  cancel: "cancelled",
  delay: "confirmation-delayed",
  "rpc-down": "rpc-unavailable",
  unknown: "result-unknown",
  reset: "idle",
};

export function reduceTx(_phase: TxPhase, event: TxEvent): TxPhase {
  return NEXT[event];
}

export interface StoredOperation {
  id: string;
  kind: "purchase" | "renew" | "revoke" | "resync" | "standard" | "premium" | "withdraw" | "price" | "sale";
  chainId: number;
  account: Address;
  contractAddress: Address;
  deploymentId: string;
  passId: string;
  hash: `0x${string}`;
  submittedAt: number;
  phase: TxPhase;
}

export interface OperationStorage {
  getItem: (key: string) => string | null;
  setItem: (key: string, value: string) => void;
}

const STORAGE_KEY = "etherpass-live-ops-v1";

export function operationKey(record: Pick<StoredOperation, "account" | "deploymentId" | "chainId" | "hash">): string {
  return `${record.deploymentId}:${record.chainId}:${record.account.toLowerCase()}:${record.hash.toLowerCase()}`;
}

export function parseOperations(raw: string | null): StoredOperation[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isStoredOperation);
  } catch {
    return [];
  }
}

function isStoredOperation(value: unknown): value is StoredOperation {
  if (!value || typeof value !== "object") return false;
  const record = value as Partial<StoredOperation>;
  return (
    typeof record.id === "string" &&
    typeof record.kind === "string" &&
    typeof record.chainId === "number" &&
    typeof record.account === "string" &&
    typeof record.contractAddress === "string" &&
    typeof record.deploymentId === "string" &&
    typeof record.passId === "string" &&
    typeof record.hash === "string" &&
    /^0x[0-9a-fA-F]{64}$/.test(record.hash) &&
    typeof record.submittedAt === "number" &&
    typeof record.phase === "string"
  );
}

export function loadOperations(storage: OperationStorage, account: Address, deploymentId: string): StoredOperation[] {
  return parseOperations(storage.getItem(STORAGE_KEY)).filter(
    (item) => item.account.toLowerCase() === account.toLowerCase() && item.deploymentId === deploymentId,
  );
}

export function saveOperation(storage: OperationStorage, record: StoredOperation): void {
  const existing = parseOperations(storage.getItem(STORAGE_KEY)).filter((item) => operationKey(item) !== operationKey(record));
  storage.setItem(STORAGE_KEY, JSON.stringify([...existing, record]));
}

export function hashIsConfirmation(phase: TxPhase): boolean {
  return phase === "confirmed";
}
