import {
  Fraunces,
  Inter,
  Plus_Jakarta_Sans,
  Space_Grotesk,
  Sora,
} from "next/font/google";

/** Editorial display serif. */
export const fraunces = Fraunces({
  subsets: ["latin"],
  variable: "--font-fraunces",
  weight: ["400", "500", "600", "700"],
});

/** Neutral UI/body sans shared by the variants. */
export const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
});

/** Rounded geometric sans for the consumer variant. */
export const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta",
  weight: ["400", "500", "600", "700", "800"],
});

/** Techy grotesk display for the dark variant. */
export const grotesk = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-grotesk",
  // No discrete `weight` list on purpose: for specific weights Google answers
  // with `https://fonts.gstatic.com/l/font?kit=…&skey=…&v=…` files, and
  // Turbopack embeds that URL in a JSON query it then splits on `&`, which
  // fails the production build with "next/font/google queries have exactly one
  // entry". Asking for the variable axis ("variable" = 300..700) returns plain
  // /s/…woff2 files, and every weight the app uses resolves through the axis.
  weight: "variable",
});

/** Expressive geometric sans for the dual-theme variant. */
export const sora = Sora({
  subsets: ["latin"],
  variable: "--font-sora",
  weight: ["400", "600", "700", "800"],
});
