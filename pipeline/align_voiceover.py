#!/usr/bin/env python3
"""Align a recorded voiceover with a day's timeline and retime the video.

Usage:
    python3 pipeline/align_voiceover.py --day 1 --audio voiceovers/day1.mp3 \
        [--transcript voiceovers/day1.words.json]

If --transcript is omitted, the script tries to produce word-level timestamps
itself with faster-whisper (pip install faster-whisper). Otherwise pass a
transcript JSON from any of these tools (all supported):

  * whisperx / stable-ts / faster-whisper dumps:
        {"segments": [{"words": [{"word": "...", "start": s, "end": e}, ...]}]}
  * openai-whisper with --word_timestamps True (same shape)
  * a flat list: [{"word": "...", "start": s, "end": e}, ...]

What it does:
  1. Loads src/data/dayN.timeline.json (word-count estimated timings).
  2. Normalises both the script text and the transcript, aligns them with
     difflib.SequenceMatcher (robust to ad-libs, skipped sentences, and
     transcription errors).
  3. Rewrites every paragraph/segment startSeconds/durationSeconds from the
     matched word timestamps, sets audioFile, and updates totalSeconds.
  4. Copies the audio into public/audio/dayN.mp3 so Remotion can play it.
  5. Keeps a backup of the estimate at src/data/dayN.timeline.est.json
     (first run only) so you can re-run alignment any time.

Then render:  npx remotion render DayN out/DayN.mp4
"""
import argparse
import difflib
import json
import os
import re
import shutil
import subprocess
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = os.path.join(ROOT, "src", "data")
AUDIO_OUT = os.path.join(ROOT, "public", "audio")

TAIL_SECONDS = 3.0  # video runs a little past the last spoken word


def norm_tokens(text):
    text = text.lower()
    text = re.sub(r"[‘’´`]", "'", text)
    text = re.sub(r"[^a-z0-9' ]+", " ", text)
    return [t for t in text.split() if t]


def load_transcript_words(path):
    with open(path) as fh:
        data = json.load(fh)
    words = []
    if isinstance(data, list):
        raw = data
    else:
        raw = [w for seg in data.get("segments", []) for w in seg.get("words", [])]
    for w in raw:
        token = re.sub(r"[^a-z0-9']+", "", str(w.get("word", w.get("text", ""))).lower())
        if not token:
            continue
        words.append({"word": token, "start": float(w["start"]), "end": float(w["end"])})
    return words


def transcribe(audio_path):
    try:
        from faster_whisper import WhisperModel
    except ImportError:
        sys.exit(
            "No --transcript given and faster-whisper is not installed.\n"
            "Either: pip install faster-whisper\n"
            "or produce a word-level transcript with whisperx/stable-ts and pass "
            "--transcript path/to/words.json"
        )
    print("Transcribing with faster-whisper (base.en)… this can take a while.")
    model = WhisperModel("base.en", compute_type="int8")
    segments, _info = model.transcribe(audio_path, word_timestamps=True)
    words = []
    for seg in segments:
        for w in seg.words or []:
            token = re.sub(r"[^a-z0-9']+", "", w.word.lower())
            if token:
                words.append({"word": token, "start": w.start, "end": w.end})
    return words


def audio_duration_seconds(path):
    try:
        out = subprocess.run(
            ["ffprobe", "-v", "quiet", "-show_entries", "format=duration",
             "-of", "csv=p=0", path],
            capture_output=True, text=True, check=True,
        ).stdout.strip()
        return float(out)
    except Exception:
        return None


def align(timeline, words):
    """Map each script token index -> transcript time via sequence matching."""
    script_tokens = []
    spans = []  # (paragraph, token_start, token_end)
    for seg in timeline["segments"]:
        for p in seg["paragraphs"]:
            toks = norm_tokens(p["text"])
            spans.append((p, len(script_tokens), len(script_tokens) + len(toks)))
            script_tokens.extend(toks)

    trans_tokens = [w["word"] for w in words]
    sm = difflib.SequenceMatcher(a=script_tokens, b=trans_tokens, autojunk=False)
    # script token index -> transcript word index, for matched runs
    tmap = {}
    matched = 0
    for block in sm.get_matching_blocks():
        for k in range(block.size):
            tmap[block.a + k] = block.b + k
        matched += block.size
    coverage = matched / max(1, len(script_tokens))
    print(f"alignment coverage: {coverage:.1%} of script words matched "
          f"({matched}/{len(script_tokens)}; transcript has {len(trans_tokens)})")
    if coverage < 0.5:
        print("WARNING: coverage below 50% — check that this audio matches this day's script.")

    def time_at(token_idx, fallback):
        # nearest matched token at/after idx, else at/before, else fallback
        for j in range(token_idx, min(token_idx + 40, len(script_tokens))):
            if j in tmap:
                return words[tmap[j]]["start"]

        for j in range(token_idx - 1, max(-1, token_idx - 40), -1):
            if j in tmap:
                return words[tmap[j]]["end"]
        return fallback

    # retime paragraphs
    last_end = words[-1]["end"] if words else timeline["totalSeconds"]
    for i, (p, a, b) in enumerate(spans):
        start = time_at(a, p["startSeconds"])
        end = time_at(max(a, b - 1), start + p["durationSeconds"])
        p["startSeconds"] = round(start, 2)
        p["durationSeconds"] = round(max(0.5, end - start), 2)
    # make paragraphs contiguous (each runs until the next one starts)
    flat = [p for p, _a, _b in spans]
    for p, nxt in zip(flat, flat[1:]):
        p["durationSeconds"] = round(max(0.5, nxt["startSeconds"] - p["startSeconds"]), 2)
    flat[-1]["durationSeconds"] = round(max(0.5, last_end + TAIL_SECONDS - flat[-1]["startSeconds"]), 2)

    # segments follow their paragraphs
    for seg, nxt in zip(timeline["segments"], timeline["segments"][1:]):
        seg["startSeconds"] = seg["paragraphs"][0]["startSeconds"] if seg["paragraphs"] else seg["startSeconds"]
    for seg, nxt in zip(timeline["segments"], timeline["segments"][1:]):
        seg["durationSeconds"] = round(nxt["paragraphs"][0]["startSeconds"] - seg["startSeconds"], 2) \
            if nxt["paragraphs"] else seg["durationSeconds"]
    last_seg = timeline["segments"][-1]
    lp = last_seg["paragraphs"][-1]
    last_seg["durationSeconds"] = round(lp["startSeconds"] + lp["durationSeconds"] - last_seg["startSeconds"], 2)
    return last_end


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--day", type=int, required=True)
    ap.add_argument("--audio", required=True, help="voiceover mp3/wav for this day")
    ap.add_argument("--transcript", help="word-level transcript JSON (else transcribe locally)")
    args = ap.parse_args()

    tl_path = os.path.join(DATA, f"day{args.day}.timeline.json")
    est_path = os.path.join(DATA, f"day{args.day}.timeline.est.json")
    timeline = json.load(open(tl_path))
    if not os.path.exists(est_path):
        shutil.copy(tl_path, est_path)

    words = load_transcript_words(args.transcript) if args.transcript else transcribe(args.audio)
    if not words:
        sys.exit("transcript contains no timed words")

    last_end = align(timeline, words)

    os.makedirs(AUDIO_OUT, exist_ok=True)
    ext = os.path.splitext(args.audio)[1].lower() or ".mp3"
    audio_rel = f"audio/day{args.day}{ext}"
    shutil.copy(args.audio, os.path.join(ROOT, "public", audio_rel))
    timeline["audioFile"] = audio_rel

    dur = audio_duration_seconds(args.audio)
    timeline["totalSeconds"] = round(max(dur or 0, last_end + TAIL_SECONDS), 2)

    with open(tl_path, "w") as fh:
        json.dump(timeline, fh, indent=1, ensure_ascii=False)
    print(f"retimed {tl_path}: total {timeline['totalSeconds']/60:.1f} min, audio {audio_rel}")
    print(f"now render:  npx remotion render Day{args.day} out/Day{args.day}.mp4")


if __name__ == "__main__":
    main()
