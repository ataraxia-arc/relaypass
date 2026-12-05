import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  hashIsConfirmation,
  loadOperations,
  parseOperations,
  reduceTx,
  saveOperation,
  type OperationStorage,
  type StoredOperation,
} from "./transactions.ts";

const account = "0x1111111111111111111111111111111111111111" as const;
const other = "0x2222222222222222222222222222222222222222" as const;
const hash = `0x${"ab".repeat(32)}` as const;

function memory(): OperationStorage & { raw: string | null } {
  const box = { raw: null as string | null };
  return {
    get raw() {
      return box.raw;
    },
    set raw(value: string | null) {
      box.raw = value;
    },
    getItem: () => box.raw,
    setItem: (_key, value) => {
      box.raw = value;
    },
  };
}

function record(patch: Partial<StoredOperation> = {}): StoredOperation {
  return {
    id: "op-1",
    kind: "purchase",
    chainId: 84532,
    account,
    contractAddress: "0x3333333333333333333333333333333333333333",
    deploymentId: "public",
    passId: "etherpass-founders",
    hash,
    submittedAt: 1,
    phase: "pending-confirmation",
    ...patch,
  };
}

describe("transaction pipeline", () => {
  it("does not treat a hash as confirmation", () => {
    assert.equal(reduceTx("awaiting-approval", "submit"), "submitted");
    assert.equal(hashIsConfirmation("submitted"), false);
    assert.equal(hashIsConfirmation("pending-confirmation"), false);
    assert.equal(reduceTx("pending-confirmation", "confirm"), "confirmed");
    assert.equal(hashIsConfirmation("confirmed"), true);
  });

  it("does not treat rejection, revert, or cancellation as success", () => {
    assert.equal(reduceTx("awaiting-approval", "reject"), "user-rejected");
    assert.equal(reduceTx("simulating", "simulation-failed"), "reverted");
    assert.equal(reduceTx("pending-confirmation", "cancel"), "cancelled");
    assert.equal(reduceTx("pending-confirmation", "replace"), "replaced");
    assert.equal(hashIsConfirmation("cancelled"), false);
  });

  it("drops malformed storage and scopes records to the account", () => {
    assert.deepEqual(parseOperations("not-json"), []);
    assert.deepEqual(parseOperations(JSON.stringify([{ hash: "0x1" }])), []);
    const storage = memory();
    saveOperation(storage, record());
    saveOperation(storage, record({ id: "op-2", account: other, hash: `0x${"cd".repeat(32)}` }));
    const mine = loadOperations(storage, account, "public");
    assert.equal(mine.length, 1);
    assert.equal(mine[0]?.account, account);
    saveOperation(storage, record({ id: "op-3", deploymentId: "other", hash: `0x${"ef".repeat(32)}`, phase: "cancelled" }));
    assert.equal(loadOperations(storage, account, "other").length, 1);
    assert.equal(loadOperations(storage, account, "public").length, 1);
    assert.equal(hashIsConfirmation("cancelled"), false);
    assert.equal(hashIsConfirmation("replaced"), false);
    assert.equal(hashIsConfirmation("confirmation-delayed"), false);
  });
});
