import { ThemeId } from "./types";

export const OPENFREEMAP_STYLES = {
  // Paling bersih untuk tema Mekar, Klasik, Salju, Senja
  positron: "https://tiles.openfreemap.org/styles/positron",
  // Detail jalan & warna natural
  liberty: "https://tiles.openfreemap.org/styles/liberty",
  // Kontras tajam
  bright: "https://tiles.openfreemap.org/styles/bright",
} as const;

export interface ThemeConfig {
  id: ThemeId;
  name: string;
  tagline: string;
  isDark: boolean;
  styleUrl: string;
  fallbackStyleUrl: string;
  mapFilter: string;
  mapTintColor: string;
  mapBgFallback: string;
  routeColor: string;
  routeGlowColor: string;
  routeDashed: boolean;
  routeWidth: number;
  avatarRingColor: string;
  avatarBgColor: string;
  avatarTextColor: string;
  stickerBg: string;
  stickerText: string;
  stickerBorder: string;
  stickerTape: string;
  textPrimary: string;
  textSecondary: string;
  cardBg: string;
  cardBorder: string;
  progressTrack: string;
  progressFill: string;
  particleType: "sakura" | "sparkles" | "dust" | "snow" | "embers" | "none";
  particleColor: string;
  particleSecondaryColor: string;
  iconSymbol: string;
}

export const THEMES: Record<ThemeId, ThemeConfig> = {
  mekar: {
    id: "mekar",
    name: "Mekar",
    tagline: "Sakura Bloom",
    isDark: false,
    styleUrl: OPENFREEMAP_STYLES.positron,
    fallbackStyleUrl: OPENFREEMAP_STYLES.liberty,
    mapFilter: "none",
    mapTintColor: "rgba(253, 232, 239, 0.28)",
    mapBgFallback: "#fdf2f6",
    routeColor: "#db2777",
    routeGlowColor: "rgba(255, 255, 255, 0.75)",
    routeDashed: true,
    routeWidth: 2.75,
    avatarRingColor: "#db2777",
    avatarBgColor: "#fff1f5",
    avatarTextColor: "#831843",
    stickerBg: "#fffdf9",
    stickerText: "#4c0519",
    stickerBorder: "rgba(219, 39, 119, 0.18)",
    stickerTape: "rgba(244, 114, 182, 0.55)",
    textPrimary: "#4c0519",
    textSecondary: "#831843",
    cardBg: "rgba(255, 241, 245, 0.88)",
    cardBorder: "rgba(219, 39, 119, 0.25)",
    progressTrack: "rgba(131, 24, 67, 0.2)",
    progressFill: "#db2777",
    particleType: "sakura",
    particleColor: "#f472b6",
    particleSecondaryColor: "#fbcfe8",
    iconSymbol: "✿",
  },
  "kilas-balik": {
    id: "kilas-balik",
    name: "Kilas Balik",
    tagline: "Golden Year",
    isDark: true,
    styleUrl: OPENFREEMAP_STYLES.positron,
    fallbackStyleUrl: OPENFREEMAP_STYLES.bright,
    mapFilter: "invert(1) hue-rotate(180deg) brightness(0.86) contrast(1.08)",
    mapTintColor: "rgba(6, 48, 36, 0.42)",
    mapBgFallback: "#052e23",
    routeColor: "#f59e0b",
    routeGlowColor: "rgba(251, 191, 36, 0.25)",
    routeDashed: false,
    routeWidth: 2.75,
    avatarRingColor: "#fbbf24",
    avatarBgColor: "#451a03",
    avatarTextColor: "#fef3c7",
    stickerBg: "#2e2107",
    stickerText: "#fde68a",
    stickerBorder: "#d97706",
    stickerTape: "rgba(251, 191, 36, 0.45)",
    textPrimary: "#fef3c7",
    textSecondary: "#fcd34d",
    cardBg: "rgba(6, 36, 27, 0.86)",
    cardBorder: "rgba(245, 158, 11, 0.35)",
    progressTrack: "rgba(251, 191, 36, 0.2)",
    progressFill: "#fbbf24",
    particleType: "sparkles",
    particleColor: "#fde68a",
    particleSecondaryColor: "#f59e0b",
    iconSymbol: "✦",
  },
  malam: {
    id: "malam",
    name: "Malam",
    tagline: "Midnight Neon",
    isDark: true,
    styleUrl: OPENFREEMAP_STYLES.positron,
    fallbackStyleUrl: OPENFREEMAP_STYLES.bright,
    mapFilter: "invert(1) hue-rotate(180deg) brightness(0.84) contrast(1.12)",
    mapTintColor: "rgba(15, 23, 42, 0.36)",
    mapBgFallback: "#090d16",
    routeColor: "#22d3ee",
    routeGlowColor: "rgba(34, 211, 238, 0.25)",
    routeDashed: false,
    routeWidth: 2.75,
    avatarRingColor: "#22d3ee",
    avatarBgColor: "#083344",
    avatarTextColor: "#ecfeff",
    stickerBg: "#0f172a",
    stickerText: "#cffafe",
    stickerBorder: "#06b6d4",
    stickerTape: "rgba(34, 211, 238, 0.42)",
    textPrimary: "#f0f9ff",
    textSecondary: "#67e8f9",
    cardBg: "rgba(9, 13, 22, 0.88)",
    cardBorder: "rgba(34, 211, 238, 0.32)",
    progressTrack: "rgba(34, 211, 238, 0.2)",
    progressFill: "#22d3ee",
    particleType: "dust",
    particleColor: "#67e8f9",
    particleSecondaryColor: "#06b6d4",
    iconSymbol: "◈",
  },
  salju: {
    id: "salju",
    name: "Salju",
    tagline: "Winter Frost",
    isDark: false,
    styleUrl: OPENFREEMAP_STYLES.positron,
    fallbackStyleUrl: OPENFREEMAP_STYLES.liberty,
    mapFilter: "none",
    mapTintColor: "rgba(219, 234, 254, 0.34)",
    mapBgFallback: "#eff6ff",
    routeColor: "#1d4ed8",
    routeGlowColor: "rgba(255, 255, 255, 0.7)",
    routeDashed: false,
    routeWidth: 2.75,
    avatarRingColor: "#2563eb",
    avatarBgColor: "#eff6ff",
    avatarTextColor: "#1e3a8a",
    stickerBg: "#fffdf9",
    stickerText: "#0f172a",
    stickerBorder: "rgba(37, 99, 235, 0.2)",
    stickerTape: "rgba(147, 197, 253, 0.65)",
    textPrimary: "#0f172a",
    textSecondary: "#1e40af",
    cardBg: "rgba(239, 246, 255, 0.88)",
    cardBorder: "rgba(37, 99, 235, 0.25)",
    progressTrack: "rgba(30, 64, 175, 0.18)",
    progressFill: "#1d4ed8",
    particleType: "snow",
    particleColor: "#ffffff",
    particleSecondaryColor: "#bfdbfe",
    iconSymbol: "❄",
  },
  senja: {
    id: "senja",
    name: "Senja",
    tagline: "Sunset Amber",
    isDark: true,
    styleUrl: OPENFREEMAP_STYLES.positron,
    fallbackStyleUrl: OPENFREEMAP_STYLES.liberty,
    mapFilter: "invert(1) hue-rotate(180deg) brightness(0.85) contrast(1.06)",
    mapTintColor: "rgba(67, 20, 7, 0.38)",
    mapBgFallback: "#1c0a04",
    routeColor: "#ea580c",
    routeGlowColor: "rgba(249, 115, 22, 0.25)",
    routeDashed: false,
    routeWidth: 2.75,
    avatarRingColor: "#f97316",
    avatarBgColor: "#431407",
    avatarTextColor: "#ffedd5",
    stickerBg: "#431407",
    stickerText: "#ffedd5",
    stickerBorder: "#fb923c",
    stickerTape: "rgba(251, 146, 60, 0.45)",
    textPrimary: "#fff7ed",
    textSecondary: "#fdba74",
    cardBg: "rgba(28, 10, 4, 0.86)",
    cardBorder: "rgba(249, 115, 22, 0.35)",
    progressTrack: "rgba(251, 146, 60, 0.22)",
    progressFill: "#f97316",
    particleType: "embers",
    particleColor: "#fb923c",
    particleSecondaryColor: "#fda4af",
    iconSymbol: "◐",
  },
  klasik: {
    id: "klasik",
    name: "Klasik",
    tagline: "Minimal Clean",
    isDark: false,
    styleUrl: OPENFREEMAP_STYLES.liberty,
    fallbackStyleUrl: OPENFREEMAP_STYLES.positron,
    mapFilter: "none",
    mapTintColor: "rgba(255, 255, 255, 0.06)",
    mapBgFallback: "#f4f4f5",
    routeColor: "#dc2626",
    routeGlowColor: "rgba(255, 255, 255, 0.7)",
    routeDashed: false,
    routeWidth: 2.75,
    avatarRingColor: "#18181b",
    avatarBgColor: "#ffffff",
    avatarTextColor: "#18181b",
    stickerBg: "#ffffff",
    stickerText: "#09090b",
    stickerBorder: "rgba(24, 24, 27, 0.15)",
    stickerTape: "rgba(24, 24, 27, 0.22)",
    textPrimary: "#09090b",
    textSecondary: "#3f3f46",
    cardBg: "rgba(255, 255, 255, 0.92)",
    cardBorder: "rgba(24, 24, 27, 0.16)",
    progressTrack: "rgba(24, 24, 27, 0.15)",
    progressFill: "#dc2626",
    particleType: "none",
    particleColor: "transparent",
    particleSecondaryColor: "transparent",
    iconSymbol: "●",
  },
};

export const THEME_LIST: ThemeConfig[] = Object.values(THEMES);
