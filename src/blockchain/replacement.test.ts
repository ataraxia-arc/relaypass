import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  TransactionReceiptNotFoundError,
  WaitForTransactionReceiptTimeoutError,
  type Hash,
  type PublicClient,
} from "viem";
import { settleReceipt, type SettlementIntent } from "./replacement.ts";

const hash = `0x${"11".repeat(32)}` as Hash;
const replacement = `0x${"22".repeat(32)}` as Hash;
const intent: SettlementIntent = {
  from: "0x1111111111111111111111111111111111111111",
  to: "0x4444444444444444444444444444444444444444",
  input: "0x1234",
  value: 1n,
  nonce: 4,
};

function client(wait: (args: {
  onReplaced?: (response: { reason: string; transaction: { hash: Hash }; transactionReceipt: { status: string } }) => void;
}) => Promise<{ status: "success" | "reverted" }>): PublicClient {
  return { waitForTransactionReceipt: wait } as unknown as PublicClient;
}

describe("receipt settlement", () => {
  it("confirms the original receipt without calling it a replacement", async () => {
    const settled = await settleReceipt(client(async () => ({ status: "success" })), hash, intent);
    assert.deepEqual(settled, { ok: true, phase: "confirmed", hash, replacement: "none" });
  });

  it("accepts a repriced receipt only when that receipt succeeded", async () => {
    const settled = await settleReceipt(
      client(async (args) => {
        args.onReplaced?.({ reason: "repriced", transaction: { hash: replacement }, transactionReceipt: { status: "success" } });
        return { status: "success" };
      }),
      hash,
      intent,
    );
    assert.equal(settled.ok, true);
    if (settled.ok) assert.equal(settled.replacement, "repriced");
    assert.equal(settled.hash, replacement);
  });

  it("does not treat a reverted repriced transaction as success", async () => {
    const settled = await settleReceipt(
      client(async (args) => {
        args.onReplaced?.({ reason: "repriced", transaction: { hash: replacement }, transactionReceipt: { status: "reverted" } });
        return { status: "reverted" };
      }),
      hash,
      intent,
    );
    assert.equal(settled.ok, false);
    if (!settled.ok) assert.equal(settled.phase, "reverted");
  });

  it("does not treat cancellation or an unrelated replacement as the membership action", async () => {
    for (const reason of ["cancelled", "replaced"] as const) {
      const settled = await settleReceipt(
        client(async (args) => {
          args.onReplaced?.({ reason, transaction: { hash: replacement }, transactionReceipt: { status: "success" } });
          return { status: "success" };
        }),
        hash,
        intent,
      );
      assert.equal(settled.ok, false);
      if (!settled.ok) assert.equal(settled.phase, reason);
    }
  });

  it("does not resubmit when the receipt times out, is missing, or the provider drops", async () => {
    const timeout = await settleReceipt(
      client(async () => {
        throw new WaitForTransactionReceiptTimeoutError({ hash });
      }),
      hash,
      intent,
    );
    const missing = await settleReceipt(
      client(async () => {
        throw new TransactionReceiptNotFoundError({ hash });
      }),
      hash,
      intent,
    );
    const dropped = await settleReceipt(
      client(async () => {
        throw new Error("fetch failed");
      }),
      hash,
      intent,
    );
    assert.equal(timeout.ok, false);
    assert.equal(missing.ok, false);
    assert.equal(dropped.ok, false);
    if (!timeout.ok) assert.equal(timeout.phase, "confirmation-delayed");
    if (!missing.ok) assert.equal(missing.phase, "result-unknown");
    if (!dropped.ok) assert.equal(dropped.phase, "rpc-unavailable");
    assert.match(`${timeout.ok ? "" : timeout.message} ${missing.ok ? "" : missing.message} ${dropped.ok ? "" : dropped.message}`, /not submitted again|not submitted again|not submitted again/);
  });
});
