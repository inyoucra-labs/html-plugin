# 更新记录 / Changelog

格式参考 [Keep a Changelog](https://keepachangelog.com/zh-CN/1.1.0/)，版本号遵循 [语义化版本](https://semver.org/lang/zh-CN/)。

## [未发布] / Unreleased

### 测试 / Tests
- 旧版升级测试加入用真实 v1.1.1 运行时生成的文件（Chromium、WebKit），自动测试共 67 项。
- 贡献说明和合并请求模板列出全部三个测试脚本；演示动图按 v1.1.2 重新录制。

## [1.1.2] - 2026-12-18

### 变更 / Changed
- 项目搬到新的 GitHub 用户名：仓库 <https://github.com/inyoucra-labs/html-plugin>，安装页 <https://inyoucra-labs.github.io/html-plugin/>。旧的仓库地址会自动跳转，旧的安装页地址已失效；v1.1.1 及更早版本文件里写的仍是旧地址，功能不受影响。
- 示例和演示动图由记账本改为待办清单（`examples/todo.html`）。旧的示例地址 `examples/ledger*.html` 仍可打开，内容同新示例。

## [1.1.1] - 2026-12-17

### 修复 / Fixed
- **复制的文件会覆盖原文件**：同一份文件复制一份放在别处，两份在同一浏览器里会共用未保存的改动；在 Chrome / Edge 中，复制品还会沿用原文件的保存位置，保存时覆盖原文件、原文件的数据丢失。现在浏览器里的状态按「文件 + 位置」区分，复制品各存各的。
- **另存为别的文件名后会一直自动保存到那里**：现在只写这一次，之后不自动保存进名字不同的文件。
- **浏览器禁止存储时，保存会清空数据库数据**：浏览器设为「阻止网站数据」时，文件里的数据库数据无法载入，再点保存会把它清空。现在原样保留，右下角显示「存储被禁用」。
- **在网站上转换可能带走登录信息**：网站上的数据现在默认都不勾选并醒目提示；名字像登录信息的项目（token、auth、session 等）在任何页面都默认不勾选并标注。

### 新增 / Added
- 旧版文件升级：在旧版本转换的文件里点书签，可升级到新版，数据（包括未保存的改动）全部保留。
- 写进文件的脚本第一行注明项目名、版本、MIT 协议和项目地址。
- 测试 `tests/test_safety.py`（27 项），包括 Chrome 真实「阻止网站数据」设置下的测试，以及用 v1.0.0、v1.1.0 真实文件做的升级测试。
- 行为准则（Contributor Covenant）、合并请求模板、「其他问题」反馈模板。

## [1.1.0] - 2026-12-17

### 新增 / Added
- 英文安装页 <https://inyoucra-labs.github.io/html-plugin/en/>，中英文页面可互相切换；安装页文字改由 `i18n/` 管理。
- 示例：示例记账本原文件和已转换好的版本，安装页和 README 都可直接打开。
- README 演示动图 `docs/demo.png`，由 `tools/make_demo.py` 在浏览器里真实运行录制。
- 版本号：转换弹窗右上角、保存按钮悬停提示显示版本；文件 `hp-data` 新增可选字段 `gen` 记录生成它的版本；`__hp.info().plugin`。
- 校验：每次构建生成 `dist/SHA256SUMS`，安装页底部显示书签代码的 SHA-256，README 说明校验方法。
- GitHub Actions：每次推送和 Pull Request 自动构建并运行全部测试，并检查构建结果是否最新。

### 修复 / Fixed
- Chrome / Edge 中，转换后的文件第一次打开就显示「未保存」：插件自己保存文件句柄用的存储被误当成页面改动。现在只统计页面自己的数据库。

### 变更 / Changed
- 说明文档和安装页：Chrome、Edge、Safari（电脑）标为已真机实测。

## [1.0.0] - 2026-12-17

首个正式版本。 / First release.

### 新增 / Added
- 书签「HTML插件」：把当前页面的 `localStorage`、`IndexedDB` 数据和原始源码写进一个新的 HTML 文件。
- 文件内运行脚本：打开即恢复数据；右下角「保存」写回文件，支持 Ctrl/⌘+S；未保存时关闭页面会提醒。
- Chrome / Edge 可直接覆盖原文件并自动保存；其他浏览器下载新文件。
- 同一浏览器中多个文件的数据互相隔离；同一文件在别处更新过时提示选择用哪一份。
- `IndexedDB` 支持 `Date`、`Blob`、`File`、`ArrayBuffer`、类型化数组、`Map`、`Set`、`BigInt` 等值。
- 安装页（拖拽或复制书签代码两种方式）、文件格式说明 `hp/1`、Chromium + WebKit 端到端测试（31 项）。

[1.1.2]: https://github.com/inyoucra-labs/html-plugin/releases/tag/v1.1.2
[1.1.1]: https://github.com/inyoucra-labs/html-plugin/releases/tag/v1.1.1
[1.1.0]: https://github.com/inyoucra-labs/html-plugin/releases/tag/v1.1.0
[1.0.0]: https://github.com/inyoucra-labs/html-plugin/releases/tag/v1.0.0
