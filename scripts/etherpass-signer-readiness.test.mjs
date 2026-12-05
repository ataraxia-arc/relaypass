import assert from "node:assert/strict";
import test from "node:test";
import { PLAN, assessFunding } from "./etherpass-signer-readiness.mjs";

const SIGNER = "0x1111111111111111111111111111111111111111";
const ETH = 10n ** 18n;

test("RPC-only success is not funded-signer readiness", () => {
  const report = assessFunding({
    address: "",
    baseWei: 0n,
    sepoliaWei: 0n,
    lasnaWei: 0n,
    balancesKnown: false,
  });
  assert.equal(report.readyForBroadcast, false);
  assert.equal(report.deploymentReadiness, "not-ready");
  assert.equal(report.networkCheckIsNotReadiness, true);
  assert.match(report.reasons.join(" "), /not configured/);
});

test("a 2 lREACT wallet cannot fund a 2 lREACT reserve and still transact", () => {
  const report = assessFunding({
    address: SIGNER,
    baseWei: PLAN.baseAcquireWei,
    sepoliaWei: PLAN.sepoliaAcquireWei,
    lasnaWei: 2n * ETH,
  });
  assert.equal(report.readyForBroadcast, false);
  assert.match(report.reasons.join(" "), /2 lREACT is the coordinator reserve/);
});

test("acquisition targets plus Lasna 3 are ready and leave a signer remainder", () => {
  const report = assessFunding({
    address: SIGNER,
    baseWei: PLAN.baseAcquireWei,
    sepoliaWei: PLAN.sepoliaAcquireWei,
    lasnaWei: PLAN.lasnaAcquireWei,
  });
  assert.equal(report.readyForBroadcast, true);
  assert.equal(report.deploymentReadiness, "ready");
  assert.equal(report.reasons.length, 0);
  assert.equal(report.reservesNotInWallet.coordinatorLreact, "2");
  assert.equal(report.reservesNotInWallet.accessControllerEth, "0.05");
  assert.equal(report.projectedSignerRemainder.lasnaReact, "0.6331942");
  assert.ok(report.projectedSignerRemainder.ethereumSepoliaEth.startsWith("0.04"));
});

test("after the 0.03 ETH faucet, 0.02 Base ETH can still pass with full Sepolia and Lasna", () => {
  const report = assessFunding({
    address: SIGNER,
    baseWei: 2n * 10n ** 16n,
    sepoliaWei: PLAN.sepoliaAcquireWei,
    lasnaWei: PLAN.lasnaAcquireWei,
  });
  assert.equal(report.acquisitionReady, false);
  assert.equal(report.readyForBroadcast, true);
  assert.match(report.notes.join(" "), /0\.03 ETH/);
});

test("a zero address is not a signer", () => {
  const report = assessFunding({
    address: "0x0000000000000000000000000000000000000000",
    baseWei: PLAN.baseAcquireWei,
    sepoliaWei: PLAN.sepoliaAcquireWei,
    lasnaWei: PLAN.lasnaAcquireWei,
  });
  assert.equal(report.readyForBroadcast, false);
});
