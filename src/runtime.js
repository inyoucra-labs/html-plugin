// hp runtime: keeps an HTML page's browser-stored data inside the HTML file itself.
// Rules for this file: no block comments, comments only on their own line,
// and never the character sequences that open or close a script or an HTML comment.
(function () {
'use strict';
var W = window, D = document;
if (W.__hp || W.__hpLib) return;
var SPEC = 'hp/1';
var VER = '__HP_VERSION__';
var OP = Object.prototype.hasOwnProperty;
function has(o, k) { return OP.call(o, k); }
function clone(x) { return JSON.parse(JSON.stringify(x)); }
function rid() {
  var a = new Uint8Array(12); crypto.getRandomValues(a);
  return Array.from(a, function (b) { return (b + 256).toString(16).slice(1); }).join('');
}
var ZH = /^zh/i.test(navigator.language || '');
var T = ZH ? {
  saved: '已保存', unsaved: '未保存', save: '保存', saving: '保存中…', failed: '保存失败',
  loading: '正在载入文件中的数据…', loadFail: '载入数据失败：',
  conflict: '这个浏览器里有本文件尚未保存的改动，但你打开的文件是另一个版本。\n\n确定 = 保留本机未保存的改动\n取消 = 使用文件里的数据（丢弃本机改动）',
  noStore: '这个浏览器禁止了本地存储，数据只能保存进文件，关闭前请先保存。',
  blocked: '存储被禁用'
} : {
  saved: 'Saved', unsaved: 'Unsaved', save: 'Save', saving: 'Saving…', failed: 'Save failed',
  loading: 'Loading data stored in this file…', loadFail: 'Could not load data: ',
  conflict: 'This browser has unsaved changes to this document, but the file you opened is a different version.\n\nOK = keep the unsaved changes in this browser\nCancel = use the data in the file (discard local changes)',
  noStore: 'This browser blocks local storage. Changes live only in the file: save before closing.',
  blocked: 'Storage blocked'
};

// ---------- encoding helpers ----------
function b64(u8) {
  var s = '', C = 0x8000;
  for (var i = 0; i < u8.length; i += C) s += String.fromCharCode.apply(null, u8.subarray(i, i + C));
  return btoa(s);
}
function unb64(s) {
  var b = atob(s), u = new Uint8Array(b.length);
  for (var i = 0; i < b.length; i++) u[i] = b.charCodeAt(i);
  return u;
}
function gz(str) {
  var bytes = new TextEncoder().encode(str);
  if (typeof CompressionStream === 'undefined') return Promise.resolve('raw:' + b64(bytes));
  var s = new Blob([bytes]).stream().pipeThrough(new CompressionStream('gzip'));
  return new Response(s).arrayBuffer().then(function (ab) { return 'gz:' + b64(new Uint8Array(ab)); });
}
function ungz(t) {
  var i = t.indexOf(':'), kind = t.slice(0, i), bytes = unb64(t.slice(i + 1));
  if (kind === 'raw') return Promise.resolve(new TextDecoder().decode(bytes));
  var s = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
  return new Response(s).text();
}
// Structured-clone values (what IndexedDB stores) to plain JSON and back.
function enc(v, jobs) {
  if (v === null) return null;
  var t = typeof v;
  if (t === 'string' || t === 'boolean') return v;
  if (t === 'number') return isFinite(v) ? v : { $hp: 'num', v: String(v) };
  if (t === 'undefined') return { $hp: 'undef' };
  if (t === 'bigint') return { $hp: 'big', v: v.toString() };
  if (v instanceof Date) return { $hp: 'date', v: String(v.getTime()) };
  if (v instanceof RegExp) return { $hp: 're', s: v.source, f: v.flags };
  if (typeof Blob !== 'undefined' && v instanceof Blob) {
    var o = { $hp: (typeof File !== 'undefined' && v instanceof File) ? 'file' : 'blob', type: v.type, d: '' };
    if (o.$hp === 'file') { o.name = v.name; o.lm = v.lastModified; }
    jobs.push(v.arrayBuffer().then(function (ab) { o.d = b64(new Uint8Array(ab)); }));
    return o;
  }
  if (v instanceof ArrayBuffer) return { $hp: 'ab', d: b64(new Uint8Array(v)) };
  if (ArrayBuffer.isView(v)) return { $hp: 'view', c: v.constructor.name, d: b64(new Uint8Array(v.buffer, v.byteOffset, v.byteLength)) };
  if (v instanceof Map) return { $hp: 'map', v: Array.from(v, function (e) { return [enc(e[0], jobs), enc(e[1], jobs)]; }) };
  if (v instanceof Set) return { $hp: 'set', v: Array.from(v, function (e) { return enc(e, jobs); }) };
  if (Array.isArray(v)) { var a = []; for (var i = 0; i < v.length; i++) a.push(enc(v[i], jobs)); return a; }
  var r = {};
  for (var k in v) if (has(v, k)) r[k] = enc(v[k], jobs);
  return has(r, '$hp') ? { $hp: 'obj', v: r } : r;
}
function dec(v) {
  if (v === null || typeof v !== 'object') return v;
  if (Array.isArray(v)) return v.map(dec);
  if (!has(v, '$hp')) { var r = {}; for (var k in v) if (has(v, k)) r[k] = dec(v[k]); return r; }
  switch (v.$hp) {
    case 'num': return Number(v.v);
    case 'undef': return undefined;
    case 'big': return BigInt(v.v);
    case 'date': return new Date(Number(v.v));
    case 're': return new RegExp(v.s, v.f);
    case 'blob': return new Blob([unb64(v.d)], { type: v.type });
    case 'file': return new File([unb64(v.d)], v.name, { type: v.type, lastModified: v.lm });
    case 'ab': return unb64(v.d).buffer;
    case 'view': {
      var u = unb64(v.d), C = W[v.c];
      if (v.c === 'DataView') return new DataView(u.buffer);
      return C ? new C(u.buffer, 0, u.byteLength / (C.BYTES_PER_ELEMENT || 1)) : u;
    }
    case 'map': return new Map(v.v.map(function (e) { return [dec(e[0]), dec(e[1])]; }));
    case 'set': return new Set(v.v.map(dec));
    case 'obj': { var o = {}; for (var q in v.v) if (has(v.v, q)) o[q] = dec(v.v[q]); return o; }
  }
  return v;
}

// ---------- IndexedDB dump / restore ----------
var IDBF = W.IDBFactory && IDBFactory.prototype;
var rawOpen = IDBF && IDBF.open, rawDel = IDBF && IDBF.deleteDatabase, rawDbs = IDBF && IDBF.databases;
var internal = false;
function dumpDb(fullName, name) {
  return new Promise(function (res) {
    var r;
    try { r = rawOpen.call(indexedDB, fullName); } catch (e) { return res(null); }
    r.onupgradeneeded = function (e) { if (e.oldVersion === 0) { try { r.transaction.abort(); } catch (x) {} } };
    r.onerror = function (e) { if (e && e.preventDefault) e.preventDefault(); res(null); };
    r.onsuccess = function () {
      var db = r.result, names = Array.from(db.objectStoreNames);
      var out = { name: name, version: db.version, stores: [] };
      if (!names.length) { db.close(); return res(out); }
      var tx = db.transaction(names, 'readonly');
      names.forEach(function (sn) {
        var s = tx.objectStore(sn), kp = s.keyPath;
        if (kp != null && typeof kp !== 'string') kp = Array.from(kp);
        var so = { name: sn, keyPath: kp, autoIncrement: s.autoIncrement, indexes: [], records: [] };
        Array.from(s.indexNames).forEach(function (n) {
          var ix = s.index(n), ikp = ix.keyPath;
          if (typeof ikp !== 'string') ikp = Array.from(ikp);
          so.indexes.push({ name: n, keyPath: ikp, unique: ix.unique, multiEntry: ix.multiEntry });
        });
        var kr = s.getAllKeys(), vr = s.getAll();
        vr.onsuccess = function () { so._k = kr.result; so._v = vr.result; };
        out.stores.push(so);
      });
      tx.oncomplete = function () {
        db.close();
        var jobs = [];
        out.stores.forEach(function (so) {
          so.records = so._k.map(function (k, i) { return [enc(k, jobs), enc(so._v[i], jobs)]; });
          delete so._k; delete so._v;
        });
        Promise.all(jobs).then(function () { res(out); }, function () { res(null); });
      };
      tx.onabort = function () { db.close(); res(null); };
    };
  });
}
function delDb(fullName) {
  return new Promise(function (res) {
    var r = rawDel.call(indexedDB, fullName);
    r.onsuccess = r.onerror = function () { res(); };
  });
}
function createDb(fullName, d) {
  return new Promise(function (res, rej) {
    var r = rawOpen.call(indexedDB, fullName, d.version || 1);
    r.onupgradeneeded = function () {
      var db = r.result;
      d.stores.forEach(function (so) {
        var opt = { autoIncrement: !!so.autoIncrement };
        if (so.keyPath != null) opt.keyPath = so.keyPath;
        var s = db.createObjectStore(so.name, opt);
        so.indexes.forEach(function (ix) { s.createIndex(ix.name, ix.keyPath, { unique: ix.unique, multiEntry: ix.multiEntry }); });
        so.records.forEach(function (rec) {
          var v = dec(rec[1]);
          if (so.keyPath != null) s.put(v); else s.put(v, dec(rec[0]));
        });
      });
    };
    r.onsuccess = function () { r.result.close(); res(); };
    r.onerror = function () { rej(r.error); };
  });
}
function listDbs() {
  if (!rawDbs) return Promise.resolve([]);
  return rawDbs.call(indexedDB).then(function (l) { return l.map(function (x) { return x.name; }); }, function () { return []; });
}

// ---------- file assembly ----------
var LT = '\x3c';
var MB = LT + '!--hp:begin--' + '>', ME = LT + '!--hp:end--' + '>';
var SO = LT + 'script', SC = LT + '/script>';
function assemble(src, runtime, data, srcBlob) {
  var json = JSON.stringify(data).replace(/\x3c/g, '\\u003c');
  var blk = MB + LT + 'meta charset="utf-8">' +
    SO + ' type="application/json" id="hp-data">' + json + SC +
    SO + ' type="text/plain" id="hp-src">' + srcBlob + SC +
    SO + ' id="hp-runtime">' + runtime + SC + ME;
  var m = /\x3chead(?:\s[^>]*)?>/i.exec(src) || /\x3chtml(?:\s[^>]*)?>/i.exec(src) || /\x3c!doctype[^>]*>/i.exec(src);
  if (m) { var i = m.index + m[0].length; return src.slice(0, i) + blk + src.slice(i); }
  return blk + src;
}
function strip(src) {
  var a = src.indexOf(MB), b = src.indexOf(ME);
  return (a >= 0 && b > a) ? src.slice(0, a) + src.slice(b + ME.length) : src;
}
function fileName() {
  var n = '';
  try { n = decodeURIComponent(location.pathname.split('/').pop() || ''); } catch (e) {}
  if (!/\.html?$/i.test(n)) n = (n || D.title || 'document').replace(/[\\/:*?"\x3c>|]+/g, '_') + '.html';
  return n;
}
function download(text, name) {
  var u = URL.createObjectURL(new Blob([text], { type: 'text/html' }));
  var a = D.createElement('a');
  a.href = u; a.download = name; a.style.display = 'none';
  (D.body || D.documentElement).appendChild(a);
  a.click();
  setTimeout(function () { URL.revokeObjectURL(u); a.remove(); }, 5000);
}
var RT_EL = D.currentScript;
var RT_SRC = RT_EL && RT_EL.id === 'hp-runtime' ? RT_EL.textContent : null;

W.__hpLib = {
  spec: SPEC, ver: VER, T: T, ZH: ZH, rid: rid, gz: gz, assemble: assemble, strip: strip,
  dumpDb: dumpDb, listDbs: listDbs, download: download, fileName: fileName
};

// ---------- runtime mode (only inside a converted file) ----------
var dataEl = D.getElementById('hp-data');
if (!dataEl || !RT_SRC) return;
var FILE;
try { FILE = JSON.parse(dataEl.textContent); } catch (e) { console.error('[hp] unreadable hp-data', e); return; }
var SRC_BLOB = (D.getElementById('hp-src') || {}).textContent || '';
// Browser-side state is kept per document AND per file location: a copy of a file (same docId, other path)
// must not see this file's unsaved changes, nor save into this file.
function hash(str) {
  var h = 0x811c9dc5;
  for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return (h + 0x100000000).toString(16).slice(1);
}
var DOC = FILE.docId, LK = DOC + '.' + hash(location.protocol + '//' + location.host + location.pathname);
var PFX = '__hp:' + LK + ':', SK = '__hp_state:' + LK;
var realLS = null;
try { realLS = W.localStorage; realLS.getItem(SK); } catch (e) { realLS = null; }
function loadState() { try { return JSON.parse(realLS.getItem(SK)); } catch (e) { return null; } }
var stateWarned = false;
function saveState() {
  if (!realLS) return;
  try { realLS.setItem(SK, JSON.stringify(state)); }
  catch (e) { if (!stateWarned) { stateWarned = true; console.warn('[hp] could not cache unsaved changes', e); } }
}
var fileIdb = (FILE.idb || []).map(function (d) { return d.name; });
var st = loadState(), state, mem, needRestore = false;
// true when the file's IndexedDB data could not be put into the browser: saving then keeps the file's copy
var idbStale = !IDBF && fileIdb.length > 0;
if (st && st.dirty && (st.baseRev === FILE.rev || confirm(T.conflict))) {
  state = st; state.baseRev = FILE.rev; mem = st.ls || {}; state.ls = mem;
} else {
  var localIdb = (st && st.idbNames) || [];
  var all = localIdb.concat(fileIdb.filter(function (n) { return localIdb.indexOf(n) < 0; }));
  needRestore = !!(IDBF && all.length && (!st || st.dirty || st.idbRev !== FILE.rev));
  mem = clone(FILE.ls || {});
  state = { baseRev: FILE.rev, dirty: false, ls: mem, idbRev: needRestore ? null : FILE.rev, idbNames: all };
}

if (needRestore) {
  if (!realLS) { idbStale = true; console.warn('[hp] storage blocked, IndexedDB data not restored'); }
  else {
    var rk = '__hp_reload:' + DOC, tries = 0;
    try { tries = +sessionStorage.getItem(rk) || 0; } catch (e) {}
    // Halt the page: everything after this point is parsed as invisible text, so its scripts never run.
    D.write(LT + 'plaintext style="display:none">');
    var ov = D.createElement('div');
    ov.style.cssText = 'position:fixed;inset:0;display:flex;align-items:center;justify-content:center;font:14px system-ui,sans-serif;background:#fff;color:#333;z-index:2147483647';
    ov.textContent = T.loading;
    D.documentElement.appendChild(ov);
    if (tries > 2) { ov.textContent = T.loadFail + 'reload loop'; return; }
    internal = true;
    new Promise(function (r) { setTimeout(r, 0); })
      .then(function () { return Promise.all(state.idbNames.map(function (n) { return delDb(PFX + n); })); })
      .then(function () { return Promise.all((FILE.idb || []).map(function (d) { return createDb(PFX + d.name, d); })); })
      .then(function () {
        state.idbRev = FILE.rev; saveState();
        try { sessionStorage.setItem(rk, String(tries + 1)); } catch (e) {}
        location.reload();
      }, function (e) { ov.textContent = T.loadFail + (e && e.message || e); });
    return;
  }
}
try { sessionStorage.removeItem('__hp_reload:' + DOC); } catch (e) {}
saveState();

// --- localStorage: an in-memory copy per document, backed by the file ---
var chg = 0;
var store = {
  getItem: function (k) { k = String(k); return has(mem, k) ? mem[k] : null; },
  setItem: function (k, v) { k = String(k); v = String(v); if (mem[k] !== v || !has(mem, k)) { mem[k] = v; changed(); } },
  removeItem: function (k) { k = String(k); if (has(mem, k)) { delete mem[k]; changed(); } },
  clear: function () { var ks = Object.keys(mem); if (ks.length) { ks.forEach(function (k) { delete mem[k]; }); changed(); } },
  key: function (i) { var ks = Object.keys(mem); return i >= 0 && i < ks.length ? ks[i] : null; }
};
Object.defineProperty(store, 'length', { get: function () { return Object.keys(mem).length; }, configurable: true });
if (W.Storage) Object.setPrototypeOf(store, Storage.prototype);
var proxy = new Proxy(store, {
  get: function (t, p) { if (typeof p === 'symbol' || p in t) return t[p]; return has(mem, p) ? mem[p] : undefined; },
  set: function (t, p, v) { if (typeof p !== 'symbol' && !(p in t)) store.setItem(p, v); return true; },
  deleteProperty: function (t, p) { if (typeof p !== 'symbol') store.removeItem(p); return true; },
  has: function (t, p) { return p in t || (typeof p === 'string' && has(mem, p)); },
  ownKeys: function () { return Object.keys(mem); },
  getOwnPropertyDescriptor: function (t, p) {
    if (typeof p === 'string' && has(mem, p)) return { value: mem[p], writable: true, enumerable: true, configurable: true };
    return undefined;
  }
});
try { Object.defineProperty(W, 'localStorage', { configurable: true, enumerable: true, get: function () { return proxy; } }); }
catch (e) { console.warn('[hp] could not take over localStorage', e); }

// --- IndexedDB: namespaced per document, writes mark the document dirty ---
var dn = null;
function trackIdb(n) { if (state.idbNames.indexOf(n) < 0) { state.idbNames.push(n); saveState(); } }
// only this document's databases count; the runtime's own __hp_handles store must not mark it unsaved
function dbOf(x) {
  try {
    if (x instanceof IDBDatabase) return x;
    if (x instanceof IDBObjectStore) return x.transaction.db;
    if (W.IDBIndex && x instanceof IDBIndex) return x.objectStore.transaction.db;
    if (W.IDBCursor && x instanceof IDBCursor) return dbOf(x.source);
  } catch (e) {}
  return null;
}
function mine(x) {
  var d = dbOf(x); if (!d) return true;
  var n = dn && dn.get ? dn.get.call(d) : d.name;
  return String(n).indexOf(PFX) === 0;
}
function wrapDirty(p, ms) {
  ms.forEach(function (m) {
    var o = p && p[m];
    if (typeof o !== 'function') return;
    p[m] = function () { var r = o.apply(this, arguments); if (!internal && mine(this)) changed(); return r; };
  });
}
if (IDBF) {
  internal = false;
  IDBF.open = function (name, ver) {
    name = String(name); trackIdb(name);
    return (arguments.length > 1 && ver !== undefined) ? rawOpen.call(this, PFX + name, ver) : rawOpen.call(this, PFX + name);
  };
  IDBF.deleteDatabase = function (name) { changed(); return rawDel.call(this, PFX + String(name)); };
  if (rawDbs) IDBF.databases = function () {
    return rawDbs.call(this).then(function (l) {
      return l.filter(function (x) { return x.name.indexOf(PFX) === 0; })
        .map(function (x) { return { name: x.name.slice(PFX.length), version: x.version }; });
    });
  };
  dn = Object.getOwnPropertyDescriptor(IDBDatabase.prototype, 'name');
  if (dn && dn.get) Object.defineProperty(IDBDatabase.prototype, 'name', {
    configurable: true, enumerable: dn.enumerable,
    get: function () { var n = dn.get.call(this); return n.indexOf(PFX) === 0 ? n.slice(PFX.length) : n; }
  });
  wrapDirty(IDBObjectStore.prototype, ['put', 'add', 'delete', 'clear', 'createIndex', 'deleteIndex']);
  wrapDirty(W.IDBCursor && IDBCursor.prototype, ['update', 'delete']);
  wrapDirty(IDBDatabase.prototype, ['createObjectStore', 'deleteObjectStore']);
}

// --- saving ---
var handle = null, autoOK = false, saving = null, again = false, lastSaved = null, failed = false;
var cacheTimer = 0, autoTimer = 0;
function changed() {
  if (internal) return;
  chg++; state.dirty = true; failed = false; ui();
  clearTimeout(cacheTimer); cacheTimer = setTimeout(saveState, 250);
  if (autoOK) { clearTimeout(autoTimer); autoTimer = setTimeout(function () { save(false); }, 1500); }
}
function handleDb() {
  return new Promise(function (res, rej) {
    var r = rawOpen.call(indexedDB, '__hp_handles', 1);
    r.onupgradeneeded = function () { r.result.createObjectStore('h'); };
    r.onsuccess = function () { res(r.result); };
    r.onerror = function () { rej(r.error); };
  });
}
function handleOp(mode, fn) {
  return handleDb().then(function (db) {
    return new Promise(function (res) {
      var tx = db.transaction('h', mode), req = fn(tx.objectStore('h'));
      tx.oncomplete = function () { db.close(); res(req && req.result); };
      tx.onerror = tx.onabort = function () { db.close(); res(null); };
    });
  }).catch(function () { return null; });
}
var canFS = typeof W.showSaveFilePicker === 'function';
async function ensureHandle(gesture) {
  if (!handle) handle = await handleOp('readonly', function (s) { return s.get(LK); });
  // never write into a file with another name than the one that is open
  if (handle && handle.name !== fileName()) handle = null;
  if (handle) {
    var p = 'denied';
    try { p = await handle.queryPermission({ mode: 'readwrite' }); } catch (e) {}
    if (p !== 'granted' && gesture) { try { p = await handle.requestPermission({ mode: 'readwrite' }); } catch (e) {} }
    if (p === 'granted') return handle;
    if (!gesture) return null;
  }
  if (!gesture) return null;
  try {
    handle = await W.showSaveFilePicker({ suggestedName: fileName(), types: [{ description: 'HTML', accept: { 'text/html': ['.html', '.htm'] } }] });
  } catch (e) {
    if (e && e.name === 'AbortError') throw e;
    canFS = false; return null;
  }
  var h = handle;
  // saved under another name ("save as"): write it this once, but do not remember it or autosave into it
  if (h.name !== fileName()) { handle = null; return { once: h }; }
  handleOp('readwrite', function (s) { return s.put(h, LK); });
  return handle;
}
if (canFS) ensureHandle(false).then(function (h) { if (h) { autoOK = true; if (state.dirty) changed(); } }, function () {});
var srcCache = null;
async function build() {
  var dbs = [];
  if (idbStale) dbs = clone(FILE.idb || []);
  else if (IDBF) {
    await new Promise(function (r) { setTimeout(r, 0); });
    dbs = (await Promise.all(state.idbNames.map(function (n) { return dumpDb(PFX + n, n); }))).filter(Boolean);
  }
  var data = { spec: SPEC, gen: 'html-plugin ' + VER, docId: DOC, rev: rid(), version: (FILE.version || 0) + 1, savedAt: new Date().toISOString(), ls: clone(mem), idb: dbs };
  if (srcCache === null) srcCache = await ungz(SRC_BLOB);
  return { data: data, text: assemble(srcCache, RT_SRC, data, SRC_BLOB) };
}
async function doSave(gesture, forceDownload) {
  var h = null;
  if (canFS && !forceDownload) {
    try { h = await ensureHandle(gesture); }
    catch (e) { return 'cancel'; }
    if (!h && canFS) return 'need-gesture';
  } else if (!gesture) return 'need-gesture';
  var c0 = chg;
  ui('saving');
  var b = await build();
  if (h && h.once) { var w1 = await h.once.createWritable(); await w1.write(b.text); await w1.close(); }
  else if (h) { var w = await h.createWritable(); await w.write(b.text); await w.close(); autoOK = true; }
  else download(b.text, fileName());
  FILE = b.data;
  state.baseRev = b.data.rev; state.idbRev = b.data.rev;
  if (chg === c0) state.dirty = false;
  saveState(); lastSaved = new Date();
  return 'ok';
}
function save(gesture, forceDownload) {
  if (saving) { again = true; return saving; }
  saving = doSave(!!gesture, !!forceDownload).then(function (r) { failed = false; return r; }, function (e) {
    failed = true; console.error('[hp] save failed', e); return 'error';
  }).then(function (r) {
    saving = null; ui();
    if (again) { again = false; if (state.dirty && autoOK) save(false); }
    return r;
  });
  return saving;
}

// --- badge UI ---
var host = null, dot, txt, btn;
function mountUI() {
  host = D.createElement('hp-badge');
  host.style.cssText = 'all:initial;position:fixed;right:12px;bottom:12px;z-index:2147483647';
  var sh = host.attachShadow({ mode: 'open' });
  var css = D.createElement('style');
  css.textContent = [
    '.b{display:flex;align-items:center;gap:8px;font:13px/1 -apple-system,BlinkMacSystemFont,"PingFang SC","Segoe UI",system-ui,sans-serif;color:#1d2b28;',
    'background:rgba(255,255,255,.92);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);border:1px solid #d7efe6;border-radius:14px;',
    'padding:6px 6px 6px 12px;box-shadow:0 1px 2px rgba(16,60,50,.06),0 8px 24px rgba(16,60,50,.12)}',
    '.d{width:7px;height:7px;border-radius:50%;background:#2fbf9b;flex:none;box-shadow:0 0 0 3px rgba(47,191,155,.18)}',
    '.b.u .d,.b.w .d{background:#f5a524;box-shadow:0 0 0 3px rgba(245,165,36,.2)}.b.e .d{background:#e5484d;box-shadow:0 0 0 3px rgba(229,72,77,.2)}',
    '.t{display:none;color:#6a7a76;white-space:nowrap}',
    '.b:hover .t,.b.u .t,.b.e .t,.b.s .t,.b.w .t{display:inline}',
    'button{font:inherit;font-weight:600;color:#fff;background:#2fbf9b;border:0;border-radius:9px;padding:7px 14px;cursor:pointer;',
    'box-shadow:inset 0 -1px 0 rgba(0,0,0,.1);transition:background .15s}',
    'button:hover{background:#1f9e7f}'
  ].join('');
  var b = D.createElement('div'); b.className = 'b'; b.setAttribute('part', 'badge');
  b.title = (ZH ? 'HTML插件 v' : 'HTML Plugin v') + VER;
  dot = D.createElement('span'); dot.className = 'd';
  txt = D.createElement('span'); txt.className = 't';
  btn = D.createElement('button'); btn.type = 'button'; btn.textContent = T.save;
  btn.addEventListener('click', function () { save(true); });
  b.appendChild(dot); b.appendChild(txt); b.appendChild(btn);
  sh.appendChild(css); sh.appendChild(b);
  host._b = b;
  (D.body || D.documentElement).appendChild(host);
  ui();
}
function pad(n) { return (n < 10 ? '0' : '') + n; }
function ui(mode) {
  if (!host) return;
  var b = host._b, cls = 'b';
  if (mode === 'saving' || saving) { cls += ' s'; txt.textContent = T.saving; }
  else if (failed) { cls += ' e'; txt.textContent = T.failed; }
  else if (state.dirty) { cls += ' u'; txt.textContent = T.unsaved; }
  else txt.textContent = T.saved + (lastSaved ? ' ' + pad(lastSaved.getHours()) + ':' + pad(lastSaved.getMinutes()) : '');
  if (!realLS && !saving) { txt.textContent += ' · ' + T.blocked; cls += ' w'; b.title = T.noStore; }
  b.className = cls;
  host.setAttribute('data-state', state.dirty ? 'unsaved' : 'saved');
}
function keepUI() { if (!host) mountUI(); else if (!host.isConnected) (D.body || D.documentElement).appendChild(host); }
if (D.readyState === 'loading') D.addEventListener('DOMContentLoaded', keepUI); else keepUI();
setInterval(keepUI, 2000);

W.addEventListener('keydown', function (e) {
  if ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && (e.key === 's' || e.key === 'S')) {
    e.preventDefault(); e.stopImmediatePropagation(); save(true);
  }
}, true);
W.addEventListener('beforeunload', function (e) {
  if (state.dirty) { e.preventDefault(); e.returnValue = ''; }
});
if (!realLS) console.warn('[hp] ' + T.noStore);

W.__hp = {
  spec: SPEC, docId: DOC,
  save: function () { return save(true); },
  download: function () { return save(true, true); },
  info: function () { return { plugin: VER, version: FILE.version, rev: FILE.rev, dirty: state.dirty, idbNames: state.idbNames.slice(), autosave: autoOK, idbPrefix: PFX, storage: !!realLS }; }
};
})();
