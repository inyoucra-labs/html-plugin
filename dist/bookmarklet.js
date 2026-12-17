void (function () {
var W = window, D = document;
var CV = '1.1.2';
function older(a, b) {
a = String(a).split('.').map(Number); b = String(b).split('.').map(Number);
for (var i = 0; i < 3; i++) { if ((a[i] || 0) !== (b[i] || 0)) return (a[i] || 0) < (b[i] || 0); }
return false;
}
var FV = W.__hp && W.__hp.info ? (W.__hp.info().plugin || '1.0.0') : null;
if (W.__hp && !(W.__hpLib && W.__hp.docId && older(FV, CV))) { W.__hp.save(); return; }
var RT = "// HTML\u63d2\u4ef6 / HTML Plugin v1.1.2 \u00b7 MIT License \u00b7 \u00a9 2026 INYOUCRA \u00b7 https://github.com/inyoucra-labs/html-plugin\n(function () {\n'use strict';\nvar W = window, D = document;\nif (W.__hp || W.__hpLib) return;\nvar SPEC = 'hp/1';\nvar VER = '1.1.2';\nvar OP = Object.prototype.hasOwnProperty;\nfunction has(o, k) { return OP.call(o, k); }\nfunction clone(x) { return JSON.parse(JSON.stringify(x)); }\nfunction rid() {\nvar a = new Uint8Array(12); crypto.getRandomValues(a);\nreturn Array.from(a, function (b) { return (b + 256).toString(16).slice(1); }).join('');\n}\nvar ZH = /^zh/i.test(navigator.language || '');\nvar T = ZH ? {\nsaved: '\u5df2\u4fdd\u5b58', unsaved: '\u672a\u4fdd\u5b58', save: '\u4fdd\u5b58', saving: '\u4fdd\u5b58\u4e2d\u2026', failed: '\u4fdd\u5b58\u5931\u8d25',\nloading: '\u6b63\u5728\u8f7d\u5165\u6587\u4ef6\u4e2d\u7684\u6570\u636e\u2026', loadFail: '\u8f7d\u5165\u6570\u636e\u5931\u8d25\uff1a',\nconflict: '\u8fd9\u4e2a\u6d4f\u89c8\u5668\u91cc\u6709\u672c\u6587\u4ef6\u5c1a\u672a\u4fdd\u5b58\u7684\u6539\u52a8\uff0c\u4f46\u4f60\u6253\u5f00\u7684\u6587\u4ef6\u662f\u53e6\u4e00\u4e2a\u7248\u672c\u3002\\n\\n\u786e\u5b9a = \u4fdd\u7559\u672c\u673a\u672a\u4fdd\u5b58\u7684\u6539\u52a8\\n\u53d6\u6d88 = \u4f7f\u7528\u6587\u4ef6\u91cc\u7684\u6570\u636e\uff08\u4e22\u5f03\u672c\u673a\u6539\u52a8\uff09',\nnoStore: '\u8fd9\u4e2a\u6d4f\u89c8\u5668\u7981\u6b62\u4e86\u672c\u5730\u5b58\u50a8\uff0c\u6570\u636e\u53ea\u80fd\u4fdd\u5b58\u8fdb\u6587\u4ef6\uff0c\u5173\u95ed\u524d\u8bf7\u5148\u4fdd\u5b58\u3002',\nblocked: '\u5b58\u50a8\u88ab\u7981\u7528'\n} : {\nsaved: 'Saved', unsaved: 'Unsaved', save: 'Save', saving: 'Saving\u2026', failed: 'Save failed',\nloading: 'Loading data stored in this file\u2026', loadFail: 'Could not load data: ',\nconflict: 'This browser has unsaved changes to this document, but the file you opened is a different version.\\n\\nOK = keep the unsaved changes in this browser\\nCancel = use the data in the file (discard local changes)',\nnoStore: 'This browser blocks local storage. Changes live only in the file: save before closing.',\nblocked: 'Storage blocked'\n};\nfunction b64(u8) {\nvar s = '', C = 0x8000;\nfor (var i = 0; i < u8.length; i += C) s += String.fromCharCode.apply(null, u8.subarray(i, i + C));\nreturn btoa(s);\n}\nfunction unb64(s) {\nvar b = atob(s), u = new Uint8Array(b.length);\nfor (var i = 0; i < b.length; i++) u[i] = b.charCodeAt(i);\nreturn u;\n}\nfunction gz(str) {\nvar bytes = new TextEncoder().encode(str);\nif (typeof CompressionStream === 'undefined') return Promise.resolve('raw:' + b64(bytes));\nvar s = new Blob([bytes]).stream().pipeThrough(new CompressionStream('gzip'));\nreturn new Response(s).arrayBuffer().then(function (ab) { return 'gz:' + b64(new Uint8Array(ab)); });\n}\nfunction ungz(t) {\nvar i = t.indexOf(':'), kind = t.slice(0, i), bytes = unb64(t.slice(i + 1));\nif (kind === 'raw') return Promise.resolve(new TextDecoder().decode(bytes));\nvar s = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));\nreturn new Response(s).text();\n}\nfunction enc(v, jobs) {\nif (v === null) return null;\nvar t = typeof v;\nif (t === 'string' || t === 'boolean') return v;\nif (t === 'number') return isFinite(v) ? v : { $hp: 'num', v: String(v) };\nif (t === 'undefined') return { $hp: 'undef' };\nif (t === 'bigint') return { $hp: 'big', v: v.toString() };\nif (v instanceof Date) return { $hp: 'date', v: String(v.getTime()) };\nif (v instanceof RegExp) return { $hp: 're', s: v.source, f: v.flags };\nif (typeof Blob !== 'undefined' && v instanceof Blob) {\nvar o = { $hp: (typeof File !== 'undefined' && v instanceof File) ? 'file' : 'blob', type: v.type, d: '' };\nif (o.$hp === 'file') { o.name = v.name; o.lm = v.lastModified; }\njobs.push(v.arrayBuffer().then(function (ab) { o.d = b64(new Uint8Array(ab)); }));\nreturn o;\n}\nif (v instanceof ArrayBuffer) return { $hp: 'ab', d: b64(new Uint8Array(v)) };\nif (ArrayBuffer.isView(v)) return { $hp: 'view', c: v.constructor.name, d: b64(new Uint8Array(v.buffer, v.byteOffset, v.byteLength)) };\nif (v instanceof Map) return { $hp: 'map', v: Array.from(v, function (e) { return [enc(e[0], jobs), enc(e[1], jobs)]; }) };\nif (v instanceof Set) return { $hp: 'set', v: Array.from(v, function (e) { return enc(e, jobs); }) };\nif (Array.isArray(v)) { var a = []; for (var i = 0; i < v.length; i++) a.push(enc(v[i], jobs)); return a; }\nvar r = {};\nfor (var k in v) if (has(v, k)) r[k] = enc(v[k], jobs);\nreturn has(r, '$hp') ? { $hp: 'obj', v: r } : r;\n}\nfunction dec(v) {\nif (v === null || typeof v !== 'object') return v;\nif (Array.isArray(v)) return v.map(dec);\nif (!has(v, '$hp')) { var r = {}; for (var k in v) if (has(v, k)) r[k] = dec(v[k]); return r; }\nswitch (v.$hp) {\ncase 'num': return Number(v.v);\ncase 'undef': return undefined;\ncase 'big': return BigInt(v.v);\ncase 'date': return new Date(Number(v.v));\ncase 're': return new RegExp(v.s, v.f);\ncase 'blob': return new Blob([unb64(v.d)], { type: v.type });\ncase 'file': return new File([unb64(v.d)], v.name, { type: v.type, lastModified: v.lm });\ncase 'ab': return unb64(v.d).buffer;\ncase 'view': {\nvar u = unb64(v.d), C = W[v.c];\nif (v.c === 'DataView') return new DataView(u.buffer);\nreturn C ? new C(u.buffer, 0, u.byteLength / (C.BYTES_PER_ELEMENT || 1)) : u;\n}\ncase 'map': return new Map(v.v.map(function (e) { return [dec(e[0]), dec(e[1])]; }));\ncase 'set': return new Set(v.v.map(dec));\ncase 'obj': { var o = {}; for (var q in v.v) if (has(v.v, q)) o[q] = dec(v.v[q]); return o; }\n}\nreturn v;\n}\nvar IDBF = W.IDBFactory && IDBFactory.prototype;\nvar rawOpen = IDBF && IDBF.open, rawDel = IDBF && IDBF.deleteDatabase, rawDbs = IDBF && IDBF.databases;\nvar internal = false;\nfunction dumpDb(fullName, name) {\nreturn new Promise(function (res) {\nvar r;\ntry { r = rawOpen.call(indexedDB, fullName); } catch (e) { return res(null); }\nr.onupgradeneeded = function (e) { if (e.oldVersion === 0) { try { r.transaction.abort(); } catch (x) {} } };\nr.onerror = function (e) { if (e && e.preventDefault) e.preventDefault(); res(null); };\nr.onsuccess = function () {\nvar db = r.result, names = Array.from(db.objectStoreNames);\nvar out = { name: name, version: db.version, stores: [] };\nif (!names.length) { db.close(); return res(out); }\nvar tx = db.transaction(names, 'readonly');\nnames.forEach(function (sn) {\nvar s = tx.objectStore(sn), kp = s.keyPath;\nif (kp != null && typeof kp !== 'string') kp = Array.from(kp);\nvar so = { name: sn, keyPath: kp, autoIncrement: s.autoIncrement, indexes: [], records: [] };\nArray.from(s.indexNames).forEach(function (n) {\nvar ix = s.index(n), ikp = ix.keyPath;\nif (typeof ikp !== 'string') ikp = Array.from(ikp);\nso.indexes.push({ name: n, keyPath: ikp, unique: ix.unique, multiEntry: ix.multiEntry });\n});\nvar kr = s.getAllKeys(), vr = s.getAll();\nvr.onsuccess = function () { so._k = kr.result; so._v = vr.result; };\nout.stores.push(so);\n});\ntx.oncomplete = function () {\ndb.close();\nvar jobs = [];\nout.stores.forEach(function (so) {\nso.records = so._k.map(function (k, i) { return [enc(k, jobs), enc(so._v[i], jobs)]; });\ndelete so._k; delete so._v;\n});\nPromise.all(jobs).then(function () { res(out); }, function () { res(null); });\n};\ntx.onabort = function () { db.close(); res(null); };\n};\n});\n}\nfunction delDb(fullName) {\nreturn new Promise(function (res) {\nvar r = rawDel.call(indexedDB, fullName);\nr.onsuccess = r.onerror = function () { res(); };\n});\n}\nfunction createDb(fullName, d) {\nreturn new Promise(function (res, rej) {\nvar r = rawOpen.call(indexedDB, fullName, d.version || 1);\nr.onupgradeneeded = function () {\nvar db = r.result;\nd.stores.forEach(function (so) {\nvar opt = { autoIncrement: !!so.autoIncrement };\nif (so.keyPath != null) opt.keyPath = so.keyPath;\nvar s = db.createObjectStore(so.name, opt);\nso.indexes.forEach(function (ix) { s.createIndex(ix.name, ix.keyPath, { unique: ix.unique, multiEntry: ix.multiEntry }); });\nso.records.forEach(function (rec) {\nvar v = dec(rec[1]);\nif (so.keyPath != null) s.put(v); else s.put(v, dec(rec[0]));\n});\n});\n};\nr.onsuccess = function () { r.result.close(); res(); };\nr.onerror = function () { rej(r.error); };\n});\n}\nfunction listDbs() {\nif (!rawDbs) return Promise.resolve([]);\nreturn rawDbs.call(indexedDB).then(function (l) { return l.map(function (x) { return x.name; }); }, function () { return []; });\n}\nvar LT = '\\x3c';\nvar MB = LT + '!--hp:begin--' + '>', ME = LT + '!--hp:end--' + '>';\nvar SO = LT + 'script', SC = LT + '/script>';\nfunction assemble(src, runtime, data, srcBlob) {\nvar json = JSON.stringify(data).replace(/\\x3c/g, '\\\\u003c');\nvar blk = MB + LT + 'meta charset=\"utf-8\">' +\nSO + ' type=\"application/json\" id=\"hp-data\">' + json + SC +\nSO + ' type=\"text/plain\" id=\"hp-src\">' + srcBlob + SC +\nSO + ' id=\"hp-runtime\">' + runtime + SC + ME;\nvar m = /\\x3chead(?:\\s[^>]*)?>/i.exec(src) || /\\x3chtml(?:\\s[^>]*)?>/i.exec(src) || /\\x3c!doctype[^>]*>/i.exec(src);\nif (m) { var i = m.index + m[0].length; return src.slice(0, i) + blk + src.slice(i); }\nreturn blk + src;\n}\nfunction strip(src) {\nvar a = src.indexOf(MB), b = src.indexOf(ME);\nreturn (a >= 0 && b > a) ? src.slice(0, a) + src.slice(b + ME.length) : src;\n}\nfunction fileName() {\nvar n = '';\ntry { n = decodeURIComponent(location.pathname.split('/').pop() || ''); } catch (e) {}\nif (!/\\.html?$/i.test(n)) n = (n || D.title || 'document').replace(/[\\\\/:*?\"\\x3c>|]+/g, '_') + '.html';\nreturn n;\n}\nfunction download(text, name) {\nvar u = URL.createObjectURL(new Blob([text], { type: 'text/html' }));\nvar a = D.createElement('a');\na.href = u; a.download = name; a.style.display = 'none';\n(D.body || D.documentElement).appendChild(a);\na.click();\nsetTimeout(function () { URL.revokeObjectURL(u); a.remove(); }, 5000);\n}\nvar RT_EL = D.currentScript;\nvar RT_SRC = RT_EL && RT_EL.id === 'hp-runtime' ? RT_EL.textContent : null;\nW.__hpLib = {\nspec: SPEC, ver: VER, T: T, ZH: ZH, rid: rid, gz: gz, assemble: assemble, strip: strip,\ndumpDb: dumpDb, listDbs: listDbs, download: download, fileName: fileName\n};\nvar dataEl = D.getElementById('hp-data');\nif (!dataEl || !RT_SRC) return;\nvar FILE;\ntry { FILE = JSON.parse(dataEl.textContent); } catch (e) { console.error('[hp] unreadable hp-data', e); return; }\nvar SRC_BLOB = (D.getElementById('hp-src') || {}).textContent || '';\nfunction hash(str) {\nvar h = 0x811c9dc5;\nfor (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }\nreturn (h + 0x100000000).toString(16).slice(1);\n}\nvar DOC = FILE.docId, LK = DOC + '.' + hash(location.protocol + '//' + location.host + location.pathname);\nvar PFX = '__hp:' + LK + ':', SK = '__hp_state:' + LK;\nvar realLS = null;\ntry { realLS = W.localStorage; realLS.getItem(SK); } catch (e) { realLS = null; }\nfunction loadState() { try { return JSON.parse(realLS.getItem(SK)); } catch (e) { return null; } }\nvar stateWarned = false;\nfunction saveState() {\nif (!realLS) return;\ntry { realLS.setItem(SK, JSON.stringify(state)); }\ncatch (e) { if (!stateWarned) { stateWarned = true; console.warn('[hp] could not cache unsaved changes', e); } }\n}\nvar fileIdb = (FILE.idb || []).map(function (d) { return d.name; });\nvar st = loadState(), state, mem, needRestore = false;\nvar idbStale = !IDBF && fileIdb.length > 0;\nif (st && st.dirty && (st.baseRev === FILE.rev || confirm(T.conflict))) {\nstate = st; state.baseRev = FILE.rev; mem = st.ls || {}; state.ls = mem;\n} else {\nvar localIdb = (st && st.idbNames) || [];\nvar all = localIdb.concat(fileIdb.filter(function (n) { return localIdb.indexOf(n) < 0; }));\nneedRestore = !!(IDBF && all.length && (!st || st.dirty || st.idbRev !== FILE.rev));\nmem = clone(FILE.ls || {});\nstate = { baseRev: FILE.rev, dirty: false, ls: mem, idbRev: needRestore ? null : FILE.rev, idbNames: all };\n}\nif (needRestore) {\nif (!realLS) { idbStale = true; console.warn('[hp] storage blocked, IndexedDB data not restored'); }\nelse {\nvar rk = '__hp_reload:' + DOC, tries = 0;\ntry { tries = +sessionStorage.getItem(rk) || 0; } catch (e) {}\nD.write(LT + 'plaintext style=\"display:none\">');\nvar ov = D.createElement('div');\nov.style.cssText = 'position:fixed;inset:0;display:flex;align-items:center;justify-content:center;font:14px system-ui,sans-serif;background:#fff;color:#333;z-index:2147483647';\nov.textContent = T.loading;\nD.documentElement.appendChild(ov);\nif (tries > 2) { ov.textContent = T.loadFail + 'reload loop'; return; }\ninternal = true;\nnew Promise(function (r) { setTimeout(r, 0); })\n.then(function () { return Promise.all(state.idbNames.map(function (n) { return delDb(PFX + n); })); })\n.then(function () { return Promise.all((FILE.idb || []).map(function (d) { return createDb(PFX + d.name, d); })); })\n.then(function () {\nstate.idbRev = FILE.rev; saveState();\ntry { sessionStorage.setItem(rk, String(tries + 1)); } catch (e) {}\nlocation.reload();\n}, function (e) { ov.textContent = T.loadFail + (e && e.message || e); });\nreturn;\n}\n}\ntry { sessionStorage.removeItem('__hp_reload:' + DOC); } catch (e) {}\nsaveState();\nvar chg = 0;\nvar store = {\ngetItem: function (k) { k = String(k); return has(mem, k) ? mem[k] : null; },\nsetItem: function (k, v) { k = String(k); v = String(v); if (mem[k] !== v || !has(mem, k)) { mem[k] = v; changed(); } },\nremoveItem: function (k) { k = String(k); if (has(mem, k)) { delete mem[k]; changed(); } },\nclear: function () { var ks = Object.keys(mem); if (ks.length) { ks.forEach(function (k) { delete mem[k]; }); changed(); } },\nkey: function (i) { var ks = Object.keys(mem); return i >= 0 && i < ks.length ? ks[i] : null; }\n};\nObject.defineProperty(store, 'length', { get: function () { return Object.keys(mem).length; }, configurable: true });\nif (W.Storage) Object.setPrototypeOf(store, Storage.prototype);\nvar proxy = new Proxy(store, {\nget: function (t, p) { if (typeof p === 'symbol' || p in t) return t[p]; return has(mem, p) ? mem[p] : undefined; },\nset: function (t, p, v) { if (typeof p !== 'symbol' && !(p in t)) store.setItem(p, v); return true; },\ndeleteProperty: function (t, p) { if (typeof p !== 'symbol') store.removeItem(p); return true; },\nhas: function (t, p) { return p in t || (typeof p === 'string' && has(mem, p)); },\nownKeys: function () { return Object.keys(mem); },\ngetOwnPropertyDescriptor: function (t, p) {\nif (typeof p === 'string' && has(mem, p)) return { value: mem[p], writable: true, enumerable: true, configurable: true };\nreturn undefined;\n}\n});\ntry { Object.defineProperty(W, 'localStorage', { configurable: true, enumerable: true, get: function () { return proxy; } }); }\ncatch (e) { console.warn('[hp] could not take over localStorage', e); }\nvar dn = null;\nfunction trackIdb(n) { if (state.idbNames.indexOf(n) < 0) { state.idbNames.push(n); saveState(); } }\nfunction dbOf(x) {\ntry {\nif (x instanceof IDBDatabase) return x;\nif (x instanceof IDBObjectStore) return x.transaction.db;\nif (W.IDBIndex && x instanceof IDBIndex) return x.objectStore.transaction.db;\nif (W.IDBCursor && x instanceof IDBCursor) return dbOf(x.source);\n} catch (e) {}\nreturn null;\n}\nfunction mine(x) {\nvar d = dbOf(x); if (!d) return true;\nvar n = dn && dn.get ? dn.get.call(d) : d.name;\nreturn String(n).indexOf(PFX) === 0;\n}\nfunction wrapDirty(p, ms) {\nms.forEach(function (m) {\nvar o = p && p[m];\nif (typeof o !== 'function') return;\np[m] = function () { var r = o.apply(this, arguments); if (!internal && mine(this)) changed(); return r; };\n});\n}\nif (IDBF) {\ninternal = false;\nIDBF.open = function (name, ver) {\nname = String(name); trackIdb(name);\nreturn (arguments.length > 1 && ver !== undefined) ? rawOpen.call(this, PFX + name, ver) : rawOpen.call(this, PFX + name);\n};\nIDBF.deleteDatabase = function (name) { changed(); return rawDel.call(this, PFX + String(name)); };\nif (rawDbs) IDBF.databases = function () {\nreturn rawDbs.call(this).then(function (l) {\nreturn l.filter(function (x) { return x.name.indexOf(PFX) === 0; })\n.map(function (x) { return { name: x.name.slice(PFX.length), version: x.version }; });\n});\n};\ndn = Object.getOwnPropertyDescriptor(IDBDatabase.prototype, 'name');\nif (dn && dn.get) Object.defineProperty(IDBDatabase.prototype, 'name', {\nconfigurable: true, enumerable: dn.enumerable,\nget: function () { var n = dn.get.call(this); return n.indexOf(PFX) === 0 ? n.slice(PFX.length) : n; }\n});\nwrapDirty(IDBObjectStore.prototype, ['put', 'add', 'delete', 'clear', 'createIndex', 'deleteIndex']);\nwrapDirty(W.IDBCursor && IDBCursor.prototype, ['update', 'delete']);\nwrapDirty(IDBDatabase.prototype, ['createObjectStore', 'deleteObjectStore']);\n}\nvar handle = null, autoOK = false, saving = null, again = false, lastSaved = null, failed = false;\nvar cacheTimer = 0, autoTimer = 0;\nfunction changed() {\nif (internal) return;\nchg++; state.dirty = true; failed = false; ui();\nclearTimeout(cacheTimer); cacheTimer = setTimeout(saveState, 250);\nif (autoOK) { clearTimeout(autoTimer); autoTimer = setTimeout(function () { save(false); }, 1500); }\n}\nfunction handleDb() {\nreturn new Promise(function (res, rej) {\nvar r = rawOpen.call(indexedDB, '__hp_handles', 1);\nr.onupgradeneeded = function () { r.result.createObjectStore('h'); };\nr.onsuccess = function () { res(r.result); };\nr.onerror = function () { rej(r.error); };\n});\n}\nfunction handleOp(mode, fn) {\nreturn handleDb().then(function (db) {\nreturn new Promise(function (res) {\nvar tx = db.transaction('h', mode), req = fn(tx.objectStore('h'));\ntx.oncomplete = function () { db.close(); res(req && req.result); };\ntx.onerror = tx.onabort = function () { db.close(); res(null); };\n});\n}).catch(function () { return null; });\n}\nvar canFS = typeof W.showSaveFilePicker === 'function';\nasync function ensureHandle(gesture) {\nif (!handle) handle = await handleOp('readonly', function (s) { return s.get(LK); });\nif (handle && handle.name !== fileName()) handle = null;\nif (handle) {\nvar p = 'denied';\ntry { p = await handle.queryPermission({ mode: 'readwrite' }); } catch (e) {}\nif (p !== 'granted' && gesture) { try { p = await handle.requestPermission({ mode: 'readwrite' }); } catch (e) {} }\nif (p === 'granted') return handle;\nif (!gesture) return null;\n}\nif (!gesture) return null;\ntry {\nhandle = await W.showSaveFilePicker({ suggestedName: fileName(), types: [{ description: 'HTML', accept: { 'text/html': ['.html', '.htm'] } }] });\n} catch (e) {\nif (e && e.name === 'AbortError') throw e;\ncanFS = false; return null;\n}\nvar h = handle;\nif (h.name !== fileName()) { handle = null; return { once: h }; }\nhandleOp('readwrite', function (s) { return s.put(h, LK); });\nreturn handle;\n}\nif (canFS) ensureHandle(false).then(function (h) { if (h) { autoOK = true; if (state.dirty) changed(); } }, function () {});\nvar srcCache = null;\nasync function build() {\nvar dbs = [];\nif (idbStale) dbs = clone(FILE.idb || []);\nelse if (IDBF) {\nawait new Promise(function (r) { setTimeout(r, 0); });\ndbs = (await Promise.all(state.idbNames.map(function (n) { return dumpDb(PFX + n, n); }))).filter(Boolean);\n}\nvar data = { spec: SPEC, gen: 'html-plugin ' + VER, docId: DOC, rev: rid(), version: (FILE.version || 0) + 1, savedAt: new Date().toISOString(), ls: clone(mem), idb: dbs };\nif (srcCache === null) srcCache = await ungz(SRC_BLOB);\nreturn { data: data, text: assemble(srcCache, RT_SRC, data, SRC_BLOB) };\n}\nasync function doSave(gesture, forceDownload) {\nvar h = null;\nif (canFS && !forceDownload) {\ntry { h = await ensureHandle(gesture); }\ncatch (e) { return 'cancel'; }\nif (!h && canFS) return 'need-gesture';\n} else if (!gesture) return 'need-gesture';\nvar c0 = chg;\nui('saving');\nvar b = await build();\nif (h && h.once) { var w1 = await h.once.createWritable(); await w1.write(b.text); await w1.close(); }\nelse if (h) { var w = await h.createWritable(); await w.write(b.text); await w.close(); autoOK = true; }\nelse download(b.text, fileName());\nFILE = b.data;\nstate.baseRev = b.data.rev; state.idbRev = b.data.rev;\nif (chg === c0) state.dirty = false;\nsaveState(); lastSaved = new Date();\nreturn 'ok';\n}\nfunction save(gesture, forceDownload) {\nif (saving) { again = true; return saving; }\nsaving = doSave(!!gesture, !!forceDownload).then(function (r) { failed = false; return r; }, function (e) {\nfailed = true; console.error('[hp] save failed', e); return 'error';\n}).then(function (r) {\nsaving = null; ui();\nif (again) { again = false; if (state.dirty && autoOK) save(false); }\nreturn r;\n});\nreturn saving;\n}\nvar host = null, dot, txt, btn;\nfunction mountUI() {\nhost = D.createElement('hp-badge');\nhost.style.cssText = 'all:initial;position:fixed;right:12px;bottom:12px;z-index:2147483647';\nvar sh = host.attachShadow({ mode: 'open' });\nvar css = D.createElement('style');\ncss.textContent = [\n'.b{display:flex;align-items:center;gap:8px;font:13px/1 -apple-system,BlinkMacSystemFont,\"PingFang SC\",\"Segoe UI\",system-ui,sans-serif;color:#1d2b28;',\n'background:rgba(255,255,255,.92);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);border:1px solid #d7efe6;border-radius:14px;',\n'padding:6px 6px 6px 12px;box-shadow:0 1px 2px rgba(16,60,50,.06),0 8px 24px rgba(16,60,50,.12)}',\n'.d{width:7px;height:7px;border-radius:50%;background:#2fbf9b;flex:none;box-shadow:0 0 0 3px rgba(47,191,155,.18)}',\n'.b.u .d,.b.w .d{background:#f5a524;box-shadow:0 0 0 3px rgba(245,165,36,.2)}.b.e .d{background:#e5484d;box-shadow:0 0 0 3px rgba(229,72,77,.2)}',\n'.t{display:none;color:#6a7a76;white-space:nowrap}',\n'.b:hover .t,.b.u .t,.b.e .t,.b.s .t,.b.w .t{display:inline}',\n'button{font:inherit;font-weight:600;color:#fff;background:#2fbf9b;border:0;border-radius:9px;padding:7px 14px;cursor:pointer;',\n'box-shadow:inset 0 -1px 0 rgba(0,0,0,.1);transition:background .15s}',\n'button:hover{background:#1f9e7f}'\n].join('');\nvar b = D.createElement('div'); b.className = 'b'; b.setAttribute('part', 'badge');\nb.title = (ZH ? 'HTML\u63d2\u4ef6 v' : 'HTML Plugin v') + VER;\ndot = D.createElement('span'); dot.className = 'd';\ntxt = D.createElement('span'); txt.className = 't';\nbtn = D.createElement('button'); btn.type = 'button'; btn.textContent = T.save;\nbtn.addEventListener('click', function () { save(true); });\nb.appendChild(dot); b.appendChild(txt); b.appendChild(btn);\nsh.appendChild(css); sh.appendChild(b);\nhost._b = b;\n(D.body || D.documentElement).appendChild(host);\nui();\n}\nfunction pad(n) { return (n < 10 ? '0' : '') + n; }\nfunction ui(mode) {\nif (!host) return;\nvar b = host._b, cls = 'b';\nif (mode === 'saving' || saving) { cls += ' s'; txt.textContent = T.saving; }\nelse if (failed) { cls += ' e'; txt.textContent = T.failed; }\nelse if (state.dirty) { cls += ' u'; txt.textContent = T.unsaved; }\nelse txt.textContent = T.saved + (lastSaved ? ' ' + pad(lastSaved.getHours()) + ':' + pad(lastSaved.getMinutes()) : '');\nif (!realLS && !saving) { txt.textContent += ' \u00b7 ' + T.blocked; cls += ' w'; b.title = T.noStore; }\nb.className = cls;\nhost.setAttribute('data-state', state.dirty ? 'unsaved' : 'saved');\n}\nfunction keepUI() { if (!host) mountUI(); else if (!host.isConnected) (D.body || D.documentElement).appendChild(host); }\nif (D.readyState === 'loading') D.addEventListener('DOMContentLoaded', keepUI); else keepUI();\nsetInterval(keepUI, 2000);\nW.addEventListener('keydown', function (e) {\nif ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && (e.key === 's' || e.key === 'S')) {\ne.preventDefault(); e.stopImmediatePropagation(); save(true);\n}\n}, true);\nW.addEventListener('beforeunload', function (e) {\nif (state.dirty) { e.preventDefault(); e.returnValue = ''; }\n});\nif (!realLS) console.warn('[hp] ' + T.noStore);\nW.__hp = {\nspec: SPEC, docId: DOC,\nsave: function () { return save(true); },\ndownload: function () { return save(true, true); },\ninfo: function () { return { plugin: VER, version: FILE.version, rev: FILE.rev, dirty: state.dirty, idbNames: state.idbNames.slice(), autosave: autoOK, idbPrefix: PFX, storage: !!realLS }; }\n};\n})();";
if (!W.__hpLib && !FV) { try { (0, eval)(RT); } catch (e) { alert('hp: ' + e.message); return; } }
var L = W.__hpLib;
if (!L) { alert('hp: runtime failed to load'); return; }
var ZH = L.ZH;
var S = ZH ? {
title: 'HTML\u63d2\u4ef6', intro: '\u628a\u9875\u9762\u548c\u4e0b\u9762\u52fe\u9009\u7684\u6570\u636e\u4e00\u8d77\u5199\u8fdb\u4e00\u4e2a\u65b0\u7684 HTML \u6587\u4ef6\u3002\u4e4b\u540e\u6253\u5f00\u65b0\u6587\u4ef6\uff0c\u6539\u52a8\u4f1a\u4fdd\u5b58\u8fdb\u6587\u4ef6\u672c\u8eab\u3002',
none: '\u8fd9\u4e2a\u9875\u9762\u76ee\u524d\u6ca1\u6709\u5b58\u50a8\u6570\u636e\u3002\u8f6c\u6362\u540e\uff0c\u4e4b\u540e\u7684\u6539\u52a8\u4f1a\u4fdd\u5b58\u8fdb\u6587\u4ef6\u3002',
shared: '\u63d0\u793a\uff1a\u672c\u5730\u6587\u4ef6\u53ef\u80fd\u5171\u7528\u540c\u4e00\u4e2a\u5b58\u50a8\u533a\uff0c\u5982\u679c\u51fa\u73b0\u4e0d\u5c5e\u4e8e\u8fd9\u4e2a\u9875\u9762\u7684\u9879\u76ee\uff0c\u8bf7\u53d6\u6d88\u52fe\u9009\u3002',
ls: '\u672c\u5730\u5b58\u50a8', db: '\u6570\u636e\u5e93', recs: '\u6761\u8bb0\u5f55',
pick: '\u9009\u62e9\u539f HTML \u6587\u4ef6\u5e76\u751f\u6210', make: '\u751f\u6210\u6587\u4ef6', cancel: '\u53d6\u6d88', close: '\u5173\u95ed',
working: '\u6b63\u5728\u751f\u6210\u2026', done: '\u5df2\u751f\u6210\u5e76\u4e0b\u8f7d\uff1a', next: '\u8bf7\u6253\u5f00\u4e0b\u8f7d\u7684\u65b0\u6587\u4ef6\u4f7f\u7528\uff0c\u4ee5\u540e\u5c31\u7528\u65b0\u6587\u4ef6\u3002',
fail: '\u751f\u6210\u5931\u8d25\uff1a', scanning: '\u6b63\u5728\u8bfb\u53d6\u9875\u9762\u6570\u636e\u2026',
web: '\u8fd9\u662f\u7f51\u7ad9\u4e0a\u7684\u9875\u9762\u3002\u7f51\u7ad9\u5e38\u5728\u8fd9\u91cc\u4fdd\u5b58\u767b\u5f55\u4fe1\u606f\uff0c\u52fe\u9009\u7684\u6570\u636e\u4f1a\u5199\u8fdb\u6587\u4ef6\uff0c\u53d1\u7ed9\u522b\u4eba\u65f6\u4f1a\u4e00\u8d77\u53d1\u51fa\u53bb\u3002\u8bf7\u53ea\u52fe\u9009\u4f60\u8981\u5e26\u8d70\u7684\u6570\u636e\u3002',
cred: '\u7591\u4f3c\u767b\u5f55\u4fe1\u606f', share: '\u52fe\u9009\u7684\u6570\u636e\u4f1a\u5199\u8fdb\u65b0\u6587\u4ef6\uff0c\u53d1\u7ed9\u522b\u4eba\u65f6\u4f1a\u4e00\u8d77\u53d1\u51fa\u53bb\u3002',
upIntro: '\u8fd9\u4e2a\u6587\u4ef6\u7528\u7684\u662f HTML\u63d2\u4ef6 v{f}\uff0c\u53ef\u4ee5\u5347\u7ea7\u5230 v{c}\uff0c\u4fee\u590d\u5df2\u77e5\u95ee\u9898\u3002',
upHow: '\u5347\u7ea7\u4f1a\u628a\u6587\u4ef6\u73b0\u5728\u7684\u6570\u636e\uff08\u5305\u62ec\u8fd8\u6ca1\u4fdd\u5b58\u7684\u6539\u52a8\uff09\u548c\u65b0\u7248\u63d2\u4ef6\u4e00\u8d77\u5199\u8fdb\u4e00\u4e2a\u65b0\u6587\u4ef6\u5e76\u4e0b\u8f7d\u3002\u4e4b\u540e\u7528\u65b0\u6587\u4ef6\u66ff\u6362\u65e7\u6587\u4ef6\u5373\u53ef\u3002',
upGo: '\u5347\u7ea7\u5e76\u4e0b\u8f7d', upSave: '\u53ea\u4fdd\u5b58', upDone: '\u5df2\u4e0b\u8f7d\u5347\u7ea7\u540e\u7684\u6587\u4ef6\uff1a', upNext: '\u8bf7\u7528\u5b83\u66ff\u6362\u65e7\u6587\u4ef6\uff0c\u4ee5\u540e\u6253\u5f00\u65b0\u6587\u4ef6\u4f7f\u7528\u3002'
} : {
title: 'HTML Plugin', intro: 'Writes this page and the data checked below into a new HTML file. Open the new file from now on: changes are saved into the file itself.',
none: 'This page has no stored data yet. After conversion, changes will be saved into the file.',
shared: 'Note: local files may share one storage area. Uncheck anything that does not belong to this page.',
ls: 'Local storage', db: 'Database', recs: 'records',
pick: 'Choose the original HTML file and convert', make: 'Convert', cancel: 'Cancel', close: 'Close',
working: 'Converting\u2026', done: 'Converted and downloaded: ', next: 'Open the downloaded file and use it from now on.',
fail: 'Conversion failed: ', scanning: 'Reading page data\u2026',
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
ls.forEach(function (it) { ul.appendChild(row(it, S.ls + ' \u00b7 ' + it.k, size((it.k.length + it.v.length) * 2))); });
dbs.forEach(function (d) {
var c = d.stores.reduce(function (a, s) { return a + s.records.length; }, 0);
ul.appendChild(row(d, S.db + ' \u00b7 ' + d.name, c + ' ' + S.recs));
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
})()