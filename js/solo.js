/* «Анор» как отдельное приложение: без аккаунта, всё хранится на этом телефоне.
   Файл даёт страницам те же возможности, что и раньше (хранилище, сохранение файлов), но своими силами. */
(() => {
'use strict';
const IOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1), root = document.documentElement;
const APP = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;

/* ---------- хранилище на телефоне ---------- */
const opened = {};
const base = (n, s) => opened[n] ||= new Promise((ok, no) => { const r = indexedDB.open(n, 1); r.onupgradeneeded = () => r.result.createObjectStore(s); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); setTimeout(() => no(new Error('idb')), 6000); });
const run = async (n, s, m, f) => { const d = await base(n, s); return new Promise((ok, no) => { const t = d.transaction(s, m), q = f(t.objectStore(s)); if (m === 'readonly') { q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error); } else { t.oncomplete = () => ok(); t.onerror = t.onabort = () => no(t.error); } }); };
const D = (m, f) => run('anorDb', 'd', m, f), PH = (m, f) => run('anor', 'p', m, f);
const pairs = async (go, from, to) => { const r = from ? IDBKeyRange.bound(from, to) : undefined, k = await go('readonly', s => s.getAllKeys(r)), v = await go('readonly', s => s.getAll(r)); return k.map((x, i) => [x, v[i]]); };
const snap = (id, v) => ({ id, exists: v !== undefined, data: () => v });
const col = p => {
  if (p.endsWith('/moments/files')) return { doc: id => ({ get: async () => snap(id), set: async () => {}, delete: async () => {} }) }; /* фотографии событий moments.js уже держит на телефоне сам */
  const pre = p + '/';
  return {
    doc: id => ({ get: async () => snap(id, await D('readonly', s => s.get(pre + id))), set: v => D('readwrite', s => s.put(v, pre + id)), delete: () => D('readwrite', s => s.delete(pre + id)) }),
    onSnapshot: (ok, no) => { pairs(D, pre, pre + '\uffff').then(l => ok({ metadata: { fromCache: false }, docs: l.filter(x => !x[0].slice(pre.length).includes('/')).map(x => snap(x[0].slice(pre.length), x[1])) }), e => no?.(e)); return () => {}; }
  };
};
navigator.storage?.persist?.().catch(() => {});

/* ---------- файлы: через «Поделиться», а на компьютере обычная загрузка ---------- */
const MIME = { pdf: 'application/pdf', ics: 'text/calendar', jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', txt: 'text/plain' };
const no = c => Object.assign(new Error(c), { code: c });
const load = f => { const a = document.createElement('a'), u = URL.createObjectURL(f); a.href = u; a.download = f.name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 6e4); };
async function save({ filename, data }) {
  const f = new File([data], filename, { type: MIME[filename.split('.').pop().toLowerCase()] || 'application/octet-stream' });
  if (!matchMedia('(pointer:coarse)').matches || !navigator.canShare?.({ files: [f] })) return load(f);
  if (navigator.userActivation?.isActive !== false) try { await navigator.share({ files: [f] }); return; } catch (e) { if (e?.name === 'AbortError') throw no('declined'); }
  /* книга собирается долго, и телефон просит нажать ещё раз */
  return new Promise((ok, bad) => {
    let end = 0; const dlg = document.getElementById('dlg'); SOLO.sheet('<h2>Файл готов</h2><p>Выберите, куда его сохранить или кому отправить.</p><div class="gap"><button class="btn wide" id="sshare">Сохранить или отправить</button><button class="btn wide lt" id="sload">Просто скачать</button></div>');
    const fin = () => { end = 1; dlg.close(); ok(); };
    document.getElementById('sshare').onclick = async () => { try { await navigator.share({ files: [f] }); fin(); } catch (e) { if (e?.name !== 'AbortError') { load(f); fin(); } } };
    document.getElementById('sload').onclick = () => { load(f); fin(); };
    dlg.addEventListener('close', () => { if (!end) bad(no('declined')); }, { once: true });
  });
}
const CAP = { db: { collection: col }, user: { id: async () => 'me' }, downloads: { save } };
window.claude = { use: async n => CAP[n] || null };

/* ---------- копия всех записей вместе с фотографиями ---------- */
let taken = '';
const SOLO = window.SOLO = {
  app: APP, sheet: null,
  /* когда напомнить о копии: через две недели после последней (или после первого запуска), «Позже» откладывает на неделю */
  copyDue: () => { const g = k => localStorage.getItem(k), iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`, plus = (s, n) => { const d = new Date(s + 'T12:00'); d.setDate(d.getDate() + n); return iso(d); }; try { if (!g('anorFirst')) localStorage.setItem('anorFirst', iso(new Date())); const a = plus(g('anorCopy') || g('anorFirst'), 14), b = g('anorLater') || ''; return b > a ? b : a; } catch { return null; } },
  later: () => { const d = new Date(); d.setDate(d.getDate() + 7); try { localStorage.setItem('anorLater', `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`); } catch {} },
  copyT: () => { const d = localStorage.getItem('anorCopy'); return d ? `Последняя копия: ${d.split('-').reverse().join('.')}` : 'Копии ещё нет.'; },
  async backup(o, today) {
    const ph = Object.fromEntries(await pairs(PH).catch(() => [])), p = 'data/users/me/labs/files/', lb = Object.fromEntries((await pairs(D, p, p + '\uffff').catch(() => [])).map(x => [x[0].slice(p.length), x[1]]));
    await save({ filename: `anor-kopiya-${today}.txt`, data: JSON.stringify({ ...o, ph, lb }) }); try { localStorage.setItem('anorCopy', today); } catch {}
  },
  take: () => { const t = taken; taken = ''; return t; },
  async put(j) {
    const ok = x => typeof x === 'string' && /^data:image\/(jpeg|png|webp);base64,[\w+/=]+$/.test(x), id = x => /^[\w-]{1,60}$/.test(x);
    for (const [k, v] of Object.entries(j.ph || {})) if (id(k) && ok(v)) await PH('readwrite', s => s.put(v, k)).catch(() => {});
    for (const [k, v] of Object.entries(j.lb || {})) if (id(k) && ok(v?.d)) await D('readwrite', s => s.put({ r: String(v.r), n: +v.n || 0, u: +v.u || 0, d: v.d }, 'data/users/me/labs/files/' + k)).catch(() => {});
  }
};
document.addEventListener('change', async e => { if (e.target.id !== 'rfile' || !e.target.files?.[0]) return; const f = e.target.closest('form'); taken = await e.target.files[0].text().catch(() => ''); f?.requestSubmit(); });

/* ---------- цвет строки состояния ---------- */
const tint = () => document.querySelector('meta[name=theme-color]')?.setAttribute('content', getComputedStyle(root).getPropertyValue('--pom').trim());
new MutationObserver(tint).observe(root, { attributes: true, attributeFilter: ['data-l', 'data-pal'] }); addEventListener('DOMContentLoaded', tint);

/* ---------- работа без интернета ---------- */
if ('serviceWorker' in navigator && location.protocol !== 'file:') addEventListener('load', async () => {
  try {
    const had = !!navigator.serviceWorker.controller, reg = await navigator.serviceWorker.register('sw.js'); let fresh = 0, asked = Date.now();
    /* приложение с иконки может неделями не перезапускаться: проверяем новую версию при возвращении и открываем её, если никто ничего не пишет */
    navigator.serviceWorker.addEventListener('controllerchange', () => { fresh = had || fresh; });
    document.addEventListener('visibilitychange', () => { if (document.hidden) return; if (fresh && !document.getElementById('dlg').open && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName) && !document.querySelector('#fmom,#flab')) return location.reload(); if (Date.now() - asked > 36e5) { asked = Date.now(); reg.update().catch(() => {}); } });
    await navigator.serviceWorker.ready;
    /* объёмные рисунки для поворота тяжёлые: докачиваем по одному, когда экран уже открыт */
    if (navigator.connection?.saveData) return; await new Promise(r => setTimeout(r, 6000));
    for (let i = 1; i <= 41; i++) { const u = `img/s${String(i).padStart(2, '0')}.webp`; if (!navigator.onLine) return; if (!(await caches.match(u))) await fetch(u).then(r => r.blob()); }
  } catch {}
});

/* ---------- подсказка, как поставить на экран «Домой» ---------- */
let ask = null; addEventListener('beforeinstallprompt', e => { e.preventDefault(); ask = e; const b = document.getElementById('ibtn'); if (b) b.hidden = false; });
const TX = {
  ru: { h: 'Поставьте «Анор» на экран телефона', p: 'Он будет открываться своей иконкой и работать без интернета. Записи в браузере и в приложении хранятся отдельно, поэтому дату вводите уже там.',
    s: IOS ? ['Нажмите «Поделиться». Если кнопки не видно, она внутри меню «•••».', 'Выберите «На экран „Домой“».', 'Нажмите «Добавить» и откройте «Анор» с иконки.'] : ['Откройте меню браузера «⋮».', 'Выберите «Установить приложение» или «Добавить на главный экран».', 'Откройте «Анор» с иконки.'],
    n: 'Если страница открылась внутри Telegram, сначала откройте её в ' + (IOS ? 'Safari.' : 'Chrome.'), i: 'Установить', c: 'Продолжить в браузере' },
  uz: { h: '«Anor»ni telefon ekraniga qo‘ying', p: 'U o‘z belgisi bilan ochiladi va internetsiz ishlaydi. Brauzer va ilovadagi yozuvlar alohida saqlanadi, shuning uchun sanani ilovaning o‘zida kiriting.',
    s: IOS ? ['«Поделиться» (Ulashish) tugmasini bosing. Ko‘rinmasa, u «•••» menyusi ichida.', '«На экран „Домой“» (Bosh ekranga) bandini tanlang.', '«Добавить» (Qo‘shish) tugmasini bosing va «Anor»ni belgisidan oching.'] : ['Brauzerning «⋮» menyusini oching.', 'Ilovani o‘rnatish yoki bosh ekranga qo‘shish bandini tanlang.', '«Anor»ni belgisidan oching.'],
    n: 'Sahifa Telegram ichida ochilgan bo‘lsa, avval uni ' + (IOS ? 'Safari' : 'Chrome') + 'da oching.', i: 'O‘rnatish', c: 'Brauzerda davom etish' }
};
addEventListener('DOMContentLoaded', () => {
  let has = false; try { has = !!JSON.parse(localStorage.anor1).S.prof.edd; } catch {}
  if (APP || has || !matchMedia('(pointer:coarse)').matches || sessionStorage.getItem('anorSkip')) return;
  const b = document.createElement('div'); b.id = 'inst'; b.setAttribute('translate', 'no'); b.setAttribute('role', 'dialog'); b.setAttribute('aria-modal', 'true'); b.setAttribute('aria-labelledby', 'ih');
  const draw = l => { const t = TX[l]; b.lang = l; b.innerHTML = `<div class="gap"><div class="chips lgs" role="group" aria-label="Til, язык"><button type="button" class="chip" data-il="uz" aria-pressed="${l === 'uz'}">O‘zbekcha</button><button type="button" class="chip" data-il="ru" aria-pressed="${l === 'ru'}">Русский</button></div><img src="icon-192.png" alt="" width="96" height="96"><h2 id="ih">${t.h}</h2><p>${t.p}</p><ol>${t.s.map(x => `<li>${x}</li>`).join('')}</ol><p class="sm mut">${t.n}</p><button type="button" class="btn wide" id="ibtn" ${ask ? '' : 'hidden'}>${t.i}</button><button type="button" class="tx" id="iskip">${t.c}</button></div>`; };
  b.addEventListener('click', async e => { const l = e.target.closest('[data-il]'); if (l) return draw(l.dataset.il); if (e.target.id === 'iskip') { sessionStorage.setItem('anorSkip', '1'); b.remove(); document.body.style.overflow = ''; } if (e.target.id === 'ibtn' && ask) { ask.prompt(); await ask.userChoice.catch(() => {}); ask = null; } });
  draw('ru'); document.body.append(b); document.body.style.overflow = 'hidden';
});
})();
