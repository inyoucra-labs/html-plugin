#!/usr/bin/env python3
"""Records docs/demo.png, the animated demo in the README, by really running the plugin in a browser.

Needs Playwright (like the tests): python3 tools/make_demo.py
The frames are joined into an animated PNG (APNG) with the standard library only.
"""
import pathlib, struct, tempfile, zlib
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
BM = (ROOT / "dist" / "bookmarklet.txt").read_text("utf-8")
EXAMPLE = (ROOT / "examples" / "ledger.html").resolve()
OUT = ROOT / "docs" / "demo.png"
VIEW = {"width": 860, "height": 560}
ENTRIES = '[{"date":"2026-12-01","note":"工资","amt":5200},{"date":"2026-12-03","note":"房租","amt":-1800},{"date":"2026-12-08","note":"超市","amt":-236.4}]'

CAPTION_JS = """([n, zh, en]) => {
  let c = document.getElementById('__demo_cap');
  if (!c) { c = document.createElement('div'); c.id = '__demo_cap'; document.documentElement.appendChild(c); }
  document.body.style.paddingTop = '64px';
  c.style.cssText = 'position:fixed;left:16px;right:16px;top:12px;z-index:2147483647;pointer-events:none;display:flex;align-items:center;gap:12px;' +
    'background:#0f6b55;color:#fff;border-radius:14px;padding:12px 16px;font:600 16px/1.35 -apple-system,"PingFang SC","Noto Sans CJK SC",sans-serif;' +
    'box-shadow:0 10px 30px rgba(0,0,0,.25)';
  c.innerHTML = '<b style="flex:none;width:28px;height:28px;border-radius:9px;background:#2fbf9b;display:grid;place-items:center">' + n + '</b>' +
    '<span>' + zh + '<br><small style="font-weight:400;opacity:.8;font-size:13px">' + en + '</small></span>';
}"""


def shot(page, n, zh, en, frames, ms):
    page.evaluate(CAPTION_JS, [n, zh, en])
    page.wait_for_timeout(250)
    frames.append((page.screenshot(), ms))


def chunks(png: bytes):
    i, out = 8, []
    while i < len(png):
        ln, = struct.unpack(">I", png[i:i + 4]); typ = png[i + 4:i + 8]
        out.append((typ, png[i + 8:i + 8 + ln])); i += 12 + ln
    return out


def chunk(typ: bytes, data: bytes) -> bytes:
    return struct.pack(">I", len(data)) + typ + data + struct.pack(">I", zlib.crc32(typ + data) & 0xffffffff)


def apng(frames) -> bytes:
    parsed = [chunks(f) for f, _ in frames]
    ihdr = dict(parsed[0])[b"IHDR"]
    w, h = struct.unpack(">II", ihdr[:8])
    out = [b"\x89PNG\r\n\x1a\n", chunk(b"IHDR", ihdr), chunk(b"acTL", struct.pack(">II", len(frames), 0))]
    seq = 0
    for k, (cs, (_, ms)) in enumerate(zip(parsed, frames)):
        assert dict(cs)[b"IHDR"] == ihdr, "all frames must share size and colour type"
        out.append(chunk(b"fcTL", struct.pack(">IIIIIHHBB", seq, w, h, 0, 0, ms, 1000, 0, 0))); seq += 1
        for typ, data in cs:
            if typ != b"IDAT":
                continue
            if k == 0:
                out.append(chunk(b"IDAT", data))
            else:
                out.append(chunk(b"fdAT", struct.pack(">I", seq) + data)); seq += 1
    out.append(chunk(b"IEND", b""))
    return b"".join(out)


def main():
    frames = []
    tmp = pathlib.Path(tempfile.mkdtemp())
    with sync_playwright() as p:
        b = p.chromium.launch()
        a = b.new_context(viewport=VIEW, locale="zh-CN", accept_downloads=True).new_page()
        a.goto(EXAMPLE.as_uri())
        a.evaluate("e => { localStorage.setItem('example-ledger', e); }", ENTRIES)
        a.reload(); a.wait_for_timeout(300)
        shot(a, 1, "平时在用的 HTML：数据存在浏览器里", "Your HTML page keeps its data in the browser", frames, 2600)

        other = b.new_context(viewport=VIEW, locale="zh-CN").new_page()
        other.goto(EXAMPLE.as_uri()); other.wait_for_timeout(300)
        shot(other, 2, "换个浏览器、发给别人：数据没了", "Another browser or person: the data is gone", frames, 2600)

        a.evaluate("bm => { location.href = bm; }", BM)
        a.wait_for_selector("hp-convert >> button.go"); a.wait_for_timeout(300)
        shot(a, 3, "点书签「HTML插件」，选原文件，生成新文件", "Click the HTML Plugin bookmark to convert", frames, 3000)
        with a.expect_file_chooser() as fc:
            a.click("hp-convert >> button.go")
        with a.expect_download() as dl:
            fc.value.set_files(str(EXAMPLE))
        new = tmp / "ledger.html"; dl.value.save_as(new)

        cc = b.new_context(viewport=VIEW, locale="zh-CN")
        # headless Chromium cannot show the real "Save as" dialog: stand in for it, as in the tests
        cc.add_init_script("""window.showSaveFilePicker = async (o) => ({ name: o.suggestedName,
          queryPermission: async () => 'granted', requestPermission: async () => 'granted',
          createWritable: async () => ({ write: async () => {}, close: async () => {} }) });""")
        c = cc.new_page()
        c.goto(new.as_uri()); c.wait_for_timeout(500)
        shot(c, 4, "新文件在任何浏览器打开，数据都在", "The new file opens with its data anywhere", frames, 3000)
        c.fill("#note", "咖啡"); c.fill("#amt", "-6.5"); c.click("#add"); c.wait_for_timeout(300)
        shot(c, 5, "改了以后，右下角显示「未保存」", "Edit it: the corner shows “unsaved”", frames, 2400)
        c.click("hp-badge >> button")
        c.wait_for_function("() => document.querySelector('hp-badge').getAttribute('data-state') === 'saved'")
        c.hover("hp-badge >> button"); c.wait_for_timeout(300)
        shot(c, 6, "点「保存」，数据写进文件，可以发给任何人", "Click Save: the data goes into the file", frames, 3200)
        b.close()
    OUT.write_bytes(apng(frames))
    print(f"{OUT.relative_to(ROOT)}: {len(frames)} frames, {OUT.stat().st_size / 1024:.0f} KB")


if __name__ == "__main__":
    main()
