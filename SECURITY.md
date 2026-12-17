# 安全说明 / Security Policy

HTML插件 的书签代码和写进文件的运行脚本，会在用户自己的浏览器里、在用户打开的页面上运行。我们非常重视这类代码的安全。

## 报告安全漏洞

**请不要在公开的 Issues 里贴出漏洞细节。**

请通过 GitHub 的私密渠道报告：打开本仓库的 **Security** 页 → **Report a vulnerability**。只有维护者能看到你的报告。

报告时请尽量说明：

- 受影响的部分（书签转换、文件内运行脚本、安装页）；
- 复现步骤，或一个能复现问题的最小 HTML 文件；
- 使用的浏览器和版本；
- 可能造成的影响。

我们会尽快确认收到，修复后在 [更新记录](CHANGELOG.md) 中说明，并在你同意的情况下致谢。

## 支持的版本

只对最新版本提供安全修复。请始终使用 [安装页](https://inyoucra-labs.github.io/html-plugin/) 上的最新书签，并可按 README「校验书签代码」核对 SHA-256。

## 设计上的安全边界

- 插件全程在本机运行，不连接任何服务器，不上传数据。
- 转换后的文件包含页面数据的**明文**副本。文件发给谁，谁就能看到里面的数据；请不要把含敏感数据的文件发给不该看到的人。
- 文件里的运行脚本可以被任何人查看和修改。请只打开来源可信的 HTML 文件，这一点和打开任何网页文件一样。

---

## English

**Please do not report security issues in public Issues.** Use GitHub's private reporting instead: **Security** tab → **Report a vulnerability**. Include the affected part (bookmarklet, embedded runtime, install page), steps or a minimal HTML file to reproduce, and the browser/version.

Only the latest version receives fixes. The plugin runs entirely locally and never uploads data. Converted files contain a plain-text copy of the page's data, so share them only with people who may see that data, and only open HTML files from sources you trust.
