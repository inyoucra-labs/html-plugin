// hp converter: the bookmarklet body. __RUNTIME_SRC__ is replaced by the runtime source at build time.
(function () {
var W = window, D = document;
var CV = '__HP_VERSION__';
function older(a, b) {
  a = String(a).split('.').map(Number); b = String(b).split('.').map(Number);
  for (var i = 0; i < 3; i++) { if ((a[i] || 0) !== (b[i] || 0)) return (a[i] || 0) < (b[i] || 0); }
  return false;
}
// Inside a converted file the bookmark saves it, or offers to move it to this newer version of the plugin.
var FV = W.__hp && W.__hp.info ? (W.__hp.info().plugin || '1.0.0') : null;
if (W.__hp && !(W.__hpLib && W.__hp.docId && older(FV, CV))) { W.__hp.save(); return; }
var RT = __RUNTIME_SRC__;
if (!W.__hpLib && !FV) { try { (0, eval)(RT); } catch (e) { alert('hp: ' + e.message); return; } }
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
  fail: '生成失败：', scanning: '正在读取页面数据…',
  web: '这是网站上的页面。网站常在这里保存登录信息，勾选的数据会写进文件，发给别人时会一起发出去。请只勾选你要带走的数据。',
  cred: '疑似登录信息', share: '勾选的数据会写进新文件，发给别人时会一起发出去。',
  upIntro: '这个文件用的是 HTML插件 v{f}，可以升级到 v{c}，修复已知问题。',
  upHow: '升级会把文件现在的数据（包括还没保存的改动）和新版插件一起写进一个新文件并下载。之后用新文件替换旧文件即可。',
  upGo: '升级并下载', upSave: '只保存', upDone: '已下载升级后的文件：', upNext: '请用它替换旧文件，以后打开新文件使用。'
} : {
  title: 'HTML Plugin', intro: 'Writes this page and the data checked below into a new HTML file. Open the new file from now on: changes are saved into the file itself.',
  none: 'This page has no stored data yet. After conversion, changes will be saved into the file.',
  shared: 'Note: local files may share one storage area. Uncheck anything that does not belong to this page.',
  ls: 'Local storage', db: 'Database', recs: 'records',
  pick: 'Choose the original HTML file and convert', make: 'Convert', cancel: 'Cancel', close: 'Close',
  working: 'Converting…', done: 'Converted and downloaded: ', next: 'Open the downloaded file and use it from now on.',
  fail: 'Conversion failed: ', scanning: 'Reading page data…',
  web: 'This page is on a website. Websites often keep sign-in data here. Checked data is written into the file and goes along when you send it. Check only what you need.',
  cred: 'may be sign-in data', share: 'Checked data is written into the new file and goes along when you send it.',
  upIntro: 'This file uses HTML Plugin v{f}. It can be upgraded to v{c}, which fixes known issues.',
  upHow: 'Upgrading writes the current data (including unsaved changes) and the new plugin into a new file and downloads it. Replace the old file with it.',
  upGo: 'Upgrade and download', upSave: 'Just save', upDone: 'Upgraded file downloaded: ', upNext: 'Replace the old file with it and use the new one from now on.'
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
  '.w{margin:12px 0 0;padding:10px 12px;border-radius:12px;background:#fff7e8;border:1px solid #f5d9a8;color:#8a5a00;font-size:13px;line-height:1.55}',
  '.k{flex:none;font-size:11px;font-weight:600;color:#8a5a00;background:#fff1d6;border-radius:6px;padding:1px 6px}',
  'ul{list-style:none;padding:0;margin:14px 0;max-height:240px;overflow:auto;border:1px solid #e6eeec;border-radius:12px}',
  'li{padding:9px 12px;border-bottom:1px solid #f0f5f4}li:last-child{border:0}',
  'label{display:flex;gap:10px;align-items:center;cursor:pointer;word-break:break-all;color:#1d2b28}',
  'input[type=checkbox]{accent-color:#2fbf9b;width:16px;height:16px;flex:none}',
  '.s{margin-left:auto;color:#9aa8a5;font-size:12px;white-space:nowrap}.r{display:flex;flex-wrap:wrap;gap:10px;justify-content:flex-end;margin-top:18px}',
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
function head() { var h = el('h2', '', S.title); h.appendChild(el('small', '', 'v' + CV)); return h; }
p.appendChild(head());
var status = el('p', '', S.scanning); p.appendChild(status);
if (FV) { upgrade(); return; }

var web = /^https?:$/.test(location.protocol);
var CRED = /token|auth|sess|jwt|passw|secret|cookie|credential|csrf|bearer|login|apikey|api_key|sid$/i;
var ls = [], dbs = [];
try {
  var s = W.localStorage;
  for (var i = 0; i < s.length; i++) {
    var k = s.key(i);
    if (k.indexOf('__hp_') === 0) continue;
    var cr = CRED.test(k);
    ls.push({ k: k, v: s.getItem(k), on: !web && !cr, cred: cr });
  }
} catch (e) {}
L.listDbs().then(function (names) {
  names = names.filter(function (n) { return n.indexOf('__hp') !== 0; });
  return Promise.all(names.map(function (n) { return L.dumpDb(n, n); }));
}).then(function (list) {
  dbs = list.filter(Boolean).map(function (d) { d.on = !web; return d; });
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
    p.appendChild(el('p', web ? 'w' : 'n', web ? S.web : S.share));
    if (location.protocol === 'file:') p.appendChild(el('p', 'n', S.shared));
  }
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
  cb.type = 'checkbox'; cb.checked = !!it.on;
  cb.onchange = function () { it.on = cb.checked; };
  lb.appendChild(cb); lb.appendChild(el('span', '', label));
  if (it.cred) lb.appendChild(el('span', 'k', S.cred));
  lb.appendChild(el('span', 's', meta));
  li.appendChild(lb); return li;
}
function go(text, name) {
  p.textContent = '';
  p.appendChild(head());
  var msg = el('p', '', S.working); p.appendChild(msg);
  var src = L.strip(text);
  var data = { spec: L.spec, gen: 'html-plugin ' + CV, docId: L.rid(), rev: L.rid(), version: 1, savedAt: new Date().toISOString(), ls: {}, idb: [] };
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
function ungz(t) {
  var i = t.indexOf(':'), b = atob(t.slice(i + 1)), u = new Uint8Array(b.length);
  for (var j = 0; j < b.length; j++) u[j] = b.charCodeAt(j);
  if (t.slice(0, i) === 'raw') return Promise.resolve(new TextDecoder().decode(u));
  return new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('gzip'))).text();
}
function upgrade() {
  status.textContent = S.upIntro.replace('{f}', FV).replace('{c}', CV);
  p.appendChild(el('p', 'n', S.upHow));
  var r = el('div', 'r');
  var bc = el('button', '', S.cancel); bc.type = 'button'; bc.onclick = close;
  var bs = el('button', '', S.upSave); bs.type = 'button'; bs.onclick = function () { close(); W.__hp.save(); };
  var bg = el('button', 'go', S.upGo); bg.type = 'button';
  r.appendChild(bc); r.appendChild(bs); r.appendChild(bg); p.appendChild(r);
  bg.onclick = function () {
    p.textContent = ''; p.appendChild(head());
    var msg = el('p', '', S.working); p.appendChild(msg);
    var file = {}; try { file = JSON.parse(D.getElementById('hp-data').textContent); } catch (e) {}
    var info = W.__hp.info(), store = W.localStorage, lsData = {};
    for (var i = 0; i < store.length; i++) { var k = store.key(i); lsData[k] = store.getItem(k); }
    // older versions name the databases __hp:<docId>:<name>; newer ones report their prefix
    var pfx = info.idbPrefix || ('__hp:' + W.__hp.docId + ':');
    var names = info.idbNames || [];
    var fromFile = {}; (file.idb || []).forEach(function (d) { fromFile[d.name] = d; });
    var job = info.storage === false ? Promise.resolve(file.idb || []) : Promise.all(names.map(function (n) {
      return L.dumpDb(pfx + n, n).then(function (d) { return d || fromFile[n] || null; });
    }));
    Promise.all([job, ungz(D.getElementById('hp-src').textContent)]).then(function (res) {
      var data = { spec: L.spec, gen: 'html-plugin ' + CV, docId: W.__hp.docId, rev: L.rid(), version: (file.version || 0) + 1,
        savedAt: new Date().toISOString(), ls: lsData, idb: res[0].filter(Boolean) };
      var name = L.fileName();
      L.download(L.assemble(res[1], RT, data, D.getElementById('hp-src').textContent), name);
      msg.textContent = S.upDone + name;
      p.appendChild(el('p', '', S.upNext));
      var r2 = el('div', 'r'), b = el('button', 'go', S.close); b.type = 'button'; b.onclick = close;
      r2.appendChild(b); p.appendChild(r2);
      host.setAttribute('data-done', name);
    }, function (e) { msg.textContent = S.fail + (e && e.message || e); });
  };
}
})();
