/** Parse a decimal ETH string into wei. Rejects floats, signs, and more than 6 decimal places. */
export function parseEthToWei(input: string): bigint | null {
  const value = input.trim();
  if (!/^\d+(\.\d{1,6})?$/.test(value)) return null;
  const [whole, frac = ""] = value.split(".");
  if (whole.length > 7) return null;
  const padded = (frac + "000000000000000000").slice(0, 18);
  try {
    const wei = BigInt(whole) * 10n ** 18n + BigInt(padded);
    if (wei <= 0n) return null;
    return wei;
  } catch {
    return null;
  }
}

export function formatEth(wei: bigint): string {
  const negative = wei < 0n;
  const abs = negative ? -wei : wei;
  const whole = abs / 10n ** 18n;
  const frac = abs % 10n ** 18n;
  const trimmed = frac.toString().padStart(18, "0").slice(0, 6).replace(/0+$/, "");
  const text = trimmed.length > 0 ? `${whole.toString()}.${trimmed}` : whole.toString();
  return negative ? `-${text}` : text;
}

export function formatDuration(seconds: number): string {
  const days = Math.round(seconds / 86_400);
  if (days % 30 === 0 && days >= 30) {
    const months = days / 30;
    return months === 1 ? "30 days" : `${days} days`;
  }
  if (days === 1) return "1 day";
  return `${days} days`;
}

export function shortAddress(address: string): string {
  if (address.length < 12) return address;
  return `${address.slice(0, 6)}…${address.slice(-4)}`;
}

export function remainingLabel(expiresAt: number, now: number): string {
  const delta = expiresAt - now;
  if (delta <= 0) return "Expired";
  const minutes = Math.floor(delta / 60_000);
  if (minutes < 60) return `${Math.max(1, minutes)}m left`;
  const hours = Math.floor(minutes / 60);
  if (hours < 48) return `${hours}h left`;
  const days = Math.floor(hours / 24);
  return `${days}d left`;
}

export function slugify(name: string): string {
  const slug = name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  return slug.slice(0, 48);
}
