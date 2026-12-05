export type LiveErrorCode =
  | "NOT_CONFIGURED"
  | "UNAVAILABLE"
  | "WRONG_NETWORK"
  | "REJECTED"
  | "REVERTED"
  | "UNAUTHORIZED"
  | "INSUFFICIENT"
  | "UNKNOWN";

export function translateChainError(error: unknown): { code: LiveErrorCode; message: string } {
  const text = error instanceof Error ? error.message : String(error);
  const lower = text.toLowerCase();
  if (lower.includes("user rejected") || lower.includes("user denied") || lower.includes("rejected the request")) {
    return { code: "REJECTED", message: "The wallet rejected the request. No transaction was submitted." };
  }
  if (lower.includes("insufficient funds") || lower.includes("insufficient")) {
    return { code: "INSUFFICIENT", message: "The wallet does not have enough of the native token for this action." };
  }
  if (lower.includes("unauthorized") || lower.includes("premiumaccessrequired")) {
    return { code: "UNAUTHORIZED", message: "The contract rejected the caller." };
  }
  if (lower.includes("chain") && lower.includes("mismatch")) {
    return { code: "WRONG_NETWORK", message: "The wallet is on a different network from this action." };
  }
  if (lower.includes("revert") || lower.includes("execution reverted")) {
    return { code: "REVERTED", message: "The contract reverted the transaction." };
  }
  if (lower.includes("timeout") || lower.includes("failed to fetch") || lower.includes("network")) {
    return { code: "UNAVAILABLE", message: "The network did not respond. Nothing was marked successful." };
  }
  return { code: "UNKNOWN", message: "The action could not be completed." };
}
