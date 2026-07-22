import React from "react";
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { COLORS, FONT } from "../theme";

/** Animated section divider: sweeping band + big title. */
export const SectionScene: React.FC<{ title: string; dayLabel: string }> = ({ title, dayLabel }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const sweep = spring({ frame, fps, config: { damping: 200 }, durationInFrames: 45 });
  const titleIn = spring({ frame: frame - 15, fps, config: { damping: 200 } });
  const [main, sub] = splitSection(title);
  return (
    <AbsoluteFill style={{ background: COLORS.bg, justifyContent: "center", overflow: "hidden" }}>
      {[0, 1, 2].map((i) => (
        <div
          key={i}
          style={{
            position: "absolute",
            left: 0,
            top: 320 + i * 160,
            width: 1920 * sweep,
            height: 8 - i * 2,
            opacity: 0.5 - i * 0.15,
            background: `linear-gradient(90deg, transparent, ${COLORS.accentDeep})`,
          }}
        />
      ))}
      <div style={{ paddingLeft: 180, fontFamily: FONT }}>
        <div
          style={{
            fontSize: 34,
            letterSpacing: 6,
            color: COLORS.accent,
            textTransform: "uppercase",
            opacity: sweep,
            marginBottom: 24,
          }}
        >
          {dayLabel}
        </div>
        <div
          style={{
            fontSize: 110,
            fontWeight: 900,
            color: COLORS.text,
            lineHeight: 1.05,
            maxWidth: 1500,
            opacity: titleIn,
            transform: `translateY(${(1 - titleIn) * 60}px)`,
          }}
        >
          {main}
        </div>
        {sub ? (
          <div
            style={{
              fontSize: 44,
              color: COLORS.textDim,
              marginTop: 30,
              opacity: interpolate(frame, [30, 55], [0, 1], {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
              }),
            }}
          >
            {sub}
          </div>
        ) : null}
      </div>
    </AbsoluteFill>
  );
};

const splitSection = (title: string): [string, string] => {
  const m = title.match(/^(Section \d+|Part \d+)\s*[—–-]\s*(.*)$/);
  if (m) return [m[2], m[1]];
  return [title, ""];
};
