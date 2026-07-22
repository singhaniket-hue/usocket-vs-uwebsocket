#!/usr/bin/env python3
"""Extract the Day-N reading documents (content/DayN_*.docx, non-SCRIPT) into
structured JSON for the document-view scenes: src/data/dayN.doc.json.

Structure: {day, title, sections: [{id, level, heading, blocks: [...]}]}
Block kinds: paragraph | code | list-item | table.
Code is detected via monospace run fonts (Consolas/Courier/Mono).
"""
import glob
import json
import os
import re

import docx

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CONTENT = os.path.join(ROOT, "content")
OUT = os.path.join(ROOT, "src", "data")

MONO = ("Consolas", "Courier", "Mono")


def is_code(p) -> bool:
    fonts = [r.font.name for r in p.runs if r.font.name]
    return bool(fonts) and all(any(m in f for m in MONO) for f in fonts)


def iter_blocks(doc):
    """Yield paragraphs and tables in document order."""
    from docx.oxml.ns import qn
    body = doc.element.body
    for child in body.iterchildren():
        if child.tag == qn("w:p"):
            yield docx.text.paragraph.Paragraph(child, doc)
        elif child.tag == qn("w:tbl"):
            yield docx.table.Table(child, doc)


def extract(path: str, day: int) -> dict:
    d = docx.Document(path)
    title = ""
    sections = []
    current = {"id": f"d{day}-doc-intro", "level": 1, "heading": "Introduction", "blocks": []}
    n = 0
    for el in iter_blocks(d):
        if isinstance(el, docx.table.Table):
            rows = [[c.text.strip() for c in row.cells] for row in el.rows]
            current["blocks"].append({"kind": "table", "rows": rows})
            continue
        p = el
        text = p.text.strip()
        if not text:
            continue
        style = p.style.name if p.style is not None else ""
        if not title and not sections and not current["blocks"]:
            title = text
        if style.startswith("Heading"):
            if current["blocks"]:
                sections.append(current)
            n += 1
            level = int(re.sub(r"\D", "", style) or 1)
            current = {"id": f"d{day}-doc-{n:02d}", "level": level, "heading": text, "blocks": []}
        elif is_code(p):
            last = current["blocks"][-1] if current["blocks"] else None
            if last and last["kind"] == "code":
                last["text"] += "\n" + p.text
            else:
                current["blocks"].append({"kind": "code", "text": p.text})
        elif style == "List Paragraph":
            current["blocks"].append({"kind": "list-item", "text": text})
        else:
            current["blocks"].append({"kind": "paragraph", "text": text})
    if current["blocks"]:
        sections.append(current)
    return {"day": day, "title": title, "sections": sections}


def main() -> None:
    os.makedirs(OUT, exist_ok=True)
    for f in sorted(glob.glob(os.path.join(CONTENT, "Day*.docx"))):
        base = os.path.basename(f)
        if "_SCRIPT" in base:
            continue
        day = int(re.match(r"Day(\d+)_", base).group(1))
        data = extract(f, day)
        out = os.path.join(OUT, f"day{day}.doc.json")
        with open(out, "w") as fh:
            json.dump(data, fh, indent=1, ensure_ascii=False)
        print(f"day{day}: {len(data['sections'])} sections -> {out}")


if __name__ == "__main__":
    main()
