import React from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { COLORS, FONT, MONO } from "../theme";

/** Fade + rise entrance for any child. */
export const Enter: React.FC<{
  delay?: number;
  from?: "up" | "down" | "left" | "right" | "none";
  children: React.ReactNode;
  style?: React.CSSProperties;
}> = ({ delay = 0, from = "up", children, style }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = spring({ frame: frame - delay, fps, config: { damping: 200 } });
  const dist = 28;
  const offset =
    from === "up" ? [0, dist] : from === "down" ? [0, -dist] : from === "left" ? [dist, 0] : from === "right" ? [-dist, 0] : [0, 0];
  return (
    <div
      style={{
        opacity: s,
        transform: `translate(${(1 - s) * offset[0]}px, ${(1 - s) * offset[1]}px)`,
        ...style,
      }}
    >
      {children}
    </div>
  );
};

export const NodeBox: React.FC<{
  label: string;
  sub?: string;
  color?: string;
  width?: number;
  height?: number;
  style?: React.CSSProperties;
}> = ({ label, sub, color = COLORS.accent, width = 300, height = 150, style }) => (
  <div
    style={{
      width,
      height,
      borderRadius: 20,
      border: `3px solid ${color}`,
      background: `${color}18`,
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      justifyContent: "center",
      gap: 8,
      fontFamily: FONT,
      ...style,
    }}
  >
    <div style={{ fontSize: 40, fontWeight: 700, color: COLORS.text }}>{label}</div>
    {sub ? (
      <div style={{ fontSize: 26, color: COLORS.textDim, fontFamily: MONO }}>{sub}</div>
    ) : null}
  </div>
);

/** Horizontal arrow that draws itself; progress 0..1. */
export const HArrow: React.FC<{
  x: number;
  y: number;
  length: number;
  progress: number;
  color?: string;
  label?: string;
  labelBelow?: string;
  reverse?: boolean;
  thickness?: number;
}> = ({ x, y, length, progress, color = COLORS.accent, label, labelBelow, reverse, thickness = 6 }) => {
  const w = Math.max(0, length * Math.min(1, progress));
  const head = progress > 0.95 ? 1 : 0;
  return (
    <div style={{ position: "absolute", left: x, top: y, width: length, height: 0 }}>
      <div
        style={{
          position: "absolute",
          [reverse ? "right" : "left"]: 0,
          top: -thickness / 2,
          width: w,
          height: thickness,
          borderRadius: thickness,
          background: color,
        }}
      />
      <div
        style={{
          position: "absolute",
          [reverse ? "left" : "right"]: length - w - 2,
          top: -14,
          opacity: head,
          width: 0,
          height: 0,
          borderTop: "14px solid transparent",
          borderBottom: "14px solid transparent",
          [reverse ? "borderRight" : "borderLeft"]: `22px solid ${color}`,
        } as React.CSSProperties}
      />
      {label ? (
        <div
          style={{
            position: "absolute",
            width: length,
            textAlign: "center",
            top: -56,
            fontFamily: MONO,
            fontSize: 32,
            fontWeight: 700,
            color,
            opacity: Math.min(1, progress * 2),
          }}
        >
          {label}
        </div>
      ) : null}
      {labelBelow ? (
        <div
          style={{
            position: "absolute",
            width: length,
            textAlign: "center",
            top: 18,
            fontFamily: FONT,
            fontSize: 24,
            color: COLORS.textDim,
            opacity: head,
          }}
        >
          {labelBelow}
        </div>
      ) : null}
    </div>
  );
};

/** Little dot travelling along a horizontal line, looping. */
export const FlowDot: React.FC<{
  x: number;
  y: number;
  length: number;
  color?: string;
  periodFrames?: number;
  phase?: number;
  reverse?: boolean;
  size?: number;
}> = ({ x, y, length, color = COLORS.accent, periodFrames = 60, phase = 0, reverse, size = 16 }) => {
  const frame = useCurrentFrame();
  const t = ((frame + phase) % periodFrames) / periodFrames;
  const pos = reverse ? 1 - t : t;
  return (
    <div
      style={{
        position: "absolute",
        left: x + pos * length - size / 2,
        top: y - size / 2,
        width: size,
        height: size,
        borderRadius: size,
        background: color,
        boxShadow: `0 0 18px ${color}`,
      }}
    />
  );
};

export const DiagramTitle: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <Enter from="down">
    <div
      style={{
        textAlign: "center",
        fontFamily: FONT,
        fontSize: 44,
        fontWeight: 800,
        color: COLORS.text,
        letterSpacing: 0.5,
        marginTop: 70,
      }}
    >
      {children}
    </div>
  </Enter>
);

export const Caption: React.FC<{ text: string; color?: string; delay?: number }> = ({
  text,
  color = COLORS.textDim,
  delay = 0,
}) => (
  <Enter delay={delay}>
    <div
      style={{
        textAlign: "center",
        fontFamily: FONT,
        fontSize: 30,
        color,
        maxWidth: 1400,
        margin: "0 auto",
      }}
    >
      {text}
    </div>
  </Enter>
);

/** Pulse 0..1..0 used for highlights. */
export const usePulse = (periodFrames = 45): number => {
  const frame = useCurrentFrame();
  return 0.5 + 0.5 * Math.sin((frame / periodFrames) * Math.PI * 2);
};

/** Typewriter text reveal. */
export const TypeLine: React.FC<{
  text: string;
  delay?: number;
  cps?: number;
  color?: string;
  size?: number;
  bold?: boolean;
}> = ({ text, delay = 0, cps = 30, color = COLORS.text, size = 30, bold }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const chars = Math.max(0, Math.floor(((frame - delay) / fps) * cps));
  const shown = text.slice(0, chars);
  const done = chars >= text.length;
  return (
    <div
      style={{
        fontFamily: MONO,
        fontSize: size,
        color,
        fontWeight: bold ? 700 : 400,
        whiteSpace: "pre",
        minHeight: size * 1.5,
      }}
    >
      {shown}
      {!done && frame >= delay ? (
        <span style={{ opacity: interpolate(frame % 20, [0, 10, 20], [1, 0, 1]) }}>▌</span>
      ) : null}
    </div>
  );
};
