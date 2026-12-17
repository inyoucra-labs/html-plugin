# 文件格式 `hp/1`

转换后的 HTML 仍是一个普通 HTML 文件，只是在 `<head>` 开头多了一段由注释包住的区块：

```html
<!--hp:begin-->
<meta charset="utf-8">
<script type="application/json" id="hp-data">{ ... }</script>
<script type="text/plain" id="hp-src">gz:...</script>
<script id="hp-runtime">/* 运行脚本 */</script>
<!--hp:end-->
```

- 区块插在 `<head>` 之后；没有 `<head>` 时插在 `<html>` 之后，再没有就插在 doctype 之后。
- 自带的 `<meta charset="utf-8">` 放在最前，保证中文在任何情况下都按 UTF-8 解码。
- 去掉 `<!--hp:begin-->` 到 `<!--hp:end-->` 之间的内容，就得到原始页面。

## `hp-data`

```json
{
  "spec": "hp/1",
  "gen": "html-plugin 1.1.0",
  "docId": "随机 ID，同一份文件的所有版本相同",
  "rev": "随机 ID，每次保存都会变",
  "version": 3,
  "savedAt": "2026-12-17T08:00:00.000Z",
  "ls": { "key": "value" },
  "idb": [
    {
      "name": "数据库名",
      "version": 1,
      "stores": [
        {
          "name": "store 名",
          "keyPath": "id",
          "autoIncrement": true,
          "indexes": [{ "name": "byDate", "keyPath": "date", "unique": false, "multiEntry": false }],
          "records": [[key, value], ...]
        }
      ]
    }
  ]
}
```

- `gen`：写出这个文件的插件版本（1.1.0 起才有，可选；读取时不依赖它）。
- `ls`：页面的 `localStorage`，键和值都是字符串。
- `idb`：页面的 `IndexedDB`。`records` 里的键和值按下面的规则编码。

### 值的编码

JSON 表示不了的值，编码成带 `$hp` 字段的对象：

| `$hp` | 原始类型 | 其他字段 |
|---|---|---|
| `date` | `Date` | `v`：毫秒时间戳（字符串） |
| `re` | `RegExp` | `s`：source，`f`：flags |
| `blob` / `file` | `Blob` / `File` | `type`，`d`：base64；`file` 另有 `name`、`lm` |
| `ab` | `ArrayBuffer` | `d`：base64 |
| `view` | 类型化数组、`DataView` | `c`：构造函数名，`d`：base64 |
| `map` / `set` | `Map` / `Set` | `v`：条目数组 |
| `big` | `BigInt` | `v`：十进制字符串 |
| `num` | `NaN`、`Infinity` | `v`：字符串 |
| `undef` | `undefined` | — |
| `obj` | 本身含 `$hp` 键的普通对象 | `v`：原对象 |

## `hp-src`

原始 HTML 源码（不含 hp 区块），gzip 压缩后 base64，前缀 `gz:`。保存时用它加上最新数据重新组装文件，而不是序列化当前 DOM，所以脚本生成的内容不会被重复写入。

## 运行时行为

- 页面看到的 `localStorage` 是一份内存副本，初值来自 `hp-data.ls`。
- 浏览器里的状态按「文件 + 位置」区分：`<key>` = `<docId>.<位置哈希>`，位置哈希是 `协议//主机/路径` 的 FNV-1a 32 位十六进制。同一份文件的复制品放在别处，状态互不相通（1.1.1 起；更早的版本只用 `<docId>`）。
- `IndexedDB` 数据库名在真实浏览器里加上 `__hp:<key>:` 前缀，不同文件互不干扰；页面看到的仍是原名。
- 未保存的改动缓存在真实 `localStorage` 的 `__hp_state:<key>` 下（含 `baseRev`、`dirty`）：
  - 有未保存改动且 `baseRev` 等于文件的 `rev`：继续使用本机改动；
  - 有未保存改动但文件已在别处更新：询问用哪一份；
  - 否则以文件为准。
- 保存：支持 File System Access API 的浏览器（Chrome、Edge）可直接写回文件，之后改动 1.5 秒后自动保存；其他浏览器下载新文件。文件句柄按 `<key>` 记住；保存时选了与当前文件不同的文件名，只写这一次，不记住、不自动保存。
- 浏览器禁止本地存储、文件里的数据库数据无法放进浏览器时，保存会原样保留 `hp-data.idb`。
- 运行脚本第一行是注释：项目名、版本、协议、项目地址。
