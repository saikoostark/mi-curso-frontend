import type {
  AdminCatalogView,
  AdminCreateCourseInput,
  ApiErrorBody,
  ApiErrorDetail,
  AttributeView,
  AuditLogView,
  CatalogTree,
  CourseCommentView,
  CourseFilters,
  CourseView,
  CouponValidationView,
  CouponView,
  CreateCouponInput,
  CreateCatalogInput,
  CreateCourseInput,
  CreateGroupInput,
  CreateLessonInput,
  CreateSectionInput,
  CreateUploadInput,
  CreateUserInput,
  AdminWalletRowView,
  CreditWalletOutcome,
  CurriculumView,
  EmailChangePreview,
  EnrollmentView,
  GroupDetail,
  GroupView,
  ImportNotesResult,
  LessonCommentView,
  LessonNoteView,
  LessonView,
  MediaAssetView,
  MediaKind,
  MessageData,
  Page,
  PendingEmailChange,
  ProfileView,
  PurchaseOutcome,
  PurchaseView,
  RatingSummaryView,
  RestoreUserInput,
  SectionView,
  SessionData,
  SessionView,
  StudioAnalyticsView,
  StudioStudentView,
  UpdateCatalogInput,
  UpdateCouponInput,
  UpdateCourseInput,
  UpdateGroupInput,
  UpdateLessonInput,
  UpdateSectionInput,
  UpdateUserInput,
  UploadMint,
  UserView,
  WalletTransactionView,
  WalletView,
} from './types';

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3000';

/**
 * Client-side `Idempotency-Key` for a single commerce command attempt.
 *
 * `crypto.randomUUID` only exists in secure contexts (HTTPS or localhost), so a
 * plain-HTTP deployment falls back to `getRandomValues` and, when even that is
 * unavailable, to `Math.random` with a timestamp prefix.
 */
export function idempotencyKey(): string {
  const uuid = randomUuid();
  return uuid ?? `key-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
}

/** Returns a v4 UUID when the runtime can produce one, else `null`. */
function randomUuid(): string | null {
  const cryptoApi = typeof globalThis === 'undefined' ? undefined : globalThis.crypto;
  if (cryptoApi && typeof cryptoApi.randomUUID === 'function') {
    try {
      return cryptoApi.randomUUID();
    } catch {
      // Fall through to the byte-based generator.
    }
  }

  if (cryptoApi && typeof cryptoApi.getRandomValues === 'function') {
    const bytes = new Uint8Array(16);
    cryptoApi.getRandomValues(bytes);
    bytes[6] = (bytes[6] & 0x0f) | 0x40;
    bytes[8] = (bytes[8] & 0x3f) | 0x80;
    const hex = [...bytes].map((byte) => byte.toString(16).padStart(2, '0'));
    return (
      `${hex.slice(0, 4).join('')}-${hex.slice(4, 6).join('')}-` +
      `${hex.slice(6, 8).join('')}-${hex.slice(8, 10).join('')}-` +
      `${hex.slice(10, 16).join('')}`
    );
  }

  return null;
}

/** `localStorage` key holding the access token across page loads. */
const ACCESS_TOKEN_STORAGE_KEY = 'micurso-access-token';

function readStoredToken(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage.getItem(ACCESS_TOKEN_STORAGE_KEY);
  } catch {
    // Storage can be unavailable (private mode, disabled cookies, quota).
    return null;
  }
}

function writeStoredToken(token: string | null): void {
  if (typeof window === 'undefined') return;
  try {
    if (token) window.localStorage.setItem(ACCESS_TOKEN_STORAGE_KEY, token);
    else window.localStorage.removeItem(ACCESS_TOKEN_STORAGE_KEY);
  } catch {
    // Non-fatal: the in-memory token still serves this page's lifetime.
  }
}

// Survives client-side navigation and page reloads; rehydrated on first load.
let accessToken: string | null = readStoredToken();

/**
 * True once a refresh has definitively failed for this page lifetime.
 *
 * Without it, every request on a stale page would retry `/auth/refresh` and
 * produce a burst of guaranteed-401 calls. The next successful token write
 * (a fresh login) resets it.
 */
let sessionEnded = false;

export function setAccessToken(token: string | null): void {
  accessToken = token;
  if (token) sessionEnded = false;
  writeStoredToken(token);
}

export function getAccessToken(): string | null {
  return accessToken;
}

/** Called when the session is over (refresh rejected), so the UI can react. */
type SessionExpiredListener = () => void;

const sessionExpiredListeners = new Set<SessionExpiredListener>();

/**
 * Subscribes to definitive session expiry.
 *
 * @param listener - Invoked once per expiry, never for transient failures.
 * @returns Unsubscribe function.
 */
export function onSessionExpired(listener: SessionExpiredListener): () => void {
  sessionExpiredListeners.add(listener);
  return () => {
    sessionExpiredListeners.delete(listener);
  };
}

function notifySessionExpired(): void {
  for (const listener of [...sessionExpiredListeners]) {
    try {
      listener();
    } catch {
      // A broken listener must not break the auth flow.
    }
  }
}

function decodeJwtPayload(token: string): Record<string, unknown> | null {
  const part = token.split('.')[1];
  if (!part || typeof atob !== 'function') return null;
  try {
    const base64 = part.replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64.padEnd(
      base64.length + ((4 - (base64.length % 4)) % 4),
      '=',
    );
    const payload: unknown = JSON.parse(atob(padded));
    return payload !== null && typeof payload === 'object'
      ? (payload as Record<string, unknown>)
      : null;
  } catch {
    return null;
  }
}

/**
 * True when the token is a JWT whose `exp` is still far enough in the future.
 * Used at bootstrap to decide whether a stored token can be reused as-is.
 * Opaque or malformed tokens report `false`, so the caller refreshes instead.
 */
export function isAccessTokenFresh(
  token: string | null,
  skewSeconds = 30,
): boolean {
  if (!token) return false;
  const exp = decodeJwtPayload(token)?.exp;
  if (typeof exp !== 'number' || !Number.isFinite(exp)) return false;
  return exp * 1000 - skewSeconds * 1000 > Date.now();
}

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details?: ApiErrorDetail[];
  readonly meta?: Record<string, unknown>;

  constructor(
    status: number,
    code: string,
    message: string,
    details?: ApiErrorDetail[],
    meta?: Record<string, unknown>,
  ) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
    this.meta = meta;
  }
}

// Endpoints that legitimately answer 401 without a valid session — retrying
// them after a silent refresh would loop (or, for logout, resurrect the session).
const NO_REFRESH_PATHS = new Set([
  '/auth/refresh',
  '/auth/login',
  '/auth/register',
  '/auth/logout',
  '/auth/logout/current',
  '/auth/logout/others',
]);

interface Envelope<T> {
  success?: boolean;
  data?: T;
  error?: ApiErrorBody;
}

async function parseBody<T>(res: Response): Promise<Envelope<T>> {
  const text = await res.text();
  if (!text) return {};
  try {
    return JSON.parse(text) as Envelope<T>;
  } catch {
    return {};
  }
}

async function doFetch<T>(
  path: string,
  init: RequestInit | undefined,
  token: string | null,
): Promise<T> {
  const headers = new Headers(init?.headers);
  if (init?.body != null && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, {
      ...init,
      headers,
      credentials: 'include',
    });
  } catch {
    throw new ApiError(0, 'network_error', 'Could not reach the server.');
  }

  const body = await parseBody<T>(res);

  if (!res.ok || body.success === false) {
    const error = body.error;
    throw new ApiError(
      res.status,
      error?.code ?? `http_${res.status}`,
      error?.message ?? `Request failed (${res.status}).`,
      error?.details,
      error?.meta,
    );
  }

  return body.data as T;
}

/**
 * Performs an authenticated API call, transparently refreshing the access
 * token once when the server rejects it.
 *
 * Refresh is single-flight, so a screen firing many parallel requests at an
 * expired token produces exactly one `/auth/refresh` rotation. Requests that
 * were already in flight when another one rotated the token replay with the
 * new token instead of rotating again.
 */
export async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const tokenUsed = accessToken;

  try {
    return await doFetch<T>(path, init, tokenUsed);
  } catch (err) {
    const expiredAccessToken =
      err instanceof ApiError &&
      err.status === 401 &&
      !NO_REFRESH_PATHS.has(path) &&
      !sessionEnded;
    if (!expiredAccessToken) throw err;

    // Someone else (another request or tab) already rotated while this call was
    // in flight: replay with the current token instead of rotating again.
    if (accessToken !== null && accessToken !== tokenUsed) {
      return await doFetch<T>(path, init, accessToken);
    }

    try {
      await refreshSession();
    } catch (refreshErr) {
      if (refreshErr instanceof ApiError && refreshErr.status === 401) {
        // The refresh token itself was rejected: the session is over.
        sessionEnded = true;
        setAccessToken(null);
        notifySessionExpired();
        throw err;
      }

      // Network or server failure: the cookie may still be valid. Keep the
      // token and surface the transient error instead of logging the user out.
      throw refreshErr;
    }

    return await doFetch<T>(path, init, accessToken);
  }
}

/**
 * One shared refresh at a time: every concurrent 401 awaits the same rotation.
 * Retries once when a concurrent rotation (usually another tab) invalidated the
 * presented cookie mid-flight.
 */
let refreshInFlight: Promise<SessionData> | null = null;

/** Delay before the one retry allowed after a cross-tab rotation race. */
const REFRESH_RACE_RETRY_MS = 200;

/**
 * Exchanges the httpOnly refresh cookie for a fresh access token and user.
 * Called on app bootstrap and when an authenticated request 401s.
 *
 * Single-flight: concurrent callers share one rotation, so `POST /auth/refresh`
 * is hit once even when a dozen requests fail together.
 */
export function refreshSession(): Promise<SessionData> {
  refreshInFlight ??= performRefresh().finally(() => {
    refreshInFlight = null;
  });
  return refreshInFlight;
}

async function performRefresh(): Promise<SessionData> {
  try {
    return await refreshOnce();
  } catch (err) {
    // A concurrent rotation (typically another tab sharing the cookie jar)
    // rejected ours; the winning response has already installed the new
    // cookie, so a single delayed retry succeeds.
    if (!(err instanceof ApiError) || err.code !== 'refresh_race') throw err;
    await sleep(REFRESH_RACE_RETRY_MS);
    return await refreshOnce();
  }
}

async function refreshOnce(): Promise<SessionData> {
  let res: Response;
  try {
    res = await fetch(`${API_URL}/auth/refresh`, {
      method: 'POST',
      credentials: 'include',
    });
  } catch {
    throw new ApiError(0, 'network_error', 'Could not reach the server.');
  }

  const body = await parseBody<SessionData>(res);

  if (!res.ok || body.success === false || !body.data) {
    const error = body.error;
    throw new ApiError(
      res.status,
      error?.code ?? `http_${res.status}`,
      error?.message ?? 'Session expired.',
      error?.details,
      error?.meta,
    );
  }

  setAccessToken(body.data.accessToken);
  return body.data;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export const api = {
  login(identifier: string, password: string): Promise<SessionData> {
    return request<SessionData>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ identifier, password }),
    });
  },

  register(input: {
    email: string;
    username: string;
    password: string;
    passwordConfirm: string;
  }): Promise<MessageData> {
    return request<MessageData>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  },

  verifyEmail(token: string): Promise<MessageData> {
    return request<MessageData>(
      `/auth/verify-email?token=${encodeURIComponent(token)}`,
    );
  },

  me(): Promise<UserView> {
    return request<UserView>('/auth/me');
  },

  logoutCurrent(): Promise<MessageData> {
    return request<MessageData>('/auth/logout/current', { method: 'POST' });
  },

  listMedia(params: {
    page?: number;
    limit?: number;
    kind?: MediaKind;
  } = {}): Promise<Page<MediaAssetView>> {
    const q = new URLSearchParams();
    if (params.page) q.set('page', String(params.page));
    if (params.limit) q.set('limit', String(params.limit));
    if (params.kind) q.set('kind', params.kind);
    const qs = q.toString();
    return request<Page<MediaAssetView>>(`/media${qs ? `?${qs}` : ''}`);
  },

  getMedia(id: string): Promise<MediaAssetView> {
    return request<MediaAssetView>(`/media/${id}`);
  },

  mintUpload(input: CreateUploadInput): Promise<UploadMint> {
    return request<UploadMint>('/media/uploads', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  },

  completeUpload(id: string): Promise<MediaAssetView> {
    return request<MediaAssetView>(`/media/uploads/${id}/complete`, {
      method: 'POST',
    });
  },

  deleteMedia(id: string): Promise<void> {
    return request<void>(`/media/${id}`, { method: 'DELETE' });
  },

  getCatalogTree(): Promise<CatalogTree> {
    return request<CatalogTree>('/catalogs');
  },

  getCourse(
    id: string,
    viewAs?: 'anonymous' | 'student' | null,
  ): Promise<CourseView> {
    const qs = viewAs ? `?viewAs=${viewAs}` : '';
    return request<CourseView>(`/courses/${id}${qs}`);
  },

  listPublicCourses(params: CourseFilters = {}): Promise<Page<CourseView>> {
    const q = new URLSearchParams();
    const numberParams = [
      'page',
      'limit',
      'minPriceCents',
      'maxPriceCents',
      'minDurationSeconds',
      'maxDurationSeconds',
      'minRating',
    ] as const;
    for (const key of numberParams) {
      const value = params[key];
      if (value !== undefined) q.set(key, String(value));
    }
    if (params.catalogId) q.set('catalogId', params.catalogId);
    if (params.ownerId) q.set('ownerId', params.ownerId);
    if (params.catalogIds?.length) {
      q.set('catalogIds', params.catalogIds.join(','));
    }
    if (params.search) q.set('search', params.search);
    if (params.sort) q.set('sort', params.sort);
    if (params.order) q.set('order', params.order);
    const qs = q.toString();
    return request<Page<CourseView>>(`/courses${qs ? `?${qs}` : ''}`);
  },

  getCurriculum(
    courseId: string,
    viewAs?: 'anonymous' | 'student' | null,
  ): Promise<CurriculumView> {
    const qs = viewAs ? `?viewAs=${viewAs}` : '';
    return request<CurriculumView>(`/courses/${courseId}/curriculum${qs}`);
  },

  listCourseComments(
    courseId: string,
    page = 1,
    limit = 25,
  ): Promise<Page<CourseCommentView>> {
    return request<Page<CourseCommentView>>(
      `/courses/${courseId}/comments?page=${page}&limit=${limit}`,
    );
  },

  createCourseComment(
    courseId: string,
    body: string,
  ): Promise<CourseCommentView> {
    return request<CourseCommentView>(`/courses/${courseId}/comments`, {
      method: 'POST',
      body: JSON.stringify({ body }),
    });
  },

  deleteCourseComment(
    courseId: string,
    commentId: string,
  ): Promise<MessageData> {
    return request<MessageData>(
      `/courses/${courseId}/comments/${commentId}`,
      { method: 'DELETE' },
    );
  },

  getCourseRating(courseId: string): Promise<RatingSummaryView> {
    return request<RatingSummaryView>(`/courses/${courseId}/ratings`);
  },

  rateCourse(courseId: string, rating: number): Promise<RatingSummaryView> {
    return request<RatingSummaryView>(`/courses/${courseId}/ratings`, {
      method: 'PUT',
      body: JSON.stringify({ rating }),
    });
  },

  deleteCourseRating(courseId: string): Promise<RatingSummaryView> {
    return request<RatingSummaryView>(`/courses/${courseId}/ratings`, {
      method: 'DELETE',
    });
  },

  listLessonComments(
    courseId: string,
    lessonId: string,
    page = 1,
    limit = 25,
  ): Promise<Page<LessonCommentView>> {
    return request<Page<LessonCommentView>>(
      `/courses/${courseId}/lessons/${lessonId}/comments?page=${page}&limit=${limit}`,
    );
  },

  createLessonComment(
    courseId: string,
    lessonId: string,
    body: string,
  ): Promise<LessonCommentView> {
    return request<LessonCommentView>(
      `/courses/${courseId}/lessons/${lessonId}/comments`,
      { method: 'POST', body: JSON.stringify({ body }) },
    );
  },

  deleteLessonComment(
    courseId: string,
    lessonId: string,
    commentId: string,
  ): Promise<MessageData> {
    return request<MessageData>(
      `/courses/${courseId}/lessons/${lessonId}/comments/${commentId}`,
      { method: 'DELETE' },
    );
  },

  listNotes(
    courseId: string,
    lessonId: string,
  ): Promise<LessonNoteView[]> {
    return request<LessonNoteView[]>(
      `/courses/${courseId}/lessons/${lessonId}/notes`,
    );
  },

  createNote(
    courseId: string,
    lessonId: string,
    body: string,
    timeSeconds: number,
  ): Promise<LessonNoteView> {
    return request<LessonNoteView>(
      `/courses/${courseId}/lessons/${lessonId}/notes`,
      { method: 'POST', body: JSON.stringify({ body, timeSeconds }) },
    );
  },

  updateNote(
    courseId: string,
    lessonId: string,
    noteId: string,
    patch: { body?: string; timeSeconds?: number },
  ): Promise<LessonNoteView> {
    return request<LessonNoteView>(
      `/courses/${courseId}/lessons/${lessonId}/notes/${noteId}`,
      { method: 'PATCH', body: JSON.stringify(patch) },
    );
  },

  deleteNote(
    courseId: string,
    lessonId: string,
    noteId: string,
  ): Promise<MessageData> {
    return request<MessageData>(
      `/courses/${courseId}/lessons/${lessonId}/notes/${noteId}`,
      { method: 'DELETE' },
    );
  },

  importNotes(
    courseId: string,
    lessonId: string,
    notes: Array<{ body: string; timeSeconds: number }>,
  ): Promise<ImportNotesResult> {
    return request<ImportNotesResult>(
      `/courses/${courseId}/lessons/${lessonId}/notes/import`,
      { method: 'POST', body: JSON.stringify({ notes }) },
    );
  },

  getProfile(username: string): Promise<ProfileView> {
    return request<ProfileView>(`/profiles/${encodeURIComponent(username)}`);
  },

  listProfiles(
    params: { search?: string; page?: number; limit?: number } = {},
  ): Promise<Page<ProfileView>> {
    const q = new URLSearchParams();
    if (params.search) q.set('search', params.search);
    if (params.page) q.set('page', String(params.page));
    if (params.limit) q.set('limit', String(params.limit));
    const qs = q.toString();
    return request<Page<ProfileView>>(`/profiles${qs ? `?${qs}` : ''}`);
  },

  forgotPassword(identifier: string): Promise<MessageData> {
    return request<MessageData>('/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ identifier }),
    });
  },

  resetPassword(input: {
    token: string;
    newPassword: string;
    passwordConfirm: string;
  }): Promise<MessageData> {
    return request<MessageData>('/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  },

  updateProfile(input: {
    firstName?: string | null;
    lastName?: string | null;
    phone?: string | null;
    bio?: string | null;
    avatarUrl?: string | null;
  }): Promise<UserView> {
    return request<UserView>('/auth/me', {
      method: 'PATCH',
      body: JSON.stringify(input),
    });
  },

  changePassword(input: {
    currentPassword: string;
    newPassword: string;
    passwordConfirm: string;
  }): Promise<MessageData> {
    return request<MessageData>('/auth/password', {
      method: 'PATCH',
      body: JSON.stringify(input),
    });
  },

  deleteAccount(password: string): Promise<MessageData> {
    return request<MessageData>('/auth/delete-account', {
      method: 'POST',
      body: JSON.stringify({ password, confirm: true }),
    });
  },

  listSessions(): Promise<{ sessions: SessionView[] }> {
    return request<{ sessions: SessionView[] }>('/auth/sessions');
  },

  revokeSession(id: string): Promise<MessageData> {
    return request<MessageData>(`/auth/sessions/${id}`, { method: 'DELETE' });
  },

  changeEmail(input: { email: string; password: string }): Promise<MessageData> {
    return request<MessageData>('/auth/email', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  },

  getPendingEmail(): Promise<PendingEmailChange | null> {
    return request<PendingEmailChange | null>('/auth/email');
  },

  cancelEmailChange(): Promise<MessageData> {
    return request<MessageData>('/auth/email', { method: 'DELETE' });
  },

  previewEmailApprove(token: string): Promise<EmailChangePreview> {
    return request<EmailChangePreview>(
      `/auth/email/approve?token=${encodeURIComponent(token)}`,
    );
  },

  approveEmail(token: string): Promise<MessageData> {
    return request<MessageData>('/auth/email/approve', {
      method: 'POST',
      body: JSON.stringify({ token }),
    });
  },

  listMyCourses(params: {
    page?: number;
    limit?: number;
    status?: string;
    visibility?: string;
    search?: string;
    sort?: string;
    order?: string;
  } = {}): Promise<Page<CourseView>> {
    const q = new URLSearchParams();
    if (params.page) q.set('page', String(params.page));
    if (params.limit) q.set('limit', String(params.limit));
    if (params.status) q.set('status', params.status);
    if (params.visibility) q.set('visibility', params.visibility);
    if (params.search) q.set('search', params.search);
    if (params.sort) q.set('sort', params.sort);
    if (params.order) q.set('order', params.order);
    const qs = q.toString();
    return request<Page<CourseView>>(`/courses/mine${qs ? `?${qs}` : ''}`);
  },

  createCourse(input: CreateCourseInput): Promise<CourseView> {
    return request<CourseView>('/courses', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  },

  updateCourse(id: string, input: UpdateCourseInput): Promise<CourseView> {
    return request<CourseView>(`/courses/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(input),
    });
  },

  deleteCourse(id: string): Promise<MessageData> {
    return request<MessageData>(`/courses/${id}`, { method: 'DELETE' });
  },

  createSection(courseId: string, input: CreateSectionInput): Promise<SectionView> {
    return request<SectionView>(`/courses/${courseId}/sections`, {
      method: 'POST',
      body: JSON.stringify(input),
    });
  },

  updateSection(
    courseId: string,
    sectionId: string,
    input: UpdateSectionInput,
  ): Promise<SectionView> {
    return request<SectionView>(
      `/courses/${courseId}/sections/${sectionId}`,
      { method: 'PATCH', body: JSON.stringify(input) },
    );
  },

  deleteSection(courseId: string, sectionId: string): Promise<MessageData> {
    return request<MessageData>(`/courses/${courseId}/sections/${sectionId}`, {
      method: 'DELETE',
    });
  },

  reorderSections(courseId: string, sectionIds: string[]): Promise<CurriculumView> {
    return request<CurriculumView>(`/courses/${courseId}/sections/order`, {
      method: 'PUT',
      body: JSON.stringify({ sectionIds }),
    });
  },

  createLesson(
    courseId: string,
    sectionId: string,
    input: CreateLessonInput,
  ): Promise<LessonView> {
    return request<LessonView>(
      `/courses/${courseId}/sections/${sectionId}/lessons`,
      { method: 'POST', body: JSON.stringify(input) },
    );
  },

  updateLesson(
    courseId: string,
    sectionId: string,
    lessonId: string,
    input: UpdateLessonInput,
  ): Promise<LessonView> {
    return request<LessonView>(
      `/courses/${courseId}/sections/${sectionId}/lessons/${lessonId}`,
      { method: 'PATCH', body: JSON.stringify(input) },
    );
  },

  attachLessonMedia(
    courseId: string,
    sectionId: string,
    lessonId: string,
    mediaAssetId: string,
  ): Promise<CurriculumView> {
    return request<CurriculumView>(
      `/courses/${courseId}/sections/${sectionId}/lessons/${lessonId}/attachments`,
      { method: "POST", body: JSON.stringify({ mediaAssetId }) },
    );
  },

  detachLessonMedia(
    courseId: string,
    sectionId: string,
    lessonId: string,
    attachmentId: string,
  ): Promise<CurriculumView> {
    return request<CurriculumView>(
      `/courses/${courseId}/sections/${sectionId}/lessons/${lessonId}/attachments/${attachmentId}`,
      { method: "DELETE" },
    );
  },

  deleteLesson(
    courseId: string,
    sectionId: string,
    lessonId: string,
  ): Promise<MessageData> {
    return request<MessageData>(
      `/courses/${courseId}/sections/${sectionId}/lessons/${lessonId}`,
      { method: 'DELETE' },
    );
  },

  reorderLessons(
    courseId: string,
    sectionId: string,
    lessonIds: string[],
  ): Promise<CurriculumView> {
    return request<CurriculumView>(
      `/courses/${courseId}/sections/${sectionId}/lessons/order`,
      { method: 'PUT', body: JSON.stringify({ lessonIds }) },
    );
  },

  // Deleted-account self-service recovery.
  recoverAccount(email: string): Promise<MessageData> {
    return request<MessageData>('/auth/recover-account', {
      method: 'POST',
      body: JSON.stringify({ email }),
    });
  },

  approveRecovery(token: string): Promise<MessageData> {
    return request<MessageData>('/auth/recover-account/approve', {
      method: 'POST',
      body: JSON.stringify({ token }),
    });
  },

  logoutAll(): Promise<MessageData> {
    return request<MessageData>('/auth/logout', { method: 'POST' });
  },

  logoutOthers(): Promise<MessageData> {
    return request<MessageData>('/auth/logout/others', { method: 'POST' });
  },

  // Enrollments (My Learning).
  listMyEnrollments(
    params: { page?: number; limit?: number } = {},
  ): Promise<Page<EnrollmentView>> {
    const q = new URLSearchParams();
    if (params.page) q.set('page', String(params.page));
    if (params.limit) q.set('limit', String(params.limit));
    const qs = q.toString();
    return request<Page<EnrollmentView>>(
      `/enrollments/mine${qs ? `?${qs}` : ''}`,
    );
  },

  // Commerce.
  enroll(
    courseId: string,
    idempotencyKey: string,
    couponCode?: string,
  ): Promise<PurchaseOutcome> {
    return request<PurchaseOutcome>(`/courses/${courseId}/enrollment`, {
      method: 'POST',
      headers: { 'Idempotency-Key': idempotencyKey },
      body: JSON.stringify(couponCode ? { couponCode } : {}),
    });
  },

  // Course coupons
  listCourseCoupons(courseId: string): Promise<{ coupons: CouponView[] }> {
    return request<{ coupons: CouponView[] }>(`/courses/${courseId}/coupons`);
  },

  createCourseCoupon(
    courseId: string,
    input: CreateCouponInput,
  ): Promise<CouponView> {
    return request<CouponView>(`/courses/${courseId}/coupons`, {
      method: 'POST',
      body: JSON.stringify(input),
    });
  },

  updateCourseCoupon(
    courseId: string,
    couponId: string,
    input: UpdateCouponInput,
  ): Promise<CouponView> {
    return request<CouponView>(`/courses/${courseId}/coupons/${couponId}`, {
      method: 'PATCH',
      body: JSON.stringify(input),
    });
  },

  deleteCourseCoupon(courseId: string, couponId: string): Promise<MessageData> {
    return request<MessageData>(`/courses/${courseId}/coupons/${couponId}`, {
      method: 'DELETE',
    });
  },

  validateCoupon(
    courseId: string,
    code: string,
  ): Promise<CouponValidationView> {
    return request<CouponValidationView>(`/courses/${courseId}/coupons/validate`, {
      method: 'POST',
      body: JSON.stringify({ code }),
    });
  },

  // Admin coupons
  listAdminCoupons(params: {
    page?: number;
    limit?: number;
    courseId?: string;
    search?: string;
    active?: boolean;
  } = {}): Promise<Page<CouponView>> {
    const q = new URLSearchParams();
    if (params.page) q.set('page', String(params.page));
    if (params.limit) q.set('limit', String(params.limit));
    if (params.courseId) q.set('courseId', params.courseId);
    if (params.search) q.set('search', params.search);
    if (params.active !== undefined) q.set('active', String(params.active));
    const qs = q.toString();
    return request<Page<CouponView>>(`/admin/coupons${qs ? `?${qs}` : ''}`);
  },

  createAdminCoupon(
    courseId: string,
    input: CreateCouponInput,
  ): Promise<CouponView> {
    return request<CouponView>('/admin/coupons', {
      method: 'POST',
      body: JSON.stringify({ ...input, courseId }),
    });
  },

  updateAdminCoupon(
    couponId: string,
    input: UpdateCouponInput,
  ): Promise<CouponView> {
    return request<CouponView>(`/admin/coupons/${couponId}`, {
      method: 'PATCH',
      body: JSON.stringify(input),
    });
  },

  deleteAdminCoupon(couponId: string): Promise<MessageData> {
    return request<MessageData>(`/admin/coupons/${couponId}`, {
      method: 'DELETE',
    });
  },

  listMyPurchases(
    params: { page?: number; limit?: number } = {},
  ): Promise<Page<PurchaseView>> {
    const q = new URLSearchParams();
    if (params.page) q.set('page', String(params.page));
    if (params.limit) q.set('limit', String(params.limit));
    const qs = q.toString();
    return request<Page<PurchaseView>>(`/purchases/mine${qs ? `?${qs}` : ''}`);
  },

  /** Refunds one of the caller's own purchases (the server enforces the window). */
  refundMyPurchase(
    purchaseId: string,
    idempotencyKey: string,
    reason?: string,
  ): Promise<PurchaseOutcome> {
    return request<PurchaseOutcome>(`/purchases/${purchaseId}/refund`, {
      method: 'POST',
      headers: { 'Idempotency-Key': idempotencyKey },
      body: JSON.stringify(reason ? { reason } : {}),
    });
  },

  // Studio reporting.
  studioAnalytics(
    courseId: string,
    params: {
      days?: number;
      interval?: 'day' | 'week' | 'month';
      from?: string;
      to?: string;
    } = {},
  ): Promise<StudioAnalyticsView> {
    const q = new URLSearchParams();
    if (params.days) q.set('days', String(params.days));
    if (params.interval) q.set('interval', params.interval);
    if (params.from) q.set('from', params.from);
    if (params.to) q.set('to', params.to);
    const qs = q.toString();
    return request<StudioAnalyticsView>(
      `/studio/courses/${courseId}/analytics${qs ? `?${qs}` : ''}`,
    );
  },

  studioStudents(
    courseId: string,
    params: {
      page?: number;
      limit?: number;
      search?: string;
      status?: string;
      from?: string;
      to?: string;
    } = {},
  ): Promise<Page<StudioStudentView>> {
    const q = new URLSearchParams();
    if (params.page) q.set('page', String(params.page));
    if (params.limit) q.set('limit', String(params.limit));
    if (params.search) q.set('search', params.search);
    if (params.status) q.set('status', params.status);
    if (params.from) q.set('from', params.from);
    if (params.to) q.set('to', params.to);
    const qs = q.toString();
    return request<Page<StudioStudentView>>(
      `/studio/courses/${courseId}/students${qs ? `?${qs}` : ''}`,
    );
  },

  // Wallet.
  getWallet(): Promise<WalletView> {
    return request<WalletView>('/wallet');
  },

  listWalletTransactions(
    params: { page?: number; limit?: number } = {},
  ): Promise<Page<WalletTransactionView>> {
    const q = new URLSearchParams();
    if (params.page) q.set('page', String(params.page));
    if (params.limit) q.set('limit', String(params.limit));
    const qs = q.toString();
    return request<Page<WalletTransactionView>>(
      `/wallet/transactions${qs ? `?${qs}` : ''}`,
    );
  },

  admin: {
    listUsers(params: {
      page?: number;
      limit?: number;
      status?: string;
      search?: string;
      emailVerified?: boolean;
      isSuperuser?: boolean;
      joinedFrom?: string;
      joinedTo?: string;
      groupIds?: string[];
      attributeKeys?: string[];
      sort?: string;
      order?: string;
    } = {}): Promise<Page<UserView>> {
      const q = new URLSearchParams();
      if (params.page) q.set('page', String(params.page));
      if (params.limit) q.set('limit', String(params.limit));
      if (params.status) q.set('status', params.status);
      if (params.search) q.set('search', params.search);
      if (params.emailVerified != null)
        q.set('emailVerified', String(params.emailVerified));
      if (params.isSuperuser != null)
        q.set('isSuperuser', String(params.isSuperuser));
      if (params.joinedFrom) q.set('joinedFrom', params.joinedFrom);
      if (params.joinedTo) q.set('joinedTo', params.joinedTo);
      if (params.groupIds?.length)
        q.set('groupIds', params.groupIds.join(','));
      if (params.attributeKeys?.length)
        q.set('attributeKeys', params.attributeKeys.join(','));
      if (params.sort) q.set('sort', params.sort);
      if (params.order) q.set('order', params.order);
      const qs = q.toString();
      return request<Page<UserView>>(`/users${qs ? `?${qs}` : ''}`);
    },

    createUser(input: CreateUserInput): Promise<UserView> {
      return request<UserView>('/users', {
        method: 'POST',
        body: JSON.stringify(input),
      });
    },

    getUser(id: string, withDeleted = false): Promise<UserView> {
      const qs = withDeleted ? '?withDeleted=true' : '';
      return request<UserView>(`/users/${id}${qs}`);
    },

    updateUser(id: string, input: UpdateUserInput): Promise<UserView> {
      return request<UserView>(`/users/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(input),
      });
    },

    restoreUser(id: string, input: RestoreUserInput): Promise<UserView> {
      return request<UserView>(`/users/${id}/restore`, {
        method: 'POST',
        body: JSON.stringify(input),
      });
    },

    deleteUser(id: string): Promise<MessageData> {
      return request<MessageData>(`/users/${id}`, { method: 'DELETE' });
    },

    setUserSuperuser(id: string, isSuperuser: boolean): Promise<UserView> {
      return request<UserView>(`/users/${id}/superuser`, {
        method: 'PUT',
        body: JSON.stringify({ isSuperuser }),
      });
    },

    setUserStaff(id: string, isStaff: boolean): Promise<UserView> {
      return request<UserView>(`/users/${id}/staff`, {
        method: 'PUT',
        body: JSON.stringify({ isStaff }),
      });
    },

    grantUserAttribute(id: string, key: string): Promise<MessageData> {
      return request<MessageData>(`/users/${id}/attributes/${key}`, {
        method: 'PUT',
      });
    },

    revokeUserAttribute(id: string, key: string): Promise<MessageData> {
      return request<MessageData>(`/users/${id}/attributes/${key}`, {
        method: 'DELETE',
      });
    },

    listGroups(params: {
      search?: string;
      attributeKeys?: string[];
    } = {}): Promise<{ groups: GroupView[] }> {
      const q = new URLSearchParams();
      if (params.search) q.set('search', params.search);
      if (params.attributeKeys?.length)
        q.set('attributeKeys', params.attributeKeys.join(','));
      const qs = q.toString();
      return request<{ groups: GroupView[] }>(`/groups${qs ? `?${qs}` : ''}`);
    },

    createGroup(input: CreateGroupInput): Promise<GroupView> {
      return request<GroupView>('/groups', {
        method: 'POST',
        body: JSON.stringify(input),
      });
    },

    getGroup(id: string): Promise<GroupDetail> {
      return request<GroupDetail>(`/groups/${id}`);
    },

    updateGroup(id: string, input: UpdateGroupInput): Promise<GroupView> {
      return request<GroupView>(`/groups/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(input),
      });
    },

    deleteGroup(id: string): Promise<MessageData> {
      return request<MessageData>(`/groups/${id}`, { method: 'DELETE' });
    },

    attachGroupAttribute(id: string, key: string): Promise<{ attributes: string[] }> {
      return request<{ attributes: string[] }>(`/groups/${id}/attributes/${key}`, {
        method: 'PUT',
      });
    },

    detachGroupAttribute(
      id: string,
      key: string,
    ): Promise<{ attributes: string[] }> {
      return request<{ attributes: string[] }>(
        `/groups/${id}/attributes/${key}`,
        { method: 'DELETE' },
      );
    },

    addGroupMember(id: string, userId: string): Promise<MessageData> {
      return request<MessageData>(`/groups/${id}/members/${userId}`, {
        method: 'PUT',
      });
    },

    removeGroupMember(id: string, userId: string): Promise<MessageData> {
      return request<MessageData>(`/groups/${id}/members/${userId}`, {
        method: 'DELETE',
      });
    },

    listWallets(params: {
      page?: number;
      limit?: number;
      search?: string;
      sort?: string;
      order?: string;
    } = {}): Promise<Page<AdminWalletRowView>> {
      const q = new URLSearchParams();
      if (params.page) q.set('page', String(params.page));
      if (params.limit) q.set('limit', String(params.limit));
      if (params.search) q.set('search', params.search);
      if (params.sort) q.set('sort', params.sort);
      if (params.order) q.set('order', params.order);
      const qs = q.toString();
      return request<Page<AdminWalletRowView>>(
        `/admin/wallets${qs ? `?${qs}` : ''}`,
      );
    },

    getWallet(userId: string): Promise<WalletView> {
      return request<WalletView>(`/admin/wallets/${userId}`);
    },

    listWalletTransactions(
      userId: string,
      params: { page?: number; limit?: number } = {},
    ): Promise<Page<WalletTransactionView>> {
      const q = new URLSearchParams();
      if (params.page) q.set('page', String(params.page));
      if (params.limit) q.set('limit', String(params.limit));
      const qs = q.toString();
      return request<Page<WalletTransactionView>>(
        `/admin/wallets/${userId}/transactions${qs ? `?${qs}` : ''}`,
      );
    },

    creditWallet(
      userId: string,
      input: { amountCents: string; reason: string },
      idempotencyKey: string,
    ): Promise<CreditWalletOutcome> {
      return request<CreditWalletOutcome>(`/admin/wallets/${userId}/credits`, {
        method: 'POST',
        headers: { 'Idempotency-Key': idempotencyKey },
        body: JSON.stringify(input),
      });
    },

    listPurchases(params: {
      page?: number;
      limit?: number;
      status?: string;
      search?: string;
      sort?: string;
      order?: string;
    } = {}): Promise<Page<PurchaseView>> {
      const q = new URLSearchParams();
      if (params.page) q.set('page', String(params.page));
      if (params.limit) q.set('limit', String(params.limit));
      if (params.status) q.set('status', params.status);
      if (params.search) q.set('search', params.search);
      if (params.sort) q.set('sort', params.sort);
      if (params.order) q.set('order', params.order);
      const qs = q.toString();
      return request<Page<PurchaseView>>(
        `/admin/purchases${qs ? `?${qs}` : ''}`,
      );
    },

    refundPurchase(
      purchaseId: string,
      idempotencyKey: string,
      reason?: string,
    ): Promise<PurchaseOutcome> {
      return request<PurchaseOutcome>(`/admin/purchases/${purchaseId}/refund`, {
        method: 'POST',
        headers: { 'Idempotency-Key': idempotencyKey },
        body: JSON.stringify(reason ? { reason } : {}),
      });
    },

    listAttributes(): Promise<{ attributes: AttributeView[] }> {
      return request<{ attributes: AttributeView[] }>('/attributes');
    },

    listAuditLogs(params: {
      page?: number;
      limit?: number;
      action?: string;
      actorUserId?: string;
      actorSearch?: string;
      targetType?: string;
      targetId?: string;
      ip?: string;
      success?: boolean;
      from?: string;
      to?: string;
    } = {}): Promise<Page<AuditLogView>> {
      const q = new URLSearchParams();
      if (params.page) q.set('page', String(params.page));
      if (params.limit) q.set('limit', String(params.limit));
      if (params.action) q.set('action', params.action);
      if (params.actorUserId) q.set('actorUserId', params.actorUserId);
      if (params.actorSearch) q.set('actorSearch', params.actorSearch);
      if (params.targetType) q.set('targetType', params.targetType);
      if (params.targetId) q.set('targetId', params.targetId);
      if (params.ip) q.set('ip', params.ip);
      if (params.success != null) q.set('success', String(params.success));
      if (params.from) q.set('from', params.from);
      if (params.to) q.set('to', params.to);
      const qs = q.toString();
      return request<Page<AuditLogView>>(`/audit-logs${qs ? `?${qs}` : ''}`);
    },

    listCatalogs(): Promise<{ catalogs: AdminCatalogView[] }> {
      return request<{ catalogs: AdminCatalogView[] }>('/admin/catalogs');
    },

    getCatalog(id: string): Promise<AdminCatalogView> {
      return request<AdminCatalogView>(`/admin/catalogs/${id}`);
    },

    createCatalog(input: CreateCatalogInput): Promise<AdminCatalogView> {
      return request<AdminCatalogView>('/admin/catalogs', {
        method: 'POST',
        body: JSON.stringify(input),
      });
    },

    updateCatalog(
      id: string,
      input: UpdateCatalogInput,
    ): Promise<AdminCatalogView> {
      return request<AdminCatalogView>(`/admin/catalogs/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(input),
      });
    },

    deleteCatalog(id: string): Promise<MessageData> {
      return request<MessageData>(`/admin/catalogs/${id}`, { method: 'DELETE' });
    },

    listCourses(params: {
      page?: number;
      limit?: number;
      status?: string;
      visibility?: string;
      ownerId?: string;
      catalogId?: string;
      search?: string;
      sort?: string;
      order?: string;
    } = {}): Promise<Page<CourseView>> {
      const q = new URLSearchParams();
      if (params.page) q.set('page', String(params.page));
      if (params.limit) q.set('limit', String(params.limit));
      if (params.status) q.set('status', params.status);
      if (params.visibility) q.set('visibility', params.visibility);
      if (params.ownerId) q.set('ownerId', params.ownerId);
      if (params.catalogId) q.set('catalogId', params.catalogId);
      if (params.search) q.set('search', params.search);
      if (params.sort) q.set('sort', params.sort);
      if (params.order) q.set('order', params.order);
      const qs = q.toString();
      return request<Page<CourseView>>(`/admin/courses${qs ? `?${qs}` : ''}`);
    },

    getCourse(id: string): Promise<CourseView> {
      return request<CourseView>(`/admin/courses/${id}`);
    },

    createCourse(input: AdminCreateCourseInput): Promise<CourseView> {
      return request<CourseView>('/admin/courses', {
        method: 'POST',
        body: JSON.stringify(input),
      });
    },

    updateCourse(id: string, input: UpdateCourseInput): Promise<CourseView> {
      return request<CourseView>(`/admin/courses/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(input),
      });
    },

    deleteCourse(id: string): Promise<MessageData> {
      return request<MessageData>(`/admin/courses/${id}`, { method: 'DELETE' });
    },
  },
};
