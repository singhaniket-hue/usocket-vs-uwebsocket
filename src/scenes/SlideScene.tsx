import React from "react";
import { AbsoluteFill, Img, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { COLORS } from "../theme";

/**
 * Shows a rendered PPT slide with a slow Ken Burns move so the frame never
 * feels frozen. `beat` varies the pan direction so consecutive slide scenes
 * don't all drift the same way.
 */
export const SlideScene: React.FC<{ image: string; beat?: number }> = ({ image, beat = 0 }) => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const t = interpolate(frame, [0, Math.max(1, durationInFrames)], [0, 1]);
  const zoom = 1.02 + 0.05 * t;
  const dir = beat % 4;
  const panX = (dir === 0 ? 1 : dir === 1 ? -1 : 0) * 30 * t;
  const panY = (dir === 2 ? 1 : dir === 3 ? -1 : 0) * 22 * t;
  return (
    <AbsoluteFill style={{ background: COLORS.bg, alignItems: "center", justifyContent: "center" }}>
      <div
        style={{
          width: 1728,
          height: 972,
          borderRadius: 18,
          overflow: "hidden",
          boxShadow: "0 30px 90px rgba(0,0,0,0.55)",
          border: `1px solid ${COLORS.line}`,
        }}
      >
        <Img
          src={staticFile(image)}
          style={{
            width: "100%",
            height: "100%",
            objectFit: "cover",
            transform: `scale(${zoom}) translate(${panX}px, ${panY}px)`,
          }}
        />
      </div>
    </AbsoluteFill>
  );
};
