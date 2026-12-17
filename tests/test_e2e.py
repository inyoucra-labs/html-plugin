"""End-to-end checks: convert with the bookmarklet, then move the file between fresh browsers."""
import pathlib, shutil, sys
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
PAGES, OUT = ROOT / "tests" / "pages", ROOT / "tests" / "out"
BM = (ROOT / "dist" / "bookmarklet.txt").read_text("utf-8")
results = []


def check(name, cond, extra=""):
    results.append((name, bool(cond)))
    print(("PASS " if cond else "FAIL ") + name + (f"  [{extra}]" if extra else ""))


def url(p):
    return pathlib.Path(p).resolve().as_uri()


def items(page):
    return page.eval_on_selector_all("#list li", "els => els.map(e => e.textContent)")


def add(page, text):
    page.fill("#t", text)
    page.click("#add")
    page.wait_for_timeout(150)


def convert(page, original, out_name):
    """Run the real bookmarklet URL on the page, pick the original file, collect the download."""
    page.evaluate("bm => { location.href = bm; }", BM)
    page.wait_for_selector("hp-convert >> button.go")
    with page.expect_file_chooser() as fc:
        page.click("hp-convert >> button.go")
    with page.expect_download() as dl:
        fc.value.set_files(str(original))
    dest = OUT / out_name
    dl.value.save_as(dest)
    return dest


def save_download(page, out_name, how="api"):
    with page.expect_download() as dl:
        if how == "api":
            page.evaluate("__hp.download()")
        else:
            page.keyboard.press("Control+s")
    dest = OUT / out_name
    dl.value.save_as(dest)
    return dest


def main():
    shutil.rmtree(OUT, ignore_errors=True); OUT.mkdir()
    with sync_playwright() as pw:
        cr = pw.chromium.launch()
        wk = pw.webkit.launch()

        # 1. original page accumulates data in Chromium, then gets converted
        ctx = cr.new_context(accept_downloads=True)
        pg = ctx.new_page()
        pg.goto(url(PAGES / "todo.html"))
        add(pg, "买牛奶"); add(pg, "写周报")
        check("original page keeps data in its own browser", items(pg) == ["买牛奶", "写周报"])
        v1 = convert(pg, PAGES / "todo.html", "todo-v1.html")
        check("conversion produced a file", v1.exists() and "hp-runtime" in v1.read_text("utf-8"))
        check("save api absent on unconverted page", pg.evaluate("typeof window.__hp") == "undefined")
        has_fs = None

        # 2. a different browser (WebKit) opens the converted file
        wctx = wk.new_context(accept_downloads=True)
        wp = wctx.new_page()
        wp.goto(url(v1))
        check("WebKit sees the data from the file", items(wp) == ["买牛奶", "写周报"], items(wp))
        check("Chinese text decoded correctly", wp.inner_text("#h") == "我的待办")
        add(wp, "订机票")
        check("badge shows unsaved", wp.get_attribute("hp-badge", "data-state") == "unsaved")
        v2 = save_download(wp, "todo-v2.html", how="key")
        check("Ctrl+S downloads a new version", "订机票" in v2.read_text("utf-8"))
        check("badge shows saved after save", wp.get_attribute("hp-badge", "data-state") == "saved")
        check("version incremented", wp.evaluate("__hp.info().version") == 2)

        # 3. a fresh Chromium profile opens v2
        c2 = cr.new_context(accept_downloads=True)
        p2 = c2.new_page()
        p2.goto(url(v2))
        check("fresh Chromium sees v2 data", items(p2) == ["买牛奶", "写周报", "订机票"], items(p2))
        has_fs = p2.evaluate("typeof showSaveFilePicker")

        # 4. unsaved edits survive a reload in the same browser
        add(p2, "未保存的一条")
        p2.wait_for_timeout(400)
        p2.once("dialog", lambda d: d.accept())
        p2.reload()
        check("unsaved edit survives reload", "未保存的一条" in items(p2), items(p2))
        check("still flagged unsaved after reload", p2.get_attribute("hp-badge", "data-state") == "unsaved")

        # 5. another copy of the document at another path is a separate file: no prompt, its own data
        p2b = c2.new_page(); p2b.goto(url(v1))
        check("older copy elsewhere opens with its own data", items(p2b) == ["买牛奶", "写周报"], items(p2b))
        p2b.close()
        # conflict: unsaved local edits on v2, then v2's file is replaced by the older v1 at the same path
        shutil.copy(v1, v2)
        seen = []
        h = lambda d: (seen.append(d.type), d.dismiss() if d.type == "confirm" else d.accept())
        p2.on("dialog", h)
        p2.goto(url(v2))
        check("conflict asks the user", "confirm" in seen, seen)
        check("choosing the file shows the file's data", items(p2) == ["买牛奶", "写周报"], items(p2))
        p2.remove_listener("dialog", h)

        # 6. isolation: the original page and the converted file share the file:// origin
        p3 = ctx.new_page()
        p3.goto(url(v1))
        check("converted file not polluted by the original page", items(p3) == ["买牛奶", "写周报"])
        add(p3, "只在转换后的文件里")
        p4 = ctx.new_page()
        p4.goto(url(PAGES / "todo.html"))
        check("original page unaffected by converted file", items(p4) == ["买牛奶", "写周报"], items(p4))
        # a second conversion gets its own docId: no cross talk
        v1b = convert(p4, PAGES / "todo.html", "todo-other.html")
        p5 = ctx.new_page()
        p5.goto(url(v1b))
        check("two converted documents are isolated", "只在转换后的文件里" not in items(p5), items(p5))

        # 7. bookmarklet on an already converted page = save
        with p5.expect_download() as dl:
            p5.evaluate("bm => { window.__hp.download = window.__hp.download; window.__hp.save = window.__hp.download; location.href = bm; }", BM)
        check("bookmarklet on converted page saves", dl.value is not None)

        # 8. IndexedDB app
        ictx = cr.new_context(accept_downloads=True)
        ip = ictx.new_page()
        ip.goto(url(PAGES / "notes-idb.html"))
        ip.wait_for_timeout(300)
        add(ip, "alpha"); add(ip, "beta!")
        check("idb original works", len(items(ip)) == 2, items(ip))
        n1 = convert(ip, PAGES / "notes-idb.html", "notes-v1.html")
        # WebKit private (ephemeral) mode cannot store Blobs in IndexedDB even for the original page,
        # so use a normal, persistent WebKit profile here.
        import tempfile
        wpc = pw.webkit.launch_persistent_context(tempfile.mkdtemp(dir=str(OUT)), accept_downloads=True)
        wi = wpc.new_page()
        wi.goto(url(n1))
        wi.wait_for_selector("body[data-n='2']", timeout=8000)
        got = items(wi)
        check("WebKit restores IndexedDB (values, Date, Blob)", got == ["alpha|t5|true|50|1", "beta!|t5|true|50|2"], got)
        add(wi, "gamma")
        wi.wait_for_timeout(300)
        n2 = save_download(wi, "notes-v2.html", how="key")
        ci = cr.new_context(accept_downloads=True).new_page()
        ci.goto(url(n2))
        ci.wait_for_selector("body[data-n='3']", timeout=8000)
        got = items(ci)
        check("Chromium restores v2 incl. autoIncrement continuity", got[-1] == "gamma|t5|true|50|3", got)
        add(ci, "delta")
        got = items(ci)
        check("autoIncrement continues after restore", got[-1].endswith("|4"), got)
        check("idb page reports db name without prefix", ci.evaluate("new Promise(r=>{var q=indexedDB.open('notesdb');q.onsuccess=()=>{r(q.result.name);q.result.close()}})") == "notesdb")

        # the pre-built example: opens with its data and is NOT marked unsaved on first open
        ex = ROOT / "docs" / "examples" / "ledger-converted.html"
        for name, br in (("Chromium", cr), ("WebKit", wk)):
            ep = br.new_context().new_page()
            ep.goto(url(ex)); ep.wait_for_timeout(800)
            check(f"{name}: example opens with its data", ep.inner_text("#total") == "3837.10", ep.inner_text("#total"))
            check(f"{name}: fresh file is not marked unsaved", ep.evaluate("__hp.info().dirty") is False and ep.get_attribute("hp-badge", "data-state") == "saved")
            ep.context.close()

        print(f"\nshowSaveFilePicker on file:// in Chromium: {has_fs}")
        cr.close(); wk.close()
    bad = [n for n, ok in results if not ok]
    print(f"\n{len(results) - len(bad)}/{len(results)} passed")
    sys.exit(1 if bad else 0)


main()
