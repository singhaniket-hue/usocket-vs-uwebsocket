import React from "react";
import {
  AbsoluteFill,
  Audio,
  interpolate,
  Sequence,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { COLORS, FONT, sec2f } from "./theme";
import type { Paragraph, Segment, Timeline } from "./types";
import { SlideScene } from "./scenes/SlideScene";
import { SectionScene } from "./scenes/SectionScene";
import { KineticScene } from "./scenes/KineticScene";
import { DocScene } from "./scenes/DocScene";
import { DIAGRAMS } from "./scenes/diagrams";

export type DayVideoProps = {
  timeline: Timeline;
  showCaptions: boolean;
};

/** Cross-fade wrapper: fades in over the first 10 frames of its Sequence. */
const FadeIn: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const frame = useCurrentFrame();
  const opacity = interpolate(frame, [0, 10], [0, 1], {
    extrapolateRight: "clamp",
  });
  return <AbsoluteFill style={{ opacity }}>{children}</AbsoluteFill>;
};

const VisualRenderer: React.FC<{
  timeline: Timeline;
  segment: Segment;
  paragraph: Paragraph;
  beat: number;
}> = ({ timeline, segment, paragraph, beat }) => {
  const v = paragraph.visual;
  if (v.type === "section") {
    return <SectionScene title={segment.slideTitle || timeline.title} dayLabel={timeline.title} />;
  }
  if (v.type === "kinetic") {
    return <KineticScene text={v.emphasis} />;
  }
  if (v.type === "doc") {
    return <DocScene day={timeline.day} sectionId={v.sectionId} />;
  }
  if (v.type === "diagram") {
    const Diagram = DIAGRAMS[v.name];
    if (Diagram) {
      return <Diagram step={v.step ?? 0} />;
    }
  }
  return <SlideScene image={segment.slideImage} beat={beat} />;
};

/** Sentence-level captions: the paragraph text is split into sentences that
 * share the paragraph's duration proportionally to their word counts. */
const CaptionOverlay: React.FC<{ paragraph: Paragraph }> = ({ paragraph }) => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const sentences = paragraph.text.match(/[^.!?]+[.!?…]*/g) ?? [paragraph.text];
  const weights = sentences.map((s) => Math.max(1, s.split(" ").length));
  const total = weights.reduce((a, b) => a + b, 0);
  let acc = 0;
  let current = sentences[0];
  for (let i = 0; i < sentences.length; i++) {
    const start = (acc / total) * durationInFrames;
    acc += weights[i];
    const end = (acc / total) * durationInFrames;
    if (frame >= start && frame < end) {
      current = sentences[i];
      break;
    }
    if (frame >= end) current = sentences[i];
  }
  return (
    <div
      style={{
        position: "absolute",
        bottom: 44,
        left: 0,
        right: 0,
        display: "flex",
        justifyContent: "center",
        pointerEvents: "none",
      }}
    >
      <div
        style={{
          maxWidth: 1560,
          background: "rgba(4, 10, 22, 0.82)",
          borderRadius: 12,
          padding: "14px 30px",
          fontFamily: FONT,
          fontSize: 32,
          lineHeight: 1.35,
          color: "#F1F5F9",
          textAlign: "center",
        }}
      >
        {current.trim()}
      </div>
    </div>
  );
};

const HeaderChip: React.FC<{ timeline: Timeline; segment: Segment }> = ({ timeline, segment }) => {
  const frame = useCurrentFrame();
  const opacity = interpolate(frame, [0, 15], [0, 1], { extrapolateRight: "clamp" });
  if (segment.kind === "section") return null;
  return (
    <div
      style={{
        position: "absolute",
        top: 26,
        left: 36,
        opacity: opacity * 0.92,
        fontFamily: FONT,
        fontSize: 24,
        color: COLORS.textDim,
        background: "rgba(4, 10, 22, 0.6)",
        border: `1px solid ${COLORS.line}`,
        borderRadius: 999,
        padding: "8px 22px",
      }}
    >
      <span style={{ color: COLORS.accent, fontWeight: 700 }}>{timeline.title.split("—")[0].trim()}</span>
      {segment.slideTitle ? <span> · {segment.slideTitle}</span> : null}
    </div>
  );
};

const ProgressBar: React.FC = () => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  return (
    <div style={{ position: "absolute", bottom: 0, left: 0, right: 0, height: 8, background: "rgba(255,255,255,0.08)" }}>
      <div
        style={{
          width: `${(frame / durationInFrames) * 100}%`,
          height: "100%",
          background: `linear-gradient(90deg, ${COLORS.accentDeep}, ${COLORS.good})`,
        }}
      />
    </div>
  );
};

export const DayVideo: React.FC<DayVideoProps> = ({ timeline, showCaptions }) => {
  return (
    <AbsoluteFill style={{ background: COLORS.bg }}>
      {timeline.audioFile ? <Audio src={staticFile(timeline.audioFile)} /> : null}
      {timeline.segments.map((segment, si) => (
        <Sequence
          key={segment.id}
          from={sec2f(segment.startSeconds)}
          durationInFrames={Math.max(1, sec2f(segment.durationSeconds))}
          name={`${segment.slideNumber}. ${segment.slideTitle || segment.kind}`}
        >
          {segment.paragraphs.map((p, pi) => (
            <Sequence
              key={p.id}
              from={sec2f(p.startSeconds - segment.startSeconds)}
              durationInFrames={Math.max(1, sec2f(p.durationSeconds))}
              name={`${p.visual.type}${"name" in p.visual ? `:${(p.visual as { name: string }).name}` : ""}`}
            >
              <FadeIn>
                <VisualRenderer timeline={timeline} segment={segment} paragraph={p} beat={si + pi} />
              </FadeIn>
              {showCaptions ? <CaptionOverlay paragraph={p} /> : null}
            </Sequence>
          ))}
          <HeaderChip timeline={timeline} segment={segment} />
        </Sequence>
      ))}
      <ProgressBar />
    </AbsoluteFill>
  );
};
