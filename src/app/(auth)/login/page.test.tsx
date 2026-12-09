import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { SessionProvider } from '@/lib/auth/session';
import type { UserView } from '@/lib/types';
import LoginPage from './page';

const { replace } = vi.hoisted(() => ({ replace: vi.fn() }));

vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace, push: vi.fn(), prefetch: vi.fn() }),
}));

const { toast } = vi.hoisted(() => ({
  toast: { error: vi.fn(), success: vi.fn() },
}));

vi.mock('sonner', () => ({ toast }));

const user: UserView = {
  id: 'u1',
  email: 'ada@example.com',
  username: 'ada',
  firstName: 'Ada',
  lastName: 'Lovelace',
  phone: null,
  bio: null,
  avatarUrl: null,
  isSuperuser: false,
  isStaff: false,
  emailVerified: true,
  deletedAt: null,
  createdAt: '2026-01-01T00:00:00.000Z',
};

function json(status: number, body: unknown): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    text: async () => JSON.stringify(body),
  } as unknown as Response;
}

const NO_SESSION = json(401, {
  success: false,
  error: { code: 'no_session', message: 'No session.' },
});

const fetchMock = vi.fn();

function renderLogin() {
  return render(
    <SessionProvider>
      <LoginPage />
    </SessionProvider>,
  );
}

async function fillAndSubmit(identifier = 'ada', password = 'secret') {
  const browser = userEvent.setup();
  await browser.type(screen.getByLabelText('Email or username'), identifier);
  await browser.type(screen.getByLabelText('Password'), password);
  await browser.click(screen.getByRole('button', { name: 'Sign in' }));
}

beforeEach(() => {
  replace.mockReset();
  toast.error.mockReset();
  fetchMock.mockReset();
  vi.stubGlobal('fetch', fetchMock);
});

describe('login page', () => {
  it('sends the credentials and navigates home on success', async () => {
    fetchMock.mockImplementation(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.endsWith('/auth/refresh')) return NO_SESSION;
      if (url.endsWith('/auth/login')) {
        return json(200, {
          success: true,
          data: { accessToken: 'token-1', user },
        });
      }
      throw new Error(`unexpected request: ${url}`);
    });

    renderLogin();
    await waitFor(() => expect(fetchMock).toHaveBeenCalled());

    await fillAndSubmit();

    await waitFor(() => expect(replace).toHaveBeenCalledWith('/'));

    const loginCall = fetchMock.mock.calls.find(([url]) =>
      String(url).endsWith('/auth/login'),
    );
    expect(loginCall).toBeDefined();
    const init = loginCall?.[1] as RequestInit;
    expect(init.method).toBe('POST');
    expect(JSON.parse(String(init.body))).toEqual({
      identifier: 'ada',
      password: 'secret',
    });
    expect(toast.error).not.toHaveBeenCalled();
  });

  it('shows the server message, keeps the form usable and does not navigate', async () => {
    fetchMock.mockImplementation(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.endsWith('/auth/refresh')) return NO_SESSION;
      if (url.endsWith('/auth/login')) {
        return json(401, {
          success: false,
          error: {
            code: 'invalid_credentials',
            message: 'Invalid email or password.',
          },
        });
      }
      throw new Error(`unexpected request: ${url}`);
    });

    renderLogin();
    await waitFor(() => expect(fetchMock).toHaveBeenCalled());

    await fillAndSubmit('ada', 'wrong');

    expect(
      await screen.findByRole('alert'),
    ).toHaveTextContent('Invalid email or password.');
    expect(replace).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Sign in' })).toBeEnabled();
  });

  it('validates inline instead of relying on native browser bubbles', async () => {
    fetchMock.mockImplementation(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.endsWith('/auth/refresh')) return NO_SESSION;
      throw new Error(`unexpected request: ${url}`);
    });

    renderLogin();
    await waitFor(() => expect(fetchMock).toHaveBeenCalled());

    const browser = userEvent.setup();
    await browser.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(
      await screen.findByText('Enter your email or username.'),
    ).toBeInTheDocument();
    expect(screen.getByText('Enter your password.')).toBeInTheDocument();
    expect(
      fetchMock.mock.calls.some(([url]) => String(url).endsWith('/auth/login')),
    ).toBe(false);
  });
});
