import type { CatalogTreeNode } from './types';

export function dollarsToCents(dollars: string): number {
  const [whole, frac = ''] = dollars.split('.');
  return Number(whole) * 100 + Number((frac + '00').slice(0, 2));
}

export function centsToDollars(cents: number): string {
  if (cents % 100 === 0) return String(cents / 100);
  return (cents / 100).toFixed(2);
}

/** `0` -> ``, `5400` -> `1h 30m`, `900` -> `15m`. */
export function formatDuration(seconds: number): string {
  if (!seconds || seconds < 60) {
    return seconds > 0 ? "< 1m" : "";
  }
  const totalMinutes = Math.round(seconds / 60);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (hours === 0) {
    return `${minutes}m`;
  }
  return minutes === 0 ? `${hours}h` : `${hours}h ${minutes}m`;
}

export function formatPrice(cents: number): string {
  if (cents === 0) return 'Free';
  return `$${(cents / 100).toFixed(2)}`;
}

export function ownerName(owner: {
  username: string;
  firstName: string | null;
  lastName: string | null;
}): string {
  const name = [owner.firstName?.trim(), owner.lastName?.trim()]
    .filter(Boolean)
    .join(' ');
  return name || owner.username;
}

export interface FlatCatalog {
  id: string;
  name: string;
  depth: number;
}

export function flattenCatalogs(
  nodes: CatalogTreeNode[],
  depth = 0,
): FlatCatalog[] {
  return nodes.flatMap((node) => [
    { id: node.id, name: node.name, depth },
    ...flattenCatalogs(node.children, depth + 1),
  ]);
}
