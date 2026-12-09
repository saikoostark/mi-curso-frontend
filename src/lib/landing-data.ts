const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3000";

/** A real published course, shaped for the landing grids. */
export interface LandingCourse {
  id: string;
  title: string;
  blurb: string;
  coverImageUrl: string | null;
  author: string;
  authorAvatar: string | null;
  priceCents: number;
  enrollmentCount: number;
  ratingAverage: number | null;
  ratingCount: number;
  commentCount: number;
  /** Rounded hours from the real curriculum; 0 when it has no lessons yet. */
  hours: number;
  lessons: number;
  /** First catalog name — kept as the card's tag on the draft pages. */
  level: string;
  gradient: string;
  catalog: { id: string; name: string } | null;
}

/** A real catalog node with its real number of published courses. */
export interface LandingCategory {
  id: string;
  name: string;
  courses: number;
}

/** Real figures read from the public API. */
export interface LandingStats {
  enrollments: number;
  courses: number;
  instructors: number;
}

interface ApiOwner {
  id: string;
  username: string;
  firstName: string | null;
  lastName: string | null;
  avatarUrl: string | null;
}

interface ApiCourse {
  id: string;
  title: string;
  description: string | null;
  coverImageUrl: string | null;
  priceCents: number;
  enrollmentCount: number;
  ratingAverage: number | null;
  ratingCount: number;
  commentCount: number;
  owner: ApiOwner | null;
  catalogs: { id: string; name: string }[];
}

interface ApiPage<T> {
  page: T[];
  pagination: { total: number; totalPages: number };
}

interface ApiCurriculum {
  totalLessons: number;
  totalDurationSeconds: number;
}

interface ApiCatalogNode {
  id: string;
  name: string;
  children: ApiCatalogNode[];
}

const GRADIENTS = [
  "from-teal-500 via-emerald-400 to-lime-300",
  "from-rose-500 via-orange-400 to-amber-300",
  "from-sky-500 via-indigo-400 to-violet-400",
  "from-fuchsia-500 via-purple-400 to-indigo-400",
  "from-cyan-500 via-sky-400 to-blue-400",
  "from-amber-500 via-rose-400 to-pink-400",
];

/** Stable cover gradient per course id, so a card never changes look. */
function gradientFor(id: string): string {
  let hash = 0;
  for (let i = 0; i < id.length; i += 1) {
    hash = (hash * 31 + id.charCodeAt(i)) % 1009;
  }
  return GRADIENTS[hash % GRADIENTS.length];
}

function authorName(owner: ApiOwner | null): string {
  if (!owner) return "MiCurso author";
  const name = [owner.firstName?.trim(), owner.lastName?.trim()]
    .filter(Boolean)
    .join(" ");
  return name || owner.username;
}

/** Reads one envelope-wrapped public endpoint; null when it is unreachable. */
async function fetchData<T>(path: string): Promise<T | null> {
  try {
    const response = await fetch(`${API}${path}`, { cache: "no-store" });
    if (!response.ok) return null;
    const body = (await response.json()) as { data?: T };
    return body.data ?? null;
  } catch {
    return null;
  }
}

/** Builds a landing card from a live course plus its real curriculum totals. */
async function toLandingCourse(course: ApiCourse): Promise<LandingCourse> {
  const curriculum = await fetchData<ApiCurriculum>(
    `/courses/${course.id}/curriculum`,
  );
  const catalog = course.catalogs[0] ?? null;
  return {
    id: course.id,
    title: course.title,
    blurb: course.description ?? "No description yet.",
    coverImageUrl: course.coverImageUrl ?? null,
    author: authorName(course.owner),
    authorAvatar: course.owner?.avatarUrl ?? null,
    priceCents: course.priceCents,
    enrollmentCount: course.enrollmentCount,
    ratingAverage: course.ratingAverage,
    ratingCount: course.ratingCount,
    commentCount: course.commentCount,
    hours: curriculum
      ? Math.round(curriculum.totalDurationSeconds / 3600)
      : 0,
    lessons: curriculum?.totalLessons ?? 0,
    level: catalog?.name ?? "Course",
    gradient: gradientFor(course.id),
    catalog: catalog ? { id: catalog.id, name: catalog.name } : null,
  };
}

/**
 * Sums enrollments and distinct authors over the published catalogue so the
 * hero numbers are read from the database, never invented.
 */
async function readStats(): Promise<LandingStats> {
  const stats: LandingStats = { enrollments: 0, courses: 0, instructors: 0 };
  const owners = new Set<string>();
  for (let page = 1; page <= 5; page += 1) {
    const data = await fetchData<ApiPage<ApiCourse>>(
      `/courses?page=${page}&limit=100&sort=enrollmentCount&order=desc`,
    );
    if (!data) break;
    stats.courses = data.pagination.total;
    for (const course of data.page) {
      stats.enrollments += course.enrollmentCount;
      if (course.owner) owners.add(course.owner.id);
    }
    if (page >= data.pagination.totalPages) break;
  }
  stats.instructors = owners.size;
  return stats;
}

/** Real count of published courses behind a catalog chip (descendants included). */
async function readCatalogCount(id: string): Promise<number> {
  const data = await fetchData<ApiPage<ApiCourse>>(
    `/courses?catalogId=${id}&limit=1`,
  );
  return data?.pagination.total ?? 0;
}

/**
 * Landing data: the most-enrolled published courses, the fields that actually
 * contain courses, and aggregate counts. Nothing here is sampled — an empty
 * catalogue renders as an empty state.
 */
export async function getLandingData(): Promise<{
  courses: LandingCourse[];
  categories: LandingCategory[];
  stats: LandingStats;
}> {
  const [trending, tree, stats] = await Promise.all([
    fetchData<ApiPage<ApiCourse>>(
      "/courses?page=1&limit=6&sort=enrollmentCount&order=desc",
    ),
    fetchData<{ catalogs: ApiCatalogNode[] }>("/catalogs"),
    readStats(),
  ]);

  const courses = await Promise.all(
    (trending?.page ?? []).map(toLandingCourse),
  );

  const nodes = (tree?.catalogs ?? []).slice(0, 8);
  const withCounts = await Promise.all(
    nodes.map(async (node) => ({
      id: node.id,
      name: node.name,
      courses: await readCatalogCount(node.id),
    })),
  );

  return {
    courses,
    categories: withCounts.filter((category) => category.courses > 0),
    stats,
  };
}

/** Formats cents for display in any variant. */
export function priceLabel(cents: number): string {
  return cents === 0 ? "Free" : `$${(cents / 100).toFixed(2)}`;
}
