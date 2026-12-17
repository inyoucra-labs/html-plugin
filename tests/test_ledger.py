"""Realistic run: AI-style ledger page, normal (persistent) browser profiles, the user's own steps."""
import json, pathlib, sys, tempfile
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
PG = ROOT / "tests" / "pages" / "ledger"
OUT = ROOT / "tests" / "out-ledger"
BM = (ROOT / "dist" / "bookmarklet.txt").read_text("utf-8")
KEY = "ledger-v3"
res = []


def check(name, cond, extra=""):
    res.append(bool(cond))
    print(("PASS " if cond else "FAIL ") + name + (f"  [{extra}]" if extra else ""))


def uri(p): return pathlib.Path(p).resolve().as_uri()
def view(p): return {"list": p.eval_on_selector_all("#list li", "e=>e.map(x=>x.textContent)"),
                     "total": p.inner_text("#total"), "amt": p.input_value("#amt")}
def prof(): return tempfile.mkdtemp(dir=str(OUT))


def convert(page, pick, name):
    page.evaluate("bm => { location.href = bm; }", BM)
    page.wait_for_selector("hp-convert >> button.go")
    keys = page.eval_on_selector_all("hp-convert >> li", "e=>e.map(x=>x.textContent)")
    with page.expect_file_chooser() as fc:
        page.click("hp-convert >> button.go")
    with page.expect_download() as dl:
        fc.value.set_files(str(pick))
    dest = OUT / name
    dl.value.save_as(dest)
    return dest, keys


def main():
    import shutil; shutil.rmtree(OUT, ignore_errors=True); OUT.mkdir()
    with sync_playwright() as pw:
        # --- the user's Chrome: data built up in the original page ---
        c1 = pw.chromium.launch_persistent_context(prof(), accept_downloads=True)
        p = c1.new_page()
        p.goto(uri(PG / "ledger-v1.html"))          # some other local page leaves 'ledger-v1' behind
        p.evaluate("localStorage.setItem('ledger-v1', JSON.stringify([{amt:5,note:'旧账'}]))")
        p.goto(uri(PG / "ledger.html"))
        p.fill("#amt", "120"); p.fill("#note", "午饭"); p.click("#add")
        p.fill("#amt", "300"); p.fill("#note", "机票"); p.click("#add")
        p.fill("#amt", "888")                               # an unsubmitted draft, persisted on input
        before = view(p)
        stored = json.loads(p.evaluate(f"localStorage.getItem('{KEY}')"))
        print("original page:", before)
        new, keys = convert(p, PG / "ledger.html", "ledger-new.html")
        print("converter listed:", keys)

        # same Chrome opens the new file
        p2 = c1.new_page(); p2.goto(uri(new))
        after = view(p2)
        check("same Chrome: new file shows the same data", after == before, after)
        emb = json.loads(new.read_text("utf-8").split('id="hp-data">', 1)[1].split("\x3c/script>", 1)[0])
        check("data block holds the page's key", json.loads(emb["ls"][KEY]) == stored)

        # Safari engine, normal profile
        w = pw.webkit.launch_persistent_context(prof(), accept_downloads=True)
        wp = w.new_page(); wp.goto(uri(new))
        check("WebKit: new file shows the same data", view(wp) == before, view(wp))
        wp.fill("#amt", "50"); wp.fill("#note", "咖啡"); wp.click("#add")
        exp2 = view(wp)
        with wp.expect_download() as dl:
            wp.keyboard.press("Meta+s")
        v2 = OUT / "ledger-v2.html"; dl.value.save_as(v2)
        check("WebKit Cmd+S saved the new entry", "咖啡" in v2.read_text("utf-8"))

        c3 = pw.chromium.launch_persistent_context(prof(), accept_downloads=True)
        p3 = c3.new_page(); p3.goto(uri(v2))
        check("another Chrome opens v2 with the new entry", view(p3) == exp2, view(p3))

        # --- Chrome's real save path (file picker + autosave), with the picker mocked ---
        c4 = pw.chromium.launch_persistent_context(prof(), accept_downloads=True)
        c4.add_init_script("""
          window.__written = [];
          window.showSaveFilePicker = async (o) => ({ name: o.suggestedName,
            queryPermission: async () => 'granted', requestPermission: async () => 'granted',
            createWritable: async () => { let buf = ''; return { write: async t => { buf += t; }, close: async () => { window.__written.push(buf); } }; }
          });""")
        p4 = c4.new_page(); p4.goto(uri(new))
        p4.fill("#amt", "7"); p4.fill("#note", "地铁"); p4.click("#add")
        p4.keyboard.press("Control+s"); p4.wait_for_timeout(800)
        n1 = p4.evaluate("__written.length")
        p4.fill("#amt", "9"); p4.fill("#note", "打车"); p4.click("#add")
        p4.wait_for_timeout(2500)
        written = p4.evaluate("__written")
        check("Chrome first save writes the file", n1 == 1 and "地铁" in written[0], n1)
        check("Chrome autosaves later edits without asking", len(written) >= 2 and "打车" in written[-1], len(written))
        f = OUT / "ledger-autosaved.html"; f.write_text(written[-1], "utf-8")
        p5 = c3.new_page(); p5.goto(uri(f))
        got = view(p5)["list"]
        check("autosaved file reopens with both edits", "7|地铁" in got and "9|打车" in got, got)

        # --- picking the wrong original (an older copy of the page) ---
        p6 = c1.new_page(); p6.goto(uri(PG / "ledger.html"))
        wrong, _ = convert(p6, PG / "ledger-v1.html", "ledger-wrongpick.html")
        p7 = c1.new_page(); p7.goto(uri(wrong))
        print("wrong pick shows:", p7.title(), view(p7))
        for c in (c1, w, c3, c4): c.close()
    print(f"\n{sum(res)}/{len(res)} passed")
    sys.exit(0 if all(res) else 1)


main()
