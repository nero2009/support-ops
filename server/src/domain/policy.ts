
export const POLICIES: Record<string, string> = {
  safelock_early_withdrawal:
    "SafeLock is a fixed-tenure savings product. Early withdrawal before " +
    "the maturity date is not allowed under any circumstance, including " +
    "medical emergencies. The customer can wait until maturity or contact " +
    "support for hardship options that do not break the lock.",
  safelock:
    "SafeLock lets customers lock funds for a chosen tenure at a higher rate. " +
    "Funds are inaccessible until maturity.",
};



export function getPolicy(category: string): string | null {
  return POLICIES[category] ?? null;
}
