/** Reactive fee: gasPrice * (coeffPer1000 / 1000) * (gasUsed + extraGas). Integer math only. */
export function protocolFeeWei(gasPriceWei: bigint, coeffPer1000: bigint, gasUsed: bigint, extraGas: bigint): bigint {
  return (gasPriceWei * coeffPer1000 * (gasUsed + extraGas)) / 1000n;
}

export function affordableOperations(reserveWei: bigint, feeWei: bigint): number {
  if (feeWei <= 0n || reserveWei < feeWei) return 0;
  const count = reserveWei / feeWei;
  return count > BigInt(Number.MAX_SAFE_INTEGER) ? Number.MAX_SAFE_INTEGER : Number(count);
}
