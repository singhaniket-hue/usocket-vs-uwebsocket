#!/usr/bin/env python3
"""Render every Day-N slides pptx in content/ to 1920px-wide PNGs in public/slides/dayN/.

Uses LibreOffice (soffice) to convert pptx -> PDF, then pdftoppm to rasterize.
Idempotent: skips a day whose PNGs are already newer than its pptx.
"""
import glob
import os
import re
import subprocess
import sys
import tempfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CONTENT = os.path.join(ROOT, "content")
OUT = os.path.join(ROOT, "public", "slides")


def render(pptx: str, day: int) -> None:
    outdir = os.path.join(OUT, f"day{day}")
    os.makedirs(outdir, exist_ok=True)
    existing = sorted(glob.glob(os.path.join(outdir, "slide-*.png")))
    if existing and all(os.path.getmtime(p) > os.path.getmtime(pptx) for p in existing):
        print(f"day{day}: up to date ({len(existing)} slides)")
        return
    with tempfile.TemporaryDirectory() as tmp:
        profile = os.path.join(tmp, "lo_profile")
        proc = subprocess.run(
            ["soffice", f"-env:UserInstallation=file://{profile}", "--headless",
             "--convert-to", "pdf", "--outdir", tmp, pptx],
            capture_output=True, timeout=300, text=True,
            env={**os.environ, "SAL_USE_VCLPLUGIN": "svp"},
        )
        if proc.returncode != 0:
            raise RuntimeError(f"soffice failed for {pptx}: {proc.stderr.strip()}")
        pdfs = glob.glob(os.path.join(tmp, "*.pdf"))
        if not pdfs:
            raise RuntimeError(f"soffice produced no PDF for {pptx}")
        for old in existing:
            os.remove(old)
        subprocess.run(
            ["pdftoppm", "-png", "-scale-to-x", "1920", "-scale-to-y", "-1",
             pdfs[0], os.path.join(outdir, "slide")],
            check=True, timeout=300,
        )
    n = len(glob.glob(os.path.join(outdir, "slide-*.png")))
    print(f"day{day}: rendered {n} slides")


def main() -> None:
    files = sorted(glob.glob(os.path.join(CONTENT, "Day*_slides.pptx")))
    if not files:
        sys.exit("no Day*_slides.pptx found in content/")
    for f in files:
        m = re.match(r"Day(\d+)_", os.path.basename(f))
        render(f, int(m.group(1)))


if __name__ == "__main__":
    main()
