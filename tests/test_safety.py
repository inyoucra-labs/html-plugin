"""Safety checks: copies of a file, "save as" another name, browsers that block storage,
what the converter checks by default, and upgrading files made by older versions.

tests/pages/legacy/ holds files converted with the real v1.0.0 and v1.1.0 runtimes.
Needs Playwright's full Chromium (the default `playwright install chromium` includes it).
"""
import functools, http.server, importlib.util, json, pathlib, re, shutil, sys, tempfile, threading
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
PAGES, OUT = ROOT / "tests" / "pages", ROOT / "tests" / "out-safety"
BM = (ROOT / "dist" / "bookmarklet.txt").read_text("utf-8")
RT = (ROOT / "dist" / "hp-runtime.js").read_text("utf-8")
VER = (ROOT / "VERSION").read_text("utf-8").strip()
EXAMPLE = ROOT / "docs" / "examples" / "ledger-converted.html"
_spec = importlib.util.spec_from_file_location("hpbuild", ROOT / "build.py")
build = importlib.util.module_from_spec(_spec); _spec.loader.exec_module(build)
results = []

# a real file handle (Origin Private File System) instead of the "Save as" dialog, which headless browsers cannot show
OPFS_PICKER = """window.showSaveFilePicker = async (o) =>
  (await navigator.storage.getDirectory()).getFileHandle(window.__pickName || o.suggestedName, { create: true });"""
OPFS_READ = """async () => { const d = await navigator.storage.getDirectory(), out = {};
  for await (const [k, h] of d.entries()) out[k] = await (await h.getFile()).text(); return out; }"""
BLOCK_STORAGE = """Object.defineProperty(window, 'localStorage', { configurable: true, get() { throw new DOMException('blocked', 'SecurityError'); } });
IDBFactory.prototype.open = function () { throw new DOMException('blocked', 'SecurityError'); };"""


def check(name, cond, extra=""):
    results.append((name, bool(cond)))
    print(("PASS " if cond else "FAIL ") + name + (f"  [{extra}]" if extra else ""))


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass


def serve(directory):
    srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Quiet, directory=str(directory)))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return f"http://127.0.0.1:{srv.server_port}/"


def hp_data(text):
    return json.loads(re.search(r'id="hp-data">(.*?)</script>', text, re.S).group(1).replace("\\u003c", "<"))


def add_entry(page, note, amt):
    page.fill("#note", note); page.fill("#amt", amt); page.click("#add"); page.wait_for_timeout(200)


def notes_file(path):
    data = {"spec": "hp/1", "docId": "safety-notes", "rev": "r1", "version": 1, "savedAt": "2026-12-17T00:00:00.000Z",
            "ls": {"note-pref": "keep"},
            "idb": [{"name": "notesdb", "version": 2, "stores": [{"name": "notes", "keyPath": "id", "autoIncrement": True,
                     "indexes": [{"name": "tag", "keyPath": "tag", "unique": False, "multiEntry": False}],
                     "records": [[1, {"id": 1, "text": "alpha", "tag": "t5", "at": {"$hp": "date", "v": "0"},
                                      "blob": {"$hp": "blob", "type": "", "d": "eHg="}}]]}]}]}
    path.write_text(build.convert_file((PAGES / "notes-idb.html").read_text("utf-8"), RT, data), "utf-8")
    return path


def records(text):
    return sum(len(s["records"]) for d in hp_data(text)["idb"] for s in d["stores"])


def run_bookmark(page):
    page.evaluate("bm => { location.href = bm; }", BM)
    page.wait_for_selector("hp-convert >> button.go")


def main():
    shutil.rmtree(OUT, ignore_errors=True); OUT.mkdir()
    web = OUT / "web"; web.mkdir()
    for n in ("A.html", "B.html", "C.html"):
        shutil.copy(EXAMPLE, web / n)
    shutil.copy(PAGES / "todo.html", web / "todo.html")
    notes_file(web / "notes.html")
    base = serve(web)

    with sync_playwright() as pw:
        cr = pw.chromium.launch()

        # 1. two copies of one file in the same browser stay separate
        ctx = cr.new_context(); ctx.add_init_script(OPFS_PICKER)
        a = ctx.new_page(); a.goto(base + "A.html"); a.wait_for_timeout(400)
        add_entry(a, "A未保存", "-1")
        b = ctx.new_page(); b.goto(base + "B.html"); b.wait_for_timeout(400)
        check("copy does not see the other copy's unsaved edits", "A未保存" not in b.inner_text("body"))
        check("copy opens as saved", b.evaluate("__hp.info().dirty") is False)
        a.click("hp-badge >> button"); a.wait_for_timeout(800)
        b.reload(); b.wait_for_timeout(600)
        check("copy does not take over the other copy's save target", b.evaluate("__hp.info().autosave") is False)
        add_entry(b, "B的记录", "-2"); b.wait_for_timeout(2500)
        files = b.evaluate(OPFS_READ)
        check("copy's edits never reach the other file", "B的记录" not in files.get("A.html", "") and "A未保存" in files.get("A.html", ""),
              sorted(files))
        b.click("hp-badge >> button"); b.wait_for_timeout(800)
        files = b.evaluate(OPFS_READ)
        check("copy saves into its own file", "B的记录" in files.get("B.html", "") and "B的记录" not in files["A.html"], sorted(files))
        ctx.close()

        # 2. "save as" another name: written once, never autosaved into, not remembered
        ctx = cr.new_context(); ctx.add_init_script(OPFS_PICKER)
        c = ctx.new_page(); c.goto(base + "C.html"); c.wait_for_timeout(400)
        c.evaluate("window.__pickName = 'other.html'")
        add_entry(c, "第一次", "-1"); c.click("hp-badge >> button"); c.wait_for_timeout(800)
        check("save as another name writes that file", "第一次" in c.evaluate(OPFS_READ).get("other.html", ""))
        check("no autosave into a differently named file", c.evaluate("__hp.info().autosave") is False)
        add_entry(c, "第二次", "-1"); c.wait_for_timeout(2500)
        check("later edits are not written there silently", "第二次" not in c.evaluate(OPFS_READ)["other.html"])
        c.once("dialog", lambda d: d.accept()); c.reload(); c.wait_for_timeout(600)
        check("not remembered after reload", c.evaluate("__hp.info().autosave") is False)
        ctx.close()

        # 3. storage blocked: saving keeps the database data that is in the file
        ctx = cr.new_context(accept_downloads=True); ctx.add_init_script(BLOCK_STORAGE)
        n = ctx.new_page(); n.goto((web / "notes.html").as_uri()); n.wait_for_timeout(800)
        badge = n.locator("hp-badge >> .t").inner_text()
        check("blocked storage is shown on the badge", "存储被禁用" in badge or "Storage blocked" in badge, badge)
        with n.expect_download() as dl:
            n.evaluate("__hp.download()")
        saved = OUT / "blocked-saved.html"; dl.value.save_as(saved)
        check("blocked storage (simulated): saved file keeps its database records", records(saved.read_text("utf-8")) == 1)
        ctx.close()

        prof = pathlib.Path(tempfile.mkdtemp(dir=str(OUT))); (prof / "Default").mkdir()
        (prof / "Default" / "Preferences").write_text(json.dumps({"profile": {"default_content_setting_values": {"cookies": 2}}}))
        real = pw.chromium.launch_persistent_context(str(prof), channel="chromium", accept_downloads=True)
        n = real.new_page(); n.goto(base + "notes.html"); n.wait_for_timeout(1000)
        blocked = n.evaluate("(() => { try { sessionStorage.length; return false } catch (e) { return true } })()")
        with n.expect_download() as dl:
            n.evaluate("__hp.download()")
        saved = OUT / "blocked-real.html"; dl.value.save_as(saved)
        check("Chrome 'block site data' setting: storage really blocked", blocked)
        check("Chrome 'block site data' setting: saved file keeps its database records", records(saved.read_text("utf-8")) == 1)
        real.close()

        # 4. what the converter checks by default
        ctx = cr.new_context()
        t = ctx.new_page(); t.goto(base + "todo.html")
        t.evaluate("localStorage.setItem('todos', '[]'); localStorage.setItem('authToken', 'secret')")
        run_bookmark(t)
        boxes = t.eval_on_selector_all("hp-convert >> input[type=checkbox]", "e => e.map(x => x.checked)")
        check("website: nothing is checked by default", boxes and not any(boxes), boxes)
        check("website: warning is shown", t.locator("hp-convert >> p.w").count() == 1)
        t = ctx.new_page(); t.goto((PAGES / "todo.html").as_uri())
        t.evaluate("localStorage.setItem('todos', '[]'); localStorage.setItem('authToken', 'secret')")
        run_bookmark(t)
        rows = t.eval_on_selector_all("hp-convert >> li", "e => e.map(x => [x.textContent, x.querySelector('input').checked])")
        auth = [r for r in rows if "authToken" in r[0]]; todos = [r for r in rows if "todos" in r[0]]
        check("local file: sign-in-like key unchecked and marked", auth and auth[0][1] is False and ("登录" in auth[0][0] or "sign-in" in auth[0][0]), auth)
        check("local file: ordinary key checked", todos and todos[0][1] is True, todos)
        ctx.close()

        # 5. files made by older versions: the bookmark offers an upgrade that keeps every piece of data
        # WebKit cannot keep Blobs in IndexedDB in private (non-persistent) contexts, so use normal profiles there
        def context(engine):
            if engine == "Chromium":
                return cr.new_context(accept_downloads=True)
            return pw.webkit.launch_persistent_context(tempfile.mkdtemp(dir=str(OUT)), accept_downloads=True)
        for engine in ("Chromium", "WebKit"):
            for old in ("1.0.0", "1.1.0"):
                ctx = context(engine)
                o = ctx.new_page(); o.goto((PAGES / "legacy" / f"notes-v{old}.html").as_uri())
                o.wait_for_selector("body[data-n='1']", timeout=8000)
                o.fill("#t", "升级前未保存"); o.click("#add"); o.wait_for_selector("body[data-n='2']")
                run_bookmark(o)
                offer = o.locator("hp-convert >> .p").inner_text()
                with o.expect_download() as dl:
                    o.click("hp-convert >> button.go")
                up = OUT / f"upgraded-{engine}-{old}.html"; dl.value.save_as(up)
                fctx = context(engine); fresh = fctx.new_page(); fresh.goto(up.as_uri())
                fresh.wait_for_selector("body[data-n='2']", timeout=8000)
                texts = fresh.eval_on_selector_all("#list li", "e => e.map(x => x.textContent.split('|')[0])")
                ok = (texts == ["旧版数据", "升级前未保存"] and fresh.evaluate("localStorage.getItem('note-pref')") == "保留我"
                      and fresh.evaluate("__hp.info().plugin") == VER and hp_data(up.read_text("utf-8"))["docId"] == f"legacy-{old}")
                check(f"{engine}: v{old} file is offered the upgrade", f"v{old}" in offer and f"v{VER}" in offer)
                check(f"{engine}: upgraded v{old} file keeps all data incl. unsaved edits", ok, texts)
                fctx.close(); ctx.close()

        # 6. same version: the bookmark just saves; every converted file says what its script is
        ctx = cr.new_context(accept_downloads=True); ctx.add_init_script("window.showSaveFilePicker = undefined")
        s = ctx.new_page(); s.goto(EXAMPLE.as_uri()); s.wait_for_timeout(400)
        with s.expect_download() as dl:
            s.evaluate("bm => { location.href = bm; }", BM)
        check("same version: the bookmark saves the file", s.locator("hp-convert").count() == 0 and dl.value is not None)
        check("converted file names the project and licence", "MIT License" in EXAMPLE.read_text("utf-8").split('id="hp-runtime">', 1)[1][:200])
        ctx.close()
        cr.close()

    bad = [n for n, ok in results if not ok]
    print(f"\n{len(results) - len(bad)}/{len(results)} passed")
    sys.exit(1 if bad else 0)


main()
