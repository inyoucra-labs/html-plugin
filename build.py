#!/usr/bin/env python3
"""Builds dist/ (runtime, bookmarklet, install page) and docs/index.html (the GitHub Pages copy). Standard library only."""
import html, json, pathlib, re, sys

ROOT = pathlib.Path(__file__).resolve().parent
SRC, DIST = ROOT / "src", ROOT / "dist"


def squeeze(js: str) -> str:
    out = []
    for line in js.splitlines():
        s = line.strip()
        if not s or s.startswith("//"):
            continue
        out.append(s)
    return "\n".join(out)


def check_embeddable(js: str, name: str):
    for bad in ("</script", "<script", "<!--", "-->"):
        if bad in js.lower():
            sys.exit(f"{name}: contains {bad!r}, which would break the HTML it is embedded in")


def bookmarklet_url(code: str) -> str:
    out = []
    for ch in code:
        if ch in "%#\t\r\n" or ord(ch) > 126 or ord(ch) < 32:
            out.append("".join(f"%{b:02X}" for b in ch.encode("utf-8")))
        else:
            out.append(ch)
    return "javascript:" + "".join(out)


def main():
    rt = squeeze((SRC / "runtime.js").read_text("utf-8"))
    check_embeddable(rt, "runtime.js")
    conv = squeeze((SRC / "converter.js").read_text("utf-8"))
    if "__RUNTIME_SRC__" not in conv:
        sys.exit("converter.js: placeholder missing")
    conv = conv.replace("__RUNTIME_SRC__", json.dumps(rt, ensure_ascii=False))
    code = "void " + conv.rstrip(";")
    url = bookmarklet_url(code)
    DIST.mkdir(exist_ok=True)
    (DIST / "hp-runtime.js").write_text(rt, "utf-8")
    (DIST / "bookmarklet.js").write_text(code, "utf-8")
    (DIST / "bookmarklet.txt").write_text(url, "utf-8")
    tpl = (ROOT / "install.template.html").read_text("utf-8")
    page = tpl.replace("{{HREF}}", html.escape(url, quote=True)).replace("{{SIZE}}", f"{len(url)/1024:.1f}")
    (DIST / "install.html").write_text(page, "utf-8")
    (ROOT / "docs").mkdir(exist_ok=True)
    (ROOT / "docs" / "index.html").write_text(page, "utf-8")  # served by GitHub Pages
    print(f"runtime {len(rt.encode())/1024:.1f} KB, bookmarklet URL {len(url)/1024:.1f} KB")


if __name__ == "__main__":
    main()
