/* Уведомления отдельного приложения (Web Push).
   Телефон сам составляет список на полтора месяца вперёд и шифрует каждое сообщение своим ключом (RFC 8291).
   На сервер уходит адрес ящика уведомлений, время и закрытый конверт. Прочитать текст может только этот телефон. */
(() => {
'use strict';
const API = 'https://jsoatfajqvafsjspbnoq.supabase.co/functions/v1/anor-push', KEY = 'anorPush', AHEAD = 45, MAX = 480, SIZE = 560;
const te = new TextEncoder(), cat = (...a) => { const r = new Uint8Array(a.reduce((n, x) => n + x.length, 0)); let i = 0; for (const x of a) { r.set(x, i); i += x.length; } return r; };
const b64 = u => btoa(String.fromCharCode(...u)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''), un64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const EC = { name: 'ECDH', namedCurve: 'P-256' }, hkdf = async (salt, key, info, n) => new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info }, await crypto.subtle.importKey('raw', key, 'HKDF', false, ['deriveBits']), n * 8));
/* один конверт: свой ключ и своя соль, длина у всех одинаковая, чтобы по ней нельзя было угадать содержание */
async function seal(text, p256dh, auth) {
  const ua = un64(p256dh), k = await crypto.subtle.generateKey(EC, true, ['deriveBits']), me = new Uint8Array(await crypto.subtle.exportKey('raw', k.publicKey)), salt = crypto.getRandomValues(new Uint8Array(16));
  const dh = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: await crypto.subtle.importKey('raw', ua, EC, false, []) }, k.privateKey, 256));
  const ikm = await hkdf(un64(auth), dh, cat(te.encode('WebPush: info\0'), ua, me), 32), key = await hkdf(salt, ikm, te.encode('Content-Encoding: aes128gcm\0'), 16), iv = await hkdf(salt, ikm, te.encode('Content-Encoding: nonce\0'), 12);
  const t = te.encode(text), rec = new Uint8Array(SIZE + 1); rec.set(t); rec[t.length] = 2;
  const c = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await crypto.subtle.importKey('raw', key, 'AES-GCM', false, ['encrypt']), rec));
  return b64(cat(salt, new Uint8Array([0, 0, 16, 0, 65]), me, c));
}
/* вид сообщения: его понимают и айфон без кода приложения (Declarative Web Push), и sw.js */
const clip = (s, n) => { const a = [...s]; return a.length > n ? a.slice(0, n - 1).join('').replace(/[\s,.;:]+$/, '') + '…' : s; };
function letter(x) {
  let n = 220; for (;;) { const s = JSON.stringify({ web_push: 8030, notification: { title: clip(x.t, 70), body: clip(x.b || '', n), navigate: new URL('./#' + (x.go || 'today'), document.baseURI).href, lang: document.documentElement.lang || 'ru' } }); if (te.encode(s).length <= SIZE) return s; n -= 10; }
}
const get = () => { try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch { return null; } }, put = o => { try { o ? localStorage.setItem(KEY, JSON.stringify(o)) : localStorage.removeItem(KEY); } catch {} };
const call = async (method, path, body, keepalive) => { const r = await fetch(API + path, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body), keepalive, signal: AbortSignal.timeout?.(25000) }); const j = await r.json().catch(() => ({})); return { code: r.status, ...j }; };
const can = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window && !!crypto.subtle;
const nowS = () => Math.floor(Date.now() / 1000), mark = () => b64(crypto.getRandomValues(new Uint8Array(9)));
let plan = null, busy = null, again = 0, timer = 0;

async function subscribe() {
  const reg = await navigator.serviceWorker.ready; let s = await reg.pushManager.getSubscription(), o = get();
  const k = o?.k || (await call('GET', '')).k; if (!k) throw new Error('key');
  if (s && s.options?.applicationServerKey && b64(new Uint8Array(s.options.applicationServerKey)) !== k) { await s.unsubscribe(); s = null; }
  s ||= await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: un64(k) });
  const j = s.toJSON(); return { k, e: s.endpoint, p: j.keys.p256dh, a: j.keys.auth };
}
const seals = async (l, s) => { const r = []; for (let i = 0; i < l.length; i += 25) r.push(...await Promise.all(l.slice(i, i + 25).map(async x => [x.at, x.m, x.ttl || 3600, await seal(letter(x), s.p, s.a)]))); return r; };
const same = (a, b) => a.at === b.at && a.t === b.t && (a.b || '') === (b.b || '') && (a.go || '') === (b.go || '');
/* отправляем только разницу; если счёт на сервере не сошёлся, весь список заново */
async function sync(full) {
  const o = get(); if (!o?.on || !plan) return; if (Notification.permission !== 'granted') { if (Notification.permission === 'denied') await off(); return; }
  const l = plan(AHEAD); if (l === 'off') return off(); if (!l) return; /* календарь остановлен или перевод ещё не загрузился */
  const s = await subscribe(), t = nowS() + 30, want = l.filter(x => x.at > t).sort((a, b) => a.at - b.at).slice(0, MAX), had = o.e === s.e && o.p === s.p ? (o.l || []).filter(x => x.at > t) : [];
  if (o.e && o.e !== s.e) call('POST', '/off', { e: o.e }).catch(() => {});
  const pool = [...had], keep = want.map(x => { const i = pool.findIndex(y => same(x, y)); return i < 0 ? { ...x, m: mark(), new: 1 } : pool.splice(i, 1)[0]; }), add = keep.filter(x => x.new); keep.forEach(x => delete x.new);
  const done = r => { if (r.code !== 200) throw new Error('server ' + r.code); put({ on: 1, k: s.k, e: s.e, p: s.p, l: keep, at: Date.now() }); };
  if (!full && had.length) {
    if (!add.length && !pool.length && Date.now() - (o.at || 0) < 864e5) return;
    const r = await call('POST', '', { e: s.e, d: pool.map(x => [x.at, x.m]), m: await seals(add, s) });
    if (r.code === 200 && r.n === keep.filter(x => x.at > r.t).length) return done(r);
    if (r.code !== 200 && r.code !== 410) throw new Error('server ' + r.code);
  }
  done(await call('PUT', '', { e: s.e, m: await seals(keep, s) }));
}
const go = full => busy ? (again = 1, busy) : busy = sync(full).finally(() => { busy = null; if (again) { again = 0; soon(); } });
const soon = (ms = 4000) => { clearTimeout(timer); if (get()?.on) timer = setTimeout(() => go().catch(() => {}), ms); };
async function off() { const o = get(); put(null); clearTimeout(timer); try { const s = await (await navigator.serviceWorker.ready).pushManager.getSubscription(); const e = s?.endpoint || o?.e; await s?.unsubscribe(); if (e) await call('POST', '/off', { e }); } catch { if (o?.e) try { localStorage.setItem('anorPushOff', o.e); } catch {} } }
window.ANOR_PUSH = {
  can, on: () => !!get()?.on, denied: () => can() && Notification.permission === 'denied',
  /* на айфоне уведомления есть только у приложения с иконки */
  home: () => /iPhone|iPad|iPod/.test(navigator.userAgent) && navigator.standalone !== true, plan: f => { plan = f; soon(3000); }, soon, off,
  async start() { const p = await Notification.requestPermission(); if (p !== 'granted') return p; const o = get(); put({ ...o, on: 1 }); try { await go(true); } catch (e) { put(null); throw e; } return p; },
  async test(t, b) { const s = await subscribe(), x = { at: nowS(), t, b, go: 'remind' }; const r = await call('POST', '', { e: s.e, d: [], m: [[x.at, mark(), 600, await seal(letter(x), s.p, s.a)]] }); if (r.code !== 200) { await go(true); throw new Error('server ' + r.code); } },
  next: () => (get()?.l || []).find(x => x.at > nowS()) || null, seal, letter
};
/* не удалось отписаться без интернета: повторим, когда он появится */
addEventListener('load', () => { const e = localStorage.getItem('anorPushOff'); if (e) call('POST', '/off', { e }).then(r => { if (r.code < 500) localStorage.removeItem('anorPushOff'); }).catch(() => {}); });
document.addEventListener('visibilitychange', () => { if (document.hidden) { if (timer && get()?.on && !busy) { clearTimeout(timer); go().catch(() => {}); } } else soon(2500); });
})();
