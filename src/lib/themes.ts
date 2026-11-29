export type ThemeId =
  | "vibrant"
  | "vibrant-dark"
  | "midnight"
  | "aurora"
  | "aurora-dark"
  | "neon"
  | "neon-dark";

export interface ThemeInfo {
  id: ThemeId;
  name: string;
  family: string;
  swatches: [string, string, string];
}

export const STORAGE_KEY = "micurso-theme";

export const THEMES: ThemeInfo[] = [
  {
    id: "vibrant",
    name: "Vibrant",
    family: "Vibrant",
    swatches: ["#FFFFFF", "#7C3AED", "#38BDF8"],
  },
  {
    id: "vibrant-dark",
    name: "Vibrant Dark",
    family: "Vibrant",
    swatches: ["#0B0A12", "#8B5CF6", "#38BDF8"],
  },
  {
    id: "midnight",
    name: "Midnight",
    family: "Midnight",
    swatches: ["#0B1220", "#D8B25C", "#94A3B8"],
  },
  {
    id: "aurora",
    name: "Aurora",
    family: "Aurora",
    swatches: ["#EEF2F6", "#059669", "#0891B2"],
  },
  {
    id: "aurora-dark",
    name: "Aurora Dark",
    family: "Aurora",
    swatches: ["#06070D", "#34D399", "#22D3EE"],
  },
  {
    id: "neon",
    name: "Neon",
    family: "Neon",
    swatches: ["#FFFFFF", "#7C3AED", "#0891B2"],
  },
  {
    id: "neon-dark",
    name: "Neon Dark",
    family: "Neon",
    swatches: ["#0B0912", "#A78BFA", "#67E8F9"],
  },
];
