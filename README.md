# HTML插件

[![test](https://github.com/inyoucra-labs/html-plugin/actions/workflows/test.yml/badge.svg)](https://github.com/inyoucra-labs/html-plugin/actions/workflows/test.yml) [![release](https://img.shields.io/github/v/release/inyoucra-labs/html-plugin)](https://github.com/inyoucra-labs/html-plugin/releases/latest) [![license](https://img.shields.io/badge/license-MIT-2fbf9b)](LICENSE)

**让 HTML 像 PPT 或 PDF 一样，数据跟着文件走，支持换设备、转发使用。**

由 [INYOUCRA](https://inyoucra.com) 出品 · MIT 开源 · 纯本地运行，数据不上传 · 当前版本 [v1.1.1](CHANGELOG.md)

👉 **安装页：<https://inyoucra-labs.github.io/html-plugin/>** · [English install page](https://inyoucra-labs.github.io/html-plugin/en/)

[English](#english) below.

![演示：转换后换个浏览器打开，数据还在](docs/demo.png)

---

## 解决什么问题

用 HTML 做演示、表格、记账、待办，往往比 Office 好用。但页面里填的数据存在**浏览器**里，不在文件里：

| 普通 HTML | 用了 HTML插件 |
|---|---|
| 数据存在浏览器里，不在文件里 | 数据直接写进 HTML 文件本身 |
| 换电脑、换浏览器打开，数据是空的 | 任何设备、任何浏览器打开都在 |
| 发给别人，对方看到一个空模板 | 对方直接打开，不用装任何东西 |
| 清理浏览器缓存，数据可能就没了 | 数据跟着文件走，不怕清缓存 |

现在的 HTML 大多是 AI 生成的成品，没法要求它们改写法。HTML插件 不改页面代码，直接把现有页面转换成「自带数据」的文件。

## 怎么用

1. **安装（只做一次）**：打开[安装页](https://inyoucra-labs.github.io/html-plugin/)，把「HTML插件」按钮拖到浏览器书签栏；拖不进去可以点「复制书签代码」手动添加。
2. **转换（每个文件一次）**：
   1. 用浏览器打开平时在用、数据都在的那个 HTML；
   2. 点书签栏上的「HTML插件」，勾选要带走的数据；
   3. 点「选择原 HTML 文件并生成」，选择**刚才打开的同一个文件**；
   4. 浏览器下载一个新文件，以后都用它。原文件不会被改动。
3. **日常使用**：打开新文件，改完点右下角的「保存」。换设备或发给别人时，发最新保存的那份，对方直接打开就能看到数据，不用安装任何东西。

## 先用示例试一试

- [示例待办清单（原文件）](https://inyoucra-labs.github.io/html-plugin/examples/todo.html)：一个普通的 HTML，加几条待办，再用插件转换。
- [已转换好的示例](https://inyoucra-labs.github.io/html-plugin/examples/todo-converted.html)：里面已有数据，下载后换个浏览器打开也还在。

## 支持的浏览器

| 浏览器 | 安装插件 | 保存方式 |
|---|---|---|
| Chrome（电脑） | ✅ 已真机实测 | 可直接覆盖原文件，之后自动保存 |
| Edge（电脑） | ✅ 已真机实测 | 同上 |
| Safari（Mac） | ✅ 已真机实测 | 每次下载一份新文件，用它替换旧的 |
| Firefox（电脑） | 未实测 | 每次下载一份新文件 |
| 手机浏览器 | 不能安装（没有书签栏） | 可以打开查看，保存未实测 |

Chrome、Edge、Safari 已在电脑上真机走完整流程（安装 → 转换 → 保存 → 换浏览器打开），另有 Chromium + WebKit 自动化测试 31 项。转换好的文件不用装插件，在这三个浏览器打开都能看到数据。

## 原理

- 转换时，插件把页面现在的 `localStorage` 和 `IndexedDB` 数据、原始 HTML 源码，以及一小段运行脚本（约 23 KB），一起写进新文件。
- 新文件打开时，这段脚本最先运行：把文件里的数据交给页面，页面以为还在读浏览器存储；页面写入的改动先暂存在本机，点「保存」时写回文件。
- 文件内保存时从原始源码重新组装，不会把脚本运行后生成的内容重复写进去。
- 同一浏览器里的多个文件各自隔离，互不串数据；同一个文件的复制品放在不同位置，也各算各的，不会互相覆盖。
- 文件被换成另一个版本、而本机还有未保存的改动时，会提示选择用哪一份。
- 浏览器禁止了本地存储时，右下角会显示「存储被禁用」，保存时文件里原有的数据库数据会原样保留。

文件格式见 [docs/FORMAT.md](docs/FORMAT.md)。

## 已知限制

- 只保存 `localStorage` 和 `IndexedDB`；`sessionStorage`、Cookie、服务器上的数据不在范围内。
- 转换时要选「同一个原文件」，选成旧版本会生成旧页面。
- 在网站上使用时，网站可能把登录信息存在本地存储里，所以网站上的数据默认都不勾选，名字像登录信息的项目也默认不勾选。勾选的数据会写进文件，发给别人时会一起发出去。
- 页面如果自己限制了脚本（严格的 CSP），插件可能无法运行。
- 书签代码约 37 KB，个别浏览器对书签长度有限制时可能无法添加。

## 校验书签代码

书签代码会在你打开的页面上运行，所以每个版本都公布它的 SHA-256。安装页底部显示的值、发布页的 `SHA256SUMS`、仓库里 `dist/SHA256SUMS` 三处应当一致：

```bash
curl -sL https://github.com/inyoucra-labs/html-plugin/releases/latest/download/bookmarklet.txt | shasum -a 256
```

手动添加书签时，可以先把复制到的代码存成 `bookmarklet.txt` 再算一次，结果相同就说明代码没有被改过。

## 版本

- 当前版本写在 `VERSION` 文件里，转换弹窗右上角、文件内保存按钮的悬停提示都会显示版本号。
- 文件里的 `hp-data.gen` 记录生成它的插件版本，方便排查问题。
- 已转换的文件会一直使用转换时的运行脚本，新版本发布后不会自动替换，旧文件照常可用。
- 想让旧文件用上新版：打开旧文件，点一下书签栏上的「HTML插件」，会提示升级；升级会下载一个带全部数据（包括未保存的改动）的新文件，用它替换旧文件即可。书签本身要先从安装页换成新版。
- 写进文件的脚本第一行注明了项目名、版本、协议和项目地址。

## 开发

不依赖任何第三方库，构建只用 Python 标准库：

```bash
python3 build.py        # 生成 dist/（书签、安装页、SHA256SUMS）和 docs/（GitHub Pages 网站、示例）
```

| 路径 | 内容 |
|---|---|
| `src/runtime.js` | 写进每个文件里的运行脚本 |
| `src/converter.js` | 书签本体：转换对话框 |
| `install.template.html`、`i18n/` | 安装页模板和中英文文字 |
| `examples/` | 示例页面；构建时同时生成「已转换」版本 |
| `dist/` | 构建结果：`bookmarklet.txt`（书签网址）、`hp-runtime.js`、`install.html`、`install.en.html`、`SHA256SUMS` |
| `tools/make_demo.py` | 在浏览器里真实运行一遍，录制 `docs/demo.png` 演示动图 |
| `tests/` | 端到端测试 |

测试用 [Playwright](https://playwright.dev/python/) 驱动真实的 Chromium 和 WebKit 内核，走完整流程（转换 → 换浏览器打开 → 修改 → 保存 → 再打开）：

```bash
pip install playwright && playwright install chromium webkit
python3 tests/test_e2e.py      # 28 项：完整流程
python3 tests/test_ledger.py   # 8 项：真实使用场景
python3 tests/test_safety.py   # 27 项：复制品、另存为、禁用存储、默认勾选、旧版升级
```

每次推送和 Pull Request，GitHub Actions 都会自动构建并跑全部测试，同时检查 `dist/`、`docs/` 是否已用最新源码重新构建。Playwright 只用于测试和录制演示，不会进入插件或生成的文件。

## 反馈与参与

- 问题和建议：[Issues](https://github.com/inyoucra-labs/html-plugin/issues/new/choose)
- 参与开发：[CONTRIBUTING.md](CONTRIBUTING.md) · [行为准则](CODE_OF_CONDUCT.md)
- 安全漏洞：请按 [SECURITY.md](SECURITY.md) 私下报告
- 更新记录：[CHANGELOG.md](CHANGELOG.md)

## 协议

[MIT](LICENSE) © INYOUCRA

---

<a id="english"></a>

## English

**HTML Plugin keeps an HTML page's data inside the file itself**, so it opens with its data intact on any device, in any browser, and when you send it to someone, just like a PPT or PDF.

Made by [INYOUCRA](https://inyoucra.com) · MIT licensed · runs entirely on your machine, nothing is uploaded.

**Install page: <https://inyoucra-labs.github.io/html-plugin/en/>** · Try the [example to-do list](https://inyoucra-labs.github.io/html-plugin/examples/todo.html) or the [already converted one](https://inyoucra-labs.github.io/html-plugin/examples/todo-converted.html).

**Why.** HTML pages (often AI-generated) are great for slides, tables and trackers, but whatever you type into them lives in the browser's `localStorage` / `IndexedDB`, not in the file. Open the file on another computer, in another browser, or send it to a colleague, and the data is gone.

**How to use.**
1. Drag the "HTML插件" button from the install page to your bookmarks bar (or copy the bookmark code and add it by hand).
2. Open the HTML you use, click the bookmark, tick the data to keep, then pick **the same file** you have open. The browser downloads a new self-contained file; use that one from now on.
3. Edit as usual and click "保存" (Save) in the bottom-right corner. In Chrome/Edge the file can be overwritten in place and then autosaves; other browsers download a fresh copy.

**How it works.** The converter writes the page's current storage, its original source and a ~23 KB runtime into the new file. When the file opens, the runtime runs first and serves the embedded data to the page through `localStorage` / `IndexedDB`; Save rebuilds the file from the original source plus the current data. See [docs/FORMAT.md](docs/FORMAT.md).

**Tested** by hand end to end on desktop Chrome, Edge and Safari, plus 63 automated end-to-end checks on Chromium and WebKit that run in CI on every push. Firefox and mobile browsers are not tested yet.

**Build:** `python3 build.py` (standard library only). **Tests:** Playwright, see above.

<a id="verify-the-bookmark"></a>**Verify the bookmark.** Each release publishes the SHA-256 of the bookmark code; the install page footer, the release `SHA256SUMS` and `dist/SHA256SUMS` must match:
`curl -sL https://github.com/inyoucra-labs/html-plugin/releases/latest/download/bookmarklet.txt | shasum -a 256`

**Version.** Shown in the convert dialog and in the Save button tooltip; `hp-data.gen` records which version wrote a file. A converted file keeps the runtime it was converted with and keeps working. To upgrade an old file, open it and click the (updated) bookmark: it offers to download an upgraded file with all data, including unsaved changes.

**Safety.** Copies of a file at different paths are kept apart and never save into each other. On websites nothing is checked by default in the converter, and keys that look like sign-in data are never checked by default, because checked data travels with the file. If the browser blocks storage, saving keeps the database data already in the file.

**Feedback:** [Issues](https://github.com/inyoucra-labs/html-plugin/issues/new/choose) · [Contributing](CONTRIBUTING.md) · [Code of Conduct](CODE_OF_CONDUCT.md) · [Security](SECURITY.md) · [Changelog](CHANGELOG.md)
