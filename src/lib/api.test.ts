import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  ApiError,
  api,
  getAccessToken,
  isAccessTokenFresh,
  onSessionExpired,
  request,
  setAccessToken,
} from './api';

function json(status: number, body?: unknown): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    text: async () => (body === undefined ? '' : JSON.stringify(body)),
  } as unknown as Response;
}

const fetchMock = vi.fn();

beforeEach(() => {
  // A truthy write resets the module's "session ended" latch as well.
  setAccessToken('test-session');
  setAccessToken(null);
  fetchMock.mockReset();
  vi.stubGlobal('fetch', fetchMock);
});

describe('request', () => {
  it('unwraps the success envelope and sends the refresh cookie', async () => {
    fetchMock.mockResolvedValueOnce(json(200, { success: true, data: { id: 'c1' } }));

    await expect(request('/courses/c1')).resolves.toEqual({ id: 'c1' });

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toContain('/courses/c1');
    expect(init.credentials).toBe('include');
    expect(new Headers(init.headers).get('authorization')).toBeNull();
  });

  it('attaches the access token when one is set', async () => {
    setAccessToken('access-1');
    fetchMock.mockResolvedValueOnce(json(200, { success: true, data: null }));

    await request('/auth/me');

    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(new Headers(init.headers).get('authorization')).toBe('Bearer access-1');
  });

  it('sends JSON bodies with the right content type', async () => {
    fetchMock.mockResolvedValueOnce(json(200, { success: true, data: {} }));

    await request('/courses', { method: 'POST', body: JSON.stringify({ title: 'x' }) });

    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(new Headers(init.headers).get('content-type')).toBe('application/json');
  });

  it('returns undefined for an empty 200 body', async () => {
    fetchMock.mockResolvedValueOnce(json(204));

    await expect(request('/media/1', { method: 'DELETE' })).resolves.toBeUndefined();
  });

  it('turns an error envelope into an ApiError', async () => {
    fetchMock.mockResolvedValueOnce(
      json(409, {
        success: false,
        error: {
          code: 'already_enrolled',
          message: 'You are already enrolled.',
          details: [{ field: 'courseId', message: 'duplicate' }],
          meta: { requiredCents: '1000', balanceCents: '0' },
        },
      }),
    );

    await expect(request('/courses/c1/enrollment')).rejects.toMatchObject({
      name: 'ApiError',
      status: 409,
      code: 'already_enrolled',
      message: 'You are already enrolled.',
      details: [{ field: 'courseId', message: 'duplicate' }],
      meta: { requiredCents: '1000', balanceCents: '0' },
    });
  });

  it('synthesises an error code for non-JSON failures', async () => {
    fetchMock.mockResolvedValueOnce({
      ok: false,
      status: 502,
      text: async () => '<html>bad gateway</html>',
    } as unknown as Response);

    await expect(request('/courses')).rejects.toMatchObject({
      status: 502,
      code: 'http_502',
      message: 'Request failed (502).',
    });
  });

  it('reports network failures as status 0', async () => {
    fetchMock.mockRejectedValueOnce(new TypeError('connection refused'));

    const error = await request('/courses').catch((e: unknown) => e);

    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ status: 0, code: 'network_error' });
  });
});

describe('access token persistence', () => {
  it('stores the token in localStorage and clears it on logout', () => {
    setAccessToken('persisted');

    expect(window.localStorage.getItem('micurso-access-token')).toBe('persisted');

    setAccessToken(null);

    expect(window.localStorage.getItem('micurso-access-token')).toBeNull();
  });

  it('rehydrates a stored token when the module first loads', async () => {
    window.localStorage.setItem('micurso-access-token', 'from-storage');
    vi.resetModules();

    const fresh = await import('./api');

    expect(fresh.getAccessToken()).toBe('from-storage');
    window.localStorage.clear();
  });
});

describe('isAccessTokenFresh', () => {
  function jwt(payload: object): string {
    const encode = (value: object): string =>
      Buffer.from(JSON.stringify(value)).toString('base64url');
    return `${encode({ alg: 'HS256' })}.${encode(payload)}.signature`;
  }

  it('accepts a token expiring in the future', () => {
    const exp = Math.floor(Date.now() / 1000) + 900;

    expect(isAccessTokenFresh(jwt({ exp }))).toBe(true);
  });

  it('rejects expired, malformed and missing tokens', () => {
    const exp = Math.floor(Date.now() / 1000) - 5;

    expect(isAccessTokenFresh(jwt({ exp }))).toBe(false);
    expect(isAccessTokenFresh('opaque-token')).toBe(false);
    expect(isAccessTokenFresh(null)).toBe(false);
  });

  it('rejects a token inside the expiry skew window', () => {
    const exp = Math.floor(Date.now() / 1000) + 10;

    expect(isAccessTokenFresh(jwt({ exp }), 30)).toBe(false);
  });
});

describe('request token refresh', () => {
  it('refreshes once and replays the request with the new token', async () => {
    setAccessToken('expired');
    fetchMock
      .mockResolvedValueOnce(
        json(401, { success: false, error: { code: 'expired', message: 'expired' } }),
      )
      .mockResolvedValueOnce(
        json(200, {
          success: true,
          data: { accessToken: 'fresh', user: { id: 'u1' } },
        }),
      )
      .mockResolvedValueOnce(json(200, { success: true, data: { ok: true } }));

    await expect(request('/wallet')).resolves.toEqual({ ok: true });

    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(String(fetchMock.mock.calls[1][0])).toContain('/auth/refresh');
    const [, retryInit] = fetchMock.mock.calls[2] as [string, RequestInit];
    expect(new Headers(retryInit.headers).get('authorization')).toBe('Bearer fresh');
    expect(getAccessToken()).toBe('fresh');
  });

  it('does not refresh on the auth endpoints that legitimately 401', async () => {
    setAccessToken('expired');
    fetchMock.mockResolvedValueOnce(
      json(401, {
        success: false,
        error: { code: 'invalid_credentials', message: 'Invalid credentials.' },
      }),
    );

    await expect(api.login('ada', 'wrong')).rejects.toThrow('Invalid credentials.');

    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('clears the token and rethrows the original 401 when refresh fails', async () => {
    setAccessToken('expired');
    fetchMock
      .mockResolvedValueOnce(
        json(401, { success: false, error: { code: 'expired', message: 'expired' } }),
      )
      .mockResolvedValueOnce(
        json(401, { success: false, error: { code: 'no_session', message: 'no session' } }),
      );

    await expect(request('/wallet')).rejects.toMatchObject({
      status: 401,
      code: 'expired',
    });

    expect(getAccessToken()).toBeNull();
  });

  it('collapses many concurrent 401s into a single refresh call', async () => {
    setAccessToken('expired');
    let refreshCalls = 0;
    fetchMock.mockImplementation(async (url: string, init?: RequestInit) => {
      if (String(url).endsWith('/auth/refresh')) {
        refreshCalls += 1;
        await new Promise((resolve) => setTimeout(resolve, 5));
        return json(200, {
          success: true,
          data: { accessToken: 'fresh', user: { id: 'u1' } },
        });
      }
      const auth = new Headers(init?.headers).get('authorization');
      return auth === 'Bearer fresh'
        ? json(200, { success: true, data: { ok: true } })
        : json(401, { success: false, error: { code: 'expired', message: 'expired' } });
    });

    await expect(
      Promise.all([
        request('/wallet'),
        request('/courses/mine'),
        request('/enrollments/mine'),
        request('/notifications'),
      ]),
    ).resolves.toHaveLength(4);

    expect(refreshCalls).toBe(1);
    expect(getAccessToken()).toBe('fresh');
  });

  it('keeps the token when refresh fails on the network', async () => {
    setAccessToken('expired');
    fetchMock
      .mockResolvedValueOnce(
        json(401, { success: false, error: { code: 'expired', message: 'expired' } }),
      )
      .mockRejectedValueOnce(new TypeError('connection refused'));

    await expect(request('/wallet')).rejects.toMatchObject({
      status: 0,
      code: 'network_error',
    });

    expect(getAccessToken()).toBe('expired');
  });

  it('notifies session expiry only when the refresh is rejected', async () => {
    setAccessToken('expired');
    const listener = vi.fn();
    const unsubscribe = onSessionExpired(listener);

    fetchMock
      .mockResolvedValueOnce(
        json(401, { success: false, error: { code: 'expired', message: 'expired' } }),
      )
      .mockResolvedValueOnce(
        json(401, {
          success: false,
          error: { code: 'invalid_refresh_token', message: 'no session' },
        }),
      );

    await expect(request('/wallet')).rejects.toMatchObject({ status: 401 });

    expect(listener).toHaveBeenCalledTimes(1);
    expect(getAccessToken()).toBeNull();
    unsubscribe();
  });

  it('retries once when a concurrent tab answers refresh_race', async () => {
    setAccessToken('expired');
    fetchMock
      .mockResolvedValueOnce(
        json(401, { success: false, error: { code: 'expired', message: 'expired' } }),
      )
      .mockResolvedValueOnce(
        json(401, {
          success: false,
          error: { code: 'refresh_race', message: 'rotated concurrently' },
        }),
      )
      .mockResolvedValueOnce(
        json(200, {
          success: true,
          data: { accessToken: 'fresh', user: { id: 'u1' } },
        }),
      )
      .mockResolvedValueOnce(json(200, { success: true, data: { ok: true } }));

    await expect(request('/wallet')).resolves.toEqual({ ok: true });

    expect(String(fetchMock.mock.calls[1][0])).toContain('/auth/refresh');
    expect(String(fetchMock.mock.calls[2][0])).toContain('/auth/refresh');
  });
});
