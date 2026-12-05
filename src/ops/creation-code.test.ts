import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { creationBytecode } from "./creation-code.ts";

const artifacts = {
  registry: "contracts/out/MembershipRegistry.sol/MembershipRegistry.json",
  coordinator: "contracts/out/EtherPassCoordinator.sol/EtherPassCoordinator.json",
  controller: "contracts/out/AccessController.sol/AccessController.json",
  arcade: "contracts/out/EtherArcade.sol/EtherArcade.json",
} as const;

describe("creation bytecode", () => {
  it("matches the compiled Foundry artifacts", () => {
    for (const [name, path] of Object.entries(artifacts)) {
      const artifact = JSON.parse(readFileSync(path, "utf8")) as { bytecode: { object: string } };
      assert.equal(creationBytecode[name as keyof typeof creationBytecode], artifact.bytecode.object);
      assert.equal(artifact.bytecode.object.includes("__$"), false);
    }
  });
});
