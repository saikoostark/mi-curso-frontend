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
