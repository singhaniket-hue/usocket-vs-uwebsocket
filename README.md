# Building Reliable WebSocket Systems — recorded course renderer

Renders the 7-day course ("Building Reliable WebSocket Systems") as MP4 lecture
videos with [Remotion](https://remotion.dev). Each day's video automatically
shifts between three kinds of visuals, driven by the spoken script:

- **Motion graphics** — 15 bespoke animated diagrams (TCP handshake, byte
  stream vs messages, polling vs push, the Upgrade, Base64, event loop, frame
  anatomy, heartbeat, backpressure, close handshake, packet trace, the bridge,
  code map, …)
- **Slides** — the course PPTX decks, rendered to PNG and shown with a subtle
  Ken Burns move
- **Document views** — the matching section of the day's reading notes as a
  scrolling paper panel

Narration captions (from the word-for-word script) are burned in by default.

## Repo layout

```
content/            source materials: DayN docx (notes), DayN_SCRIPT docx, DayN slides pptx
pipeline/           Python tooling (content extraction, slide rendering, voiceover alignment)
pipeline/overrides/ optional per-paragraph visual overrides (dayN.json)
src/                Remotion project (compositions Day1..Day7)
src/data/           generated: dayN.timeline.json (scene timeline) + dayN.doc.json (notes)
public/slides/      generated: slide PNGs
public/fonts/       bundled fonts (renders work offline)
public/audio/       voiceover files (added by the alignment step)
out/                rendered MP4s
```

## Setup

```bash
npm install
pip install python-docx python-pptx        # content pipeline
# system deps for slide rendering: libreoffice-impress + poppler-utils
npm run build:content                      # docx/pptx -> JSON + slide PNGs (idempotent)
```

## Preview / render (placeholder timings)

Until the voiceovers arrive, every paragraph's duration is **estimated** from
its word count (~130 wpm); Days 1–3 are additionally warped so the script's
slide-cue timestamps (⏱) are hit exactly.

```bash
npm run dev            # Remotion Studio — scrub any day interactively
npm run render:day1    # full MP4 (Day1 ≈ 90 min — renders take a while)
npx remotion render Day1 out/preview.mp4 --frames=0-3600   # first 2 minutes only
```

## When a voiceover MP3 arrives

1. Get word-level timestamps for it (any of these produces a compatible JSON):
   - `pip install faster-whisper` — then the align script transcribes for you, or
   - whisperx / stable-ts / `whisper --word_timestamps True` → save the JSON.
2. Align + retime the day (rewrites `src/data/dayN.timeline.json`, copies the
   audio into `public/audio/`, keeps the estimate as `dayN.timeline.est.json`):

   ```bash
   python3 pipeline/align_voiceover.py --day 1 --audio voiceovers/day1.mp3 \
       [--transcript voiceovers/day1.words.json]
   ```

   The aligner is robust to ad-libs, skipped sentences and transcription
   errors (difflib sequence matching; it reports match coverage — expect
   85%+ for a faithful read).
3. Render the final video:

   ```bash
   npx remotion render Day1 out/Day1.mp4
   ```

## Adjusting the visual direction

`pipeline/extract_scripts.py` chooses each paragraph's visual with keyword
heuristics (see `DIAGRAM_RULES`). To override any decision, create
`pipeline/overrides/dayN.json`:

```json
{
  "d1-seg06-p03": { "type": "diagram", "name": "tcp-handshake" },
  "d1-seg09-p02": { "type": "doc", "sectionId": "d1-doc-07" },
  "d1-seg07-p04": { "type": "slide" }
}
```

then re-run `npm run build:content`. Paragraph ids are visible in the Studio
timeline and in `src/data/dayN.timeline.json`.

Available diagram names: `socket-pipe`, `tcp-handshake`, `byte-stream`,
`http-exchange`, `polling-vs-push`, `upgrade`, `base64`, `event-loop`,
`frame-anatomy`, `heartbeat`, `backpressure`, `close-handshake`,
`packet-trace`, `bridge`, `code-map`.

## Notes

- Captions can be disabled per-render: edit `showCaptions` in the composition
  defaultProps (`src/Root.tsx`) or pass `--props='{"showCaptions":false}'`.
- The headless-browser path for this sandbox is configured in
  `remotion.config.ts`; on other machines Remotion downloads its own
  headless shell automatically.
