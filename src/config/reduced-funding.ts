/**
 * One-lifecycle public-testnet budget. This does not replace the conservative
 * gate in scripts/etherpass-signer-readiness.mjs and it does not enable checkout.
 * Gas units are Foundry measurements. Prices below the planning floor are not used.
 */
export const REDUCED = {
  faucetWei: 20_000_000_000_000_000n,
  expectedLasnaCreditWei: 2_000_000_000_000_000_000n,
  coordinatorReserveWei: 1_000_000_000_000_000_000n,
  controllerReserveWei: 15_000_000_000_000_000n,
  foundersPriceWei: 1_000_000_000_000_000n,
  callbackGasLimit: 1_000_000n,
  faucetGas: 25_769n,
  registryDeployGas: 1_304_481n,
  purchaseGas: 151_370n,
  coordinatorDeployGas: 1_499_247n,
  configureGas: 46_125n,
  activateCapGas: 900_000n,
  controllerDeployGas: 676_996n,
  arcadeDeployGas: 266_541n,
  premiumGas: 55_320n,
  planning: {
    base: 1_000_000_000n,
    sepolia: 5_000_000_000n,
    lasna: 150_000_000_000n,
  },
} as const;

const ETH = 10n ** 18n;

const FULL_NEED = {
  baseGas: REDUCED.registryDeployGas + REDUCED.purchaseGas,
  baseValue: REDUCED.foundersPriceWei,
  sepoliaGas: REDUCED.controllerDeployGas + REDUCED.arcadeDeployGas + REDUCED.premiumGas,
  sepoliaReserve: REDUCED.controllerReserveWei,
  lasnaGas: REDUCED.coordinatorDeployGas + REDUCED.configureGas + REDUCED.activateCapGas,
  lasnaReserve: REDUCED.coordinatorReserveWei,
} as const;

/** Gas and value still unpaid by the signer. Omitted fields stay at the full one-lifecycle cost. */
export interface RemainingNeed {
  baseGas?: bigint;
  baseValue?: bigint;
  sepoliaGas?: bigint;
  sepoliaReserve?: bigint;
  lasnaGas?: bigint;
  lasnaReserve?: bigint;
}

export interface ReducedInputs {
  baseWei: bigint;
  sepoliaWei: bigint;
  lasnaWei: bigint;
  baseGasPrice: bigint;
  sepoliaGasPrice: bigint;
  lasnaGasPrice: bigint;
  sepoliaCoeffPer1000: bigint;
  sepoliaExtraGas: bigint;
  lasnaCoeffPer1000: bigint;
  lasnaExtraGas: bigint;
  faucetGas?: bigint;
}

export interface ChainQuote {
  gasPrice: bigint;
  signerGasWei: bigint;
  valueWei: bigint;
  reserveWei: bigint;
  needWei: bigint;
  availableWei: bigint;
  remainderWei: bigint;
  fits: boolean;
}

export interface ReducedReport {
  profile: "reduced-one-lifecycle";
  conservativeProfilePreserved: true;
  callbackGasLimit: 1_000_000;
  faucetSupported: boolean;
  deploymentReady: boolean;
  reasons: string[];
  faucetReasons: string[];
  projectionNote: string;
  base: ChainQuote;
  sepolia: ChainQuote;
  lasna: ChainQuote;
  projectedSepolia: ChainQuote;
  projectedLasna: ChainQuote;
  callbackFeeWei: bigint;
  reactiveFeeWei: bigint;
  callbackFitsReserve: boolean;
  reactiveFitsReserve: boolean;
}

export function formatWei(wei: bigint): string {
  const negative = wei < 0n;
  const abs = negative ? -wei : wei;
  const whole = abs / ETH;
  const frac = (abs % ETH).toString().padStart(18, "0").replace(/0+$/, "");
  return `${negative ? "-" : ""}${whole.toString()}${frac ? `.${frac}` : ""}`;
}

export function budgetPrice(spot: bigint, floor: bigint): bigint {
  if (spot <= 0n || floor <= 0n) return 0n;
  return spot > floor ? spot : floor;
}

function fee(gasPrice: bigint, coeffPer1000: bigint, gasUnits: bigint): bigint {
  return (gasPrice * coeffPer1000 * gasUnits) / 1000n;
}

function quote(available: bigint, signerGas: bigint, value: bigint, reserve: bigint, gasPrice: bigint): ChainQuote {
  const need = signerGas + value + reserve;
  return {
    gasPrice,
    signerGasWei: signerGas,
    valueWei: value,
    reserveWei: reserve,
    needWei: need,
    availableWei: available,
    remainderWei: available - need,
    fits: gasPrice > 0n && available >= need,
  };
}

function postState(input: ReducedInputs, sepoliaWei: bigint, lasnaWei: bigint, remaining?: RemainingNeed) {
  const need = {
    baseGas: remaining?.baseGas ?? FULL_NEED.baseGas,
    baseValue: remaining?.baseValue ?? FULL_NEED.baseValue,
    sepoliaGas: remaining?.sepoliaGas ?? FULL_NEED.sepoliaGas,
    sepoliaReserve: remaining?.sepoliaReserve ?? FULL_NEED.sepoliaReserve,
    lasnaGas: remaining?.lasnaGas ?? FULL_NEED.lasnaGas,
    lasnaReserve: remaining?.lasnaReserve ?? FULL_NEED.lasnaReserve,
  };
  const reasons: string[] = [];
  const basePrice = budgetPrice(input.baseGasPrice, REDUCED.planning.base);
  const sepoliaPrice = budgetPrice(input.sepoliaGasPrice, REDUCED.planning.sepolia);
  const lasnaPrice = budgetPrice(input.lasnaGasPrice, REDUCED.planning.lasna);
  if (basePrice === 0n || sepoliaPrice === 0n || lasnaPrice === 0n) reasons.push("A gas price was missing. The reduced profile fails closed.");
  if (input.sepoliaCoeffPer1000 <= 0n || input.lasnaCoeffPer1000 <= 0n || input.sepoliaExtraGas <= 0n || input.lasnaExtraGas <= 0n) {
    reasons.push("Callback pricing was not read. The reduced profile does not assume a coefficient.");
  }

  const base = quote(input.baseWei, need.baseGas * basePrice, need.baseValue, 0n, basePrice);
  const sepolia = quote(sepoliaWei, need.sepoliaGas * sepoliaPrice, 0n, need.sepoliaReserve, sepoliaPrice);
  const lasna = quote(lasnaWei, need.lasnaGas * lasnaPrice, 0n, need.lasnaReserve, lasnaPrice);
  const callbackFeeWei = fee(sepoliaPrice, input.sepoliaCoeffPer1000, REDUCED.callbackGasLimit + input.sepoliaExtraGas);
  const reactiveFeeWei = fee(lasnaPrice, input.lasnaCoeffPer1000, REDUCED.activateCapGas + input.lasnaExtraGas);
  const callbackFitsReserve = input.sepoliaCoeffPer1000 > 0n && REDUCED.controllerReserveWei >= callbackFeeWei;
  const reactiveFitsReserve = input.lasnaCoeffPer1000 > 0n && REDUCED.coordinatorReserveWei >= reactiveFeeWei;
  if (!base.fits) reasons.push(`Base needs ${formatWei(base.needWei)} ETH at the budgeted gas price and has ${formatWei(base.availableWei)}.`);
  if (!sepolia.fits) reasons.push(`Ethereum Sepolia needs ${formatWei(sepolia.needWei)} ETH and has ${formatWei(sepolia.availableWei)}.`);
  if (!lasna.fits) reasons.push(`Lasna needs ${formatWei(lasna.needWei)} lREACT including the ${formatWei(need.lasnaReserve)} lREACT reserve and has ${formatWei(lasna.availableWei)}.`);
  if (!callbackFitsReserve) reasons.push(`One full callback is ${formatWei(callbackFeeWei)} ETH. The 0.015 ETH reserve does not cover it.`);
  if (!reactiveFitsReserve) reasons.push(`One capped reactive execution is ${formatWei(reactiveFeeWei)} lREACT. The 1 lREACT reserve does not cover it.`);
  const ready = reasons.length === 0 && base.fits && sepolia.fits && lasna.fits && callbackFitsReserve && reactiveFitsReserve;
  return { ready, reasons, base, sepolia, lasna, callbackFeeWei, reactiveFeeWei, callbackFitsReserve, reactiveFitsReserve };
}

export function assessReducedFunding(input: ReducedInputs, remaining?: RemainingNeed): ReducedReport {
  const faucetGas = input.faucetGas ?? REDUCED.faucetGas;
  const sepoliaPrice = budgetPrice(input.sepoliaGasPrice, REDUCED.planning.sepolia);
  const faucetCost = REDUCED.faucetWei + faucetGas * sepoliaPrice;
  const sepoliaAfter = input.sepoliaWei - faucetCost;
  const projected = postState(input, sepoliaAfter > 0n ? sepoliaAfter : 0n, input.lasnaWei + REDUCED.expectedLasnaCreditWei);
  const observed = postState(input, input.sepoliaWei, input.lasnaWei, remaining);
  const faucetReasons = [...projected.reasons];
  if (sepoliaPrice === 0n || sepoliaAfter <= 0n) faucetReasons.push("The 0.02 ETH faucet payment and its gas exceed the Ethereum Sepolia balance.");
  if (observed.ready) faucetReasons.push("Lasna is already funded for this profile. Do not send another 0.02 ETH.");
  const deploymentReasons = observed.ready ? [] : [...observed.reasons];
  if (!observed.ready && input.lasnaWei < observed.lasna.needWei) {
    deploymentReasons.push("Lasna funding has not been observed. A documented 2 lREACT quote is not a balance.");
  }
  return {
    profile: "reduced-one-lifecycle",
    conservativeProfilePreserved: true,
    callbackGasLimit: 1_000_000,
    faucetSupported: projected.ready && sepoliaAfter > 0n && !observed.ready,
    deploymentReady: observed.ready,
    reasons: [...new Set(deploymentReasons)],
    faucetReasons: [...new Set(faucetReasons)],
    projectionNote: observed.ready
      ? "Observed balances cover one purchase-to-premium lifecycle. Do not send another 0.02 ETH."
      : projected.ready
        ? "The 0.02 ETH conversion is supported only as a projection of 2 lREACT. Deployment stays locked until that balance is read on Lasna."
        : "The projected balances after a 2 lREACT credit still do not pay for one purchase-to-premium lifecycle.",
    base: observed.base,
    sepolia: observed.sepolia,
    lasna: observed.lasna,
    projectedSepolia: projected.sepolia,
    projectedLasna: projected.lasna,
    callbackFeeWei: observed.callbackFeeWei,
    reactiveFeeWei: observed.reactiveFeeWei,
    callbackFitsReserve: observed.callbackFitsReserve,
    reactiveFitsReserve: observed.reactiveFitsReserve,
  };
}
