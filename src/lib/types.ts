// Types mirroring the backend response DTOs (see the NestJS OpenAPI doc at /docs-json).

export interface UserGroupRef {
  id: string;
  name: string;
}

export interface UserView {
  id: string;
  email: string;
  username: string;
  firstName: string | null;
  lastName: string | null;
  phone: string | null;
  bio: string | null;
  avatarUrl: string | null;
  isSuperuser: boolean;
  /** Staff flag: may use the admin panel; attributes decide what is allowed. */
  isStaff: boolean;
  emailVerified: boolean;
  deletedAt: string | null;
  createdAt: string;
  /** Admin reads: effective attribute keys (direct plus group grants). */
  attributes?: string[];
  /** Admin reads: attribute keys granted directly on the user. */
  directAttributes?: string[];
  /** Admin reads: groups the user belongs to. */
  groups?: UserGroupRef[];
}

export type MediaKind = 'video' | 'image' | 'file';
export type MediaStatus =
  | 'pending'
  | 'uploaded'
  | 'processing'
  | 'ready'
  | 'failed';

export interface MediaAssetView {
  id: string;
  kind: MediaKind;
  status: MediaStatus;
  progress: number;
  mimeType: string;
  sizeBytes: number;
  originalName: string;
  publicUrl: string | null;
  playbackUrl: string | null;
  durationSeconds: number | null;
  errorMessage: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNext: boolean;
  hasPrevious: boolean;
}

export interface Page<T> {
  page: T[];
  pagination: PaginationMeta;
}

export interface ApiErrorDetail {
  field?: string;
  message: string;
}

export interface ApiErrorBody {
  code: string;
  message: string;
  details?: ApiErrorDetail[];
  meta?: Record<string, unknown>;
}

export interface SessionData {
  accessToken: string;
  user: UserView;
}

export interface MessageData {
  message: string;
}

export interface CreateUploadInput {
  kind: MediaKind;
  filename: string;
  mimeType: string;
  sizeBytes: number;
}

export interface UploadMint {
  assetId: string;
  uploadUrl: string;
}

// Courses & catalogs
export type CourseStatus = 'draft' | 'published' | 'archived';
export type CourseVisibility = 'public' | 'private';

export interface CourseOwnerView {
  id: string;
  username: string;
  firstName: string | null;
  lastName: string | null;
  bio: string | null;
  avatarUrl: string | null;
}

export interface CourseCatalogView {
  id: string;
  name: string;
  slug: string;
  parentId: string | null;
}

export interface CourseView {
  id: string;
  ownerId: string;
  owner: CourseOwnerView;
  title: string;
  slug: string;
  description: string | null;
  coverImageUrl: string | null;
  priceCents: number;
  visibility: CourseVisibility;
  status: CourseStatus;
  enrollmentCount: number;
  /** Sum of lesson durations, in seconds. */
  durationSeconds: number;
  /** Mean star rating rounded to two decimals; null when unrated. */
  ratingAverage: number | null;
  ratingCount: number;
  commentCount: number;
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
  catalogs: CourseCatalogView[];
  /** Only present on detail reads with the viewer resolved. */
  viewer?: CourseViewerState;
}

/** Viewer-relative entitlements attached to `GET /courses/:id`. */
export interface CourseViewerState {
  isOwner: boolean;
  enrollmentStatus: 'active' | 'revoked' | null;
  canAccessContent: boolean;
  isPurchasable: boolean;
  /** Set while an owner or admin previews the course as a learner. */
  previewAs: 'anonymous' | 'student' | null;
}

// Wallets & enrollments
export interface WalletView {
  walletId: string | null;
  userId: string;
  currency: string;
  /** Decimal string (USD cents) — never parse into a float. */
  balanceCents: string;
}

export interface WalletTransactionView {
  id: string;
  kind:
    | 'wallet_credit'
    | 'course_purchase'
    | 'course_refund'
    | 'course_sale'
    | 'course_creator_clawback';
  /** Signed wallet-side amount in USD cents (decimal string). */
  amountCents: string;
  currency: string;
  description: string;
  createdAt: string;
}

export interface EnrolledCourseView {
  id: string;
  title: string;
  slug: string;
  ownerId: string;
  status: CourseStatus;
  visibility: CourseVisibility;
  coverImageUrl: string | null;
  durationSeconds: number;
  enrollmentCount: number;
  priceCents: number;
  ratingAverage: number | null;
  ratingCount: number;
  commentCount: number;
  /** Public author summary, shown on the learning card. */
  owner: {
    username: string;
    firstName: string | null;
    lastName: string | null;
    bio: string | null;
    avatarUrl: string | null;
  };
  /** False once the course is soft-deleted: history survives, content does not. */
  contentAvailable: boolean;
}

export interface EnrollmentView {
  id: string;
  status: 'active' | 'revoked';
  enrolledAt: string;
  revokedAt: string | null;
  course: EnrolledCourseView;
}

export interface AdminWalletRowView {
  walletId: string;
  userId: string;
  email: string;
  username: string;
  firstName: string | null;
  lastName: string | null;
  currency: string;
  balanceCents: string;
  createdAt: string;
  updatedAt: string;
}

export interface WalletTopupView {
  id: string;
  source: 'admin_manual' | 'payment_provider';
  status: 'pending' | 'credited' | 'failed' | 'canceled';
  amountCents: string;
  currency: string;
  targetUserId: string;
  idempotencyKey: string;
  externalReference: string | null;
  creditedTransactionId: string | null;
  createdAt: string;
}

export interface CreditWalletOutcome {
  topup: WalletTopupView;
  wallet: WalletView;
  replayed: boolean;
}

export type PurchaseStatus = 'completed' | 'refunded';

export interface PurchaseView {
  id: string;
  buyerId: string;
  sellerId: string;
  courseId: string;
  courseTitle: string;
  amountCents: string;
  currency: string;
  status: PurchaseStatus;
  purchaseTransactionId: string | null;
  refundTransactionId: string | null;
  purchasedAt: string;
  refundedAt: string | null;
  buyerUsername?: string | null;
  buyerEmail?: string | null;
}

export interface PurchaseOutcome {
  purchase: PurchaseView;
  wallet: WalletView;
  replayed: boolean;
}

/** One purchaser in a creator's course roster. */
export interface StudioStudentView {
  purchaseId: string;
  buyerId: string;
  username: string;
  email: string;
  firstName: string | null;
  lastName: string | null;
  avatarUrl: string | null;
  amountCents: string;
  discountCents: string;
  couponCode: string | null;
  status: PurchaseStatus;
  purchasedAt: string;
  refundedAt: string | null;
  enrollmentStatus: string | null;
}

/** One bucket of a creator's revenue chart. */
export interface StudioRevenuePoint {
  date: string;
  revenueCents: string;
  refundCents: string;
  sales: number;
  refunds: number;
}

/** Coupon performance inside the selected analytics range. */
export interface StudioCouponStat {
  id: string;
  code: string;
  title: string;
  type: CouponType;
  value: number;
  active: boolean;
  totalRedemptions: number;
  uses: number;
  discountCents: string;
  revenueCents: string;
}

/** Creator analytics payload for one course. */
export interface StudioAnalyticsView {
  course: {
    id: string;
    title: string;
    priceCents: number;
    status: string;
    enrollmentCount: number;
  };
  range: { from: string; to: string; interval: "day" | "week" | "month" };
  summary: {
    grossCents: string;
    refundedCents: string;
    netCents: string;
    couponDiscountCents: string;
    sales: number;
    refunds: number;
    netSales: number;
    activeStudents: number;
    averageOrderCents: string;
    conversionRate: number | null;
  };
  series: StudioRevenuePoint[];
  coupons: StudioCouponStat[];
}

export interface CatalogTreeNode {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  parentId: string | null;
  children: CatalogTreeNode[];
}

export interface CatalogTree {
  catalogs: CatalogTreeNode[];
}

export interface LessonAttachmentView {
  id: string;
  kind: MediaKind;
  name: string;
  mimeType: string;
  sizeBytes: number;
  /** Download URL; null while the lesson is locked for this caller. */
  url: string | null;
}

export interface LessonView {
  id: string;
  sectionId: string;
  title: string;
  description: string | null;
  hasVideo?: boolean;
  videoAssetId?: string | null;
  videoSource?: 'managed' | 'external' | null;
  videoAccess?: 'unlocked' | 'locked' | 'unavailable' | 'insecure';
  videoUrl: string | null;
  /** Uploaded thumbnail, else the poster cut from the video; null when neither. */
  thumbnailUrl?: string | null;
  durationSeconds: number | null;
  isPreview: boolean;
  attachments: LessonAttachmentView[];
  position: number;
  createdAt: string;
  updatedAt: string;
}

export interface SectionView {
  id: string;
  courseId: string;
  title: string;
  position: number;
  lessons: LessonView[];
  createdAt: string;
  updatedAt: string;
}

export interface CurriculumView {
  courseId: string;
  sections: SectionView[];
  totalLessons: number;
  totalDurationSeconds: number;
}

// Course & lesson engagement (comments and ratings)
export interface CommentAuthorView {
  id: string;
  username: string;
  firstName: string | null;
  lastName: string | null;
  avatarUrl: string | null;
}

export interface CourseCommentView {
  id: string;
  courseId: string;
  authorId: string;
  author: CommentAuthorView;
  body: string;
  createdAt: string;
  updatedAt: string;
}

export interface LessonCommentView {
  id: string;
  lessonId: string;
  authorId: string;
  author: CommentAuthorView;
  body: string;
  createdAt: string;
  updatedAt: string;
}

export interface MyRatingView {
  rating: number;
  createdAt: string;
  updatedAt: string;
}

export interface RatingSummaryView {
  courseId: string;
  averageRating: number | null;
  ratingCount: number;
  distribution: Record<string, number>;
  mine: MyRatingView | null;
}

// Private lesson notes
export interface LessonNoteView {
  id: string;
  lessonId: string;
  /** Video position in whole seconds. */
  timeSeconds: number;
  body: string;
  createdAt: string;
  updatedAt: string;
}

export interface ImportNotesResult {
  imported: number;
  skipped: number;
  notes: LessonNoteView[];
}

// Public creator profiles
export interface ProfileView {
  id: string;
  username: string;
  firstName: string | null;
  lastName: string | null;
  bio: string | null;
  avatarUrl: string | null;
  createdAt: string;
  publishedCourseCount: number;
}

// Sessions & email change
export interface SessionView {
  id: string;
  ip: string | null;
  userAgent: string | null;
  createdAt: string;
  lastUsedAt: string;
  expiresAt: string;
  current: boolean;
}

export interface PendingEmailChange {
  newEmail: string;
  createdAt: string;
  expiresAt: string;
}

export interface EmailChangePreview {
  newEmail: string;
  expiresAt: string;
}

export interface CreateCourseInput {
  title: string;
  slug: string;
  description?: string | null;
  coverImageUrl?: string | null;
  priceCents?: number;
  visibility?: CourseVisibility;
  catalogIds?: string[];
}

export interface UpdateCourseInput {
  title?: string;
  slug?: string;
  description?: string | null;
  coverImageUrl?: string | null;
  priceCents?: number;
  visibility?: CourseVisibility;
  status?: CourseStatus;
  catalogIds?: string[];
}

// Curriculum authoring
export interface CreateSectionInput {
  title: string;
}

export interface UpdateSectionInput {
  title?: string;
}

export interface CreateLessonInput {
  title: string;
  description?: string | null;
  videoUrl?: string | null;
  videoAssetId?: string | null;
  thumbnailUrl?: string | null;
  durationSeconds?: number | null;
  isPreview?: boolean;
}

export interface UpdateLessonInput {
  title?: string;
  description?: string | null;
  videoUrl?: string | null;
  videoAssetId?: string | null;
  thumbnailUrl?: string | null;
  durationSeconds?: number | null;
  isPreview?: boolean;
}

// Admin surface
export type AdminUserStatus = 'active' | 'deleted' | 'all';

export interface CreateUserInput {
  email: string;
  username: string;
  password: string;
  passwordConfirm: string;
  firstName?: string | null;
  lastName?: string | null;
  phone?: string | null;
}

export interface UpdateUserInput {
  email?: string;
  username?: string;
  firstName?: string | null;
  lastName?: string | null;
  phone?: string | null;
  bio?: string | null;
  avatarUrl?: string | null;
}

export interface RestoreUserInput {
  email?: string;
  username?: string;
}

export interface AttributeView {
  key: string;
  description: string;
}

export interface GroupView {
  id: string;
  name: string;
  description: string | null;
  attributes: string[];
  memberCount: number;
}

export interface GroupMemberView {
  id: string;
  username: string;
  email: string;
}

export interface GroupDetail extends GroupView {
  members: GroupMemberView[];
}

export interface CreateGroupInput {
  name: string;
  description?: string | null;
}

export interface UpdateGroupInput {
  name?: string;
  description?: string | null;
}

export interface AuditLogView {
  id: string;
  actorUserId: string | null;
  action: string;
  targetType: string | null;
  targetId: string | null;
  ip: string | null;
  userAgent: string | null;
  statusCode: number;
  success: boolean;
  createdAt: string;
}

export interface AdminCatalogView {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  parentId: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateCatalogInput {
  name: string;
  slug: string;
  description?: string | null;
  parentId?: string | null;
}

export interface UpdateCatalogInput {
  name?: string;
  slug?: string;
  description?: string | null;
  parentId?: string | null;
}

export interface AdminCreateCourseInput extends CreateCourseInput {
  ownerId: string;
}

// Coupons
export type CouponType = 'percent' | 'fixed';

export interface CouponView {
  id: string;
  courseId: string;
  courseTitle?: string;
  code: string;
  title: string;
  type: CouponType;
  /** Percent 1-100, or USD cents for a fixed discount. */
  value: number;
  active: boolean;
  startsAt: string | null;
  expiresAt: string | null;
  maxRedemptions: number | null;
  redemptionCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface CouponValidationView {
  couponId: string;
  code: string;
  title: string;
  priceCents: number;
  discountCents: number;
  finalPriceCents: number;
}

export interface CreateCouponInput {
  code: string;
  title: string;
  type: CouponType;
  value: number;
  active?: boolean;
  startsAt?: string | null;
  expiresAt?: string | null;
  maxRedemptions?: number | null;
}

export interface UpdateCouponInput {
  code?: string;
  title?: string;
  type?: CouponType;
  value?: number;
  active?: boolean;
  startsAt?: string | null;
  expiresAt?: string | null;
  maxRedemptions?: number | null;
}

/** Filters supported by the public course discovery list. */
export interface CourseFilters {
  page?: number;
  limit?: number;
  catalogId?: string;
  /** Only one author's published public courses. */
  ownerId?: string;
  catalogIds?: string[];
  search?: string;
  minPriceCents?: number;
  maxPriceCents?: number;
  minDurationSeconds?: number;
  maxDurationSeconds?: number;
  minRating?: number;
  sort?: string;
  order?: string;
}
