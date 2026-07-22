import React from "react";
import { Composition } from "remotion";
import { DayVideo } from "./DayVideo";
import { loadFonts } from "./fonts";
import { TIMELINES } from "./data";
import { FPS, HEIGHT, sec2f, WIDTH } from "./theme";

loadFonts();

export const RemotionRoot: React.FC = () => {
  return (
    <>
      {Object.values(TIMELINES).map((timeline) => (
        <Composition
          key={timeline.day}
          id={`Day${timeline.day}`}
          component={DayVideo}
          durationInFrames={Math.max(FPS, sec2f(timeline.totalSeconds))}
          fps={FPS}
          width={WIDTH}
          height={HEIGHT}
          defaultProps={{ timeline, showCaptions: true }}
        />
      ))}
    </>
  );
};
