import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { DOCS } from "../data";
import { COLORS, FONT, MONO } from "../theme";
import type { DocBlock, DocSection } from "../types";

/**
 * "Reading notes" view: renders a section of the day's course document as a
 * paper-like panel that scrolls slowly while the narration references it.
 */
export const DocScene: React.FC<{ day: number; sectionId: string | null }> = ({ day, sectionId }) => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const doc = DOCS[day];
  const section: DocSection =
    doc.sections.find((s) => s.id === sectionId) ?? doc.sections[0];

  const contentEstimate = section.blocks.reduce((acc, b) => {
    if (b.kind === "table") return acc + b.rows.length * 60 + 60;
    const lines = Math.ceil((("text" in b ? b.text : "").length || 1) / 90);
    return acc + lines * 46 + 30;
  }, 160);
  const overflow = Math.max(0, contentEstimate - 760);
  const scroll = interpolate(frame, [40, Math.max(41, durationInFrames - 20)], [0, overflow], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill style={{ background: COLORS.bg, alignItems: "center", justifyContent: "center" }}>
      <div
        style={{
          width: 1500,
          height: 860,
          marginBottom: 90,
          background: "#F8FAFC",
          borderRadius: 16,
          boxShadow: "0 30px 90px rgba(0,0,0,0.6)",
          overflow: "hidden",
          position: "relative",
        }}
      >
        <div
          style={{
            height: 64,
            background: "#E2E8F0",
            display: "flex",
            alignItems: "center",
            paddingLeft: 30,
            gap: 12,
            fontFamily: FONT,
            fontSize: 24,
            color: "#475569",
            borderBottom: "1px solid #CBD5E1",
          }}
        >
          <span style={{ fontSize: 26 }}>📄</span>
          {doc.title || `Day ${day} — course notes`}
        </div>
        <div style={{ padding: "40px 70px", transform: `translateY(${-scroll}px)` }}>
          <h1
            style={{
              fontFamily: FONT,
              fontSize: section.level === 1 ? 46 : 38,
              color: "#0F172A",
              borderBottom: "3px solid #38BDF8",
              paddingBottom: 14,
              marginBottom: 26,
            }}
          >
            {section.heading}
          </h1>
          {section.blocks.slice(0, 14).map((b, i) => (
            <Block key={i} block={b} />
          ))}
        </div>
        <div
          style={{
            position: "absolute",
            bottom: 0,
            left: 0,
            right: 0,
            height: 90,
            background: "linear-gradient(transparent, #F8FAFC)",
          }}
        />
      </div>
    </AbsoluteFill>
  );
};

const Block: React.FC<{ block: DocBlock }> = ({ block }) => {
  if (block.kind === "code") {
    return (
      <pre
        style={{
          background: "#0F172A",
          color: "#7DD3FC",
          fontFamily: MONO,
          fontSize: 24,
          lineHeight: 1.5,
          padding: "22px 28px",
          borderRadius: 10,
          overflow: "hidden",
          margin: "18px 0",
          whiteSpace: "pre-wrap",
        }}
      >
        {block.text}
      </pre>
    );
  }
  if (block.kind === "list-item") {
    return (
      <div style={{ display: "flex", gap: 14, margin: "10px 0 10px 16px", fontFamily: FONT }}>
        <span style={{ color: "#38BDF8", fontSize: 28 }}>•</span>
        <span style={{ fontSize: 28, lineHeight: 1.5, color: "#1E293B" }}>{block.text}</span>
      </div>
    );
  }
  if (block.kind === "table") {
    return (
      <table style={{ borderCollapse: "collapse", margin: "18px 0", width: "100%" }}>
        <tbody>
          {block.rows.slice(0, 8).map((row, ri) => (
            <tr key={ri}>
              {row.map((cell, ci) => (
                <td
                  key={ci}
                  style={{
                    border: "1px solid #CBD5E1",
                    padding: "10px 16px",
                    fontFamily: ri === 0 ? FONT : MONO,
                    fontWeight: ri === 0 ? 700 : 400,
                    fontSize: 23,
                    color: "#1E293B",
                    background: ri === 0 ? "#E0F2FE" : "transparent",
                  }}
                >
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    );
  }
  return (
    <p style={{ fontFamily: FONT, fontSize: 28, lineHeight: 1.6, color: "#1E293B", margin: "16px 0" }}>
      {block.text}
    </p>
  );
};
