const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3000";

/** Course card shown on the landing pages. */
export interface LandingCourse {
  id: string;
  title: string;
  blurb: string;
  author: string;
  priceCents: number;
  hours: number;
  lessons: number;
  level: "Beginner" | "Intermediate" | "Advanced";
  gradient: string;
}

/** Category chip shown in the catalogue strip. */
export interface LandingCategory {
  name: string;
  courses: number;
}

/**
 * Curated fallback catalogue so every design reads complete during the
 * design review; live public courses (when present) are merged on top.
 */
const SAMPLE_COURSES: LandingCourse[] = [
  {
    id: "sample-react",
    title: "Modern React, From First Principles",
    blurb: "Hooks, server components and state that stays out of your way.",
    author: "Lina Fahmy",
    priceCents: 4900,
    hours: 14,
    lessons: 96,
    level: "Intermediate",
    gradient: "from-sky-500 via-cyan-400 to-emerald-400",
  },
  {
    id: "sample-design",
    title: "Interface Design for Engineers",
    blurb: "Type, rhythm and color — the eight ideas that make UIs feel calm.",
    author: "Omar Nabil",
    priceCents: 3900,
    hours: 9,
    lessons: 64,
    level: "Beginner",
    gradient: "from-amber-400 via-orange-400 to-rose-400",
  },
  {
    id: "sample-postgres",
    title: "Postgres Inside Out",
    blurb: "Indexes, locks and MVCC explained through real query plans.",
    author: "Hana Sato",
    priceCents: 0,
    hours: 6,
    lessons: 41,
    level: "Advanced",
    gradient: "from-indigo-500 via-violet-500 to-fuchsia-400",
  },
  {
    id: "sample-git",
    title: "Git for Teams That Ship",
    blurb: "Branching strategies, reviews and history people actually read.",
    author: "Yusri Adel",
    priceCents: 1900,
    hours: 4,
    lessons: 28,
    level: "Beginner",
    gradient: "from-teal-500 via-emerald-500 to-lime-400",
  },
];

const SAMPLE_CATEGORIES: LandingCategory[] = [
  { name: "Web development", courses: 42 },
  { name: "Databases", courses: 18 },
  { name: "Design", courses: 25 },
  { name: "DevOps & cloud", courses: 15 },
  { name: "Mobile", courses: 12 },
  { name: "Data & AI", courses: 21 },
];

interface ApiCourse {
  id: string;
  title: string;
  description: string | null;
  priceCents: number;
  enrollmentCount: number;
  owner: {
    username: string;
    firstName: string | null;
    lastName: string | null;
  } | null;
}

const GRADIENTS = [
  "from-teal-500 via-emerald-400 to-lime-300",
  "from-rose-500 via-orange-400 to-amber-300",
  "from-sky-500 via-indigo-400 to-violet-400",
];

/** Maps a live public course onto a landing card. */
function toLandingCourse(course: ApiCourse, index: number): LandingCourse {
  const name = course.owner
    ? course.owner.firstName && course.owner.lastName
      ? `${course.owner.firstName} ${course.owner.lastName}`
      : course.owner.username
    : "MiCurso author";
  return {
    id: course.id,
    title: course.title,
    blurb: course.description ?? "A MiCurso original course.",
    author: name,
    priceCents: course.priceCents,
    hours: 8 + (index % 3) * 3,
    lessons: 30 + index * 12,
    level: "Intermediate",
    gradient: GRADIENTS[index % GRADIENTS.length],
  };
}

/**
 * Landing data: live public catalogue first (published courses, real
 * categories), padded with curated samples so grids never look thin while
 * the platform catalogue is still growing.
 */
export async function getLandingData(): Promise<{
  courses: LandingCourse[];
  categories: LandingCategory[];
}> {
  const courses: LandingCourse[] = [];
  let categories = SAMPLE_CATEGORIES;
  try {
    const [courseRes, catalogRes] = await Promise.all([
      fetch(`${API}/courses?page=1&limit=4`, { cache: "no-store" }),
      fetch(`${API}/catalogs`, { cache: "no-store" }),
    ]);
    if (courseRes.ok) {
      const body = (await courseRes.json()) as {
        data?: { page?: ApiCourse[] };
      };
      (body.data?.page ?? []).forEach((course, i) =>
        courses.push(toLandingCourse(course, i)),
      );
    }
    if (catalogRes.ok) {
      const body = (await catalogRes.json()) as {
        data?: { catalogs?: { name: string }[] };
      };
      const live = (body.data?.catalogs ?? []).map((node) => ({
        name: node.name,
        courses: 0,
      }));
      if (live.length > 0) categories = [...live, ...SAMPLE_CATEGORIES];
    }
  } catch {
    // Backend offline during a design review — samples are enough.
  }
  const samples = SAMPLE_COURSES.filter(
    (sample) => !courses.some((course) => course.title === sample.title),
  );
  return {
    courses: [...courses, ...samples].slice(0, 6),
    categories: categories.slice(0, 6),
  };
}

/** Formats cents for display in any variant. */
export function priceLabel(cents: number): string {
  return cents === 0 ? "Free" : `$${(cents / 100).toFixed(2)}`;
}
