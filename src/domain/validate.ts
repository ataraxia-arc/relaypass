import { z } from "zod";
import {
  BASE_SEPOLIA_ID,
  ETH_SEPOLIA_ID,
  PERMISSIONS,
  type Appearance,
  type Category,
} from "./config.ts";
import { parseEthToWei, slugify } from "./money.ts";

export const draftSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters.").max(48, "Name must be 48 characters or fewer."),
  description: z
    .string()
    .trim()
    .min(12, "Description must be at least 12 characters.")
    .max(400, "Description must be 400 characters or fewer."),
  category: z.enum(["Gaming", "Creators", "Applications", "Ecosystems"]),
  priceEth: z.string().trim().min(1, "Enter a price."),
  durationDays: z.number().int().min(1, "Duration must be at least 1 day.").max(365, "Duration cannot exceed 365 days."),
  originChainId: z.literal(BASE_SEPOLIA_ID, { message: "Demonstration origin is Base Sepolia." }),
  destinationChainId: z.literal(ETH_SEPOLIA_ID, { message: "Demonstration destination is Ethereum Sepolia." }),
  permissionIds: z.array(z.string()).min(1, "Select at least one permission."),
  appearance: z.enum(["spectral", "graphite", "mint"]),
});

export interface DraftInput {
  name: string;
  description: string;
  category: Category;
  priceEth: string;
  durationDays: number;
  originChainId: number;
  destinationChainId: number;
  permissionIds: string[];
  appearance: Appearance;
}

export interface ValidDraft {
  name: string;
  description: string;
  category: Category;
  priceEth: string;
  priceWei: bigint;
  durationDays: number;
  durationSeconds: number;
  originChainId: number;
  destinationChainId: number;
  permissionIds: string[];
  appearance: Appearance;
  slug: string;
}

export function validateDraft(
  input: DraftInput,
  existingProductIds: string[],
  options?: { publishing?: boolean; ignoreSlug?: string },
): { ok: true; value: ValidDraft } | { ok: false; issues: string[] } {
  const parsed = draftSchema.safeParse(input);
  const issues: string[] = [];
  if (!parsed.success) {
    for (const issue of parsed.error.issues) issues.push(issue.message);
  }
  const data = parsed.success ? parsed.data : input;
  const priceWei = parseEthToWei(String(data.priceEth ?? ""));
  if (!priceWei) issues.push("Price must be a positive ETH amount with at most 6 decimal places.");

  const unknown = (data.permissionIds ?? []).filter((id) => !PERMISSIONS.some((permission) => permission.id === id));
  if (unknown.length > 0) issues.push("One or more permissions are not supported.");

  const selected = PERMISSIONS.filter((permission) => (data.permissionIds ?? []).includes(permission.id));
  if (options?.publishing && selected.every((permission) => !permission.simulated)) {
    issues.push("Publish requires at least one simulated permission. Conceptual permissions stay in draft.");
  }

  const slug = slugify(String(data.name ?? ""));
  if (!slug) issues.push("Name needs letters or numbers.");
  if (slug && slug !== options?.ignoreSlug && existingProductIds.includes(slug)) {
    issues.push("A membership with this name already exists.");
  }

  const unique = new Set(issues);
  if (!parsed.success || !priceWei || unique.size > 0) {
    return { ok: false, issues: [...unique] };
  }

  return {
    ok: true,
    value: {
      name: data.name.trim(),
      description: data.description.trim(),
      category: data.category,
      priceEth: data.priceEth.trim(),
      priceWei,
      durationDays: data.durationDays,
      durationSeconds: data.durationDays * 86_400,
      originChainId: data.originChainId,
      destinationChainId: data.destinationChainId,
      permissionIds: [...new Set(data.permissionIds)],
      appearance: data.appearance,
      slug,
    },
  };
}
