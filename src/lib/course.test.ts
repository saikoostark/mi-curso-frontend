import { describe, expect, it } from 'vitest';
import type { CatalogTreeNode } from './types';
import {
  centsToDollars,
  dollarsToCents,
  flattenCatalogs,
  formatPrice,
  ownerName,
} from './course';

function catalogNode(
  id: string,
  children: CatalogTreeNode[] = [],
): CatalogTreeNode {
  return {
    id,
    name: id.toUpperCase(),
    slug: id,
    description: null,
    parentId: null,
    children,
  };
}

describe('dollarsToCents', () => {
  it('converts whole dollars', () => {
    expect(dollarsToCents('49')).toBe(4900);
    expect(dollarsToCents('0')).toBe(0);
  });

  it('converts cents and pads one decimal digit', () => {
    expect(dollarsToCents('49.99')).toBe(4999);
    expect(dollarsToCents('49.9')).toBe(4990);
    expect(dollarsToCents('0.05')).toBe(5);
  });

  it('truncates beyond two decimals instead of rounding up', () => {
    expect(dollarsToCents('1.999')).toBe(199);
  });
});

describe('centsToDollars', () => {
  it('drops the decimals for whole amounts', () => {
    expect(centsToDollars(4900)).toBe('49');
  });

  it('keeps two decimals otherwise', () => {
    expect(centsToDollars(4999)).toBe('49.99');
    expect(centsToDollars(5)).toBe('0.05');
  });
});

describe('formatPrice', () => {
  it('labels a zero price as free', () => {
    expect(formatPrice(0)).toBe('Free');
  });

  it('formats paid prices with two decimals', () => {
    expect(formatPrice(4999)).toBe('$49.99');
    expect(formatPrice(5000)).toBe('$50.00');
  });
});

describe('ownerName', () => {
  const owner = {
    username: 'ada',
    firstName: null,
    lastName: null,
  };

  it('falls back to the username when no name is set', () => {
    expect(ownerName(owner)).toBe('ada');
  });

  it('joins and trims the full name', () => {
    expect(ownerName({ ...owner, firstName: ' Ada ', lastName: 'Lovelace' })).toBe(
      'Ada Lovelace',
    );
  });

  it('uses whichever name part exists', () => {
    expect(ownerName({ ...owner, lastName: 'Lovelace' })).toBe('Lovelace');
  });
});

describe('flattenCatalogs', () => {
  it('walks the tree depth-first and records each depth', () => {
    const flat = flattenCatalogs([
      catalogNode('a', [catalogNode('a1')]),
      catalogNode('b'),
    ]);

    expect(flat).toEqual([
      { id: 'a', name: 'A', depth: 0 },
      { id: 'a1', name: 'A1', depth: 1 },
      { id: 'b', name: 'B', depth: 0 },
    ]);
  });

  it('returns an empty list for an empty forest', () => {
    expect(flattenCatalogs([])).toEqual([]);
  });
});
