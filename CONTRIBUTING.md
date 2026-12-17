# 参与贡献 / Contributing

感谢你愿意帮忙改进 HTML插件！提 bug、提建议、改文档、改代码都欢迎。参与前请看一下[行为准则](CODE_OF_CONDUCT.md)。

## 提问题和建议

- **bug**：在 [Issues](https://github.com/inyoucra-labs/html-plugin/issues/new/choose) 选「问题反馈」，写清浏览器、操作步骤和看到的结果。能附一个可以复现的最小 HTML 文件最好（请先删掉里面的私人数据）。
- **新功能**：选「功能建议」，说说你遇到的场景。
- **安全漏洞**：请不要公开发，按 [SECURITY.md](SECURITY.md) 私下报告。

## 改代码

1. Fork 本仓库，新建分支。
2. 修改 `src/`、`install.template.html`、`i18n/` 或 `examples/`，然后运行：
   ```bash
   python3 build.py
   python3 tests/test_e2e.py
   python3 tests/test_ledger.py
   python3 tests/test_safety.py
   ```
   测试需要 Playwright：`pip install playwright && playwright install chromium webkit`。
3. 把 `dist/` 和 `docs/` 的构建结果一起提交（GitHub Actions 会检查它们是否最新），再发 Pull Request，说明改了什么、为什么改、怎么验证的。
4. 界面有明显变化时，用 `python3 tools/make_demo.py` 重新录制演示动图。

### 几条规矩

- **不引入第三方库**。插件、运行脚本和构建脚本只用浏览器原生能力和 Python 标准库；Playwright 只用于测试。
- `src/runtime.js` 会被内嵌进用户的 HTML，里面不能出现 `<script`、`</script`、`<!--`、`-->`（`build.py` 会检查）。
- 运行脚本的体积直接加在每个文件上，请尽量保持精简。
- 修改文件格式（`hp-data` 的字段、编码规则）时，要同步更新 [docs/FORMAT.md](docs/FORMAT.md)，并保证能打开旧版本生成的文件。
- 界面文字有中英两套：插件在 `src/runtime.js` 的 `T`、`src/converter.js` 的 `S`（按浏览器语言切换），安装页在 `i18n/zh.json`、`i18n/en.json`。改一套请同步另一套。
- 发布新版本时修改 `VERSION`，并在 CHANGELOG 里把「未发布」改成版本号和日期。
- 用户可见的改动请写进 [CHANGELOG.md](CHANGELOG.md) 的「未发布」部分。

提交代码即表示你同意以本项目的 [MIT 协议](LICENSE) 发布你的贡献。

---

## English

Bug reports, ideas, docs and code are all welcome. Use the issue templates for bugs and feature requests, and report security issues privately as described in [SECURITY.md](SECURITY.md).

For code: fork, branch, edit `src/`, `install.template.html`, `i18n/` or `examples/`, run `python3 build.py` and the three test scripts in `tests/` (Playwright with Chromium and WebKit), commit the rebuilt `dist/` and `docs/` (CI checks they are up to date), and open a pull request. Ground rules: no third-party libraries (browser APIs and the Python standard library only), keep the runtime small and free of `<script`, `</script`, `<!--` and `-->`, keep `docs/FORMAT.md` in sync and stay backward compatible with existing files, update both Chinese and English UI strings, and note user-visible changes in `CHANGELOG.md`. Contributions are released under the MIT License.
