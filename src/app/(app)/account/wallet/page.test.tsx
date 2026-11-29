import { render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError, api } from '@/lib/api';
import type { WalletTransactionView } from '@/lib/types';
import WalletPage from './page';

vi.mock('@/lib/api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/api')>();
  return {
    ...actual,
    api: {
      ...actual.api,
      getWallet: vi.fn(),
      listWalletTransactions: vi.fn(),
    },
  };
});

const { toast } = vi.hoisted(() => ({
  toast: { error: vi.fn(), success: vi.fn() },
}));
vi.mock('sonner', () => ({ toast }));

const getWallet = vi.mocked(api.getWallet);
const listTransactions = vi.mocked(api.listWalletTransactions);

const wallet = {
  walletId: 'w1',
  userId: 'u1',
  currency: 'USD',
  balanceCents: '123456',
};

function tx(overrides: Partial<WalletTransactionView>): WalletTransactionView {
  return {
    id: 't1',
    kind: 'wallet_credit',
    amountCents: '4800',
    currency: 'USD',
    description: 'Welcome credit',
    createdAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
  };
}

function page(rows: WalletTransactionView[], totalPages = 1) {
  return {
    page: rows,
    pagination: {
      page: 1,
      limit: 15,
      total: rows.length,
      totalPages,
      hasNext: totalPages > 1,
      hasPrevious: false,
    },
  };
}

beforeEach(() => {
  getWallet.mockReset();
  listTransactions.mockReset();
  toast.error.mockReset();
});

describe('wallet page', () => {
  it('renders the loading placeholders before data arrives', () => {
    getWallet.mockReturnValue(new Promise(() => {}));
    listTransactions.mockReturnValue(new Promise(() => {}));

    const { container } = render(<WalletPage />);

    expect(screen.getByText('…')).toBeInTheDocument();
    expect(container.querySelector('.animate-pulse')).not.toBeNull();
    expect(screen.queryByText('Journal is empty')).not.toBeInTheDocument();
  });

  it('renders the balance and the ledger once loaded', async () => {
    getWallet.mockResolvedValue(wallet);
    listTransactions.mockResolvedValue(
      page([
        tx({ id: 't1', description: 'Welcome credit', amountCents: '4800' }),
        tx({
          id: 't2',
          kind: 'course_purchase',
          description: 'Bought Intro to TypeScript',
          amountCents: '-2500',
          createdAt: '2026-01-02T00:00:00.000Z',
        }),
      ]),
    );

    render(<WalletPage />);

    expect(await screen.findByText('$1,234.56')).toBeInTheDocument();
    expect(screen.getByText('Welcome credit')).toBeInTheDocument();
    expect(screen.getByText('$48.00')).toBeInTheDocument();
    expect(screen.getByText('Bought Intro to TypeScript')).toBeInTheDocument();
    expect(screen.getByText('-$25.00')).toBeInTheDocument();
    expect(screen.getByText('Credit')).toBeInTheDocument();
    expect(screen.getByText('Purchase')).toBeInTheDocument();
    expect(screen.queryByText('Journal is empty')).not.toBeInTheDocument();
  });

  it('renders the empty state for a ledger without movements', async () => {
    getWallet.mockResolvedValue({ ...wallet, balanceCents: '0' });
    listTransactions.mockResolvedValue(page([]));

    render(<WalletPage />);

    expect(await screen.findByText('Journal is empty')).toBeInTheDocument();
    expect(screen.getByText('$0.00')).toBeInTheDocument();
  });

  it('surfaces the API error and falls back to the empty state', async () => {
    getWallet.mockRejectedValue(
      new ApiError(403, 'forbidden', 'You cannot view this wallet.'),
    );
    listTransactions.mockResolvedValue(page([]));

    render(<WalletPage />);

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith('You cannot view this wallet.'),
    );
    expect(await screen.findByText('Journal is empty')).toBeInTheDocument();
    expect(screen.getByText('…')).toBeInTheDocument();
  });
});
