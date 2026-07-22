export type Visual =
  | { type: "slide" }
  | { type: "section" }
  | { type: "diagram"; name: string; step?: number }
  | { type: "doc"; sectionId: string | null }
  | { type: "kinetic"; emphasis: string };

export type Paragraph = {
  id: string;
  text: string;
  words: number;
  startSeconds: number;
  durationSeconds: number;
  pauseAfter: boolean;
  visual: Visual;
};

export type Segment = {
  id: string;
  kind: "slide" | "section";
  slideNumber: number;
  slideTitle: string;
  slideImage: string;
  cueSeconds: number | null;
  cues: string[];
  startSeconds: number;
  durationSeconds: number;
  paragraphs: Paragraph[];
};

export type Timeline = {
  day: number;
  title: string;
  subtitle: string;
  targetMinutes: number | null;
  totalSeconds: number;
  audioFile?: string | null;
  segments: Segment[];
};

export type DocBlock =
  | { kind: "paragraph"; text: string }
  | { kind: "code"; text: string }
  | { kind: "list-item"; text: string }
  | { kind: "table"; rows: string[][] };

export type DocSection = {
  id: string;
  level: number;
  heading: string;
  blocks: DocBlock[];
};

export type DayDoc = { day: number; title: string; sections: DocSection[] };
