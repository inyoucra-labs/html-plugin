# 更新记录 / Changelog

格式参考 [Keep a Changelog](https://keepachangelog.com/zh-CN/1.1.0/)，版本号遵循 [语义化版本](https://semver.org/lang/zh-CN/)。

## [未发布] / Unreleased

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

[1.0.0]: https://github.com/lengyangyang/html-plugin/releases/tag/v1.0.0
