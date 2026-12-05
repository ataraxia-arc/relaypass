import type { Address, AppMode, MembershipProduct } from "../domain/config.ts";
import type { Entitlement, Membership, OperationRecord } from "../domain/engine.ts";
import type { EngineCode } from "../domain/engine.ts";

export interface OperationResult<T = { operationId?: string }> {
  ok: boolean;
  code?: EngineCode | "NOT_CONFIGURED";
  message?: string;
  data?: T;
}

/**
 * Shared service surface. Demo and live adapters both aim at these operations.
 * An address argument is not authentication. Live methods must not fall back
 * to demonstration data when a contract call is unavailable.
 */
export interface EtherPassService {
  mode: AppMode;
  listProducts(): Promise<MembershipProduct[]>;
  getProduct(passId: string): Promise<MembershipProduct | null>;
  getMemberships(member: Address): Promise<Membership[]>;
  getMembership(member: Address, passId: string): Promise<Membership | null>;
  getEntitlements(member: Address, passId: string): Promise<Entitlement[]>;
  purchasePass(member: Address, passId: string): Promise<OperationResult>;
  renewPass(member: Address, passId: string): Promise<OperationResult>;
  revokePass(actor: Address, member: Address, passId: string): Promise<OperationResult>;
  resyncMembership(actor: Address, member: Address, passId: string): Promise<OperationResult>;
  hasAccess(member: Address, passId: string, permissionId: string): Promise<boolean>;
  generateResources(member: Address, mode: "standard" | "premium"): Promise<OperationResult<{ balance: number }>>;
  history(member: Address): Promise<OperationRecord[]>;
}
