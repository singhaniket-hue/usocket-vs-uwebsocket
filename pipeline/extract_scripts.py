#!/usr/bin/env python3
"""Parse the spoken-script docx files into per-day timeline JSON that drives the
Remotion compositions: src/data/dayN.timeline.json.

Two source formats are handled:
  * Structured (Days 1-3): explicit "SLIDE N" / "SECTION DIVIDER" markers with
    slide titles and cue timestamps.
  * Flow (Days 4-7): every delivery cue paragraph marks a slide advance;
    slide titles come from the pptx.

Each narration paragraph gets an estimated duration (word count / WPM plus
pauses) and a planned visual (slide / diagram / doc / section / kinetic) chosen
by keyword heuristics. Manual fixes go in pipeline/overrides/dayN.json as
{"<paragraph id>": {"type": "diagram", "name": "tcp-handshake"}, ...}.

When a voiceover has been aligned (src/data/dayN.timing.json, produced by
pipeline/align_voiceover.py), the Remotion side uses those timings instead of
the estimates written here.
"""
import glob
import json
import os
import re

import docx
from pptx import Presentation

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CONTENT = os.path.join(ROOT, "content")
OUT = os.path.join(ROOT, "src", "data")
OVERRIDES = os.path.join(ROOT, "pipeline", "overrides")

WPM = 130           # estimated speaking pace for placeholder timings
PAUSE_SECONDS = 1.6  # extra beat after a [ pause ] note
MIN_PARA_SECONDS = 3.0

SLIDE_RE = re.compile(r"^[▶►]\s*SLIDE\s+(\d+)", re.IGNORECASE)
SECTION_RE = re.compile(r"^[◆◇]\s*SECTION DIVIDER", re.IGNORECASE)
CUE_RE = re.compile(r"^▷\s*(.*)")
PAUSE_RE = re.compile(r"^\[\s*pause.*\]$", re.IGNORECASE)
END_RE = re.compile(r"^—\s*end of script\s*—$", re.IGNORECASE)
CLOCK_RE = re.compile(r"[⏱]\s*(\d+):(\d\d)")

# Visual director: ordered (name, regex) — first match wins. Names must exist
# in the DIAGRAMS registry in src/scenes/diagrams/index.tsx.
DIAGRAM_RULES = [
    ("tcp-handshake", r"\bSYN\b|three-way handshake|3-way|handshake finishes"),
    ("byte-stream", r"bytes,? not messages|stream of bytes|HELLOWORLD|firehose|boundaries are our|carve complete messages"),
    ("base64", r"Base64|Sec-WebSocket-Key|sixteen random bytes|64 completely safe"),
    ("frame-anatomy", r"\bopcode\b|payload length|mask(ing|ed)? (bit|key)|FIN bit|envelope called a frame|frame header|TEXT frame|BINARY frame"),
    ("upgrade", r"\b101\b|Switching Protocols|Upgrade(,| header| request)|switch protocols"),
    ("polling-vs-push", r"polling|keep asking|anything new|push data|speak first"),
    ("http-exchange", r"\bGET\b|200 OK|status line|HyperText|request.{0,40}response|name colon value"),
    ("socket-pipe", r"IP address|\bport\b|a socket is|two sockets|apartment number|street address"),
    ("heartbeat", r"heartbeat|\bping\b|\bpong\b|keep.?alive|silently (vanished|dead|offline)|dead peer"),
    ("backpressure", r"backpressure|\bdrain\b|buffer (fills|grows)|slow (consumer|reader|network)|watermark|send buffer"),
    ("close-handshake", r"close frame|closing handshake|\b100[016]\b|orderly shutdown|termination|force_close|half.?closed"),
    ("packet-trace", r"packet (trace|capture)|\btcpdump\b|wireshark|\bpcap\b|\bFIN\b|\bRST\b|packets? on the wire"),
    ("bridge", r"\bbridge\b|\bPod\b|DownstreamClient|uWS::App|two legs|upstream leg|downstream leg"),
    ("event-loop", r"event loop|blocking|callback-driven|single thread|thread_local|us_loop"),
    ("code-map", r"skeleton|outline of (our|the) client|table of contents|the map\b"),
]
DIAGRAM_RULES = [(n, re.compile(rx, re.IGNORECASE)) for n, rx in DIAGRAM_RULES]

IDENT_RE = re.compile(r"\b[a-z][a-z0-9]*_[a-z0-9_]+\b|::|\(\)")
DOC_PHRASE_RE = re.compile(
    r"in (our|the) (code|file|client|source)|reading notes|the real file|"
    r"open the (actual )?file|the source\b|in the actual code", re.IGNORECASE)
EMPHASIS_RE = re.compile(
    r"most important (idea|sentence|thing)|remember only this|say it with me|"
    r"write (this|it) down|golden rule|if you (forget|remember) (everything|only)", re.IGNORECASE)

STOPWORDS = set("the a an of and or to in on for with is are was be this that "
                "it its as by at from we you our your".split())


def words(text: str) -> int:
    return len(text.split())


def clock_seconds(text: str):
    m = CLOCK_RE.search(text)
    return int(m.group(1)) * 60 + int(m.group(2)) if m else None


def slide_image(day: int, n: int) -> str:
    return f"slides/day{day}/slide-{n:02d}.png"


def pptx_slide_titles(day: int):
    matches = glob.glob(os.path.join(CONTENT, f"Day{day}_*slides.pptx"))
    titles = []
    if not matches:
        return titles
    prs = Presentation(matches[0])
    for slide in prs.slides:
        title = ""
        for shape in slide.shapes:
            if shape.has_text_frame and shape.text_frame.text.strip():
                title = shape.text_frame.text.strip().split("\n")[0]
                if getattr(shape, "is_placeholder", False):
                    ph = shape.placeholder_format
                    if ph is not None and ph.idx == 0:
                        break
        titles.append(title)
    return titles


def read_paragraphs(path: str):
    d = docx.Document(path)
    return [p.text.strip() for p in d.paragraphs if p.text.strip()]


def emphasis_sentence(text: str, pattern=None) -> str:
    sentences = re.split(r"(?<=[.!?])\s+", text)
    pick = sentences[0]
    if pattern:
        for s in sentences:
            if pattern.search(s):
                pick = s
                break
    pick = pick.strip()
    return pick if len(pick) <= 140 else pick[:137].rsplit(" ", 1)[0] + "…"


def choose_visual(text: str, segment_kind: str, is_first: bool, doc_sections):
    """Return the visual dict for one narration paragraph."""
    if segment_kind == "section":
        return {"type": "section"}
    if is_first:
        return {"type": "slide"}
    ident_hits = IDENT_RE.findall(text)
    if len(ident_hits) >= 2 or (ident_hits and DOC_PHRASE_RE.search(text)):
        return {"type": "doc", "sectionId": match_doc_section(text, doc_sections)}
    for name, rx in DIAGRAM_RULES:
        if rx.search(text):
            return {"type": "diagram", "name": name}
    if EMPHASIS_RE.search(text):
        return {"type": "kinetic", "emphasis": emphasis_sentence(text, EMPHASIS_RE)}
    return {"type": "slide"}


def match_doc_section(text: str, doc_sections):
    if not doc_sections:
        return None
    idents = set(IDENT_RE.findall(text))
    tokens = {w.lower().strip(".,;:'\"()") for w in text.split()} - STOPWORDS
    best, best_score = None, 0.0
    for sec in doc_sections:
        blob = sec["heading"] + " " + " ".join(
            b.get("text", "") for b in sec["blocks"] if b["kind"] != "table")
        score = sum(3 for i in idents if i in blob)
        heading_tokens = {w.lower() for w in sec["heading"].split()} - STOPWORDS
        score += len(tokens & heading_tokens)
        if score > best_score:
            best, best_score = sec["id"], score
    return best or doc_sections[0]["id"]


def parse_structured(paras, day):
    """Days 1-3: explicit SLIDE / SECTION DIVIDER markers."""
    meta = {"title": "", "subtitle": "", "targetMinutes": None}
    segments = []
    seg = None
    i = 0
    # preamble runs until the first marker
    while i < len(paras) and not (SLIDE_RE.match(paras[i]) or SECTION_RE.match(paras[i])):
        t = paras[i]
        if re.match(r"^Day \d+\s*—", t):
            meta["title"] = t
        elif meta["title"] and not meta["subtitle"] and "script" not in t.lower() and len(t) < 90:
            meta["subtitle"] = t
        m = re.search(r"(\d+)\s*minutes", t)
        if m and not meta["targetMinutes"]:
            meta["targetMinutes"] = int(m.group(1))
        i += 1
    last_slide = 0
    while i < len(paras):
        t = paras[i]
        if END_RE.match(t):
            break
        sm = SLIDE_RE.match(t)
        if sm or SECTION_RE.match(t):
            if seg:
                segments.append(seg)
            n = int(sm.group(1)) if sm else last_slide + 1
            last_slide = n
            kind = "slide" if sm else "section"
            title, cue_s = "", None
            if i + 1 < len(paras) and not CUE_RE.match(paras[i + 1]):
                title_line = paras[i + 1]
                cue_s = clock_seconds(title_line)
                title = CLOCK_RE.sub("", title_line).strip()
                i += 1
            seg = {"kind": kind, "slideNumber": n, "slideTitle": title,
                   "cueSeconds": cue_s, "cues": [], "paragraphs": []}
        elif CUE_RE.match(t):
            if seg:
                seg["cues"].append(CUE_RE.match(t).group(1))
        elif PAUSE_RE.match(t):
            if seg and seg["paragraphs"]:
                seg["paragraphs"][-1]["pauseAfter"] = True
        else:
            if seg:
                seg["paragraphs"].append({"text": t, "pauseAfter": False})
        i += 1
    if seg:
        segments.append(seg)
    return meta, segments


def parse_flow(paras, day, slide_titles):
    """Days 4-7: each delivery cue advances one slide."""
    meta = {"title": "", "subtitle": "", "targetMinutes": None}
    segments = []
    seg = None
    n = 0
    for t in paras:
        if END_RE.match(t):
            break
        cm = CUE_RE.match(t)
        if cm:
            if seg:
                segments.append(seg)
            n += 1
            title = slide_titles[n - 1] if n - 1 < len(slide_titles) else ""
            is_section = bool(re.match(r"^(Part|Section)\b", title))
            seg = {"kind": "section" if is_section else "slide", "slideNumber": n,
                   "slideTitle": title, "cueSeconds": None,
                   "cues": [cm.group(1)], "paragraphs": []}
        elif seg is None:
            # preamble
            m = re.match(r"^Day (\d+) of 7\s*·\s*(?:Part \d+:\s*)?(.*?)\s*·", t)
            if m:
                meta["title"] = f"Day {m.group(1)} — {m.group(2)}"
                meta["subtitle"] = m.group(2)
            mm = re.search(r"(\d+)[- ]minute", t)
            if mm and not meta["targetMinutes"]:
                meta["targetMinutes"] = int(mm.group(1))
        elif PAUSE_RE.match(t):
            if seg["paragraphs"]:
                seg["paragraphs"][-1]["pauseAfter"] = True
        elif re.match(r"^#", t) or t.lower() == "how to read this script":
            continue
        else:
            seg["paragraphs"].append({"text": t, "pauseAfter": False})
    if seg:
        segments.append(seg)
    return meta, segments


def apply_timing(segments):
    """Estimate durations from word counts, then warp so that every cue
    timestamp is hit exactly (piecewise-linear time warp between anchors)."""
    for seg in segments:
        for p in seg["paragraphs"]:
            p["words"] = words(p["text"])
            p["durationSeconds"] = max(MIN_PARA_SECONDS, p["words"] / WPM * 60.0)
            if p["pauseAfter"]:
                p["durationSeconds"] += PAUSE_SECONDS
    # raw cumulative starts
    t = 0.0
    anchors = []  # (raw_time, cue_time)
    for seg in segments:
        seg["_rawStart"] = t
        if seg.get("cueSeconds") is not None:
            anchors.append((t, float(seg["cueSeconds"])))
        for p in seg["paragraphs"]:
            p["_rawStart"] = t
            t += p["durationSeconds"]
    raw_total = t
    if len(anchors) >= 2:
        # extend with a final implicit anchor keeping the tail at natural pace
        if anchors[-1][0] < raw_total:
            tail = raw_total - anchors[-1][0]
            anchors.append((raw_total, anchors[-1][1] + tail))
        if anchors[0][0] > 0:
            anchors.insert(0, (0.0, max(0.0, anchors[0][1] - anchors[0][0])))

        def warp(x):
            for (r0, c0), (r1, c1) in zip(anchors, anchors[1:]):
                if x <= r1 or (r1 == anchors[-1][0]):
                    if r1 == r0:
                        return c0
                    if x <= r1:
                        return c0 + (x - r0) / (r1 - r0) * (c1 - c0)
            return anchors[-1][1]
    else:
        def warp(x):
            return x
    for seg in segments:
        seg["startSeconds"] = round(warp(seg["_rawStart"]), 2)
        for p in seg["paragraphs"]:
            s = warp(p["_rawStart"])
            e = warp(p["_rawStart"] + p["durationSeconds"])
            p["startSeconds"] = round(s, 2)
            p["durationSeconds"] = round(max(MIN_PARA_SECONDS, e - s), 2)
            del p["_rawStart"]
        del seg["_rawStart"]
    for seg, nxt in zip(segments, segments[1:]):
        seg["durationSeconds"] = round(nxt["startSeconds"] - seg["startSeconds"], 2)
    last = segments[-1]
    if last["paragraphs"]:
        lp = last["paragraphs"][-1]
        last["durationSeconds"] = round(lp["startSeconds"] + lp["durationSeconds"]
                                        + 2.0 - last["startSeconds"], 2)
    else:
        last["durationSeconds"] = 5.0
    return round(last["startSeconds"] + last["durationSeconds"], 2)


def smooth_visuals(segments):
    """Anti-flicker: a short one-off visual sandwiched between two identical
    neighbours inherits the neighbour visual; consecutive identical diagrams
    get incrementing step numbers so they can animate progressively."""
    for seg in segments:
        ps = seg["paragraphs"]
        for k in range(1, len(ps) - 1):
            prev_v, cur, nxt = ps[k - 1]["visual"], ps[k], ps[k + 1]["visual"]
            if (cur["durationSeconds"] < 6.0 and cur["visual"] != prev_v
                    and prev_v == nxt):
                cur["visual"] = dict(prev_v)
        step = 0
        prev = None
        for p in ps:
            v = p["visual"]
            if v["type"] == "diagram":
                step = step + 1 if (prev and prev.get("name") == v["name"]) else 0
                v["step"] = step
            prev = v if v["type"] == "diagram" else None


def main() -> None:
    os.makedirs(OUT, exist_ok=True)
    for f in sorted(glob.glob(os.path.join(CONTENT, "Day*_SCRIPT.docx"))):
        day = int(re.match(r"Day(\d+)_", os.path.basename(f)).group(1))
        paras = read_paragraphs(f)
        slide_titles = pptx_slide_titles(day)
        structured = any(SLIDE_RE.match(p) for p in paras)
        if structured:
            meta, segments = parse_structured(paras, day)
        else:
            meta, segments = parse_flow(paras, day, slide_titles)
            from_name = re.match(r"Day\d+_(.*)_SCRIPT", os.path.basename(f)).group(1)
            meta["title"] = f"Day {day} — {from_name.replace('_', ' ')}"
        if not meta["title"]:
            meta["title"] = f"Day {day}"

        doc_path = os.path.join(OUT, f"day{day}.doc.json")
        doc_sections = []
        if os.path.exists(doc_path):
            doc_sections = json.load(open(doc_path))["sections"]

        for si, seg in enumerate(segments, 1):
            seg["id"] = f"d{day}-seg{si:02d}"
            seg["slideImage"] = slide_image(day, seg["slideNumber"])
            if not seg["slideTitle"] and seg["slideNumber"] - 1 < len(slide_titles):
                seg["slideTitle"] = slide_titles[seg["slideNumber"] - 1]
            for pi, p in enumerate(seg["paragraphs"], 1):
                p["id"] = f"{seg['id']}-p{pi:02d}"
                p["visual"] = choose_visual(p["text"], seg["kind"], pi == 1, doc_sections)

        # manual overrides
        ov_path = os.path.join(OVERRIDES, f"day{day}.json")
        if os.path.exists(ov_path):
            ov = json.load(open(ov_path))
            for seg in segments:
                for p in seg["paragraphs"]:
                    if p["id"] in ov:
                        p["visual"] = ov[p["id"]]

        total = apply_timing(segments)
        smooth_visuals(segments)

        data = {"day": day, "title": meta["title"], "subtitle": meta["subtitle"],
                "targetMinutes": meta["targetMinutes"], "wpm": WPM,
                "totalSeconds": total, "segments": segments}
        out = os.path.join(OUT, f"day{day}.timeline.json")
        with open(out, "w") as fh:
            json.dump(data, fh, indent=1, ensure_ascii=False)
        n_paras = sum(len(s["paragraphs"]) for s in segments)
        print(f"day{day}: {len(segments)} segments, {n_paras} paragraphs, "
              f"~{total / 60:.1f} min -> {out}")


if __name__ == "__main__":
    main()
