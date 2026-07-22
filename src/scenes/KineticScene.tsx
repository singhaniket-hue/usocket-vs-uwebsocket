import React from "react";
import { AbsoluteFill, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { COLORS, FONT } from "../theme";

/** Big word-by-word animated pull quote for emphasis moments. */
export const KineticScene: React.FC<{ text: string }> = ({ text }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const words = text.split(" ");
  const glow = spring({ frame: frame - words.length * 3 - 10, fps, config: { damping: 200 } });
  return (
    <AbsoluteFill
      style={{
        background: `radial-gradient(ellipse at center, ${COLORS.surfaceLight} 0%, ${COLORS.bg} 70%)`,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <div
        style={{
          maxWidth: 1500,
          textAlign: "center",
          fontFamily: FONT,
          fontSize: 84,
          fontWeight: 900,
          lineHeight: 1.2,
          color: COLORS.text,
        }}
      >
        {words.map((w, i) => {
          const s = spring({ frame: frame - i * 3, fps, config: { damping: 14, stiffness: 120 } });
          return (
            <span
              key={i}
              style={{
                display: "inline-block",
                marginRight: 22,
                opacity: s,
                transform: `translateY(${(1 - s) * 50}px) scale(${0.8 + 0.2 * s})`,
              }}
            >
              {w}
            </span>
          );
        })}
      </div>
      <div
        style={{
          marginTop: 60,
          width: 260 * glow,
          height: 6,
          borderRadius: 6,
          background: COLORS.accentDeep,
          boxShadow: `0 0 30px ${COLORS.accentDeep}`,
        }}
      />
    </AbsoluteFill>
  );
};
