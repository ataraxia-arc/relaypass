import {
  WaitForTransactionReceiptTimeoutError,
  type Address,
  type Hash,
  type Hex,
  type PublicClient,
} from "viem";

export interface SettlementIntent {
  from: Address;
  to: Address;
  input: Hex;
  value: bigint;
  nonce: number;
}

export type Settlement =
  | { ok: true; phase: "confirmed"; hash: Hash; replacement: "none" | "repriced" }
  | {
      ok: false;
      phase: "reverted" | "cancelled" | "replaced" | "confirmation-delayed" | "result-unknown" | "rpc-unavailable";
      hash: Hash;
      message: string;
    };

/**
 * A successful receipt for a different calldata, recipient, or a cancellation
 * is not a successful membership action. A timeout does not resubmit.
 */
export async function settleReceipt(client: PublicClient, hash: Hash, intent: SettlementIntent): Promise<Settlement> {
  const noted: { current: { reason: string; hash: Hash; status: string } | null } = { current: null };
  try {
    const receipt = await client.waitForTransactionReceipt({
      hash,
      timeout: 12_000,
      retryCount: 8,
      checkReplacement: true,
      replacement: {
        from: intent.from,
        nonce: intent.nonce,
        to: intent.to,
        input: intent.input,
        value: intent.value,
      },
      onReplaced(response) {
        noted.current = {
          reason: response.reason,
          hash: response.transaction.hash,
          status: response.transactionReceipt.status,
        };
      },
    });
    if (noted.current) return verdict(noted.current.reason, noted.current.status, noted.current.hash);
    if (receipt.status !== "success") {
      return { ok: false, phase: "reverted", hash, message: "The transaction reverted." };
    }
    return { ok: true, phase: "confirmed", hash, replacement: "none" };
  } catch (error) {
    if (error instanceof WaitForTransactionReceiptTimeoutError) {
      return {
        ok: false,
        phase: "confirmation-delayed",
        hash,
        message: "The transaction has not been confirmed. It was not submitted again.",
      };
    }
    const text = error instanceof Error ? error.message : String(error);
    if (/not found|could not be found|unknown hash/i.test(text)) {
      return {
        ok: false,
        phase: "result-unknown",
        hash,
        message: "The receipt could not be found. The transaction was not submitted again.",
      };
    }
    return {
      ok: false,
      phase: "rpc-unavailable",
      hash,
      message: "The network did not return a receipt. The transaction was not submitted again.",
    };
  }
}

function verdict(reason: string, status: string, hash: Hash): Settlement {
  if (reason === "cancelled") {
    return {
      ok: false,
      phase: "cancelled",
      hash,
      message: "The transaction was cancelled. The membership action was not applied.",
    };
  }
  if (reason === "replaced") {
    return {
      ok: false,
      phase: "replaced",
      hash,
      message: "A different transaction replaced this one. The membership action was not confirmed.",
    };
  }
  if (status !== "success") {
    return { ok: false, phase: "reverted", hash, message: "The repriced transaction reverted." };
  }
  return { ok: true, phase: "confirmed", hash, replacement: "repriced" };
}
