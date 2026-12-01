#!/usr/bin/env python3
"""Render static 3D procedure preview images for the in-person studies.

Loads the experience page in headless Chrome with a larger thumbnail width,
waits for the picker thumbnails to be generated, and saves each as
assets/images/procedures/<study-id>.jpg.

Requires: pip install playwright (and Google Chrome installed).
Usage (from the repo root):
    python3 -m http.server 8765 &
    python3 scripts/generate-procedure-thumbs.py
"""
import base64
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright

BASE = "http://localhost:8765"
OUT = Path(__file__).resolve().parent.parent / "assets" / "images" / "procedures"
THUMB_WIDTH = 960


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as p:
        browser = p.chromium.launch(channel="chrome")
        page = browser.new_page(viewport={"width": 1440, "height": 900})
        page.add_init_script(f"window.__thumbWidth = {THUMB_WIDTH};")
        page.goto(f"{BASE}/experience/", wait_until="networkidle")
        page.wait_for_function(
            """() => {
              const tabs = [...document.querySelectorAll('.procedure-tab')];
              return tabs.length > 0 && tabs.every(t => {
                const img = t.querySelector('img');
                return img && img.src && img.naturalWidth > 0;
              });
            }""",
            timeout=60000,
        )
        thumbs = page.evaluate(
            """() => [...document.querySelectorAll('.procedure-tab')].map(t => ({
              id: t.dataset.studyId,
              category: t.closest('.procedure-group')?.dataset.category,
              src: t.querySelector('img').src
            }))"""
        )
        browser.close()

    saved = 0
    for item in thumbs:
        if item["category"] == "online" or not item["src"].startswith("data:image/jpeg"):
            continue
        data = base64.b64decode(item["src"].split(",", 1)[1])
        (OUT / f"{item['id']}.jpg").write_bytes(data)
        saved += 1
        print("saved", item["id"], f"{len(data) // 1024} KB")
    if not saved:
        sys.exit("no thumbnails captured")


if __name__ == "__main__":
    main()
