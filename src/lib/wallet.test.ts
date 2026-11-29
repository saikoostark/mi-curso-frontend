import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  dollarsToCentsString,
  formatUsdCents,
  publishWalletBalance,
  subscribeWalletBalance,
} from './wallet';

describe('formatUsdCents', () => {
  it('formats zero', () => {
    expect(formatUsdCents('0')).toBe('$0.00');
  });

  it('groups thousands', () => {
    expect(formatUsdCents('123456')).toBe('$1,234.56');
    expect(formatUsdCents('123456789')).toBe('$1,234,567.89');
  });

  it('handles sub-dollar amounts without losing the leading zero', () => {
    expect(formatUsdCents('5')).toBe('$0.05');
    expect(formatUsdCents('99')).toBe('$0.99');
  });

  it('keeps the sign for debits', () => {
    expect(formatUsdCents('-123456')).toBe('-$1,234.56');
    expect(formatUsdCents('-5')).toBe('-$0.05');
  });
});

describe('dollarsToCentsString', () => {
  it('converts whole and decimal amounts to exact cents', () => {
    expect(dollarsToCentsString('12')).toBe('1200');
    expect(dollarsToCentsString('12.3')).toBe('1230');
    expect(dollarsToCentsString('12.34')).toBe('1234');
  });

  it('tolerates surrounding whitespace', () => {
    expect(dollarsToCentsString(' 12.34 ')).toBe('1234');
  });

  it.each(['', '0', '0.00', '-5', '1.234', 'abc', '1e3', '.5', '5.'])(
    'rejects malformed or non-positive input %j',
    (input) => {
      expect(dollarsToCentsString(input)).toBeNull();
    },
  );

  it('rejects amounts the backend would cap at 12 digits', () => {
    expect(dollarsToCentsString('9999999999.99')).toBe('999999999999');
    expect(dollarsToCentsString('10000000000')).toBeNull();
  });
});

describe('wallet balance fan-out', () => {
  beforeEach(() => {
    // Each test subscribes and unsubscribes its own listener; publishing when
    // no listeners exist must be a no-op rather than a leak across tests.
    publishWalletBalance('0');
  });

  it('notifies every subscriber', () => {
    const a = vi.fn();
    const b = vi.fn();
    const offA = subscribeWalletBalance(a);
    const offB = subscribeWalletBalance(b);

    publishWalletBalance('150');

    expect(a).toHaveBeenCalledWith('150');
    expect(b).toHaveBeenCalledWith('150');
    offA();
    offB();
  });

  it('stops notifying after unsubscribe', () => {
    const listener = vi.fn();
    const off = subscribeWalletBalance(listener);
    off();

    publishWalletBalance('999');

    expect(listener).not.toHaveBeenCalled();
  });
});
