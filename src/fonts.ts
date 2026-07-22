
import { inter400, inter700, inter900, mono400, mono700 } from "./fontsData";

// Fonts are embedded as base64 data URLs (src/fontsData.ts) and registered via
// injected @font-face CSS. We deliberately avoid awaiting FontFace.load()
// without a cap: in this sandbox's headless shell the load promise
// occasionally never settles, which stalls delayRender() and kills renders.
// Data-URL fonts decode in milliseconds, so a bounded wait is safe.
const FACES: Array<[string, string, string]> = [
  ["Inter", "400", inter400],
  ["Inter", "700", inter700],
  ["Inter", "900", inter900],
  ["JetBrains Mono", "400", mono400],
  ["JetBrains Mono", "700", mono700],
];

let injected = false;

export const loadFonts = (): void => {
  if (typeof document === "undefined" || injected) {
    return;
  }
  injected = true;
  const css = FACES.map(
    ([family, weight, url]) =>
      `@font-face{font-family:'${family}';font-weight:${weight};font-style:normal;src:url('${url}') format('woff2');}`,
  ).join("\n");
  const style = document.createElement("style");
  style.textContent = css;
  document.head.appendChild(style);

  // Fire-and-forget: data-URL fonts decode in milliseconds. Gating this on
  // delayRender() proved fatal in this sandbox — the handle was never seen as
  // cleared and every render died exactly at the delayRender timeout.
  for (const [family, weight] of FACES) {
    void document.fonts.load(`${weight} 24px '${family}'`).catch(() => null);
  }
};
