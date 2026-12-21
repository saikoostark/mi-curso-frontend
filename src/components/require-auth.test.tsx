import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { RequireAuth } from './require-auth';

const { replace } = vi.hoisted(() => ({ replace: vi.fn() }));

vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace, push: vi.fn(), prefetch: vi.fn() }),
}));

const { session } = vi.hoisted(() => ({
  session: { status: 'loading' as 'loading' | 'authenticated' | 'unauthenticated' },
}));

vi.mock('@/lib/auth/session', () => ({
  useSession: () => ({
    status: session.status,
    user: session.status === 'authenticated' ? { id: 'u1' } : null,
    login: vi.fn(),
    logout: vi.fn(),
    refreshUser: vi.fn(),
  }),
}));

beforeEach(() => {
  replace.mockReset();
});

describe('RequireAuth', () => {
  it('shows a loading indicator and no content while the session resolves', () => {
    session.status = 'loading';

    const { container } = render(
      <RequireAuth>
        <p>Private dashboard</p>
      </RequireAuth>,
    );

    expect(screen.queryByText('Private dashboard')).not.toBeInTheDocument();
    expect(container.querySelector('.animate-spin')).not.toBeNull();
    expect(replace).not.toHaveBeenCalled();
  });

  it('renders its children for an authenticated session', () => {
    session.status = 'authenticated';

    render(
      <RequireAuth>
        <p>Private dashboard</p>
      </RequireAuth>,
    );

    expect(screen.getByText('Private dashboard')).toBeInTheDocument();
    expect(replace).not.toHaveBeenCalled();
  });

  it('redirects to login and hides content when unauthenticated', () => {
    session.status = 'unauthenticated';

    render(
      <RequireAuth>
        <p>Private dashboard</p>
      </RequireAuth>,
    );

    expect(screen.queryByText('Private dashboard')).not.toBeInTheDocument();
    expect(replace).toHaveBeenCalledWith('/login?next=%2F');
  });
});
