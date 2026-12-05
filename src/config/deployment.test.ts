import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { assessReadiness, explorerTx, publicDeployment, snapshotFromManifest, type DeploymentSnapshot } from "./deployment.ts";
import { readLocalRuntime } from "./local-runtime.ts";
import { contractsConfigured } from "../services/blockchain.ts";

function filled(patch: Partial<DeploymentSnapshot> = {}): DeploymentSnapshot {
  const address = "0x4444444444444444444444444444444444444444" as const;
  return {
    environment: "public-testnet",
    status: "deployed",
    registry: { name: "MembershipRegistry", chainId: 84532, address },
    coordinator: { name: "EtherPassCoordinator", chainId: 5318007, address },
    controller: { name: "AccessController", chainId: 11155111, address },
    arcade: { name: "EtherArcade", chainId: 11155111, address },
    subscriptionStatus: "verified",
    lifecycleVerified: true,
    fundingVerified: true,
    writesAuthorized: true,
    ...patch,
  };
}

describe("deployment readiness", () => {
  it("keeps the public manifest from enabling writes", () => {
    const report = assessReadiness(publicDeployment);
    assert.equal(report.writesEnabled, false);
    assert.equal(report.status, "live-verification-incomplete");
    assert.equal(contractsConfigured(), false);
    assert.equal(publicDeployment.lifecycleVerified, true);
    assert.equal(publicDeployment.subscriptionStatus, "verified");
  });

  it("does not treat subscriptionIntended or bare addresses as ready", () => {
    const report = assessReadiness(filled({ subscriptionStatus: "subscriptionIntended", lifecycleVerified: false, writesAuthorized: false }));
    assert.equal(report.status, "subscription-unverified");
    assert.equal(report.writesEnabled, false);
  });

  it("requires explicit authorization after the other checks", () => {
    const report = assessReadiness(filled({ writesAuthorized: false }));
    assert.equal(report.status, "live-verification-incomplete");
    assert.equal(report.writesEnabled, false);
    assert.equal(assessReadiness(filled()).status, "ready");
  });

  it("rejects a zero address in the manifest", () => {
    const snapshot = snapshotFromManifest({
      status: "deployed",
      environment: "public-testnet",
      contracts: [
        { name: "MembershipRegistry", chainId: 84532, address: "0x0000000000000000000000000000000000000000" },
        { name: "EtherPassCoordinator", chainId: 5318007, address: null },
        { name: "AccessController", chainId: 11155111, address: null },
        { name: "EtherArcade", chainId: 11155111, address: null },
      ],
    });
    assert.equal(snapshot.registry.address, null);
    assert.equal(assessReadiness(snapshot).status, "not-deployed");
  });

  it("does not enable a local runtime without an explicit test environment", () => {
    assert.equal(readLocalRuntime({}), null);
    assert.equal(readLocalRuntime({ VITE_ETHERPASS_LOCAL_RPC: "http://127.0.0.1:8546" }), null);
  });

  it("builds explorer links only for real hashes on the matching network", () => {
    const hash = `0x${"11".repeat(32)}`;
    assert.equal(explorerTx(84532, hash), `https://sepolia.basescan.org/tx/${hash}`);
    assert.equal(explorerTx(11155111, "0x1234"), null);
    assert.equal(explorerTx(1, hash), null);
  });
});
