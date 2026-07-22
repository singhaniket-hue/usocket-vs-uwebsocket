import type { DayDoc, Timeline } from "../types";

import t1 from "./day1.timeline.json";
import t2 from "./day2.timeline.json";
import t3 from "./day3.timeline.json";
import t4 from "./day4.timeline.json";
import t5 from "./day5.timeline.json";
import t6 from "./day6.timeline.json";
import t7 from "./day7.timeline.json";

import d1 from "./day1.doc.json";
import d2 from "./day2.doc.json";
import d3 from "./day3.doc.json";
import d4 from "./day4.doc.json";
import d5 from "./day5.doc.json";
import d6 from "./day6.doc.json";
import d7 from "./day7.doc.json";

export const TIMELINES: Record<number, Timeline> = {
  1: t1 as unknown as Timeline,
  2: t2 as unknown as Timeline,
  3: t3 as unknown as Timeline,
  4: t4 as unknown as Timeline,
  5: t5 as unknown as Timeline,
  6: t6 as unknown as Timeline,
  7: t7 as unknown as Timeline,
};

export const DOCS: Record<number, DayDoc> = {
  1: d1 as unknown as DayDoc,
  2: d2 as unknown as DayDoc,
  3: d3 as unknown as DayDoc,
  4: d4 as unknown as DayDoc,
  5: d5 as unknown as DayDoc,
  6: d6 as unknown as DayDoc,
  7: d7 as unknown as DayDoc,
};
