#!/usr/bin/env python3
"""Builds everything from src/. Standard library only. Output is deterministic, so CI can check it is up to date.

dist/   hp-runtime.js, bookmarklet.js, bookmarklet.txt, install.html (中文), install.en.html, SHA256SUMS
docs/   index.html, en/index.html, examples/ — the GitHub Pages site
"""
import base64, gzip, hashlib, html, json, pathlib, struct, sys, zlib

ROOT = pathlib.Path(__file__).resolve().parent
SRC, DIST, DOCS = ROOT / "src", ROOT / "dist", ROOT / "docs"
SITE = "https://inyoucra-labs.github.io/html-plugin/"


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


def write(path: pathlib.Path, text: str):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(text, "utf-8", newline="\n")


# ---------- install page ----------
def render_page(tpl: str, t: dict, fill: dict) -> str:
    tags = "".join(f"<span>{x}</span>" for x in t["tags"])
    rows = "\n".join(
        f'    <div class="row"><div class="a">{a}</div><div class="ar">→</div><div class="b">{b}</div></div>'
        for a, b in t["cmpRows"])
    phases = []
    for i, ph in enumerate(t["phases"], 1):
        steps = "".join(f"<li><b>{a}</b><small>{b}</small></li>" for a, b in ph["steps"])
        note_cls = "note w" if ph.get("warn") else "note"
        phases.append(
            f'    <section class="ps"><header><em>{i}</em><div><b>{ph["t"]}</b><span>{ph["f"]}</span></div></header>\n'
            f'      <ol>{steps}</ol>\n      <p class="{note_cls}">{ph["note"]}</p></section>')
    br = "\n".join(
        f'    <div class="tr"><div class="n">{n}</div><div><span class="{c}">{s}</span></div>'
        f'<div class="c">{h}</div><div class="c">{v}</div></div>'
        for n, c, s, h, v in t["brRows"])
    out = tpl
    for k, v in dict(fill, tags=tags, cmpRows=rows, phases="\n".join(phases), brRows=br).items():
        out = out.replace("{{" + k + "}}", v)
    for k, v in t.items():
        if isinstance(v, str):
            out = out.replace("{{" + k + "}}", v)
    if "{{" in out:
        i = out.index("{{")
        sys.exit(f"install page: unfilled placeholder near {out[i:i + 40]!r}")
    return out


# ---------- pre-converted example (same layout as runtime.js assemble()) ----------
def convert_file(src: str, runtime: str, data: dict) -> str:
    raw = src.encode("utf-8")
    co = zlib.compressobj(9, zlib.DEFLATED, -15)
    # fixed header (mtime 0, OS byte 255): gzip.compress() writes a different OS byte on different Python versions
    gz = (b"\x1f\x8b\x08\x00\x00\x00\x00\x00\x02\xff" + co.compress(raw) + co.flush()
          + struct.pack("<II", zlib.crc32(raw) & 0xffffffff, len(raw) & 0xffffffff))
    blob = "gz:" + base64.b64encode(gz).decode("ascii")
    j = json.dumps(data, ensure_ascii=False, separators=(",", ":")).replace("<", "\\u003c")
    blk = ('<!--hp:begin--><meta charset="utf-8">'
           f'<script type="application/json" id="hp-data">{j}</script>'
           f'<script type="text/plain" id="hp-src">{blob}</script>'
           f'<script id="hp-runtime">{runtime}</script><!--hp:end-->')
    i = src.lower().index("<head>") + len("<head>")
    return src[:i] + blk + src[i:]


EXAMPLE_TODOS = [
    {"text": "订机票 Book the flights", "done": True},
    {"text": "整理周报 Write the weekly report", "done": True},
    {"text": "买生日礼物 Buy a birthday gift", "done": False},
    {"text": "预约体检 Book a health check", "done": False},
    {"text": "给植物浇水 Water the plants", "done": False},
]


def main():
    ver = (ROOT / "VERSION").read_text("utf-8").strip()
    rt = squeeze((SRC / "runtime.js").read_text("utf-8")).replace("__HP_VERSION__", ver)
    # kept in every converted file, so anyone reading its source can tell what this script is
    rt = f"// HTML插件 / HTML Plugin v{ver} · MIT License · © 2026 INYOUCRA · https://github.com/inyoucra-labs/html-plugin\n" + rt
    check_embeddable(rt, "runtime.js")
    conv = squeeze((SRC / "converter.js").read_text("utf-8")).replace("__HP_VERSION__", ver)
    if "__RUNTIME_SRC__" not in conv:
        sys.exit("converter.js: placeholder missing")
    conv = conv.replace("__RUNTIME_SRC__", json.dumps(rt, ensure_ascii=False))
    # non-ASCII only occurs inside string literals here; \uXXXX is shorter in a URL than percent-encoded UTF-8
    conv = "".join(c if ord(c) < 128 else "".join(f"\\u{u:04x}" for u in struct.unpack(f"<{len(c.encode('utf-16-le')) // 2}H", c.encode("utf-16-le"))) for c in conv)
    code = "void " + conv.rstrip(";")
    url = bookmarklet_url(code)
    sha = hashlib.sha256(url.encode("utf-8")).hexdigest()

    write(DIST / "hp-runtime.js", rt)
    write(DIST / "bookmarklet.js", code)
    write(DIST / "bookmarklet.txt", url)

    tpl = (ROOT / "install.template.html").read_text("utf-8")
    fill = {"HREF": html.escape(url, quote=True), "VERSION": ver, "SHA": sha, "SITE": SITE}
    pages = {}
    for lang, out_dist, out_docs in (("zh", "install.html", "index.html"), ("en", "install.en.html", "en/index.html")):
        t = json.loads((ROOT / "i18n" / f"{lang}.json").read_text("utf-8"))
        page = render_page(tpl, t, fill)
        write(DIST / out_dist, page)
        write(DOCS / out_docs, page)
        pages[out_dist] = page

    src = (ROOT / "examples" / "todo.html").read_text("utf-8")
    data = {"spec": "hp/1", "gen": "html-plugin " + ver, "docId": "example-todo", "rev": "example-" + ver,
            "version": 1, "savedAt": "2026-12-17T00:00:00.000Z",
            "ls": {"example-todo": json.dumps(EXAMPLE_TODOS, ensure_ascii=False)}, "idb": []}
    converted = convert_file(src, rt, data)
    write(DOCS / "examples" / "todo.html", src)
    write(DOCS / "examples" / "todo-converted.html", converted)
    # the v1.1.0 / v1.1.1 install pages (also attached to those releases) link these names: keep them working
    write(DOCS / "examples" / "ledger.html", src)
    write(DOCS / "examples" / "ledger-converted.html", converted)

    sums = [(n, (DIST / n).read_bytes()) for n in ("bookmarklet.txt", "hp-runtime.js", "install.html", "install.en.html")]
    write(DIST / "SHA256SUMS", "".join(f"{hashlib.sha256(b).hexdigest()}  {n}\n" for n, b in sums))
    print(f"v{ver}: runtime {len(rt.encode()) / 1024:.1f} KB, bookmarklet {len(url) / 1024:.1f} KB, sha256 {sha[:16]}…")


if __name__ == "__main__":
    main()
