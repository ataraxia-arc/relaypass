export type RecordState = "missing" | "present" | "unavailable";
export type CallbackObservation = "unknown" | "in-flight" | "failed" | "delivered";

export type AccessPhase =
  | "premium-locked"
  | "activating"
  | "premium-available"
  | "renewal-synchronizing"
  | "revocation-synchronizing"
  | "access-unverified"
  | "awaiting-confirmation";

export interface OriginObservation {
  record: RecordState;
  /** Contract active flag. False with a record means revocation, not expiration. */
  active: boolean;
  expired: boolean;
  version: bigint;
}

export interface DestinationObservation {
  record: RecordState;
  active: boolean;
  expired: boolean;
  version: bigint;
  /** Authoritative hasAccess result. Unknown when the read failed. */
  access: boolean | "unknown";
}

export interface SyncObservation {
  callback: CallbackObservation;
  windowExceeded: boolean;
}

export interface AccessDecision {
  phase: AccessPhase;
  premiumAllowed: boolean;
  detail: string;
}

const EMPTY_ORIGIN: OriginObservation = { record: "missing", active: false, expired: false, version: 0n };
const EMPTY_DESTINATION: DestinationObservation = {
  record: "missing",
  active: false,
  expired: false,
  version: 0n,
  access: false,
};

export function deriveAccessStatus(
  origin: OriginObservation = EMPTY_ORIGIN,
  destination: DestinationObservation = EMPTY_DESTINATION,
  observation: SyncObservation = { callback: "unknown", windowExceeded: false },
): AccessDecision {
  if (origin.record === "unavailable" || destination.record === "unavailable" || destination.access === "unknown") {
    return {
      phase: "access-unverified",
      premiumAllowed: false,
      detail: "Current access is unverified. A missing response is not a confirmed absence.",
    };
  }

  if (destination.version > origin.version && origin.record === "present" && destination.record === "present") {
    return {
      phase: "access-unverified",
      premiumAllowed: false,
      detail: "Destination version is newer than the origin read. Refresh both before deciding.",
    };
  }

  const destinationValid = destination.record === "present" && destination.access === true && !destination.expired;
  const originRevoked = origin.record === "present" && !origin.active;
  const originLive = origin.record === "present" && origin.active && !origin.expired;

  if (destinationValid && origin.record === "present" && origin.version > destination.version && originRevoked) {
    return {
      phase: "revocation-synchronizing",
      premiumAllowed: true,
      detail: "The origin membership is revoked. The destination still recognizes the older permission.",
    };
  }

  if (destinationValid && originLive && origin.version > destination.version) {
    return {
      phase: "renewal-synchronizing",
      premiumAllowed: true,
      detail: "Existing destination access remains available while the newer origin version is in transit.",
    };
  }

  if (destinationValid && originLive && origin.version === destination.version) {
    return {
      phase: "premium-available",
      premiumAllowed: true,
      detail: "Ethereum Sepolia permission matches the origin membership.",
    };
  }

  if (destination.record === "present" && (destination.expired || destination.access === false) && originRevoked && origin.version === destination.version) {
    return {
      phase: "premium-locked",
      premiumAllowed: false,
      detail: "Destination access matches the revoked origin membership.",
    };
  }

  if (destination.expired || (destination.record === "present" && destination.access === false && !originRevoked && origin.record !== "missing")) {
    if (observation.callback === "failed" && destinationValid) {
      return {
        phase: "premium-available",
        premiumAllowed: true,
        detail: "A later callback failed. The previous destination permission remains authoritative.",
      };
    }
  }

  if (observation.callback === "failed" && !destinationValid) {
    return {
      phase: "premium-locked",
      premiumAllowed: false,
      detail: "The callback failed and the destination has no valid permission.",
    };
  }

  if (observation.callback === "failed" && destinationValid) {
    return {
      phase: "premium-available",
      premiumAllowed: true,
      detail: "A callback failed. The destination permission already stored remains authoritative.",
    };
  }

  if (origin.record === "missing" && !destinationValid) {
    return { phase: "premium-locked", premiumAllowed: false, detail: "No origin membership and no destination permission." };
  }

  if (destination.record === "present" && destination.expired) {
    return { phase: "premium-locked", premiumAllowed: false, detail: "The destination entitlement is expired." };
  }

  if (origin.record === "present" && origin.active && !destinationValid) {
    if (observation.windowExceeded && observation.callback !== "delivered") {
      return {
        phase: "awaiting-confirmation",
        premiumAllowed: false,
        detail: "The origin purchase is confirmed. Destination activation is still unconfirmed past the observation window.",
      };
    }
    return {
      phase: "activating",
      premiumAllowed: false,
      detail: "The origin purchase is confirmed. Destination access is still activating.",
    };
  }

  return { phase: "premium-locked", premiumAllowed: false, detail: "Premium access is locked." };
}
