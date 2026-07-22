export const COLORS = {
  bg: "#0B1220",
  surface: "#111A2E",
  surfaceLight: "#1A2540",
  line: "#2A3A5C",
  text: "#E2E8F0",
  textDim: "#94A3B8",
  accent: "#7DD3FC",
  accentDeep: "#38BDF8",
  good: "#34D399",
  warn: "#FBBF24",
  bad: "#F87171",
  client: "#60A5FA",
  server: "#34D399",
};

export const FONT = "'Inter', 'Segoe UI', 'Helvetica Neue', sans-serif";
export const MONO = "'JetBrains Mono', 'Cascadia Code', 'Consolas', monospace";

export const FPS = 30;
export const WIDTH = 1920;
export const HEIGHT = 1080;

export const sec2f = (s: number): number => Math.round(s * FPS);
