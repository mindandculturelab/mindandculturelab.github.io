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
    saved = 0
    with sync_playwright() as p:
        browser = p.chromium.launch(channel="chrome")
        page = browser.new_page(viewport={"width": 1440, "height": 900})
        page.add_init_script(f"window.__thumbWidth = {THUMB_WIDTH};")
        page.goto(f"{BASE}/tasks/", wait_until="networkidle")
        page.wait_for_selector(".procedure-tab")
        tabs = page.evaluate(
            """() => [...document.querySelectorAll('.procedure-tab')].map(t => ({
              id: t.dataset.studyId,
              category: t.closest('.procedure-group')?.dataset.category
            }))"""
        )
        for item in tabs:
            if item["category"] == "online":
                continue
            page.click(f'.procedure-tab[data-study-id="{item["id"]}"]')
            page.wait_for_function(
                """(id) => {
                  const tab = document.querySelector('.procedure-tab[data-study-id="' + id + '"]');
                  const img = tab && tab.querySelector('img');
                  return img && img.src.startsWith('data:image/jpeg') && img.naturalWidth > 0;
                }""",
                arg=item["id"],
                timeout=60000,
            )
            src = page.evaluate(
                """(id) => document.querySelector(
                  '.procedure-tab[data-study-id="' + id + '"] img'
                ).src""",
                item["id"],
            )
            data = base64.b64decode(src.split(",", 1)[1])
            (OUT / f"{item['id']}.jpg").write_bytes(data)
            saved += 1
            print("saved", item["id"], f"{len(data) // 1024} KB")
        browser.close()
    if not saved:
        sys.exit("no thumbnails captured")


if __name__ == "__main__":
    main()
