# 更新记录 / Changelog

格式参考 [Keep a Changelog](https://keepachangelog.com/zh-CN/1.1.0/)，版本号遵循 [语义化版本](https://semver.org/lang/zh-CN/)。

## [未发布] / Unreleased

### 新增 / Added
- 行为准则（Contributor Covenant）、合并请求模板、「其他问题」反馈模板。

## [1.1.0] - 2026-12-17

### 新增 / Added
- 英文安装页 <https://lengyangyang.github.io/html-plugin/en/>，中英文页面可互相切换；安装页文字改由 `i18n/` 管理。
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

[1.1.0]: https://github.com/lengyangyang/html-plugin/releases/tag/v1.1.0
[1.0.0]: https://github.com/lengyangyang/html-plugin/releases/tag/v1.0.0
