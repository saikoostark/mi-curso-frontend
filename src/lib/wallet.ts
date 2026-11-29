/** Formats a USD cents decimal string (backend bigint) as `$1,234.56`. */
export function formatUsdCents(cents: string): string {
  const negative = cents.startsWith('-');
  const digits = negative ? cents.slice(1) : cents;
  const padded = digits.padStart(3, '0');
  const whole = padded.slice(0, -2);
  const frac = padded.slice(-2);
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return `${negative ? '-' : ''}$${grouped}.${frac}`;
}

/**
 * Wallet balance fan-out.
 *
 * The header chip caches the balance in client state, and commerce commands
 * return the post-movement balance before any navigation happens, so the
 * writer publishes it here instead of waiting for a refetch.
 */
type BalanceListener = (cents: string) => void;

const balanceListeners = new Set<BalanceListener>();

export function subscribeWalletBalance(
  listener: BalanceListener,
): () => void {
  balanceListeners.add(listener);
  return () => {
    balanceListeners.delete(listener);
  };
}

export function publishWalletBalance(cents: string): void {
  for (const listener of balanceListeners) {
    listener(cents);
  }
}

/**
 * Converts a user-entered dollar amount to a cents string.
 *
 * Returns `null` for malformed or non-positive input; the backend caps
 * amounts at 12 digits, which is enforced here too.
 */
export function dollarsToCentsString(dollars: string): string | null {
  const match = /^(\d+)(?:\.(\d{1,2}))?$/.exec(dollars.trim());
  if (!match) return null;
  const cents =
    BigInt(match[1]) * BigInt(100) + BigInt((match[2] ?? '00').padEnd(2, '0'));
  if (cents <= BigInt(0) || cents.toString().length > 12) return null;
  return cents.toString();
}
