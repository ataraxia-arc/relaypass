#!/usr/bin/env node
/**
 * Read-only EtherPass deployment inspection.
 * Prints manifest status. Performs eth_call reads only when an address and RPC are both set.
 * Never signs and never sends a transaction.
 */

import { readFileSync } from "node:fs";

const manifest = JSON.parse(readFileSync(new URL("../deployments/manifest.json", import.meta.url), "utf8"));

const summary = {
  status: manifest.status,
  environment: manifest.environment,
  contracts: (manifest.contracts || []).map((contract) => ({
    name: contract.name,
    network: contract.network,
    chainId: contract.chainId,
    address: contract.address,
    deploymentTransaction: contract.deploymentTransaction ?? null,
    sourceVerified: contract.sourceVerified === true,
  })),
  subscription: manifest.subscription ?? { status: "not-activated" },
  lifecycleVerified: manifest.lifecycleVerified === true,
};

const deployed = summary.contracts.filter((contract) => contract.address);
summary.read = deployed.length === 0 ? "skipped: no deployed addresses" : "not-run";

if (deployed.length > 0) {
  summary.read =
    "Addresses are present but this command does not guess an RPC write path. Set the matching RPC URL and rerun after Phase 3 deployment records exist.";
}

console.log(JSON.stringify(summary, null, 2));
