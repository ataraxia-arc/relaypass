import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { secondsToMs } from "./normalization.ts";
import { formatExpiryIso, originStanding } from "./validity.ts";

describe("membership time", () => {
  it("converts contract seconds to milliseconds once", () => {
    const seconds = 1_799_027_420n;
    const ms = secondsToMs(seconds);
    assert.equal(ms, 1_799_027_420_000);
    assert.equal(formatExpiryIso(ms), new Date(ms).toISOString());
    assert.notEqual(new Date(ms * 1000).getUTCFullYear(), new Date(ms).getUTCFullYear());
  });

  it("does not treat the revoke flag as time validity", () => {
    const expiresAtMs = 2_000_000;
    assert.equal(originStanding({ active: true, expiresAtMs }, 1_000_000), "active");
    assert.equal(originStanding({ active: true, expiresAtMs }, 2_000_000), "expired");
    assert.equal(originStanding({ active: false, expiresAtMs }, 1_000_000), "revoked");
    assert.equal(originStanding(null, 1_000_000), "none");
  });
});
