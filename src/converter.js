// hp converter: the bookmarklet body. __RUNTIME_SRC__ is replaced by the runtime source at build time.
(function () {
var W = window, D = document;
if (W.__hp) { W.__hp.save(); return; }
var RT = __RUNTIME_SRC__;
if (!W.__hpLib) { try { (0, eval)(RT); } catch (e) { alert('hp: ' + e.message); return; } }
var L = W.__hpLib;
if (!L) { alert('hp: runtime failed to load'); return; }
var ZH = L.ZH;
var S = ZH ? {
  title: 'HTML插件', intro: '把页面和下面勾选的数据一起写进一个新的 HTML 文件。之后打开新文件，改动会保存进文件本身。',
  none: '这个页面目前没有存储数据。转换后，之后的改动会保存进文件。',
  shared: '提示：本地文件可能共用同一个存储区，如果出现不属于这个页面的项目，请取消勾选。',
  ls: '本地存储', db: '数据库', recs: '条记录',
  pick: '选择原 HTML 文件并生成', make: '生成文件', cancel: '取消', close: '关闭',
  working: '正在生成…', done: '已生成并下载：', next: '请打开下载的新文件使用，以后就用新文件。',
  fail: '生成失败：', scanning: '正在读取页面数据…'
} : {
  title: 'HTML plugin', intro: 'Writes this page and the data checked below into a new HTML file. Open the new file from now on: changes are saved into the file itself.',
  none: 'This page has no stored data yet. After conversion, changes will be saved into the file.',
  shared: 'Note: local files may share one storage area. Uncheck anything that does not belong to this page.',
  ls: 'Local storage', db: 'Database', recs: 'records',
  pick: 'Choose the original HTML file and convert', make: 'Convert', cancel: 'Cancel', close: 'Close',
  working: 'Converting…', done: 'Converted and downloaded: ', next: 'Open the downloaded file and use it from now on.',
  fail: 'Conversion failed: ', scanning: 'Reading page data…'
};
var old = D.querySelector('hp-convert'); if (old) old.remove();
var host = D.createElement('hp-convert');
host.style.cssText = 'all:initial;position:fixed;inset:0;z-index:2147483647';
var sh = host.attachShadow({ mode: 'open' });
var css = D.createElement('style');
css.textContent = [
  '.m{position:fixed;inset:0;background:rgba(16,40,34,.35);backdrop-filter:blur(3px);-webkit-backdrop-filter:blur(3px);display:flex;align-items:center;justify-content:center;',
  'font:14px/1.6 -apple-system,BlinkMacSystemFont,"PingFang SC","Segoe UI",system-ui,sans-serif;color:#1d2b28}',
  '.p{background:#fff;border-radius:20px;max-width:500px;width:calc(100% - 32px);max-height:calc(100% - 32px);overflow:auto;padding:24px;',
  'box-shadow:0 24px 60px rgba(16,60,50,.25)}',
  'h2{margin:0 0 6px;font-size:19px;display:flex;align-items:center;gap:8px}',
  'h2 small{margin-left:auto;font-size:12px;font-weight:500;color:#9aa8a5}',
  'h2::before{content:"";width:10px;height:10px;border-radius:50%;background:#2fbf9b;box-shadow:0 0 0 4px rgba(47,191,155,.18)}',
  'p{margin:6px 0;color:#6a7a76}.n{font-size:12px;color:#9aa8a5}',
  'ul{list-style:none;padding:0;margin:14px 0;max-height:240px;overflow:auto;border:1px solid #e6eeec;border-radius:12px}',
  'li{padding:9px 12px;border-bottom:1px solid #f0f5f4}li:last-child{border:0}',
  'label{display:flex;gap:10px;align-items:center;cursor:pointer;word-break:break-all;color:#1d2b28}',
  'input[type=checkbox]{accent-color:#2fbf9b;width:16px;height:16px;flex:none}',
  '.s{margin-left:auto;color:#9aa8a5;font-size:12px;white-space:nowrap}.r{display:flex;gap:10px;justify-content:flex-end;margin-top:18px}',
  'button{font:inherit;font-weight:600;border:0;border-radius:10px;padding:9px 16px;cursor:pointer;background:#f0f5f4;color:#1d2b28}',
  'button.go{background:#2fbf9b;color:#fff;box-shadow:0 4px 12px rgba(47,191,155,.3)}button.go:hover{background:#1f9e7f}'
].join('');
var m = D.createElement('div'); m.className = 'm';
var p = D.createElement('div'); p.className = 'p';
m.appendChild(p); sh.appendChild(css); sh.appendChild(m);
(D.body || D.documentElement).appendChild(host);
function el(tag, cls, text) { var e = D.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
function size(n) { return n < 1024 ? n + ' B' : n < 1048576 ? (n / 1024).toFixed(1) + ' KB' : (n / 1048576).toFixed(1) + ' MB'; }
function close() { host.remove(); }
function head() { var h = el('h2', '', S.title); h.appendChild(el('small', '', 'v' + L.ver)); return h; }
p.appendChild(head());
var status = el('p', '', S.scanning); p.appendChild(status);

var ls = [], dbs = [];
try {
  var s = W.localStorage;
  for (var i = 0; i < s.length; i++) {
    var k = s.key(i);
    if (k.indexOf('__hp_') === 0) continue;
    ls.push({ k: k, v: s.getItem(k), on: true });
  }
} catch (e) {}
L.listDbs().then(function (names) {
  names = names.filter(function (n) { return n.indexOf('__hp') !== 0; });
  return Promise.all(names.map(function (n) { return L.dumpDb(n, n); }));
}).then(function (list) {
  dbs = list.filter(Boolean).map(function (d) { d.on = true; return d; });
  render();
}, function () { render(); });

function render() {
  status.textContent = S.intro;
  if (!ls.length && !dbs.length) p.appendChild(el('p', '', S.none));
  else {
    var ul = el('ul');
    ls.forEach(function (it) { ul.appendChild(row(it, S.ls + ' · ' + it.k, size((it.k.length + it.v.length) * 2))); });
    dbs.forEach(function (d) {
      var c = d.stores.reduce(function (a, s) { return a + s.records.length; }, 0);
      ul.appendChild(row(d, S.db + ' · ' + d.name, c + ' ' + S.recs));
    });
    p.appendChild(ul);
    if (location.protocol === 'file:') p.appendChild(el('p', 'n', S.shared));
  }
  var web = /^https?:$/.test(location.protocol);
  var r = el('div', 'r');
  var bc = el('button', '', S.cancel); bc.type = 'button'; bc.onclick = close;
  var bg = el('button', 'go', web ? S.make : S.pick); bg.type = 'button';
  var inp = el('input'); inp.type = 'file'; inp.accept = '.html,.htm,text/html'; inp.style.display = 'none';
  r.appendChild(bc); r.appendChild(bg); p.appendChild(r); p.appendChild(inp);
  bg.onclick = function () {
    if (web) {
      fetch(location.href, { cache: 'no-store' }).then(function (res) {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        return res.text();
      }).then(function (t) { go(t, L.fileName()); }, function () { inp.click(); });
    } else inp.click();
  };
  inp.onchange = function () {
    var f = inp.files && inp.files[0];
    if (!f) return;
    f.text().then(function (t) { go(t, f.name); });
  };
}
function row(it, label, meta) {
  var li = el('li'), lb = el('label'), cb = el('input');
  cb.type = 'checkbox'; cb.checked = true;
  cb.onchange = function () { it.on = cb.checked; };
  lb.appendChild(cb); lb.appendChild(el('span', '', label)); lb.appendChild(el('span', 's', meta));
  li.appendChild(lb); return li;
}
function go(text, name) {
  p.textContent = '';
  p.appendChild(head());
  var msg = el('p', '', S.working); p.appendChild(msg);
  var src = L.strip(text);
  var data = { spec: L.spec, gen: 'html-plugin ' + L.ver, docId: L.rid(), rev: L.rid(), version: 1, savedAt: new Date().toISOString(), ls: {}, idb: [] };
  ls.forEach(function (it) { if (it.on) data.ls[it.k] = it.v; });
  dbs.forEach(function (d) { if (d.on) { var c = Object.assign({}, d); delete c.on; data.idb.push(c); } });
  if (!/\.html?$/i.test(name)) name += '.html';
  L.gz(src).then(function (blob) {
    L.download(L.assemble(src, RT, data, blob), name);
    msg.textContent = S.done + name;
    p.appendChild(el('p', '', S.next));
    var r = el('div', 'r'), b = el('button', 'go', S.close); b.type = 'button'; b.onclick = close;
    r.appendChild(b); p.appendChild(r);
    host.setAttribute('data-done', name);
  }, function (e) { msg.textContent = S.fail + (e && e.message || e); });
}
})();
