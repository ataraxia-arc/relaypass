export interface LifecycleFlags {
  registry: boolean;
  coordinator: boolean;
  controller: boolean;
  arcade: boolean;
  destination: boolean;
  coordinatorReserve: boolean;
  controllerReserve: boolean;
  activated: boolean;
  purchased: boolean;
  destinationAccess: boolean;
  premium: boolean;
  problems: string[];
}

/** One sentence. A completed lifecycle must not also say activation is pending. */
export function lifecycleSentence(flags: LifecycleFlags, subscriptionVerified: boolean): string {
  if (flags.problems.length > 0) return flags.problems[0];
  if (flags.premium && flags.destinationAccess && flags.purchased && subscriptionVerified) {
    return "Autonomous cross-chain membership lifecycle verified.";
  }
  if (flags.premium && flags.destinationAccess && flags.purchased) {
    return "Premium and destination access are confirmed. The Lasna subscription filter has not been rechecked in this session.";
  }
  if (flags.purchased && flags.destinationAccess && !flags.premium) {
    return "Destination access is verified. Premium generation is not confirmed.";
  }
  if (flags.purchased && !flags.destinationAccess) {
    return "Origin membership confirmed. Destination access is not active yet.";
  }
  if (flags.activated && !subscriptionVerified) {
    return "The coordinator records subscription intent. That is not an active Lasna filter.";
  }
  if (!flags.registry) return "No verified registry. Nothing has been sent by this page.";
  return "Deployment is partially verified. The next action is the only one that can be signed.";
}
