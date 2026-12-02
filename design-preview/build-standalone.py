#!/usr/bin/env python3
"""Fold each Knot preview page's local CSS and JS into one self-contained HTML file.

The source pages load knot.css, knot-icons.js, etc. from the same folder. That works
over http:// or when the whole folder is opened in a normal browser, but a single
copied file (or a viewer that snapshots one file) loses those. Run this after
editing:  python3 build-standalone.py   ->  standalone/<page>.html
"""
import re
from pathlib import Path

HERE = Path(__file__).resolve().parent
OUT = HERE / "standalone"
PAGES = ["knot-dashboard.html", "knot-toolbox.html", "knot-dialog.html", "knot-drawer.html", "knot-fonts.html", "knot-backgrounds.html", "knot-page.html"]


def inline(html: str) -> str:
    def css(m):
        path = HERE / m.group(1)
        return f"<style>/* {m.group(1)} */\n{path.read_text()}\n</style>" if path.exists() else m.group(0)

    def js(m):
        path = HERE / m.group(1)
        # keep a literal "</script" inside the code from closing the tag early
        code = path.read_text().replace("</script", "<\\/script")
        return f"<script>/* {m.group(1)} */\n{code}\n</script>" if path.exists() else m.group(0)

    html = re.sub(r'<link rel="stylesheet" href="([^":]+\.css)">', css, html)
    html = re.sub(r'<script src="([^":]+\.js)"></script>', js, html)
    return html


def main():
    OUT.mkdir(exist_ok=True)
    for name in PAGES:
        (OUT / name).write_text(inline((HERE / name).read_text()))
        print("wrote", (OUT / name).relative_to(HERE))


if __name__ == "__main__":
    main()
