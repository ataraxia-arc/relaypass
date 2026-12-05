/** Independent Reactive subscription check. `subscriptionIntended` is not an input and is not proof. */

export const MEMBERSHIP_TOPIC = "0xd8e0bf88cc5afdd5d2cbc088377fa4f250330b0bdcbc7573eeeb9d51c23ee6b4";
export const REACTIVE_IGNORE = "0xa65f96fc951c35ead38878e0f0b7a3c744a6f5ccc1476b313353ce31712313ad";
export const FOUNDERS_TOPIC = `0x${"0".repeat(63)}1`;

export interface SubscriptionCriteria {
  chainId: number;
  registry: string;
  coordinator: string;
  topic0: string;
  topic2: string;
}

export interface SubscriptionProof {
  active: boolean;
  filterId?: string;
  reason: string;
}

function addressOf(value: unknown): string {
  return typeof value === "string" ? value.toLowerCase() : "";
}

function topicMatches(actual: unknown, expected: string, wildcard: boolean): boolean {
  if (actual == null) return wildcard;
  if (typeof actual !== "string") return false;
  const value = actual.toLowerCase();
  if (value === expected.toLowerCase()) return true;
  return wildcard && (value === REACTIVE_IGNORE || value === `0x${"0".repeat(64)}`);
}

export function findActiveSubscription(payload: unknown, criteria: SubscriptionCriteria): SubscriptionProof {
  const root = payload && typeof payload === "object" ? (payload as Record<string, unknown>) : null;
  const filters = root?.TopicFilters ?? root?.topicFilters;
  if (!Array.isArray(filters)) {
    return { active: false, reason: "rnk_getFilters did not return TopicFilters. This is not a subscription." };
  }

  let listedInactive = false;
  for (const filter of filters) {
    if (!filter || typeof filter !== "object") continue;
    const row = filter as Record<string, unknown>;
    if (Number(row.ChainId ?? row.chainId) !== criteria.chainId) continue;
    if (addressOf(row.Contract ?? row.contract) !== criteria.registry.toLowerCase()) continue;
    const topics = row.Topics ?? row.topics;
    if (!Array.isArray(topics) || topics.length < 4) continue;
    if (!topicMatches(topics[0], criteria.topic0, false)) continue;
    if (!topicMatches(topics[1], REACTIVE_IGNORE, true)) continue;
    if (!topicMatches(topics[2], criteria.topic2, false)) continue;
    if (!topicMatches(topics[3], REACTIVE_IGNORE, true)) continue;
    const configs = row.Configs ?? row.configs;
    if (!Array.isArray(configs)) continue;
    const active = configs.some((config) => {
      if (!config || typeof config !== "object") return false;
      const item = config as Record<string, unknown>;
      return addressOf(item.Contract ?? item.contract) === criteria.coordinator.toLowerCase() && (item.Active ?? item.active) === true;
    });
    if (active) {
      return {
        active: true,
        filterId: String(row.Uid ?? row.uid ?? ""),
        reason: "Lasna lists this coordinator as an active subscriber on the Founders membership filter.",
      };
    }
    const known = configs.some((config) => {
      if (!config || typeof config !== "object") return false;
      const item = config as Record<string, unknown>;
      return addressOf(item.Contract ?? item.contract) === criteria.coordinator.toLowerCase();
    });
    if (known) listedInactive = true;
  }

  if (listedInactive) {
    return { active: false, reason: "This coordinator is listed on the Founders filter, but Active is false. Local subscription intent was not accepted." };
  }
  return { active: false, reason: "No active Lasna filter lists this coordinator for the Founders registry. Local subscription intent was not accepted." };
}

export async function readActiveSubscription(rpcUrl: string, criteria: SubscriptionCriteria): Promise<SubscriptionProof> {
  const response = await fetch(rpcUrl, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "rnk_getFilters", params: [] }),
  });
  if (!response.ok) return { active: false, reason: "Lasna rejected rnk_getFilters. Nothing was sent." };
  const body = (await response.json()) as { result?: unknown; error?: { message?: string } };
  if (body.error) return { active: false, reason: body.error.message || "rnk_getFilters failed. Nothing was sent." };
  return findActiveSubscription(body.result, criteria);
}
