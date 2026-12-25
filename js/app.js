/* Анор: логика приложения. Данные — в weeks.js, labels.js и guide.js, события и книга — в moments.js. */
{
'use strict';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const app = $('#app'), dlg = $('#dlg');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
/* неразрывные пробелы после коротких слов и чисел */
const ty = s => { const r = /(^|[\s(«„])([А-Яа-яЁё]{1,2}|\d+[.,]?\d*) (?=\S)/g; return s.replace(r, '$1$2\u00A0').replace(r, '$1$2\u00A0').replace(/ — /g, '\u00A0— ').replace(/(\d)–(?=\d)/g, '$1–\u2060').replace(/(\d) (?=(кг|г|см|мм|мг|мкг|мл|мин|°C|недел|дн|день|раз|час)(?![а-я]*[а-я]{6}))/g, '$1\u00A0'); };
const pl = (n, a, b, c) => { const m = Math.abs(n) % 100, k = m % 10; return m > 10 && m < 20 ? c : k === 1 ? a : k > 1 && k < 5 ? b : c; };
const cap = s => s[0].toUpperCase() + s.slice(1);
const num = (n, d = 1) => (Math.round(n * 10 ** d) / 10 ** d).toString().replace('.', ',');

/* ---------- даты ---------- */
const MON = ['января','февраля','марта','апреля','мая','июня','июля','августа','сентября','октября','ноября','декабря'];
const MONN = ['Январь','Февраль','Март','Апрель','Май','Июнь','Июль','Август','Сентябрь','Октябрь','Ноябрь','Декабрь'];
const MS = ['янв','фев','мар','апр','мая','июн','июл','авг','сен','окт','ноя','дек'];
const WDL = ['воскресенье','понедельник','вторник','среда','четверг','пятница','суббота'];
const pad = n => String(n).padStart(2, '0');
const iso = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const D = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const okD = s => /^\d{4}-\d\d-\d\d$/.test(s || '') && iso(D(s)) === s;
const addD = (s, n) => { const d = D(s); d.setDate(d.getDate() + n); return iso(d); };
const diff = (a, b) => Math.round((D(a) - D(b)) / 864e5);
const today = () => iso(new Date());
const dm = s => { const d = D(s); return d.getDate() + '\u00A0' + MON[d.getMonth()]; };
const dmy = s => dm(s) + '\u00A0' + D(s).getFullYear();
const span = (a, b) => D(a).getMonth() === D(b).getMonth() ? `${D(a).getDate()}–${dm(b)}` : `${dm(a)} — ${dm(b)}`;
const hm = t => { const d = new Date(t); return d.getHours() + ':' + pad(d.getMinutes()); };
const mmss = ms => { const s = Math.max(0, Math.round(ms / 1000)); return Math.floor(s / 60) + ':' + pad(s % 60); };
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

/* ---------- язык: русские тексты переводит js/i18n.js, словарь js/uz.js грузится по выбору ---------- */
const LG = [['ru', 'Русский', 'ru'], ['uz', 'O‘zbekcha', 'uz'], ['uzc', 'Ўзбекча', 'uz-Cyrl']], root = document.documentElement, bar0 = [$('#top').innerHTML, $('#tabs').innerHTML, document.title];
let uzBad = false;
const tr = s => window.anorT ? window.anorT(s) : s, uzOn = () => !!window.anorLang && window.anorLang() !== 'ru';
const lang = () => { const l = P().lg, n = navigator.language || ''; return uzBad || !window.anorSet ? 'ru' : LG.some(x => x[0] === l) ? l : /^uz/i.test(n) ? /cyrl/i.test(n) ? 'uzc' : 'uz' : 'ru'; };
const langP = () => ({ uz: 'по-узбекски, латиницей (oʻzbekcha)', uzc: 'по-узбекски, кириллицей (ўзбекча)' })[lang()] || '';
async function langOn() { try { await window.anorSet?.(lang()); } catch { uzBad = true; toast('Узбекский не загрузился. Проверьте интернет и выберите его ещё раз'); } $('#top').innerHTML = bar0[0]; $('#tabs').innerHTML = bar0[1]; $('#tabs').setAttribute('aria-label', 'Разделы'); document.title = tr(bar0[2]); if (uzOn()) $('#tabs a[href="#tips"]').lastChild.nodeValue = tr('Совет'); delete root.dataset.w; look(P()); }
const langC = () => `<div class="chips lgs" role="group" aria-label="Til, язык" translate="no" data-noatt>${LG.map(x => `<button type="button" class="chip" data-act="lg" data-v="${x[0]}" lang="${x[2]}" aria-pressed="${lang() === x[0]}">${x[1]}</button>`).join('')}</div>`;

/* ---------- хранение: этот браузер + личный раздел в аккаунте ---------- */
const KEY = 'anor1', SL = ['prof','visits','lists','kicks','contr','body','days','letters','labs','chat','mom','meds','baby','names'];
const blank = () => Object.fromEntries(SL.map(k => [k, {}]));
let S = blank(), U = {}, localOk = true;
const cloud = { state: 'wait', col: null, files: null, pics: null, ready: false, busy: false, seen: {} }; cloud.up = new Promise(r => cloud.done = r);
try { const j = JSON.parse(localStorage.getItem(KEY) || 'null'); if (j && j.S) { S = Object.assign(blank(), j.S); U = j.U || {}; } } catch { localOk = false; }
const writeLocal = () => { try { localStorage.setItem(KEY, JSON.stringify({ S, U })); localOk = true; } catch { localOk = false; } };
function save(k) { U[k] = Date.now(); writeLocal(); clearTimeout(save.t); save.t = setTimeout(push, 500); }
async function push() {
  if (!cloud.ready || cloud.busy) return;
  cloud.busy = true;
  try {
    for (const k of SL) if ((U[k] || 0) > (cloud.seen[k] || 0)) {
      if (k === 'labs' || k === 'chat') X.fit(k); const u = U[k]; await cloud.col.doc(k).set({ u, j: JSON.stringify(S[k]) }); cloud.seen[k] = u;
    }
    cloud.state = 'on';
  } catch (e) {
    if (e?.code === 'unavailable' || e?.code === 'resource_exhausted') setTimeout(push, 15000);
    else { cloud.ready = false; cloud.state = 'off'; }
  }
  cloud.busy = false;
  if (cloud.ready && SL.some(k => (U[k] || 0) > (cloud.seen[k] || 0))) setTimeout(push, 400);
}
async function connect() {
  try {
    if (!window.claude?.use) { cloud.state = 'off'; cloud.done(); return; }
    const [db, user] = await Promise.all([claude.use('db'), claude.use('user')]);
    const id = db && user ? await user.id() : null;
    if (!id) { cloud.state = 'off'; cloud.done(); return; }
    cloud.col = db.collection('data/users/' + id); cloud.files = db.collection('data/users/' + id + '/labs/files'); cloud.pics = db.collection('data/users/' + id + '/moments/files'); cloud.done();
    cloud.col.onSnapshot(sn => {
      if (sn.metadata.fromCache) return;
      let changed = false;
      sn.docs.forEach(d => {
        const v = d.data(), k = d.id; if (!SL.includes(k) || !v || typeof v.j !== 'string') return;
        cloud.seen[k] = Math.max(cloud.seen[k] || 0, v.u || 0);
        if ((v.u || 0) > (U[k] || 0)) { try { S[k] = JSON.parse(v.j) || {}; U[k] = v.u; changed = true; } catch {} }
      });
      cloud.ready = true; cloud.state = 'on'; if (changed) { writeLocal(); softRender(); } push(); Mo.up();
    }, () => { cloud.ready = false; cloud.state = 'off'; });
  } catch { cloud.state = 'off'; cloud.done(); }
}

/* ---------- срок ---------- */
const P = () => S.prof;
const ga = (d = today()) => { if (!P().edd) return null; const t = 280 - diff(P().edd, d); return { t, w: Math.floor(t / 7), d: ((t % 7) + 7) % 7 }; };
const wks = n => `${n}\u00A0${pl(n, 'неделя', 'недели', 'недель')}`, dys = n => `${n}\u00A0${pl(n, 'день', 'дня', 'дней')}`;
const gaT = g => g.w ? wks(g.w) + (g.d ? ' ' + dys(g.d) : '') : dys(g.d);
/* счёт недель на выбор: акушерский (от месячных) или эмбриональный (от зачатия, на две недели меньше). Внутри всё считается в акушерских, пересчёт только на экране */
const EM = () => P().wm === 'em', wkN = w => EM() ? w - 2 : w, wkT = w => !EM() ? wks(w) : w < 2 ? 'До зачатия' : w === 2 ? 'Зачатие' : wks(w - 2);
const gaC = g => g.t < 14 ? 'До зачатия' : gaT({ w: Math.floor((g.t - 14) / 7), d: (g.t - 14) % 7 }), gaM = g => EM() ? gaC(g) : gaT(g);
const at = (w, d = 0) => addD(P().edd, w * 7 + d - 280);
const cw = w => Math.max(1, Math.min(41, w));
const tri = w => w < 14 ? 1 : w < 28 ? 2 : 3;
const TRI = ['', 'Первый триместр', 'Второй триместр', 'Третий триместр'];
const curW = () => { const g = ga(); return g ? cw(g.w) : 20; };
let deepJ = 0, viewW = null, calM = null, calD = null, foodQ = '', foodF = '', wordOff = 0, sheetFn = null;

/* ---------- значки ---------- */
const IC = {
  l:'<path d="m14.500 5-7 7 7 7"/>', r:'<path d="m9.500 5 7 7-7 7"/>', plus:'<path d="M12 5v14M5 12h14"/>', ok:'<path d="m5 12.500 4.500 4.500L19 7.500"/>', x:'<path d="m6 6 12 12M18 6 6 18"/>',
  bang:'<path d="M12 5v9M12 18.500v.1"/>', warn:'<path d="M12 3.500 2.800 19.500h18.400L12 3.500ZM12 10v4.500M12 17.200v.1"/>', turn:'<path d="M4 12c0-2.200 3.600-4 8-4s8 1.800 8 4-3.600 4-8 4"/><path d="m14.500 13-3 3 3 3"/>',
  foot:'<path d="M8 13.500c-1.700-2-1.400-5.500 1.300-6.300 3-.9 4.700 1.700 4.500 4.300-.2 2.300-1.300 3.300-1.200 5.300.1 1.800-.9 3.700-2.600 3.700-2.600 0-1.900-3.300-2-7Z"/><circle cx="8.600" cy="4.300" r="1.100"/><circle cx="11.800" cy="3.500" r="1.200"/><circle cx="14.900" cy="4.500" r="1.200"/><circle cx="17" cy="6.800" r="1.100"/>',
  wave:'<path d="M3 15c2.500 0 2.800-8 5.300-8s2.700 10 5.200 10 2.500-7 4.500-7 1.700 5 3 5"/>', scale:'<rect x="4" y="5" width="16" height="15" rx="4"/><path d="M8 9.500a5.500 5.500 0 0 1 8 0M12 12.500l1.800-2.600"/>',
  heart:'<path d="M12 20C6.500 16 3.500 12.800 3.500 9.200A4.500 4.500 0 0 1 12 7a4.500 4.500 0 0 1 8.500 2.200C20.500 12.800 17.500 16 12 20Z"/>', pen:'<path d="m5 19 .8-4L16 4.800a2.300 2.300 0 0 1 3.200 3.200L9 18.200 5 19Z"/>',
  list:'<path d="M9.500 6.500H20M9.500 12H20M9.500 17.500H20M4 6.500l1 1 1.800-2M4 12l1 1 1.800-2M4 17.500l1 1 1.800-2"/>', bag:'<path d="M5 9h14l1 11H4L5 9ZM9 9V7a3 3 0 0 1 6 0v2"/>', doc:'<path d="M6 3.500h8l4 4v13H6v-17Z"/><path d="M12 10v6M9 13h6"/>',
  bell:'<path d="M6 17h12l-1.500-2.200V11a4.500 4.500 0 0 0-9 0v3.800L6 17ZM10 19.500a2.200 2.200 0 0 0 4 0M12 6.500V4.500"/>', q:'<path d="M9 9.300a3 3 0 1 1 4.500 2.600c-1 .6-1.500 1.100-1.500 2.300M12 17.800v.1"/><circle cx="12" cy="12" r="9.500"/>',
  copy:'<rect x="8" y="8" width="12" height="12" rx="2.500"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>', del:'<path d="M5 7h14M10 7V4.500h4V7M7 7l.8 12.500h8.400L17 7"/>', find:'<circle cx="11" cy="11" r="6.500"/><path d="m16 16 4.500 4.500"/>',
  calm:'<path d="M4 9c2-2 4-2 6 0s4 2 6 0 3-1.700 4-1M4 15c2-2 4-2 6 0s4 2 6 0 3-1.700 4-1"/>', walk:'<circle cx="13" cy="4.800" r="1.900"/><path d="m9 20.500 2.500-5.500-1.500-3 1.500-4 3.500 1.500 2 3M13 15l2.500 2.500L16.500 21M8 12.500l1.500-3.500 2-1"/>',
  two:'<circle cx="8" cy="8" r="3.200"/><circle cx="16.500" cy="9" r="2.700"/><path d="M2.500 19.500c.3-4 2.500-6 5.500-6s5.200 2 5.500 6M15 14c3.300-.5 5.800 1.300 6.500 5"/>', lens:'<path d="M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16Z"/><path d="M9.500 9.500a2.500 2.500 0 1 1 3.600 2.300c-.8.400-1.100.9-1.100 1.700M12 16.300v.1"/>',
  phone:'<path d="M7 4h3l1.500 4-2 1.500a11 11 0 0 0 5 5l1.500-2 4 1.500v3a2 2 0 0 1-2.200 2A16 16 0 0 1 5 6.200 2 2 0 0 1 7 4Z"/>', cal:'<rect x="4" y="5.500" width="16" height="14.500" rx="3"/><path d="M4 10.200h16M8.500 3.500v3.600M15.500 3.500v3.600"/>',
  tube:'<path d="M8 3.500h8M9.500 3.500V17a2.500 2.500 0 0 0 5 0V3.500M9.500 11.500h5"/>', chat:'<path d="M5 5h14a1.500 1.500 0 0 1 1.500 1.500v8.500a1.500 1.500 0 0 1-1.500 1.500h-7.500L7 20.500v-4H5A1.500 1.500 0 0 1 3.500 15V6.500A1.500 1.500 0 0 1 5 5Z"/><path d="M8.500 10.800v.1M12 10.800v.1M15.500 10.800v.1"/>', cam:'<path d="M4.500 8h3L9 5.500h6L16.500 8h3A1.500 1.500 0 0 1 21 9.500v8a1.500 1.500 0 0 1-1.500 1.500h-15A1.500 1.500 0 0 1 3 17.500v-8A1.500 1.500 0 0 1 4.500 8Z"/><circle cx="12" cy="13.200" r="3.300"/>', file:'<path d="M6 3.500h8l4 4v13H6v-17Z"/><path d="M14 3.500v4h4M9 12.500h6M9 16h4"/>', send:'<path d="M12 19.500v-15M5.500 11 12 4.500l6.500 6.500"/>', stop:'<rect x="7" y="7" width="10" height="10" rx="2" fill="currentColor"/>',
  test:'<rect x="8" y="3" width="8" height="18" rx="3.500"/><path d="M10.700 8v3.500M13.300 8v3.500M10.500 16h3"/>', scr:'<rect x="3.500" y="4.500" width="17" height="12" rx="2.500"/><path d="M12 16.500V20M8.500 20h7M9.300 13.300c-1.500-.9-1.700-3-.4-4 1.100-.9 2.600-.6 3.200.5 1.900-.3 3.400 1 3.200 3"/>', bow:'<path d="M12 11.500C9.800 8 6 6.500 4.500 7.500s-1 6 .2 7 5.100.2 7.300-3Zm0 0C14.200 8 18 6.500 19.500 7.500s1 6-.2 7-5.100.2-7.300-3Z"/><path d="m11 13-2.300 6.500M13 13l2.300 6.500"/>', tag:'<path d="M12.300 4H19a1 1 0 0 1 1 1v6.700L11.700 20 4 12.300 12.300 4Z"/><circle cx="16" cy="8" r="1.200"/>', pin:'<path d="M12 20.500c4.500-4.700 6.500-7.800 6.500-10.800a6.500 6.500 0 0 0-13 0c0 3 2 6.100 6.500 10.800Z"/><circle cx="12" cy="9.700" r="2.300"/>',
  spark:'<path d="M12 3.500v4M12 16.500v4M3.500 12h4M16.500 12h4M6 6l2.700 2.700M15.300 15.300 18 18M18 6l-2.700 2.700M8.700 15.300 6 18"/><circle cx="12" cy="12" r="2.200"/>', bel:'<path d="M10 3.500c1.300 1.700 1 3.500.3 5.300 4.700 0 8.200 2.800 8.200 6.400 0 2.500-1.700 4.300-4.500 5.300M7 3.500c-.7 5.500.5 9-.7 17"/><path d="M12.500 13.500v.1"/>', star:'<path d="m12 3.800 2.500 5.200 5.700.7-4.200 3.900 1.100 5.600-5.100-2.800-5.100 2.800L8 13.600 3.800 9.700 9.500 9 12 3.800Z"/>', book:'<path d="M12 6.500C10 5 7 4.500 4 5v13.500c3-.5 6 0 8 1.500 2-1.500 5-2 8-1.500V5c-3-.5-6 0-8 1.500ZM12 6.500V20"/>', img:'<rect x="3.500" y="5" width="17" height="14" rx="3"/><circle cx="8.800" cy="10" r="1.600"/><path d="m4.500 17 4.800-4.300 3.200 2.800 3-2.800 4.500 4"/>',
  pill:'<g transform="rotate(-42 12 12)"><rect x="3.200" y="8.200" width="17.600" height="7.600" rx="3.800"/><path d="M12 8.200v7.600"/></g>', bottle:'<path d="M9.500 3.500h5M10.300 3.500v3.200C8.500 7.800 7.500 9.200 7.500 11v7a2.500 2.500 0 0 0 2.500 2.500h4a2.500 2.500 0 0 0 2.500-2.500v-7c0-1.800-1-3.200-2.800-4.300V3.500M7.500 12.500h4M7.500 16h4"/>', moon:'<path d="M19.500 14.200A8 8 0 0 1 9.800 4.500a8 8 0 1 0 9.700 9.700Z"/>', drop:'<path d="M12 3.500c3.600 4.300 6 7.300 6 10.500a6 6 0 0 1-12 0c0-3.200 2.400-6.200 6-10.500Z"/>', cradle:'<path d="M4.500 7.500v9M19.500 7.500v9M4.500 7.500c4.700-3 10.300-3 15 0M4.500 12h15M7 12v3.500h10V12M3 19.500c2.700-2 15.300-2 18 0"/>', shield:'<path d="M12 3.500 5 6v5.500c0 4.300 2.800 7.300 7 9 4.200-1.700 7-4.700 7-9V6l-7-2.500Z"/><path d="m9 11.800 2.200 2.200 4-4.300"/>'
};
const ic = n => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${IC[n]}</svg>`;
const src = k => k && SRC[k] ? `<a class="src" href="#sources">${SRC[k][0]}</a>` : '';

/* ---------- узоры ---------- */
const petals = (n, r, a, b) => Array.from({ length: n }, (_, i) => `<path d="M0 ${-r}C${a} ${-r - b * .35} ${a * .8} ${-r - b} 0 ${-r - b}C${-a * .8} ${-r - b} ${-a} ${-r - b * .35} 0 ${-r}Z" transform="rotate(${360 / n * i})"/>`).join('');
const ros = (st, op = 1) => `<svg class="ros" viewBox="-100 -100 200 200" style="${st};opacity:${op}" aria-hidden="true"><g fill="currentColor">${petals(20, 74, 11, 22)}${petals(12, 38, 11, 24)}<circle r="17"/></g><g fill="none" stroke="currentColor"><circle r="68" stroke-width="3.500" stroke-dasharray="7 3.500" stroke-linecap="round"/><circle r="31" stroke-width="3" stroke-dasharray="5 3" stroke-linecap="round"/><circle r="24" stroke-width="2"/></g></svg>`;
function medal(done, cur, img, alt, label) {
  /* зёрна нарисованы кольцом, все сорок разные: ring4 спелые, ring2 текущее, ring5 ещё прозрачные. Маска показывает нужный сектор */
  const d = Math.max(0, Math.min(40, done)), hasC = cur >= 0 && cur < 40, f0 = hasC ? Math.max(d, cur + 1) : d, th = (cur * 9 + 4.5) * Math.PI / 180, sec = (c, a, b, st = '') => b > a ? `<div class="rg ${c}" style="--a:${a * 9}deg;--b:${b * 9}deg;${st}"><i></i></div>` : '';
  const s = sec('o', f0, 40) + sec('f', 0, hasC ? Math.min(d, cur) : d) + (hasC ? sec('c', cur, cur + 1, `transform-origin:${(50 + 41.5 * Math.sin(th)).toFixed(2)}% ${(50 - 41.5 * Math.cos(th)).toFixed(2)}%`) : '');
  return `<div class="med" data-ring role="img" aria-label="${esc(label)}"><svg viewBox="-200 -200 400 400" aria-hidden="true"><circle r="192" fill="none" stroke="var(--dash)" stroke-width="3" stroke-dasharray="8 4" stroke-linecap="round"/><circle r="140" fill="none" stroke="var(--dash)" stroke-width="2.500" stroke-dasharray="6 3.500" stroke-linecap="round"/></svg>${s}<div class="wmb"><div class="flt">${img ? `<img src="${img}" alt="${esc(alt)}">` : ''}</div></div></div>`;
}
const wimg = W => `img/w${pad(W)}.webp`;
const altW = W => `Рисунок: ${WEEKS[W].st}, ${wks(W)}. ${WEEKS[W].t}`;

/* ---------- «Сегодня» ---------- */
const KIND = { b: 'Малыш сегодня', m: 'Вы сегодня', t: 'Совет дня' };
const lenT = W => { const l = WEEKS[W].len; return (W > 6 && !/около/.test(l) ? 'около ' : '') + l; }, wtT = W => { const t = WEEKS[W].wt; return (/около|меньше|больше/.test(t) ? '' : 'около ') + t; };
const cmp = W => { const w = WEEKS[W], c = w.c, b = w.b; return `<div class="cmp">${c[0] ? `<img src="img/c${c[0]}.webp" alt="" width="512" height="512">` : '<div class="dot"></div>'}<div><p class="dis">${cap(ty(c[1]))}</p>${b ? `<p class="or">${b[0] ? `<img src="img/f${b[0]}.webp" alt="" loading="lazy" width="300" height="300">` : ''}<span>${ty(b[1])}</span></p>` : ''}<dl><div><dt>${W >= 20 ? 'Рост от макушки до пяток' : W >= 7 ? 'От темени до копчика' : 'Размер'}</dt><dd>${lenT(W)}</dd></div>${w.wt ? `<div><dt>Вес</dt><dd>${wtT(W)}</dd></div>` : ''}</dl></div></div>`; };
const winOf = v => [at(...v.from), at(...v.to)];
function agenda() {
  const t = today(), vs = S.visits, r = [];
  if (P().edd && !P().status) VISITS.forEach(v => { if (vs.done?.[v.id] || (v.rh && P().rh !== '-')) return; const [a, b] = winOf(v), p = vs.at?.[v.id]; if (p?.date ? p.date >= t : b >= t) r.push({ id: v.id, t: v.t, date: p?.date || a, time: p?.time || '', win: p?.date ? null : [a, b], open: !p?.date && a <= t }); });
  Mo.shown().forEach(e => { if (e.d >= t) r.push({ id: e.id, own: 1, t: e.t, date: e.d, time: e.tm || '' }); });
  return r.sort((x, y) => (x.open ? t : x.date) < (y.open ? t : y.date) ? -1 : 1);
}
const inD = n => n === 0 ? 'сегодня' : n === 1 ? 'завтра' : 'через ' + dys(n);
function ticket(e) {
  const d = D(e.open ? e.win[1] : e.date), n = diff(e.date, today());
  return `<button class="tick" data-act="${e.own ? 'mopen' : 'visit'}" data-id="${esc(e.id)}"><span class="dt">${e.open ? '<small>до</small>' : ''}<b>${d.getDate()}</b><small>${MS[d.getMonth()]}</small></span><span class="bd"><b${e.own ? ' translate="no"' : ''}>${esc(e.t)}</b><span class="mut sm">${e.open ? `Самое время. Осталось ${dys(diff(e.win[1], today()))}` : cap(inD(n)) + (e.time ? ', в ' + esc(e.time) : '') + (e.win ? `. Срок: ${span(...e.win)}` : '')}</span></span></button>`;
}
const FACE = ['M9.500 17q2.500-3 5 0', 'M9.500 16.200q2.500-1.500 5 0', 'M9.500 15.500h5', 'M9 14.500q3 2.800 6 0', 'M8.500 13.800q3.500 4.800 7 0z'];
const face = i => `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M8.700 9.300v.6M15.300 9.300v.6${i === 4 ? '' : ''}"/><path d="${FACE[i]}"/></svg>`;
function moodBox() {
  const m = S.days[today()]?.m; let low = 0; for (let i = 0; i < 14; i++) { const x = S.days[addD(today(), -i)]?.m; if (x !== undefined && x < 2) low++; }
  return `<div class="faces" role="group" aria-label="Настроение">${MOODS.map((x, i) => `<button data-act="mood" data-i="${i}" aria-pressed="${m === i}">${face(i)}${x[0]}</button>`).join('')}</div>${m !== undefined ? `<p style="margin-top:12px">${ty(loss() ? 'Записано. Любое чувство сейчас нормально.' : MOODS[m][1])}</p>` : ''}${low >= 8 ? `<div class="al amber" style="margin-top:14px"><b class="h">${ic('heart')}Тяжёлых дней стало много</b><p>${ty('Это не слабость, и с этим умеют помогать. Расскажите врачу на ближайшем визите или позвоните раньше.')}</p></div>` : ''}`;
}
/* слова дня: шаг взаимно прост с длиной списка, поэтому фраза возвращается, только когда прозвучали все остальные; в первый день недели звучат слова недели */
const wordOn = (d, off = 0) => { const g = P().edd && !P().status ? ga(d) : null, W = g ? cw(g.w) : 0; if (g && !off && g.d === 0 && g.w > 0 && g.w < 42) return DEEP[W].w; const l = WORDS.filter(x => !x[1] || x[1] === (g ? tri(W) : 0)), s = [37, 41, 43].find(x => l.length % x) || 1; return l[(((diff(d, '2026-01-01') + off) * s) % l.length + l.length) % l.length][0]; };
const word = () => wordOn(today(), wordOff);
const wmC = () => `<div class="wm"><div class="seg" role="group" aria-label="Счёт недель">${[['ob', 'Акушерский'], ['em', 'Эмбриональный']].map(x => `<button type="button" data-act="wm" data-v="${x[0]}" aria-pressed="${EM() === (x[0] === 'em')}">${x[1]}</button>`).join('')}</div><button type="button" class="icb" data-act="wmi" aria-label="Чем отличаются два счёта">${ic('q')}</button></div>`;
/* веха сегодня или ближайшая впереди */
const mile = t => MILES.find(m => m[0] === t), mileN = t => MILES.find(m => m[0] > t);
const mileB = t => { const m = mile(t); return m ? `<section class="sec" style="padding-bottom:0"><div class="in"><div class="mile"><img src="img/anor2.webp" alt="" width="488" height="572"><div><h2>${m[1]}</h2><p>${ty(m[2])}</p></div></div></div></section>` : ''; };
const wordBox = () => `<section class="pom words">${ros('left:-90px;top:-70px;width:250px')}${ros('right:-100px;bottom:-90px;width:290px')}<div class="in"><p class="dis" id="word">${ty(word())}</p><div class="row wrap" style="justify-content:center"><button class="btn sf" data-act="word">Другие слова</button><a class="btn ln" href="#calm">${ic('calm')}Подышать минуту</a></div></div></section>`;
const foot = `<section class="sec"><div class="in foot gap"><p>${ty('«Анор» помогает следить за беременностью, но не ставит диагнозы и не заменяет врача. Если что-то беспокоит, звоните ему, а не ищите ответ в приложении.')}</p><p><a href="#sources">Источники и как всё устроено</a></p></div></section>`;
const chk = (id, t, own) => `<label class="chk"><input type="checkbox" data-chk="${id}" ${S.lists.chk?.[id] ? 'checked' : ''}><span${own ? ' translate="no"' : ''}>${esc(t)}</span>${own ? `<button class="icb" data-act="delown" data-id="${id}" aria-label="Удалить">${ic('x')}</button>` : '<i></i>'}</label>`;

/* быстрые действия зависят от срока */
const quick = w => { const Q = { h: ['ask', 'chat', 'Спросить помощника'], a: ['labs', 'tube', 'Анализы'], q: ['doctor', 'doc', 'Вопрос врачу'], f: ['food', 'ok', 'Что можно есть'], l: ['letters', 'pen', 'Письмо малышу'], b: ['body', 'scale', 'Давление и вес'], k: ['kicks', 'foot', 'Шевеления'], c: ['contractions', 'wave', 'Схватки'], s: ['lists', 'bag', 'Сумка в роддом'], m: ['meds', 'pill', 'Лекарства'] }; return `<div class="chips qk"><button class="chip" data-act="madd">${ic('spark')}Записать событие</button>${('am' + (w < 20 ? 'fql' : w < 28 ? 'bfl' : w < 36 ? 'kbs' : 'cks')).split('').map(k => `<a class="chip" href="#${Q[k][0]}">${ic(Q[k][1])}${Q[k][2]}</a>`).join('')}</div>`; };
function vToday() {
  if (P().status === 'born') return vBorn();
  if (P().status) return vPause();
  if (!P().edd) return vStart();
  const g = ga(), W = cw(g.w), w = WEEKS[W], left = diff(P().edd, today()), [k, tx, sr] = w.n[g.d].split('|'), ag = agenda(), T = 't' + tri(W);
  const todo = TASKS[T].filter(x => !S.lists.chk?.[x[0]]).slice(0, 3);
  return `<section class="pom hero">${ros('left:-120px;top:120px;width:270px')}${ros('right:-130px;top:-60px;width:260px')}${ros('right:-110px;bottom:-110px;width:270px')}<div class="in">
    <div class="hd"><h1>${gaM(g)}</h1>${wmC()}<p>${left > 0 ? `До встречи ${dys(left)}, срок ${dmy(P().edd)}` : left === 0 ? 'Сегодня тот самый день' : `Срок был ${dm(P().edd)}. Малыш скоро будет с вами`}</p><p class="mut">${TRI[tri(W)]}${EM() ? g.w > 1 ? `, идёт ${g.w - 1}-я неделя` : '' : `, идёт ${g.w + 1}-я неделя`}</p>${EM() ? `<p class="mut sm">Акушерский срок: ${gaT(g)}</p>` : g.t >= 14 ? `<p class="mut sm">От зачатия: ${gaC(g)}</p>` : ''}</div>
    ${medal(Math.min(40, g.w), g.w, wimg(W), altW(W), EM() && g.w > 2 ? `Прожито ${wks(g.w - 2)} из 38 от зачатия` : `Прожито ${wks(g.w)} из 40`)}
    <div class="cap"><p class="dis" style="font-size:25px">${w.t}</p><a class="btn sf" href="#baby" data-act="cur">Рассмотреть малыша</a></div></div></section>
  ${g.t >= 287 ? `<section class="sec" style="padding-bottom:0"><div class="in"><div class="al red"><b class="h">${ic('warn')}${g.t >= 294 ? '42 недели' : '41 неделя'}: пора в роддом</b><p>${ty('ВОЗ советует ехать, даже если схваток нет: врач проверит малыша и плаценту.')}</p><button class="btn" data-act="born">Малыш уже родился</button></div></div></section>` : ''}
  ${mileB(g.t)}<section class="rose"><div class="in">${cmp(W)}${quick(W)}</div></section>
  <section class="sec"><div class="in two"><div><h2 style="margin-bottom:12px">${KIND[k]}</h2><p class="note">${ty(tx)}</p><div class="row wrap" style="gap:2px 18px">${src(sr)}</div></div>
    <div><h2 style="margin-bottom:14px">Как вы?</h2><div id="mood">${moodBox()}</div></div></div></section>
  <section class="rose sec"><div class="in two"><div class="gap"><h2>Что происходит на этой неделе</h2><p>${ty(DEEP[W].a)}</p><a class="btn" href="#baby" data-act="deep">Читать подробно</a></div>${Re.box()}</div></section>
  <section class="sec"><div class="in two"><div class="gap"><h2>Скоро</h2>${ag.slice(0, 2).map(ticket).join('') || '<p>Ближайших визитов нет.</p>'}${(m => m ? `<p class="sm mut">Следующая веха: «${m[1]}», ${inD(m[0] - g.t)}</p>` : '')(mileN(g.t))}<a class="tx" href="#visits">Все визиты</a></div>${(b => b ? `<div>${b}</div>` : '')(Ca.medBox())}
    <div><h2 style="margin-bottom:6px">Дела триместра</h2>${todo.length ? todo.map(x => chk(...x)).join('') : '<p>Всё сделано. Можно отдохнуть.</p>'}<a class="tx" href="#lists">Все списки</a></div></div><div class="in" style="margin-top:34px">${Mo.storyT(1)}</div></section>
  ${wordBox()}${foot}`;
}
function vStart() {
  return `<section class="pom start">${ros('left:-120px;top:260px;width:280px')}${ros('right:-120px;top:-70px;width:280px')}<div class="in">
    ${langC()}<div class="gap"><h1>Сорок недель, сорок зёрен</h1><p style="font-size:18px">${ty('Каждую неделю загорается одно зерно, а внутри растёт малыш. Введите дату и посмотрите, какой он сегодня.')}</p></div>
    ${medal(20, 20, wimg(20), altW(20), 'Пример: двадцать недель из сорока')}
    ${dateForm()}</div></section>${wordBox()}${foot}`;
}
const METH = { lmp: 'Последние месячные', edd: 'Дата родов', us: 'Срок по УЗИ', con: 'День зачатия', ivf5: 'ЭКО, эмбрион 5 дней', ivf3: 'ЭКО, эмбрион 3 дня' };
function dateForm(edit) {
  const b = P().base || {}, m = b.m || 'lmp', t = today();
  const lab = { lmp: 'Когда они начались', edd: 'Предполагаемая дата родов', us: 'Когда делали УЗИ', con: 'Дата зачатия', ivf5: 'Дата переноса', ivf3: 'Дата переноса' }[m];
  return `<form id="fdate" data-m="${m}" class="gap" novalidate><label class="f"><span>Что вы знаете точнее всего?</span><select id="dm" name="m">${Object.entries(METH).map(([k, v]) => `<option value="${k}" ${k === m ? 'selected' : ''}>${v}</option>`).join('')}</select></label>
  <label class="f"><span id="dl">${lab}</span><input type="date" id="dd" name="d" value="${b.d || ''}" min="${addD(t, -310)}" max="${addD(t, 290)}"></label>
  <div id="dx">${dExtra(m, b)}</div><p id="de" role="alert" style="color:var(--red);font-weight:500" hidden></p>
  <button class="btn wide">${edit ? 'Сохранить дату' : 'Показать малыша'}</button>${edit ? '' : `<p class="sm mut">${ty('Дату можно поправить в любой момент. Точнее всего срок определяет УЗИ в 11–13 недель.')}</p>`}</form>`;
}
const dExtra = (m, b) => m === 'lmp' ? `<label class="f"><span>Обычная длина цикла, дней</span><input type="number" id="dc" name="c" inputmode="numeric" min="21" max="45" value="${b.c || 28}"></label>` : m === 'us' ? `<div class="f2"><label class="f"><span>Срок, недель</span><input type="number" id="dw" name="w" inputmode="numeric" min="4" max="41" value="${b.w ?? ''}"></label><label class="f"><span>и дней</span><input type="number" id="dq" name="q" inputmode="numeric" min="0" max="6" value="${b.q ?? 0}"></label></div><p class="sm mut">${ty('Впишите акушерский срок: на УЗИ обычно пишут его.')}</p>` : '';
const calcEdd = b => ({ lmp: () => addD(b.d, 280 + (b.c - 28)), edd: () => b.d, us: () => addD(b.d, 280 - (b.w * 7 + b.q)), con: () => addD(b.d, 266), ivf5: () => addD(b.d, 261), ivf3: () => addD(b.d, 263) }[b.m]());

/* после родов: сорок зёрен становятся сорока днями чилли */
function vBorn() {
  const n = Math.max(0, diff(today(), P().born || today())), dn = Math.min(40, n);
  const tip = n < 3 ? 'Первое молоко густое, и его мало. Этого хватает: желудок малыша пока крошечный.' : n < 7 ? 'На третий-пятый день часто хочется плакать без причины. Обычно это проходит само. Побудьте с теми, с кем спокойно.' : n < 14 ? 'Кормите по требованию, 8–12 раз в сутки. Шесть мокрых подгузников в день — знак, что молока достаточно.' : n < 42 ? 'Матка возвращается к прежнему размеру. Поднимайте только малыша, остальное пусть носят другие.' : 'Около шести недель прошло: время показаться врачу и обсудить самочувствие, контрацепцию и нагрузку.';
  return `<section class="pom hero">${ros('left:-120px;top:120px;width:270px')}${ros('right:-120px;bottom:-90px;width:270px')}<div class="in"><div class="hd"><h1>${n ? `Малышу ${dys(n)}` : 'С днём рождения!'}</h1><p>${n <= 40 ? ty('Сорок недель позади. Теперь зёрна отсчитывают сорок дней чилли, вашего времени на отдых.') : 'Чилля позади. Вы прошли огромный путь.'}</p></div>${medal(dn, n < 40 ? dn : -1, 'img/born.webp', 'Рисунок: новорождённый спит', `Прошло ${dys(dn)} из сорока`)}<div class="cap"><a class="btn sf" href="#newborn">Дневник малыша</a><a class="btn ln" href="#letters">Письмо малышу</a></div></div></section>
  ${Ca.bornBox()}
  <section class="sec"><div class="in two"><div><h2 style="margin-bottom:12px">Сейчас важно</h2><p class="note">${ty(tip)}</p></div><div><h2 style="margin-bottom:14px">Как вы?</h2><div id="mood">${moodBox()}</div></div></div></section>
  <section class="rose sec"><div class="in"><a class="al red" style="text-decoration:none;margin-bottom:28px" href="#newborn-help"><b class="h">${ic('warn')}Что-то не так с малышом?</b><p>${ty('Тревожные признаки у новорождённого и телефоны.')}</p></a><h2 style="margin-bottom:12px">Маме сразу к врачу, если</h2><ul class="stp">${AFTER.map(x => `<li>${ty(x)}</li>`).join('')}</ul><p class="sm mut" style="margin:12px 0">${ty('Осложнения возможны в течение года после родов. Говорите врачу, когда вы родили.')} ${src('cdc')}</p>${callBtns()}</div></section>
  <section class="sec"><div class="in">${(b => b ? `<div style="max-width:640px;margin-bottom:30px">${b}</div>` : '')(Ca.medBox())}<div class="tls">${tile('vaccines', 'Прививки', Ca.vacT(), ic('shield'))}${tile('mama', 'Как вы, мама?', 'Два вопроса о настроении', ic('heart'))}${tile('names', 'Имена', Od.nameT(), ic('tag'))}${tile('odat', 'Традиции', 'Чилля, бешик-туй и другие обычаи', ic('cradle'))}</div></div></section><section class="rose sec"><div class="in gap">${Mo.storyT(1)}${Mo.all().some(e => e.k === 'born') ? '' : `<button class="btn lt" data-act="madd" data-k="born" data-d="${P().born || ''}">${ic('star')}Записать, как всё было</button>`}</div></section>${wordBox()}${foot}`;
}
function vPause() {
  const loss = P().status === 'loss';
  return `<section class="sec" style="min-height:70vh"><div class="in gap" style="max-width:640px"><h1 style="font-size:36px">${loss ? 'Нам очень жаль' : 'Календарь на паузе'}</h1>
  <p class="note">${ty(loss ? 'Счётчик остановлен, малыша на экране больше не будет. Записи целы, их видите только вы. Спешить никуда не нужно.' : 'Счётчик остановлен. Записи целы, и вернуться можно в любой момент.')}</p>
  ${loss ? `<p>${ty('Чаще всего причина не в том, что вы сделали или не сделали. Горевать можно столько, сколько нужно, и говорить об этом тоже: с близким, с врачом, с психологом.')}</p><div class="al red"><b class="h">${ic('warn')}Сразу к врачу</b><p>${ty('Если прокладка промокает за час, поднялась температура 38 °C, сильно болит живот, появился неприятный запах выделений или вы теряете сознание.')}</p>${callBtns()}</div>` : ''}
  <div class="row wrap"><button class="btn lt" data-act="resume">Вернуться к календарю</button><a class="btn ln" href="#my-data">Мои данные</a></div>${Re.left()}</div></section>`;
}

/* ---------- «Малыш» ---------- */
const W = () => viewW ?? curW();
function labels(w) {
  const pts = WEEKS[w].l.map(l => { const [x, y] = l.length === 3 ? l : (LAB[w][l[0]] || [.5, .5]); return { x: 9 + x * 82, y: 9 + y * 82, t: l[l.length - 1] }; });
  const Hd = LAB[w]?._, hx = Hd ? 9 + Hd[0] * 82 : -99, hy = Hd ? 9 + Hd[1] * 82 : -99, cost = (c, p) => { const ax = c[2] === 'l' ? 17 : 83, ay = c[3] === 't' ? 13.5 : 86.5, dx = p.x - ax, dy = p.y - ay, k = Math.max(0, Math.min(1, ((hx - ax) * dx + (hy - ay) * dy) / (dx * dx + dy * dy))), near = Math.hypot(ax + dx * k - hx, ay + dy * k - hy); return dx * dx + dy * dy + (near < 17 && Math.hypot(p.x - hx, p.y - hy) > 19 ? 4000 : 0); };
  const C = [[3, 6, 'l', 't'], [97, 6, 'r', 't'], [3, 94, 'l', 'b'], [97, 94, 'r', 'b']]; let best = null;
  const go = (i, used, sum, res) => { if (best && sum >= best[0]) return; if (i === pts.length) { best = [sum, res]; return; } C.forEach((c, j) => { if (!used.includes(j)) { go(i + 1, [...used, j], sum + cost(c, pts[i]), [...res, j]); } }); };
  go(0, [], 0, []);
  let s = '', h = '';
  pts.forEach((p, i) => { const c = C[best[1][i]], lx = c[2] === 'l' ? 17 : 83, ly = c[3] === 't' ? 13.5 : 86.5; s += `<path d="M${lx} ${ly}L${p.x} ${p.y}" style="stroke:var(--onmut)" stroke-width=".35" fill="none"/><circle cx="${p.x}" cy="${p.y}" r="1.300" fill="#fff" style="stroke:var(--s2)" stroke-width=".5"/>`; h += `<span class="lt" style="${c[2] === 'l' ? 'left:0;text-align:left' : 'right:0;text-align:right'};${c[3] === 't' ? 'top:0;min-height:12%;display:flex;align-items:flex-end' : 'bottom:0;min-height:12%;display:flex;align-items:flex-start'}">${ty(p.t)}</span>`; });
  return `<svg class="lb" viewBox="0 0 100 100" aria-hidden="true">${s}</svg>${h}`;
}
const emN = () => EM() ? `<p class="sm mut">${ty('Недели на этом рисунке акушерские.')}</p>` : '';
/* «Что происходит на этой неделе»: рассказ, прежние заметки с источниками, цифра, партнёру, когда звонить, слова */
function deepH(w, N) {
  const d = DEEP[w], li = x => `<li><b>${x[0]}</b><span>${ty(x[1])}</span></li>`, c = CALLS.find(x => w <= x[0]);
  return `<section class="sec" id="deep"><div class="in"><h2>Что происходит на этой неделе</h2><p class="note" style="margin-top:12px">${ty(d.a)}</p><div class="nts" style="margin-top:32px"><div><h3>Малыш</h3><ul class="stp">${d.b.map(li).join('')}</ul><ul>${N('b')}</ul></div><div class="gap"><div><h3>Вы</h3><ul class="stp">${d.m.map(li).join('')}</ul><ul>${N('m')}</ul></div><div><h3>Советы недели</h3><ul>${N('t')}</ul></div></div></div>${EM() ? `<p class="sm mut" style="margin-top:20px">${ty('Недели на этой странице от зачатия, а в советах акушерские: их на две больше.')}</p>` : ''}<p class="sm mut" style="margin-top:12px">${ty('Факты недели: EHD, MedlinePlus, Mayo Clinic, NHS и учебник эмбриологии.')}</p></div></section>
  <section class="rose sec"><div class="in two"><div class="bn"><b>${ty(d.n[0])}</b><p>${ty(d.n[1])}</p></div><div class="gap"><h2>Партнёру</h2><p>${ty(d.p)}</p><a class="tx" href="#partner">Идеи для партнёра</a><div class="al amber"><b class="h">${ic('warn')}Когда звонить врачу</b><p>${ty(c[1])}</p><a class="tx" href="#help">Все тревожные признаки</a></div></div></div></section>
  <section class="pom words">${ros('left:-90px;top:-70px;width:250px')}${ros('right:-100px;bottom:-90px;width:290px')}<div class="in"><p class="mut sm">Слова недели</p><p class="dis">${ty(d.w)}</p></div></section>`;
}
function vBaby() {
  const w = W(), d = WEEKS[w], cur = P().edd && !P().status ? curW() : 0, N = k => d.n.filter(x => x[0] === k).map(x => { const p = x.split('|'); return `<li>${ty(p[1])} ${src(p[2])}</li>`; }).join('');
  return `<section class="pom">${ros('left:-150px;top:90px;width:300px')}${ros('right:-150px;top:240px;width:300px')}<div class="in" style="position:relative;padding-bottom:18px">
    <div class="wk"><button class="icb" data-act="wk" data-d="-1" aria-label="Предыдущая неделя" ${w < 2 ? 'disabled' : ''}>${ic('l')}</button><div><h1 style="font-size:clamp(32px,9vw,46px)">${wkT(w)}</h1><p class="mut">${cap(d.st)}${w === cur ? ', ваша неделя' : ''}</p>${EM() ? `<p class="mut sm">Акушерский срок: ${wks(w)}</p>` : w > 2 ? `<p class="mut sm">От зачатия: ${wks(w - 2)}</p>` : ''}</div><button class="icb" data-act="wk" data-d="1" aria-label="Следующая неделя" ${w > 40 ? 'disabled' : ''}>${ic('r')}</button></div>
    ${wmC()}<div class="vw" id="vw" data-w="${w}" tabindex="0" role="group" aria-label="${esc(altW(w))}. Стрелки влево и вправо поворачивают"><img class="st" src="${wimg(w)}" alt="${esc(altW(w))}" draggable="false"><canvas width="440" height="440" hidden></canvas>${labels(w)}</div>
    <div class="row btw wrap" style="margin:4px 0 10px;gap:8px 12px"><p class="dis" style="font-size:25px;flex:1 1 150px">${d.t}</p><button class="btn ln" data-act="spin" style="flex:none">${ic('turn')}Повернуть</button></div>
    <div class="strip" id="strip" role="group" aria-label="Недели">${WEEKS.slice(1).map((_, i) => `<button data-act="setw" data-w="${i + 1}" ${i + 1 === w ? 'aria-current="true"' : ''} class="${i + 1 === cur ? 'now' : ''}" aria-label="${wkT(i + 1)}"><i style="background-position:${-(i % 7) * 56}px ${-Math.floor(i / 7) * 56}px"></i>${EM() ? i ? i - 1 : '–' : i + 1}</button>`).join('')}</div></div></section>
  <section class="rose"><div class="in row btw wrap">${cmp(w)}<div class="row wrap cmb">${w > 3 && w < 14 ? `<button class="btn lt" data-act="real" style="background:var(--card)">В натуральную величину</button>` : ''}<a class="tx" href="#sizes" data-act="sizes">Все размеры по неделям</a></div></div></section>
  ${deepH(w, N)}
  <section class="sec"><div class="in two"><div class="gap"><h2>Где сейчас матка</h2><p>${ty(uterus(w))}</p></div>${belly(w)}</div></section>
  <section class="rose sec"><div class="in two"><div class="gap"><h2>Когда что закладывается</h2>${emN()}<p>${ty('Яркая часть полосы — самые чувствительные недели, бледная — время, когда орган дозревает.')} ${src('emb')}</p></div>${organs(w)}</div></section>
  <section class="sec"><div class="in two"><div class="gap"><h2>Как растёт вес</h2>${emN()}<p>${ty(w >= 20 ? `В ${w > 40 ? 40 : w} ${pl(Math.min(w, 40), 'неделю', 'недели', 'недель')} половина малышей весит больше ${GROWTH[Math.min(w, 40)][1]} г. У восьми из десяти вес между ${GROWTH[Math.min(w, 40)][0]} и ${GROWTH[Math.min(w, 40)][2]} г.` : 'Нормы ВОЗ удобно сравнивать с 20 недель. Каждый малыш растёт по своей линии, важна она, а не точка.')} ${src('whog')}</p></div><div>${growth(w)}</div></div></section>${foot}`;
}
/* ---------- «Размеры»: все сравнения на одном экране ---------- */
let szY = 0;
const SZN = ['', () => `С ${wkN(7)}-й недели длина от темени до копчика.`, () => `С ${wkN(20)}-й недели рост считают от макушки до пяток, поэтому число сразу больше.`, () => 'Рост от макушки до пяток.'];
const szI = w => { const d = WEEKS[w], cur = P().edd && !P().status && w === curW(); return `<li><a href="#baby" data-act="pick" data-w="${w}"${cur ? ' class="cur"' : ''}><img src="img/c${d.c[0]}.webp" alt="" loading="lazy" width="512" height="512"><span class="sm mut">${wkT(w)}${cur ? ', сейчас' : ''}</span><b>${d.c[2]}</b><span class="nm">${ty(d.len + (d.wt ? ', ' + d.wt : ''))}</span></a></li>`; };
const vSizes = () => head('Размеры по неделям', 'Фрукты и овощи, с которыми удобно сравнить малыша. Числа под названием — его рост и вес, а сами плоды бывают крупнее и мельче.', `<div class="chips">${[1, 2, 3].map(t => `<button class="chip" data-act="jump" data-k="sz-${t}">${t}-й триместр</button>`).join('')}</div>`, ['baby', 'Малыш']) + [1, 2, 3].map(t => `<section class="sec ${t === 2 ? 'rose' : ''}" id="sz-${t}"><div class="in"><h2>${TRI[t]}</h2><p class="mut" style="margin-top:6px">${ty(SZN[t]())}</p><ul class="szl">${WEEKS.map((d, w) => d && d.c[0] && tri(w) === t ? szI(w) : '').join('')}</ul></div></section>`).join('') + foot;
const uterus = w => w < 12 ? 'Она ещё прячется за лобком, поэтому снаружи живот почти не изменился.' : w < 16 ? 'Верх матки поднялся над лобком. Врач может нащупать его рукой.' : w < 20 ? 'Верх матки на полпути между лобком и пупком.' : w < 23 ? 'Верх матки на уровне пупка.' : w < 36 ? `От лобка до верха матки около ${w} сантиметров: в эти месяцы число почти совпадает с неделями.` : w < 38 ? 'Матка на самой высокой точке, под рёбрами. Поэтому тяжело дышать и мучает изжога.' : 'Малыш опускается, и верх матки уходит чуть ниже. Дышать становится легче.';
/* силуэт женщины сбоку: контур собран из опорных точек, живот растёт вместе с b, матка поднимается от лобка к рёбрам */
const cr = (p, k = 1 / 6) => { let s = ''; for (let i = 0; i < p.length - 1; i++) { const a = p[i - 1] || p[i], b = p[i], c = p[i + 1], d = p[i + 2] || c; s += `C${(b[0] + (c[0] - a[0]) * k).toFixed(1)} ${(b[1] + (c[1] - a[1]) * k).toFixed(1)} ${(c[0] - (d[0] - b[0]) * k).toFixed(1)} ${(c[1] - (d[1] - b[1]) * k).toFixed(1)} ${c[0].toFixed(1)} ${c[1].toFixed(1)}`; } return s; };
function belly(w, bare) { /* bare — только силуэт, для альбома */
  const b = w < 10 ? 0 : w < 20 ? (w - 10) / 10 * .36 : w < 36 ? .36 + (w - 20) / 16 * .60 : 1, L = (x, y) => x + (y - x) * b;
  // верх матки: 12 недель у лобка, 20 у пупка, 36 под рёбрами, потом чуть ниже
  const nav = 232, pub = 284, top = w < 12 ? 268 : w < 20 ? 268 - (w - 12) / 8 * 36 : w < 36 ? 232 - (w - 20) / 16 * 52 : w < 38 ? 180 : 187;
  const face = 'M121 14C137 12 149 22 150.500 37C150.700 40.500 150 43 149.800 45.500C151.500 49.500 155.500 54 156.800 57.200C157.400 59 155.600 60 152.600 60.400C152.800 62 154.600 63.200 154.700 65C154.700 66.200 153.300 66.800 152.200 67.200C153.300 68 153.900 69 153.400 70.400C152.900 71.800 151.300 72 150.900 73.400C151.600 75.400 152 77.800 150.600 80.200C148.600 83.600 143.500 84.600 138.500 83.400C135.500 82.700 133.600 82.800 132.800 85';
  const front = [[132.800, 85], [131.500, 95], [135, 105], [146, 117], [158, 131], [L(166, 170), L(147, 149)], [L(164, 172), L(162, 164)], [L(154, 176), L(177, 175)], [L(148, 193), L(194, 184)], [L(149, 214), L(212, 198)], [L(153, 228), nav - 14 * b], [L(157, 229), L(248, 242)], [L(160, 219), L(272, 266)], [L(163, 206), L(302, 296)], [L(168, 199), L(338, 334)], [L(174, 199), L(385, 380)], [L(182, 204), 450]];
  const back = [[46, 450], [54, 392], [60, 340], [L(62, 61), 306], [L(62, 60), 284], [L(67, 65), 262], [L(79, 78), 240], [L(88, 90), 218], [L(89, 91), 196], [85, 172], [81, 148], [82, 126], [89, 109], [98, 97], [101, 84], [100, 74]];
  const body = `${face}${cr(front)}L46 450${cr(back)}C92 60 90 20 121 14Z`, dress = `M96 99C104 111 122 114 138 108.500C141 112 144 115 146 117${cr(front.slice(3))}L46 450${cr(back.slice(0, 13))}C91.500 105 94 102 96 99Z`;
  // рука на пояснице: локоть сзади, ладонь на талии, чтобы не закрывать матку
  const sleeve = [[102, 106], [91, 111], [79, 127], [67, 149], [55, 171], [47, 187], [48, 198], [57, 203], [68, 197], [80, 178], [94, 157], [107, 139], [114, 124], [112, 112], [102, 106]];
  const fore = [[50, 184], [48, 196], [56, 206], [70, 217], [82, 227], [94, 236], [107, 241], [117, 240], [118, 235], [109, 230], [103, 222], [92, 213], [78, 201], [66, 190], [50, 184]];
  const hair = 'M150.500 36C147 32 141 29.500 134 31C133 44 124 53 115 58C110 65 107 74 101 78C96 79 93 76 90 74C80 76 69 69 69 57C69 46 77 39 86 39C89 22 103 11 121 11C138 11 150 22 150.500 36Z';
  const h = 300 - top, cx = L(142, 174) , by = 292, rx = Math.max(13, h * L(.42, .45)), cy = (top + by) / 2 - h * .03, s = Math.min(rx * 2, h) * .97, ro = w > 33 ? 14 : 0;
  const ut = `M${cx} ${top}C${cx + rx * 1.18} ${top} ${cx + rx * 1.2} ${cy + h * .22} ${L(140, 152)} ${by}C${L(136, 146)} ${by + 2} ${L(132, 138)} ${by + 1} ${L(130, 134)} ${by - 5}C${cx - rx * 1.12} ${cy + h * .22} ${cx - rx * 1.2} ${top} ${cx} ${top}Z`;
  const ny = nav - 14 * b + 4, nx = L(153, 229);
  return `<svg class="bel" viewBox="20 0 ${bare ? 262 : 320} 440" ${bare ? 'aria-hidden="true"' : `role="img" aria-label="Схема: женщина сбоку, матка на сроке ${wks(w)}"`}><defs><linearGradient id="wg" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="var(--w3)"/><stop offset=".7" stop-color="var(--w2)"/></linearGradient><linearGradient id="wf" x1="0" y1="0" x2="0" y2="1"><stop offset=".8" stop-color="#fff"/><stop offset="1" stop-color="#000"/></linearGradient><mask id="wm" maskUnits="userSpaceOnUse" x="0" y="0" width="340" height="440"><path d="M0 0h340v440H0z" fill="url(#wf)"/></mask><clipPath id="uc${w}"${ro ? ` transform="rotate(${-ro} ${cx} ${cy})"` : ''}><path d="${ut}"/></clipPath><radialGradient id="ug" cx=".42" cy=".36"><stop offset="0" stop-color="var(--o1)"/><stop offset=".62" stop-color="var(--o2)"/><stop offset="1" stop-color="var(--o3)"/></radialGradient></defs>
  <g mask="url(#wm)"><path d="${body}" style="fill:var(--w1)"/><path d="${dress}" fill="url(#wg)"/><path d="M${fore[0]}${cr(fore)}Z" style="fill:var(--w1)"/><path d="M${sleeve[0]}${cr(sleeve)}Z" style="fill:var(--w5)"/><path d="${hair}" style="fill:var(--w4)"/></g>${bare ? '</svg>' : `
  <path d="${ut}" fill="url(#ug)" stroke="#FFF7F0" stroke-width="5" stroke-linejoin="round"/>
  ${w > 7 ? `<image href="${wimg(w)}" x="${cx - s / 2}" y="${cy - s / 2}" width="${s}" height="${s}"${ro ? ` transform="rotate(${ro} ${cx} ${cy})"` : ''} clip-path="url(#uc${w})"/>` : ''}
  <path d="M${cx + 3} ${top}H268" stroke="currentColor" stroke-width="1.300" stroke-dasharray="5 4"/><text x="336" y="${top - 7}" text-anchor="end">верх матки</text>
  <circle cx="${nx}" cy="${ny}" r="3.200" fill="#fff" stroke="currentColor" stroke-width="1.400"/><text x="${nx + 10}" y="${ny + (Math.abs(ny - top) < 16 ? 16 : 5)}">пупок</text></svg>`}`;
}
const organs = w => `<ul class="org">${ORGANS.map(o => { const p = x => (x - 4) / 36 * 100; return `<li><span>${o[0]}</span><span class="tr" title="${o[0]}: чувствительный период с ${num(o[1])} до ${num(o[2])} недель"><i class="b" style="left:${p(o[1])}%;right:${100 - p(o[3])}%"></i><i class="a" style="left:${p(o[1])}%;width:${p(o[2]) - p(o[1])}%"></i>${w >= 4 ? `<i class="n" style="left:${p(Math.min(w + .5, 40))}%"></i>` : ''}</span></li>`; }).join('')}<li aria-hidden="true"><span></span><span class="row btw sm mut"><span>4</span><span>13</span><span>22</span><span>31</span><span>40 нед.</span></span></li></ul>`;
function growth(w) {
  return `<p class="rd" id="grd">${w >= 20 ? growT(Math.min(w, 40)) : 'Проведите пальцем по графику'}</p><svg class="ch" id="gch" data-w="${w}" height="250" role="img" aria-label="Вес плода по неделям, нормы ВОЗ"></svg><details><summary>Таблица по неделям</summary><table class="tb"><thead><tr><th>Недели</th><th>10 %</th><th>середина</th><th>90 %</th></tr></thead><tbody>${Object.entries(GROWTH).map(([k, v]) => `<tr><td>${k}</td>${v.map(x => `<td>${x}</td>`).join('')}</tr>`).join('')}</tbody></table><p class="sm mut">Граммы. Средние 80 % малышей попадают между крайними столбцами.</p></details>`;
}
const growT = k => `${wks(+k)}: ${GROWTH[k][1]} г, обычно ${GROWTH[k][0]}–${GROWTH[k][2]} г`;
function drawGrowth() {
  const s = $('#gch'); if (!s) return; const B = s.clientWidth, H = 250, L = 34, R = 10, T = 12, M = 26, x = k => L + (k - 20) / 20 * (B - L - R), y = v => T + (1 - v / 4500) * (H - T - M); s.setAttribute('viewBox', `0 0 ${B} ${H}`);
  const K = Object.keys(GROWTH).map(Number), line = i => K.map((k, j) => (j ? 'L' : 'M') + x(k).toFixed(1) + ' ' + y(GROWTH[k][i]).toFixed(1)).join('');
  const w = +s.dataset.w, show = k => { const g = $('.mk', s); if (g) g.innerHTML = `<path class="x" d="M${x(k)} ${T}V${H - M}"/><circle class="pt" cx="${x(k)}" cy="${y(GROWTH[k][1])}" r="6"/>`; };
  s.innerHTML = [0, 1, 2, 3, 4].map(v => `<path class="g" d="M${L} ${y(v * 1000)}H${B - R}"/><text x="${L - 8}" y="${y(v * 1000) + 4}" text-anchor="end">${v}</text>`).join('') + `<text x="0" y="${T - 1}">кг</text>` + [20, 25, 30, 35, 40].map(k => `<text x="${x(k)}" y="${H - 6}" text-anchor="middle">${k}</text>`).join('') +
    `<path class="bn" d="${line(2)}${K.slice().reverse().map(k => 'L' + x(k).toFixed(1) + ' ' + y(GROWTH[k][0]).toFixed(1)).join('')}Z"/><path class="ln" d="${line(1)}"/><g class="mk"></g>`;
  if (w >= 20) show(Math.min(w, 40));
  s.onpointermove = s.onpointerdown = e => { const r = s.getBoundingClientRect(), k = Math.max(20, Math.min(40, Math.round(20 + (e.clientX - r.left - L) / (B - L - R) * 20))); show(k); $('#grd').textContent = growT(k); };
}
/* поворот малыша: 30 кадров по 12 градусов на одном листе */
const sheets = {};
function tieLabels() {
  const el = $('#vw'); if (!el) return; const R0 = el.getBoundingClientRect(), pc = v => v / R0.width * 100;
  $$('.lt', el).forEach((t, i) => { const g = document.createRange(); g.selectNodeContents(t); const r = g.getBoundingClientRect(), c = $$('.lb circle', el)[i], p = $$('.lb path', el)[i], x = +c.getAttribute('cx'), y = +c.getAttribute('cy'), x0 = pc(r.left - R0.left), x1 = pc(r.right - R0.left), top = pc(r.top - R0.top) < 50; p.setAttribute('d', `M${Math.max(x0 + 1.5, Math.min(x1 - 1.5, x))} ${top ? pc(r.bottom - R0.top) + 1.2 : pc(r.top - R0.top) - 1}L${x} ${y}`); });
}
function bindSpin() {
  const el = $('#vw'); if (!el) return; tieLabels(); document.fonts?.ready.then(tieLabels); const w = +el.dataset.w, cv = $('canvas', el), im = $('img.st', el), cx = cv.getContext('2d'); let ang = 0, vel = 0, drag = null, raf = 0, img = null, auto = 0;
  const load = () => sheets[w] ||= new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => { delete sheets[w]; no(); }; i.src = `img/s${pad(w)}.webp`; });
  const draw = () => { if (!img) return; const k = ((Math.round(ang / 12) % 30) + 30) % 30, rest = !k && !drag && !raf; if (!rest) { cx.clearRect(0, 0, 440, 440); cx.drawImage(img, k % 6 * 440, Math.floor(k / 6) * 440, 440, 440, 0, 0, 440, 440); } cv.hidden = rest; im.style.visibility = rest ? '' : 'hidden'; el.classList.toggle('turn', !rest); };
  const tick = t => { if (!el.isConnected) return; if (auto) { const f = Math.min(1, (t - auto) / 3600); ang = 360 * (f < .5 ? 2 * f * f : 1 - (2 - 2 * f) ** 2 / 2); if (f === 1) { ang = 0; auto = 0; } } else { ang += vel; vel *= .94; if (Math.abs(vel) < .12) { vel = 0; const m = ((ang % 360) + 540) % 360 - 180; if (Math.abs(m) < 26) ang -= m * .2; if (Math.abs(m) < 1.5) ang = 0; else if (Math.abs(m) < 26) { raf = requestAnimationFrame(tick); draw(); return; } } } raf = auto || vel ? requestAnimationFrame(tick) : 0; draw(); };
  const start = () => { if (!raf) raf = requestAnimationFrame(tick); };
  const ready = async () => { try { img = await load(); return true; } catch { toast('Не удалось загрузить поворот. Проверьте интернет'); return false; } };
  el.onpointerdown = e => { drag = { x: e.clientX, y: e.clientY, a: ang, on: false, l: e.clientX }; auto = 0; vel = 0; ready().then(draw); };
  el.onpointermove = e => { if (!drag) return; const dx = e.clientX - drag.x; if (!drag.on) { if (Math.abs(dx) < 6) return; drag.on = true; try { el.setPointerCapture(e.pointerId); } catch {} } ang = drag.a + dx * .75; vel = (e.clientX - drag.l) * .6; drag.l = e.clientX; draw(); };
  el.onpointerup = el.onpointercancel = () => { if (!drag) return; const on = drag.on; drag = null; if (on && img) start(); else draw(); };
  el.onkeydown = e => { const d = { ArrowLeft: -12, ArrowRight: 12 }[e.key]; if (!d) return; e.preventDefault(); ready().then(() => { ang += d; draw(); }); };
  el.spin = () => ready().then(ok => { if (!ok) return; if (matchMedia('(prefers-reduced-motion:reduce)').matches) { ang += 60; draw(); return; } auto = performance.now(); start(); });
  const nx = new Image(); nx.src = wimg(cw(w + 1));
}

/* ---------- «Календарь» ---------- */
const head = (t, sub, extra = '', back) => `<section class="pom hd2">${ros('right:-90px;top:-80px;width:240px')}<div class="in">${back ? `<a class="bk" href="#${back[0]}">${ic('l')}${back[1]}</a>` : ''}<div><h1 style="font-size:clamp(34px,9vw,46px)">${t}</h1>${sub ? `<p class="mut" style="margin-top:8px">${ty(sub)}</p>` : ''}</div>${extra}</div></section>`;
const seg = c => `<div class="seg">${[['calendar', 'Месяц'], ['moments', 'События'], ['visits', 'Визиты'], ['stages', 'Этапы']].map(x => `<a href="#${x[0]}" ${x[0] === c ? 'aria-current="page"' : ''}>${x[1]}</a>`).join('')}</div>`;
const needDate = `<section class="sec"><div class="in gap"><p class="note">${ty('Введите дату последних месячных или срок по УЗИ, и календарь посчитает всё остальное.')}</p><a class="btn" href="#today">Ввести дату</a></div></section>`;
const evs = d => { const r = []; if (P().edd && !loss()) VISITS.forEach(v => { if (v.rh && P().rh !== '-') return; const p = S.visits.at?.[v.id]?.date; if (p ? p === d : winOf(v)[0] === d) r.push({ id: v.id, t: v.t, time: S.visits.at?.[v.id]?.time, start: !p }); }); Mo.shown().forEach(e => { if (e.d === d) r.push({ id: e.id, t: e.t, time: e.tm, own: 1, e }); }); return r; };
function vCalendar() {
  const t = today(); calD ||= t; calM ||= calD.slice(0, 7); const [y, m] = calM.split('-').map(Number), first = new Date(y, m - 1, 1), off = (first.getDay() + 6) % 7, n = new Date(y, m, 0).getDate(); let c = '<span></span>' + ['пн', 'вт', 'ср', 'чт', 'пт', 'сб', 'вс'].map(x => `<span class="wd">${x}</span>`).join('');
  for (let r = 0; r < Math.ceil((off + n) / 7); r++) { const mon = iso(new Date(y, m - 1, 1 - off + r * 7)), gw = ga(addD(mon, 3)); c += `<span class="wn">${gw && gw.w >= 0 && gw.w <= 42 && wkN(gw.w) >= 0 && !P().status ? wkN(gw.w) : ''}</span>`;
    for (let i = 0; i < 7; i++) { const d = addD(mon, i), inM = d.slice(0, 7) === calM, g = ga(d), k = !g || g.t < 0 || g.t > 294 || P().status ? 't0' : 't' + tri(g.w), e = evs(d); c += inM ? `<button data-act="day" data-d="${d}" class="${k}${d === t ? ' now' : ''}${d === P().edd && !loss() ? ' due' : ''}${e.some(q => !q.own) ? ' ev' : ''}${e.some(q => q.own) ? ' mo' : ''}" aria-pressed="${d === calD}" aria-label="${esc(tr(dm(d)))}${e.length ? ', ' + e.map(q => esc(q.own ? q.t : tr(q.t))).join(', ') : ''}" data-noatt>${D(d).getDate()}</button>` : '<span class="out"></span>'; } }
  const g = ga(calD), E = evs(calD), day = S.days[calD];
  return head('Календарь', '', loss() ? '' : seg('calendar')) + `<section class="sec"><div class="in two"><div><div class="row btw" style="margin-bottom:10px"><button class="icb" data-act="mon" data-d="-1" aria-label="Предыдущий месяц">${ic('l')}</button><h2 style="font-size:25px">${MONN[m - 1]} ${y}</h2><button class="icb" data-act="mon" data-d="1" aria-label="Следующий месяц">${ic('r')}</button></div><div class="cal">${c}</div>${P().edd && !P().status ? `<p class="sm mut" style="margin-top:12px">${ty(EM() ? 'Слева — срок от зачатия в полных неделях. Чем темнее клетка, тем позже триместр. Точка — визит, зёрнышко — ваше событие.' : 'Слева — срок в полных неделях. Чем темнее клетка, тем позже триместр. Точка — визит, зёрнышко — ваше событие.')}</p>` : ''}</div>
  <div class="gap"><h2>${cap(WDL[D(calD).getDay()])}, ${dm(calD)}</h2>${calD === P().edd && !loss() ? '<p class="note">Предполагаемая дата родов</p>' : g && g.t >= 0 && g.t <= 294 && !P().status ? `<p class="note">${gaM(g)}</p>` : ''}
  ${E.map(e => e.own ? `<button class="tick" data-act="mopen" data-id="${esc(e.id)}"><span class="dt">${Mo.icon(e.e)}</span><span class="bd"><b translate="no">${esc(e.t)}</b><span class="mut sm">${e.time ? 'В ' + esc(e.time) : 'Открыть'}</span>${e.e.p?.length ? `<span class="phr">${e.e.p.map(p => Mo.img(p)).join('')}</span>` : ''}</span></button>` : `<button class="tick" data-act="visit" data-id="${e.id}"><span class="dt">${ic('cal')}</span><span class="bd"><b>${esc(e.t)}</b><span class="mut sm">${e.time ? 'В ' + esc(e.time) : e.start ? 'С этого дня пора записываться' : 'Подробнее'}</span></span></button>`).join('')}
  ${day?.m !== undefined ? `<p class="mut">Настроение: ${MOODS[day.m][0].toLowerCase()}${day.s?.length ? '. ' + day.s.map((i, k) => k ? SYMPTOMS[i].toLowerCase() : SYMPTOMS[i]).join(', ') : ''}</p>` : ''}${E.length ? '' : '<p class="mut">На этот день ничего не записано.</p>'}
  <div class="row wrap"><button class="btn" data-act="madd">${ic('plus')}Записать событие</button>${loss() ? '<a class="tx" href="#moments">Все события</a>' : ''}</div></div></div></section>${P().edd ? '' : needDate}`;
}
function vVisits() {
  if (!P().edd) return head('Визиты', 'Восемь визитов и обследования по протоколу Минздрава Узбекистана и советам ВОЗ.', seg('visits')) + needDate;
  const t = today(), li = [...VISITS.filter(v => !v.rh || P().rh === '-').map(v => { const p = S.visits.at?.[v.id], [a, b] = winOf(v); return { id: v.id, t: v.t, k: p?.date || a, a, b, p, done: S.visits.done?.[v.id], cur: a <= t && b >= t, late: b < t }; }), ...Mo.all().filter(e => e.k === 'med' || e.k === 'uzi').map(e => ({ id: e.id, own: 1, t: e.t, k: e.d, a: e.d, b: e.d, p: { date: e.d, time: e.tm }, done: e.d < t, cur: e.d === t }))].sort((x, y) => x.k < y.k ? -1 : 1);
  return head('Визиты', 'Восемь визитов и обследования по протоколу Минздрава Узбекистана и советам ВОЗ. Ваш врач может назначить иначе.', seg('visits')) + `<section class="sec"><div class="in" style="max-width:760px"><ul class="vis">${li.map(v => `<li class="${v.done ? 'done' : v.cur ? 'cur' : ''}"><span class="mk"><i aria-hidden="true"></i></span><button data-act="${v.own ? 'mopen' : 'visit'}" data-id="${esc(v.id)}"><b${v.own ? ' translate="no"' : ''}>${esc(v.t)}</b><span class="mut sm">${v.done ? 'Сделано' + (v.p?.date ? ', ' + dm(v.p.date) : '') : v.p?.date ? `${dm(v.p.date)}${v.p.time ? ', ' + esc(v.p.time) : ''}` : v.a === v.b ? dm(v.a) : span(v.a, v.b)}${!v.done && v.cur ? '. Сейчас самое время' : !v.done && v.late ? '. Отметьте, если были' : ''}</span></button></li>`).join('')}</ul>
  <div class="row wrap" style="margin-top:22px"><button class="btn" data-act="madd" data-k="med">${ic('plus')}Добавить приём</button><button class="btn ln" data-act="ics" id="ics" hidden>${ic('cal')}В календарь телефона</button></div></div></section>${foot}`;
}
function vStages() {
  const c = P().edd && !P().status ? ga().w : -1;
  return head('Этапы', 'Три триместра, роды и первые сорок дней.', seg('stages')) + STAGES.map((s, i) => `<section class="sec ${i % 2 ? 'rose' : ''}"><div class="in stg">${s.wk ? `<div class="pic"><img src="${wimg(s.wk)}" alt="${esc(altW(s.wk))}" loading="lazy"></div>` : `<div class="pic" style="background:none;display:grid;place-items:center"><img src="img/f50.webp" alt="" loading="lazy" style="width:78%;height:78%"></div>`}<div class="gap"><div><h2>${s.t}</h2><p class="mut">${s.w}${s.from !== undefined && c >= s.from && c < s.to && s.wk ? '. Вы сейчас здесь' : ''}</p></div>${s.baby ? `<p><b>Малыш.</b> ${ty(s.baby)}</p><p><b>Вы.</b> ${ty(s.you)}</p>` : ''}${s.steps ? `<ul class="stp">${s.steps.map(x => `<li><b>${x[0]}</b>${ty(x[1])}</li>`).join('')}</ul>` : ''}${TASKS[s.id] ? `<details ${c >= s.from && c < s.to ? 'open' : ''}><summary>Что сделать</summary>${TASKS[s.id].map(x => chk(...x)).join('')}</details>` : ''}${s.id === 'b' ? `<a class="btn" href="#contractions">${ic('wave')}Таймер схваток</a>` : ''}</div></div></section>`).join('') + foot;
}
function visitSheet(id) {
  const o = VISITS.find(x => x.id === id), v = o; if (!o) return; const p = S.visits.at?.[id] || {}, dn = S.visits.done?.[id];
  sheet(`<h2>${esc(o.t)}</h2>${v ? `<p class="mut">${span(...winOf(v))}</p><ul class="stp">${v.what.map(x => `<li>${ty(x)}</li>`).join('')}</ul><p>${ty(v.tip)} ${src(v.src)}</p>` : ''}
  <form id="fvis" data-id="${id}" class="gap"><div class="f2"><label class="f"><span>Дата</span><input type="date" id="vd" name="date" value="${p.date || ''}"></label><label class="f"><span>Время</span><input type="time" id="vt" name="time" value="${esc(p.time || '')}"></label></div><label class="f"><span>Заметка: адрес, врач, результаты</span><textarea id="vn" name="note">${esc(S.visits.note?.[id])}</textarea></label>
  <label class="chk"><input type="checkbox" name="done" id="vk" ${dn ? 'checked' : ''}><span>Сделано</span><i></i></label><button class="btn wide">Сохранить</button></form><a class="tx" href="#labs">${ic('tube')}Добавить результат анализа</a>`);
}

/* ---------- «Советы» ---------- */
const tile = (h, t, d, pic, big) => `<a class="tl ${big ? 'hi' : ''}" href="#${h}"><span class="pc">${pic}</span><span><b>${t}</b><span class="mut sm">${ty(d)}</span></span></a>`;
const fr = i => `<img src="img/f${i}.webp" alt="" loading="lazy">`;
function vTips() {
  if (loss()) return head('Поддержка', 'Здесь только то, что может пригодиться сейчас.') + `<section class="sec"><div class="in tls">${tile('help', 'Когда к врачу', 'Признаки, при которых нужна помощь', ic('warn'), 1)}${tile('calm', 'Дыхание', 'Несколько спокойных минут', ic('calm'))}${tile('letters', 'Написать', 'Письмо, которое увидите только вы', ic('pen'))}${tile('doctor', 'К врачу', 'Вопросы, чтобы не забыть', ic('doc'))}</div></section>`;
  const g = P().edd && !P().status ? ga() : null, tp = g ? WEEKS[cw(g.w)].n.filter(x => x[0] === 't').map(x => x.split('|')) : [];
  return head('Советы', 'Источник указан у каждого тревожного признака и почти у всех советов недели.') + `<section class="sec"><div class="in gap">${tp.length ? `<div style="margin-bottom:26px"><h2 style="margin-bottom:6px">На этой неделе</h2><ul class="stp">${tp.map(x => `<li><span>${ty(x[1])}</span>${src(x[2])}</li>`).join('')}</ul></div>` : ''}<div class="tls">
  ${tile('help', 'Тревожные признаки', 'Когда звонить врачу, а когда вызывать скорую', ic('warn'), 1)}${tile('food', 'Что можно есть', 'Плов, курт, суши, кофе: 42 продукта', fr(50))}${tile('move', 'Движение', 'Сколько, что подходит и когда остановиться', ic('walk'))}${tile('relief', 'Что поможет', 'Тошнота, изжога, спина, бессонница', ic('heart'))}${tile('calm', 'Спокойствие', 'Дыхание и мышцы тазового дна', ic('calm'))}${tile('myths', 'Мифы и приметы', 'Обвитие, изжога и волосы, чилля', ic('lens'))}${tile('odat', 'Традиции', 'Чилля, бешик-туй, исирик: смысл и польза', ic('cradle'))}${tile('names', 'Имена', Od.nameT(), ic('tag'))}${tile('newborn-help', 'Первые дни малыша', 'Тревожные признаки и безопасный сон', ic('star'))}${tile('vaccines', 'Прививки', Ca.vacT(), ic('shield'))}${tile('partner', 'Партнёру', 'Чем помочь на каждом этапе', ic('two'))}</div></div></section>${foot}`;
}
const FS = { ok: ['Можно', 'ok'], care: ['С оговоркой', 'bang'], no: ['Лучше не надо', 'x'] };
const foodL = () => { const q = foodQ.trim().toLowerCase().replace(/ё/g, 'е'), hit = s => (' ' + s.toLowerCase().replace(/ё/g, 'е').replace(/[^а-яa-z0-9]+/g, ' ')).includes(' ' + q), l = FOODS.filter(f => (!foodF || f[1] === foodF) && (!q || hit(f[0]) || hit(f[2]))); return l.map(f => `<li><span class="s ${f[1]}">${ic(FS[f[1]][1])}</span><span><b>${f[0]}</b> <span class="sm mut">${FS[f[1]][0].toLowerCase()}</span><br>${ty(f[2])}</span></li>`).join('') || `<li style="display:block">${ty('Такого продукта в списке нет. Правило простое: мясо, рыбу и яйца готовить до конца, молочное брать пастеризованное, овощи мыть.')}</li>`; };
const vFood = () => head('Что можно есть', 'Продукты с нашего стола. Основа — советы NHS и ВОЗ.', '', ['tips', 'Советы']) + `<section class="sec"><div class="in gap" style="max-width:760px"><label class="srch">${ic('find')}<input type="search" id="fq" placeholder="Найти продукт" value="${esc(foodQ)}" aria-label="Найти продукт"></label><div class="chips">${[['', 'Все'], ...Object.entries(FS).map(([k, v]) => [k, v[0]])].map(x => `<button class="chip" data-act="ff" data-k="${x[0]}" aria-pressed="${foodF === x[0]}">${x[1]}</button>`).join('')}</div><ul class="fd" id="food">${foodL()}</ul></div></section>${foot}`;
const pairs = (t, sub, a, extra = '') => head(t, sub, '', ['tips', 'Советы']) + `<section class="sec"><div class="in gap" style="max-width:760px"><ul class="stp">${a.map(x => `<li><b>${x[0]}</b>${ty(x[1])}</li>`).join('')}</ul>${extra}</div></section>${foot}`;
const vMove = () => pairs('Движение', 'При обычной беременности активность полезна и вам, и малышу. Если были осложнения, спросите врача.', MOVE, `<p>${src('uz')} ${src('acog')} ${src('nhs')}</p>`);
const vRelief = () => pairs('Что поможет', 'Простые вещи, с которых стоит начать. Лекарства подбирает врач.', RELIEF, `<p>${src('who')} ${src('nhs')}</p><a class="btn" href="#help">Когда это уже не норма</a>`);
const vMyths = () => head('Мифы и приметы', 'Что правда, что нет и где обычай мудрее, чем кажется.', '', ['tips', 'Советы']) + `<section class="sec"><div class="in" style="max-width:760px"><ul class="my">${MYTHS.map(m => `<li><h2 style="font-size:21px;line-height:1.2">${ty(m[0])}</h2><span class="v ${/Нет|Опасно/.test(m[1]) ? 'bad' : /Можно|Мудро|Не нужно/.test(m[1]) ? 'good' : ''}">${m[1]}</span><p>${ty(m[2])}</p></li>`).join('')}</ul></div></section>${foot}`;
const vPartner = () => head('Партнёру', 'Покажите эту страницу тому, кто рядом. Здесь не лозунги, а дела.', '', ['tips', 'Советы']) + PARTNER.map((p, i) => `<section class="sec ${i % 2 ? 'rose' : ''}"><div class="in" style="max-width:760px"><h2 style="margin-bottom:6px">${p[0]}</h2><ul class="stp">${p[1].map(x => `<li>${ty(x)}</li>`).join('')}</ul></div></section>`).join('') + foot;

/* ---------- спокойствие ---------- */
const vCalm = () => head('Спокойствие', '', '', ['tips', loss() ? 'Поддержка' : 'Советы']) + `<section class="sec"><div class="in two"><div class="br"><div class="orb" id="orb"><i></i><span id="ot">Вдох<br>и выдох</span></div><div class="chips" id="bm" role="group" aria-label="Сколько минут" style="margin:0;padding:0">${[1, 3, 5].map(x => `<button class="chip" data-act="bmin" data-m="${x}" aria-pressed="${x === 1}">${x} мин</button>`).join('')}</div><button class="btn" data-act="breathe" id="bb">Начать дыхание</button></div>
  <div class="gap"><h2>Вдох на 4, выдох на 6</h2><p>${ty('Длинный выдох замедляет пульс и помогает телу расслабиться. Сядьте удобно, одну руку положите на живот. Если закружится голова, дышите как обычно.')}</p><p>${loss() ? '' : ty('Эта же техника пригодится в схватках.')}</p></div></div></section>
  <section class="rose sec" ${loss() ? 'hidden' : ''}><div class="in two"><div class="gap"><h2>Мышцы тазового дна</h2><p>${ty('Представьте, что удерживаете мочу и газы одновременно: подтяните мышцы внутрь и вверх. Живот, ягодицы и дыхание остаются свободными.')}</p><p>${ty('NHS советует три подхода по восемь сжатий в день. Это снижает риск подтекания мочи до и после родов.')}</p></div><div class="br"><div class="orb" id="kor" style="width:210px;height:210px"><i></i><span id="kt" style="font-size:21px">8 раз<br>по 5 секунд</span></div><button class="btn" data-act="kegel" id="kb">Начать подход</button></div></div></section>${loss() ? '' : wordBox()}${foot}`;
let brT = 0, brM = 1;
function stopBr() { cancelAnimationFrame(brT); brT = 0; }
function runOrb(orb, txt, btn, label, phases, total, end) {
  stopBr(); const cyc = phases.reduce((a, p) => a + p[1], 0), o = $(orb + ' i'), s = $(txt); if (!o) return; let t0 = 0; $(btn).textContent = 'Остановить'; $(btn).dataset.on = 1;
  const f = t => { if (!o.isConnected) return; t0 ||= t; const e = (t - t0) / 1000; if (e >= total) { s.innerHTML = end; o.style.transform = 'scale(.55)'; $(btn).textContent = label; delete $(btn).dataset.on; stopBr(); return; } let x = e % cyc; for (const p of phases) { if (x < p[1]) { const k = x / p[1], z = k * k * (3 - 2 * k); o.style.transform = `scale(${p[2] + (p[3] - p[2]) * z})`; const h = `${p[0]}<br>${Math.ceil(p[1] - x)}`; if (s.innerHTML !== h) s.innerHTML = h; break; } x -= p[1]; } brT = requestAnimationFrame(f); };
  brT = requestAnimationFrame(f);
}

/* ---------- тревожные признаки ---------- */
const em = () => P().em || '103';
const tel = (n, t, c = '') => `<a class="btn ${c}" href="tel:${esc(String(n).replace(/[^\d+]/g, ''))}">${ic('phone')}${t}: ${esc(n)}</a>`;
/* при зуде нужен роддом или врач, а не скорая; если их телефонов нет, остаётся горячая линия Минздрава */
const callBtns = k => k === 'Зуд' ? `<div class="row wrap">${P().hos ? tel(P().hos, 'Роддом') : ''}${P().doc ? tel(P().doc, 'Врач', P().hos ? 'ln' : '') : ''}${P().hos || P().doc ? '' : tel('1003', 'Горячая линия Минздрава')}</div>` : `<div class="row wrap">${tel(em(), 'Скорая')}${P().hos ? tel(P().hos, 'Роддом', 'ln') : ''}${P().doc ? tel(P().doc, 'Врач', 'ln') : ''}</div>`;
const LV = { red: ['Сейчас: врач или скорая', 'warn'], amber: ['Сегодня: позвоните врачу', 'phone'], green: ['Обычно это норма', 'ok'] };
const signG = l => `<section class="sg ${l}" id="sg-${l}"><h2>${ic(LV[l][1])}${LV[l][0]}</h2><ul>${SIGNS.filter(s => s.lvl === l).map(s => `<li><b>${ty(s.t)}</b><p>${ty(s.d)} ${src(s.src)}</p></li>`).join('')}</ul></section>`;
const vHelp = () => loss() ? head('Когда к врачу', 'Если что-то кажется не так, этого достаточно, чтобы позвонить.', callBtns()) + `<section class="sec"><div class="in" style="max-width:860px"><ul class="stp">${['Прокладка промокает за час, выходят крупные сгустки', 'Температура 38 °C и выше', 'Сильная боль в животе', 'Выделения с неприятным запахом', 'Обморок, сильная слабость', 'Боль в груди, трудно дышать', 'Одна нога болит, отекла, покраснела', 'Мысли навредить себе: не оставайтесь одна и звоните прямо сейчас'].map(x => `<li>${ty(x)}</li>`).join('')}</ul>${src('cdc')}</div></section>` : head('Тревожные признаки', P().status === 'born' ? 'Если чувствуете, что что-то не так, этого достаточно, чтобы позвонить. Скажите, сколько дней прошло после родов.' : 'Если чувствуете, что что-то не так, этого достаточно, чтобы позвонить. Скажите, что беременны, и назовите срок.', `${callBtns()}${P().edd && !P().status ? `<p>Ваш срок: <b>${gaT(ga())}</b></p>` : ''}<div class="chips">${[...(P().status === 'born' ? [['nb', 'Малыш'], ['after', 'Мама']] : [['red', 'Сейчас'], ['amber', 'Сегодня'], ['green', 'Обычно норма'], ['after', 'После родов']])].map(x => `<button class="chip" data-act="jump" data-k="sg-${x[0]}">${x[1]}</button>`).join('')}</div>`) + `<div id="sgl">${P().status === 'born' ? Ca.nbSec() : signG('red') + signG('amber') + signG('green')}</div>
  <section class="rose sec" id="sg-after"><div class="in" style="max-width:860px"><h2>После родов, в течение года</h2><p style="margin:8px 0">К врачу сразу, если:</p><ul class="stp">${AFTER.map(x => `<li>${ty(x)}</li>`).join('')}</ul>${src('cdc')}</div></section>
  <section class="sec"><div class="in gap" style="max-width:860px"><h2>Телефоны</h2><p>${ty('103 — скорая помощь в Узбекистане, работает и единый номер 112. Горячая линия Минздрава: 1003, круглосуточно. В другой стране впишите свой номер.')}</p><a class="btn lt" href="#my-data">Записать телефоны врача и роддома</a></div></section>`;

/* ---------- «Дневник» ---------- */
const lastK = () => { const k = S.kicks.log?.[0]; return k ? `${cap(dayW(iso(new Date(k.s))))}: ${k.n} за ${Math.max(1, Math.round((k.e - k.s) / 6e4))} мин` : 'Привычный ритм малыша, с 28 недель'; };
const dayW = d => { const n = diff(today(), d); return n === 0 ? 'сегодня' : n === 1 ? 'вчера' : dm(d); };
function vDiary() {
  if (loss()) return head('Дневник') + `<section class="sec"><div class="in two"><div><h2 style="margin-bottom:14px">Как вы сегодня?</h2><div id="mood">${moodBox()}</div></div><div class="gap"><label class="f"><span>Заметка дня</span><textarea id="dn" data-daynote>${esc(S.days[today()]?.n)}</textarea></label></div></div></section><section class="rose sec"><div class="in tls">${tile('letters', 'Письма', 'Их видите только вы', ic('pen'))}${Mo.storyT()}${tile('meds', 'Лекарства', Ca.medTile(), ic('pill'))}${tile('labs', 'Анализы', 'Впишите цифры и узнайте, что они значат', ic('tube'))}${tile('doctor', 'К врачу', 'Вопросы и записи', ic('doc'))}</div></section>`;
  const bw = S.body.w?.[0], bp = S.body.bp?.[0], q = (S.lists.q || []).filter(x => !x.done).length, bag = BAG.flatMap(b => b[1]), bd = bag.filter(x => S.lists.chk?.[x[0]]).length;
  return head('Дневник', 'Всё, что пригодится вам и врачу.') + `<section class="sec"><div class="in gap"><div class="tls">
  ${P().status === 'born' ? tile('newborn', 'Дневник малыша', 'Кормления, сон, подгузники, вес', ic('cradle'), 1) : ''}${tile('labs', 'Анализы', X.tileT(), '<img src="img/lab.webp" alt="" loading="lazy">', 1)}${Mo.storyT()}${tile('meds', 'Лекарства и витамины', Ca.medTile(), ic('pill'))}${Re.tile()}${tile('album', 'Живот по неделям', Mo.belly().length ? `${Mo.belly().length} фото` : 'Один снимок в месяц, и виден весь путь', ic('bel'))}${tile('kicks', 'Шевеления', S.kicks.now ? 'Счёт идёт. Вернуться' : lastK(), ic('foot'))}${tile('contractions', 'Схватки', S.contr.now ? 'Схватка идёт' : 'Таймер посчитает длину и промежутки', ic('wave'))}${tile('body', 'Вес и давление', [bw && num(bw.v) + ' кг', bp && bp.s + ' на ' + bp.di].filter(Boolean).join(', ') || 'Записывайте раз в неделю', ic('scale'))}${tile('letters', 'Письма малышу', S.letters.l?.length ? `${S.letters.l.length} ${pl(S.letters.l.length, 'запись', 'записи', 'записей')}` : 'Мысли и важные дни', ic('pen'))}${tile('lists', 'Списки', `Сумка в роддом: ${bd} из ${bag.length}`, ic('bag'))}${tile('doctor', 'К врачу', q ? `${q} ${pl(q, 'вопрос', 'вопроса', 'вопросов')} и сводка` : 'Вопросы и готовая сводка', ic('doc'))}</div></div></section>
  <section class="rose sec"><div class="in two"><div><h2 style="margin-bottom:14px">Самочувствие сегодня</h2><div id="mood">${moodBox()}</div><div class="row wrap" id="sym" style="gap:8px;margin-top:20px">${symB()}</div><div id="symh" aria-live="polite">${symH()}</div></div><div class="gap"><label class="f"><span>Заметка дня</span><textarea id="dn" data-daynote>${esc(S.days[today()]?.n)}</textarea></label><p class="f">Последние две недели</p>${mood14()}</div></div></section>${foot}`;
}
const symB = () => SYMPTOMS.map((s, i) => `<button class="chip" data-act="sym" data-i="${i}" aria-pressed="${!!S.days[today()]?.s?.includes(i)}">${s}</button>`).join('');
const symH = () => { const t = (S.days[today()]?.s || []).filter(i => SYMH[i]); return t.length ? `<div class="al amber" style="margin-top:16px">${t.map(i => `<p>${ty(SYMH[i])}</p>`).join('')}<a href="#help">Все тревожные признаки</a></div>` : ''; };
const mood14 = () => `<div class="d14" role="img" aria-label="Настроение за две недели">${Array.from({ length: 14 }, (_, i) => { const d = addD(today(), i - 13), m = S.days[d]?.m; return `<i class="${m === undefined ? 'z' : ''}" style="height:${m === undefined ? 4 : 18 + m * 20}%" title="${dm(d)}${m === undefined ? '' : ': ' + MOODS[m][0].toLowerCase()}"></i>`; }).join('')}</div><div class="row btw sm mut"><span>${dm(addD(today(), -13))}</span><span>сегодня</span></div>`;
const bigBtn = (act, top, sub, on) => `<button class="big ${on ? 'on' : ''}" data-act="${act}"><img src="img/anor2.webp" alt="" draggable="false"><span>${top === '' ? '' : `<b>${top}</b>`}<i>${sub}</i></span></button>`;

function vKicks() {
  const n = S.kicks.now, g = P().edd && !P().status ? ga() : null, l = S.kicks.log || [];
  return head('Шевеления', '', '', ['diary', 'Дневник']) + `<section class="sec"><div class="in two"><div class="br">${n ? `${bigBtn('kick', n.taps.length, pl(n.taps.length, 'толчок', 'толчка', 'толчков'))}<p id="kc" class="note">${mmss(Date.now() - n.s)}</p><div class="row wrap" style="justify-content:center"><button class="btn lt" data-act="kundo" ${n.taps.length ? '' : 'disabled'}>Убрать последний</button><button class="btn" data-act="kend">Закончить</button></div>` : `${bigBtn('kstart', '', 'Начать счёт')}`}</div>
  <div class="gap"><h2>Важен ритм, а не число</h2><p>${ty('Одинаковой для всех нормы нет. Выберите время, когда малыш обычно активен, лягте на бок и отмечайте пинки, перевороты и толчки. За несколько дней вы узнаете его привычки.')} ${src('cdc')}</p>${g && g.w < 24 ? `<p>${ty('Первые шевеления приходят между 16 и 24 неделями. Вести дневник имеет смысл с 28-й.')}</p>` : ''}<div class="al red"><b class="h">${ic('warn')}Двигается меньше обычного?</b><p>${ty('Не ждите и не досчитывайте. Звоните и поезжайте в роддом, даже ночью.')}</p>${callBtns()}</div></div></div></section>
  ${l.length ? `<section class="rose sec"><div class="in" style="max-width:760px"><h2 style="margin-bottom:8px">Записи</h2><ul class="log">${l.slice(0, 30).map((k, i) => `<li><span><b>${cap(dayW(iso(new Date(k.s))))}, ${hm(k.s)}</b><br><span class="mut sm">${k.n} ${pl(k.n, 'толчок', 'толчка', 'толчков')} за ${Math.max(1, Math.round((k.e - k.s) / 6e4))} мин${k.f ? ', ' + ['', 'как обычно', 'активнее', 'меньше обычного'][k.f] : ''}</span></span><button class="icb" data-act="kdel" data-i="${i}" aria-label="Удалить запись">${ic('del')}</button></li>`).join('')}</ul></div></section>` : ''}${foot}`;
}
function contrState() {
  const l = S.contr.log || [], hr = l.filter(c => c[0] > Date.now() - 36e5), last = hr.slice(0, 8), g = P().edd && !P().status ? ga() : null;
  const dur = last.length ? last.reduce((a, c) => a + c[1] - c[0], 0) / last.length : 0, gaps = last.slice(0, -1).map((c, i) => c[0] - last[i + 1][0]), gap = gaps.length ? gaps.reduce((a, b) => a + b, 0) / gaps.length : 0;
  let k = ['green', 'Пока без ритма', 'Отмечайте начало и конец каждой схватки. Нужно несколько подряд, чтобы увидеть закономерность.'];
  const sp = hr.length > 1 ? hr[0][0] - hr[hr.length - 1][0] : 0;
  if (last.some(c => c[1] - c[0] > 12e4)) k = ['red', 'Схватка длиннее двух минут', 'Позвоните в роддом прямо сейчас.'];
  else if (g && g.t < 259 && hr.length >= 5) k = ['red', 'До 37 недель это срочно', 'Больше четырёх схваток за час. Звоните врачу и поезжайте в роддом.'];
  else if (gap && gap <= 33e4 && dur >= 45e3 && sp >= 5e6 / 2) k = ['red', 'Пора в роддом', 'Схватки идут примерно каждые пять минут и длятся около минуты. Звоните и собирайтесь.'];
  else if (gap && gap <= 6e5 && last.length >= 4) k = ['amber', 'Похоже на начало родов', 'Позвоните в роддом, перекусите, проверьте сумку. Если это не первые роды или ехать далеко, выезжайте раньше.'];
  return { l, last, dur, gap, k };
}
function vContr() {
  const c = contrState(), on = S.contr.now;
  return head('Схватки', '', '', ['diary', 'Дневник']) + `<section class="sec"><div class="in two"><div class="br">${on ? bigBtn('cstop', `<span id="cc">${mmss(Date.now() - on)}</span>`, 'Прошла', 1) : bigBtn('cstart', '', 'Схватка началась')}</div><div class="gap">
  <div class="al ${c.k[0]}"><b class="h">${ic(LV[c.k[0]][1])}${c.k[1]}</b><p>${ty(c.k[2])}</p>${c.k[0] === 'red' ? callBtns() : ''}</div>${c.last.length ? `<div class="kpi"><div><b>${c.last.length}</b><span class="sm mut">за час</span></div><div><b>${mmss(c.dur)}</b><span class="sm mut">длина</span></div><div><b>${c.gap ? mmss(c.gap) : '—'}</b><span class="sm mut">промежуток</span></div></div>` : ''}
  <p>${ty('Ехать сразу, не дожидаясь ритма: отошли воды, пошла кровь, малыш двигается меньше, вам очень плохо.')} ${src('nhs')}</p></div></div></section>
  ${c.l.length ? `<section class="rose sec"><div class="in" style="max-width:760px"><div class="row btw"><h2>Записи</h2><button class="tx" data-act="cclear">Очистить</button></div><ul class="log">${c.l.slice(0, 40).map((x, i) => `<li><span><b>${hm(x[0])}</b> <span class="mut sm">${dayW(iso(new Date(x[0])))}</span></span><span>длилась ${mmss(x[1] - x[0])}${c.l[i + 1] && x[0] - c.l[i + 1][0] < 72e5 ? `, через ${mmss(x[0] - c.l[i + 1][0])}` : ''}</span><button class="icb" data-act="cdel" data-i="${i}" aria-label="Удалить запись">${ic('x')}</button></li>`).join('')}</ul></div></section>` : ''}${foot}`;
}
const IOM = b => b < 18.5 ? [12.5, 18] : b < 25 ? [11.5, 16] : b < 30 ? [7, 11.5] : [5, 9];
const bpL = (s, d) => s >= 160 || d >= 110 ? ['red', 'Очень высокое давление', 'Вызывайте скорую сейчас. Лягте на левый бок и не оставайтесь одна.'] : s >= 140 || d >= 90 ? ['amber', 'Давление повышено', 'Отдохните 15 минут и измерьте ещё раз. Если снова 140 на 90 или выше, звоните врачу сегодня. С головной болью или мушками перед глазами — в скорую.'] : s < 90 ? ['amber', 'Давление низкое', 'Попейте воды, прилягте. Если кружится голова или вы теряли сознание, звоните врачу.'] : ['green', 'Давление в норме', 'Записывайте его раз в неделю, а после 28 недель чаще, если просит врач.'];
function vBody() {
  const b = S.body, bmi = b.h && b.w0 ? b.w0 / (b.h / 100) ** 2 : 0, r = bmi ? IOM(bmi) : null, bp = b.bp?.[0], lv = bp && bpL(bp.s, bp.di);
  return head('Вес и давление', '', '', ['diary', 'Дневник']) + `<section class="sec"><div class="in two"><div class="gap"><h2>Давление</h2><form id="fbp" class="gap"><div class="f2"><label class="f"><span>Верхнее</span><input type="number" id="bs" name="s" inputmode="numeric" min="60" max="260" placeholder="120"></label><label class="f"><span>Нижнее</span><input type="number" id="bd" name="di" inputmode="numeric" min="30" max="180" placeholder="80"></label></div><button class="btn">Записать давление</button></form><p class="sm mut">${ty('Меряйте сидя, после пяти минут покоя, рука на уровне сердца.')}</p></div>
  <div class="gap">${lv ? `<div class="al ${lv[0]}"><b class="h">${ic(LV[lv[0]][1])}${bp.s} на ${bp.di}. ${lv[1]}</b><p>${ty(lv[2])} ${src('acog')}</p>${lv[0] === 'red' ? callBtns() : ''}</div>` : ''}${b.bp?.length > 1 ? `<svg class="ch" id="bch" height="190" role="img" aria-label="График давления"></svg><p class="sm mut">Верхняя линия — верхнее давление, нижняя — нижнее.</p>` : ''}${b.bp?.length ? `<details><summary>Все записи</summary><ul class="log">${b.bp.map((x, i) => `<li><span>${dayW(x.d)}</span><b>${x.s} на ${x.di}</b><button class="icb" data-act="bpdel" data-i="${i}" aria-label="Удалить">${ic('x')}</button></li>`).join('')}</ul></details>` : ''}</div></div></section>
  <section class="rose sec"><div class="in two"><div class="gap"><h2>Вес</h2><form id="fw" class="gap"><label class="f"><span>Сегодня, кг</span><input type="text" id="wv" name="v" inputmode="decimal" placeholder="64,5"></label><button class="btn">Записать вес</button></form>${r ? '' : `<p>${ty('Добавьте рост и вес до беременности, и на графике появится рекомендованный коридор.')}</p>`}<details ${r ? '' : 'open'}><summary>Рост и вес до беременности</summary><form id="fh" class="gap"><div class="f2"><label class="f"><span>Рост, см</span><input type="text" id="hh" name="h" inputmode="numeric" value="${b.h || ''}"></label><label class="f"><span>Вес до, кг</span><input type="text" id="h0" name="w0" inputmode="decimal" value="${b.w0 ? num(b.w0) : ''}"></label></div><button class="btn lt">Сохранить</button></form></details></div>
  <div class="gap">${b.hide ? '<p>График скрыт. Записи сохраняются.</p>' : r ? `<p>${ty(`По вашему росту и весу до беременности врачи обычно ждут прибавку ${num(r[0])}–${num(r[1])} кг за всю беременность. Это ориентир, а не экзамен.`)} ${src('uz')}</p><svg class="ch" id="wch" height="240" role="img" aria-label="Прибавка веса и рекомендованный коридор"></svg>` : ''}${b.w?.length || r ? `<button class="tx" data-act="whide">${b.hide ? 'Показать график' : 'Скрыть график'}</button>` : ''}${b.w?.length ? `<details><summary>Все записи</summary><ul class="log">${b.w.map((x, i) => `<li><span>${dayW(x.d)}</span><b>${num(x.v)} кг</b><button class="icb" data-act="wdel" data-i="${i}" aria-label="Удалить">${ic('x')}</button></li>`).join('')}</ul></details>` : ''}</div></div></section>${foot}`;
}
function drawBody() {
  const b = S.body, s = $('#bch'), w = $('#wch');
  if (s && b.bp?.length > 1) { const a = b.bp.slice(0, 20).reverse(), B = s.clientWidth, H = 190, L = 34, R = 34, T = 10, M = 24, v = a.flatMap(x => [x.s, x.di]), lo = Math.min(60, ...v), hi = Math.max(150, ...v), x = i => L + i / (a.length - 1) * (B - L - R), y = q => T + (hi - q) / (hi - lo) * (H - T - M), ln = k => a.map((q, i) => (i ? 'L' : 'M') + x(i).toFixed(1) + ' ' + y(q[k]).toFixed(1)).join(''); s.setAttribute('viewBox', `0 0 ${B} ${H}`); s.innerHTML = [140, 90].map(q => `<path class="rf" d="M${L} ${y(q)}H${B - R}"/><text x="${L - 6}" y="${y(q) + 4}" text-anchor="end">${q}</text>`).join('') + ['s', 'di'].map(k => `<path class="ln" d="${ln(k)}"/>${a.map((q, i) => `<circle class="pt" cx="${x(i)}" cy="${y(q[k])}" r="4.500"><title>${dm(q.d)}: ${q.s} на ${q.di}</title></circle>`).join('')}<text class="v" x="${B - R + 8}" y="${y(a[a.length - 1][k]) + 5}">${a[a.length - 1][k]}</text>`).join('') + `<text x="${L}" y="${H - 4}">${dm(a[0].d)}</text><text x="${B - R}" y="${H - 4}" text-anchor="end">${dm(a[a.length - 1].d)}</text>`; }
  if (w) { const r = IOM(b.w0 / (b.h / 100) ** 2), B = w.clientWidth, H = 240, L = 30, R = 12, T = 12, M = 26, pts = P().edd ? (b.w || []).map(q => ({ g: 40 - diff(P().edd, q.d) / 7, v: q.v - b.w0, q })).filter(q => q.g >= 0 && q.g <= 43).reverse() : [], hi = Math.max(r[1] + 2, ...pts.map(q => q.v + 1)), lo = Math.min(-2, ...pts.map(q => q.v - 1)), x = k => L + k / 41 * (B - L - R), y = q => T + (hi - q) / (hi - lo) * (H - T - M); w.setAttribute('viewBox', `0 0 ${B} ${H}`); const tk = []; for (let q = 0; q <= hi; q += 5) tk.push(q);
    w.innerHTML = tk.map(q => `<path class="g" d="M${L} ${y(q)}H${B - R}"/><text x="${L - 6}" y="${y(q) + 4}" text-anchor="end">${q}</text>`).join('') + [0, 13, 28, 40].map(q => `<text x="${x(q)}" y="${H - 5}" text-anchor="middle">${q}</text>`).join('') + `<path class="bn" d="M${x(0)} ${y(0)}L${x(13)} ${y(2)}L${x(40)} ${y(r[1])}L${x(40)} ${y(r[0])}L${x(13)} ${y(.5)}Z"/>` + (pts.length > 1 ? `<path class="ln" d="${pts.map((q, i) => (i ? 'L' : 'M') + x(q.g) + ' ' + y(q.v)).join('')}"/>` : '') + pts.map((q, i) => `<circle class="pt" cx="${x(q.g)}" cy="${y(q.v)}" r="4.500"><title>${dm(q.q.d)}: ${num(q.q.v)} кг</title></circle>${i === pts.length - 1 ? `<text class="v" x="${x(q.g)}" y="${y(q.v) - 11}" text-anchor="middle">${q.v >= 0 ? '+' : '−'}${num(Math.abs(q.v))}</text>` : ''}`).join(''); }
}
const vLetters = () => { const l = S.letters.l || []; return head(loss() ? 'Письма' : 'Письма малышу', loss() ? 'Пишите, если хочется. Их видите только вы.' : 'Когда-нибудь вы прочитаете их вместе.', '', ['diary', 'Дневник']) + `<section class="sec"><div class="in gap" style="max-width:760px"><form id="flet" class="gap"><div class="chips" id="lt" role="group" aria-label="Важный день" ${loss() ? 'hidden' : ''}>${MOMENTS.map(m => `<button type="button" class="chip" data-act="mom" data-m="${m}" aria-pressed="false">${m}</button>`).join('')}</div><label class="f"><span>Письмо или момент</span><textarea id="le" name="t" placeholder="${loss() ? '' : 'Сегодня я подумала…'}"></textarea></label><button class="btn">Сохранить</button></form><ul class="let">${l.map(x => `<li><div class="row btw"><p class="mut sm">${dmy(x.d)}${x.g ? ', ' + x.g : ''}</p><button class="icb mut" data-act="ldel" data-id="${x.id}" aria-label="Удалить письмо">${ic('del')}</button></div>${x.m ? `<h2 style="font-size:21px;margin-bottom:6px">${esc(x.m)}</h2>` : ''}<p translate="no">${esc(x.t)}</p></li>`).join('') || `<li><p class="mut">Здесь появятся ваши записи.</p></li>`}</ul></div></section>${foot}`; };
const ownL = g => (S.lists.own || []).filter(x => x.g === g).map(x => chk(x.id, x.t, 1)).join('');
const addF = g => `<form class="row fadd" data-g="${g}" style="margin-top:12px"><input type="text" id="a-${g}" name="t" placeholder="Добавить своё" aria-label="Добавить своё" maxlength="120"><button class="btn lt" style="flex:none" aria-label="Добавить">${ic('plus')}</button></form>`;
const vLists = () => head('Списки', 'Отмечайте готовое и добавляйте своё.', '', ['diary', 'Дневник']) + `<section class="sec"><div class="in"><h2 style="margin-bottom:10px">Сумка в роддом</h2><div class="two">${BAG.map((b, i) => `<div><h3 style="margin-bottom:4px">${b[0]}</h3>${b[1].map(x => chk(...x)).join('')}${ownL('bag' + i)}${addF('bag' + i)}</div>`).join('')}</div></div></section><section class="rose sec"><div class="in"><h2 style="margin-bottom:10px">Дела по триместрам</h2><div class="two">${['t1', 't2', 't3'].map((k, i) => `<div><h3 style="margin-bottom:4px">${TRI[i + 1]}</h3>${TASKS[k].map(x => chk(...x)).join('')}${ownL(k)}${addF(k)}</div>`).join('')}</div></div></section>${foot}`;
const baseRow = () => { const b = P().base || {}, t = { lmp: 'Последние месячные', us: 'УЗИ', con: 'Зачатие', ivf5: 'ЭКО, перенос на 5-й день', ivf3: 'ЭКО, перенос на 3-й день' }[b.m]; return t && okD(b.d) ? [[t, `${b.m === 'lmp' ? 'с ' : ''}${dmy(b.d)}${b.m === 'us' ? `, срок тогда ${gaT({ w: b.w, d: b.q })}` : b.m === 'lmp' && b.c !== 28 ? `, цикл ${b.c} ${pl(b.c, 'день', 'дня', 'дней')}` : ''}`]] : []; };
function sumRows() {
  const g = P().edd && !P().status ? ga() : null, b = S.body, R = [], sd = s => D(s).getDate() + ' ' + MS[D(s).getMonth()];
  if (g) R.push(['Акушерский срок', `${gaT(g)}`], ['Дата родов', dmy(P().edd)], ...baseRow());
  if (P().rh) R.push(['Резус-фактор', P().rh === '-' ? 'отрицательный' : 'положительный']);
  if (b.w0) R.push(['До беременности', `${num(b.w0)} кг${b.h ? `, рост ${b.h} см` : ''}`]);
  if (b.w?.length) R.push(['Вес', b.w.slice(0, 5).map(x => `${sd(x.d)}: ${num(x.v)} кг`)]);
  if (b.bp?.length) R.push(['Давление', b.bp.slice(0, 7).map(x => `${sd(x.d)}: ${x.s} на ${x.di}`)]);
  if (S.kicks.log?.length) R.push(['Шевеления', S.kicks.log.slice(0, 5).map(k => `${sd(iso(new Date(k.s)))}: ${k.n} за ${Math.max(1, Math.round((k.e - k.s) / 6e4))} мин${k.f === 3 ? ', меньше обычного' : ''}`)]);
  const cnt = {}; for (let i = 0; i < 14; i++) (S.days[addD(today(), -i)]?.s || []).forEach(x => cnt[x] = (cnt[x] || 0) + 1);
  const c = Object.entries(cnt).sort((x, y) => y[1] - x[1]); if (c.length) R.push(['Жалобы за две недели', c.map(x => `${SYMPTOMS[x[0]].toLowerCase()}, ${x[1]} ${pl(x[1], 'день', 'дня', 'дней')}`)]);
  const md = Ca.sumMeds(tr); if (md.length) R.push(['Лекарства', md]); const bb = Ca.sumBaby(tr); if (bb.length) R.push(['Малыш', bb]);
  const lb = X.sumRows(tr); if (lb.length) R.push(['Анализы', lb]);
  const q = (S.lists.q || []).filter(x => !x.done); if (q.length) R.push(['Вопросы', q.map(x => x.t)]); return R;
}
const sumH = () => sumRows().map(([k, v]) => `<div><dt>${k}</dt><dd>${[].concat(v).map(x => `<span>${esc(x)}</span>`).join('')}</dd></div>`).join('') || `<p>${ty('Пока пусто. Введите дату и начните записывать вес, давление и шевеления, и сводка соберётся сама.')}</p>`;
const summary = () => [`Сводка из календаря беременности, ${dmy(today())}`, ...sumRows().map(([k, v]) => Array.isArray(v) ? `${k}:\n${v.map(x => '  ' + x).join('\n')}` : `${k}: ${v}`)].join('\n').replace(/\u00A0/g, ' ');
const vDoctor = () => head('К врачу', 'Соберите вопросы заранее, а сводку покажите или отправьте врачу.', '', ['diary', 'Дневник']) + `<section class="sec"><div class="in two"><div><h2 style="margin-bottom:8px">Мои вопросы</h2>${(S.lists.q || []).map(x => `<label class="chk"><input type="checkbox" data-q="${x.id}" ${x.done ? 'checked' : ''}><span>${esc(x.t)}</span><button class="icb" data-act="qdel" data-id="${x.id}" aria-label="Удалить вопрос">${ic('x')}</button></label>`).join('') || `<p class="mut">${ty('Например: какие витамины мне нужны? Можно ли лететь на самолёте?')}</p>`}<form class="row fadd" data-g="q" style="margin-top:14px"><input type="text" id="a-q" name="t" placeholder="Новый вопрос" aria-label="Новый вопрос" maxlength="300"><button class="btn" style="flex:none" aria-label="Добавить вопрос">${ic('plus')}</button></form></div>
  <div class="gap"><h2>Сводка</h2><dl id="sum">${sumH()}</dl><button class="btn" data-act="copy">${ic('copy')}Скопировать сводку</button></div></div></section>${foot}`;

/* ---------- данные и источники ---------- */
const stT = () => cloud.state === 'on' ? 'Записи и фотографии хранятся только на этом телефоне. Если удалить приложение, они пропадут, поэтому иногда сохраняйте копию.' : localOk ? 'Записи хранятся только в этом браузере, на этом устройстве. Если очистить данные браузера, они пропадут.' : 'Этот браузер не даёт сохранять данные: после закрытия записи пропадут. Откройте приложение в обычном окне.';
function vData() {
  const p = P(), o = [['uryuk', 'Урюк'], ['roza', 'Роза'], ['nebo', 'Небо']], c = p.col || 'uryuk', th = p.th || 'light'; return head('Мои данные', '') + `<section class="sec" style="padding-bottom:8px"><div class="in gap" style="max-width:640px"><h2>Язык</h2>${langC()}<h2 style="margin-top:28px">Цвет и тема</h2><div class="sws" role="group" aria-label="Цвет приложения">${o.map(x => `<button class="sw" data-pal="${x[0]}" data-act="col" aria-pressed="${c === x[0]}"><i aria-hidden="true"><b></b><b></b><b></b></i>${x[1]}</button>`).join('')}</div><div class="chips" role="group" aria-label="Тема">${[['light', 'Светлая'], ['dark', 'Тёмная'], ['auto', 'Как на телефоне']].map(x => `<button class="chip" data-act="th" data-v="${x[0]}" aria-pressed="${th === x[0]}">${x[1]}</button>`).join('')}</div></div></section><section class="sec"><div class="in two"><div class="gap" ${loss() ? 'hidden' : ''}>${p.edd ? `<h2>Счёт недель</h2>${wmC()}<p class="sm mut">${ty('Сроки визитов, анализов и советов в приложении всегда акушерские, как у врача.')}</p>` : ''}<h2>Дата</h2>${p.edd ? `<p>Предполагаемая дата родов: <b>${dmy(p.edd)}</b></p>` : ''}${dateForm(1)}</div><div class="gap"><h2>Телефоны и резус</h2><form id="fprof" class="gap"><label class="f"><span>Скорая</span><input type="tel" id="pe" name="em" value="${esc(em())}"></label><label class="f"><span>Роддом</span><input type="tel" id="ph" name="hos" value="${esc(p.hos)}"></label><label class="f"><span>Врач</span><input type="tel" id="pd" name="doc" value="${esc(p.doc)}"></label><label class="f"><span>Резус-фактор</span><select id="pr" name="rh"><option value="">Не знаю</option><option value="+" ${p.rh === '+' ? 'selected' : ''}>Положительный</option><option value="-" ${p.rh === '-' ? 'selected' : ''}>Отрицательный</option></select></label><button class="btn">Сохранить</button></form></div></div></section>
  <section class="rose sec"><div class="in two"><div class="gap"><h2>${loss() ? 'Календарь остановлен' : p.status === 'pause' ? 'Календарь на паузе' : p.status === 'born' ? 'Малыш родился' : 'Малыш родился?'}</h2>${p.status ? '' : `<p>${ty('Счётчик недель остановится, а сорок зёрен станут отсчитывать сорок дней чилли.')}</p>`}<div class="row wrap">${p.status ? '<button class="btn lt" style="background:var(--card)" data-act="resume">Вернуть календарь</button>' : `<button class="btn" data-act="born">Да, родился</button><button class="btn ln" data-act="stop">Остановить календарь</button>`}</div></div><div class="gap"><h2>Где мои записи</h2><p id="stt">${ty(stT())}</p><p class="sm mut">${ty('Копия — это файл: в ней все записи, фотографии и снимки бланков. Сохраните её в «Файлы» или отправьте себе.')} ${SOLO.copyT()}</p><div class="row wrap"><button class="btn lt" style="background:var(--card)" data-act="backup">${ic('copy')}Сохранить копию</button><button class="btn lt" style="background:var(--card)" data-act="restore">Восстановить</button><button class="tx" data-act="wipe">Удалить всё</button></div></div></div></section>${foot}`;
}
const srcLi = k => { const s = SRC[k], a = Array.isArray(s[2]); return `<li><b>${s[0]}</b><span>${s[2] && !a ? `<a href="${s[2]}">${s[1]}</a>` : s[1]}</span>${a ? s[2].map(x => `<a href="${x[1]}">${x[0]}</a>`).join('') : ''}</li>`; };
const vSources = () => head('Источники', 'На чём основаны советы и как устроено приложение.') + `<section class="sec"><div class="in two"><div><h2 style="margin-bottom:6px">Откуда сведения</h2><ul class="stp">${Object.keys(SRC).filter(k => !LABS.own.includes(k)).map(srcLi).join('')}${MORE.map(m => `<li><a href="${m[1]}">${m[0]}</a></li>`).join('')}</ul><h2 style="margin:28px 0 6px">Нормы анализов</h2><ul class="stp">${LABS.own.map(srcLi).join('')}</ul></div><div class="gap"><h2>Как устроено</h2><p>${ty('В одном исследовании две трети американских приложений для мам не указывали, на чём основаны их советы. Поэтому здесь источник стоит рядом с текстом.')}</p><p>${ty('Анализы оценивает таблица порогов, а не ИИ: одна и та же цифра всегда даёт одну и ту же оценку. Если рядом с показателем нет ссылки (MCV, калий, инфекции, мазок, скрининг и другие), порог общепринятый, но со страницей источника не сверен.')}</p><p>${ty('Срок считается в полных неделях от первого дня последних месячных, как у врачей. Дата родов — плюс 280 дней.')}</p><p>${ty('Рост и вес — средние. До 19 недель малыша меряют от темени до копчика, потом от макушки до пяток. Вес с 20 недель — середина норм ВОЗ. Ваш малыш может быть больше или меньше и оставаться здоровым.')}</p><p>${ty('Рисунки смоделированы в 3D по пропорциям из эмбриологии. Это иллюстрация, а не снимок вашего ребёнка.')}</p><p>${ty('Узор взят с сюзане: сначала мастерица намечает рисунок контуром, потом вышивает. Так и здесь: прожитые недели вышиты, будущие намечены.')}</p><p>${ty('Тексты написаны с помощью ИИ, врач их пока не проверял. Важное сверяйте со своим врачом: он знает вашу историю, а приложение — нет.')}</p></div></div></section>`;

/* ---------- окна и подсказки ---------- */
function sheet(h) { dlg.innerHTML = `<div class="p gap"><button class="icb cl" data-act="close" aria-label="Закрыть">${ic('x')}</button>${h}</div>`; if (!dlg.open) dlg.showModal(); dlg.scrollTop = 0; }
SOLO.sheet = sheet;
const ask = (t, d, y, fn, n = 'Отмена') => { sheetFn = fn; sheet(`<h2>${t}</h2><p>${ty(d)}</p><div class="row wrap"><button class="btn" data-act="yes">${y}</button><button class="btn lt" data-act="close">${n}</button></div>`); };
function toast(t) { const e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => e.classList.remove('on'), 2600); }
const copyT = async (t, ok) => { try { await navigator.clipboard.writeText(t); toast(ok); } catch { sheet(`<h2>Скопируйте текст</h2><textarea readonly style="min-height:260px">${esc(t)}</textarea>`); $('textarea', dlg).select(); } };
function real(w) {
  const mm = { 4: 1, 5: 2.5, 6: 6, 7: 12, 8: 19, 9: 26, 10: 35, 11: 46, 12: 59, 13: 73 }[w], [zk, zl] = { 4: [.86, .07], 5: [.88, .06], 6: [.86, .07], 7: [.86, .07], 8: [.73, .17], 9: [.43, .27], 10: [.7, .14], 11: [.66, .07], 12: [.56, .12], 13: [.86, .07] }[w], coarse = matchMedia('(pointer:coarse)').matches && Math.min(screen.width, screen.height) < 620, px = coarse ? 6.3 : 3.78, n = Math.max(3, Math.ceil(mm / 10) + 1), B = n * 10 * px + 14;
  sheet(`<h2>В натуральную величину</h2><p>${wks(w)}, около ${num(mm)} мм. ${ty(`Над линейкой малыш, под ней ${WEEKS[w].c[2].toLowerCase()} такого же размера. Масштаб примерный, он зависит от экрана: приложите обычную линейку и сравните.`)}</p><div class="pom" style="border-radius:20px;padding:20px 14px;overflow-x:auto"><img src="${wimg(w)}" alt="" style="width:${mm * px * 1.22}px;max-width:none;height:auto;margin:0 0 12px ${Math.max(0, 7 - mm * px * .1)}px"><svg width="${B}" height="46" viewBox="0 0 ${B} 46" style="max-width:none" aria-hidden="true"><g style="stroke:var(--on)" stroke-width="1.200">${Array.from({ length: n * 10 + 1 }, (_, i) => `<path d="M${7 + i * px} 2V${i % 10 ? i % 5 ? 10 : 15 : 22}"/>`).join('')}</g><g style="fill:var(--on)" font-size="14" text-anchor="middle">${Array.from({ length: n + 1 }, (_, i) => `<text x="${7 + i * 10 * px}" y="40">${i}</text>`).join('')}</g></svg><img src="img/c${WEEKS[w].c[0]}.webp" alt="" style="width:${mm * px / zk}px;max-width:none;height:auto;margin:6px 0 0 ${7 - zl * mm * px / zk}px"></div>`);
}

/* ---------- анализы и помощник: js/ai.js ---------- */
const X = ANOR_AI({ $, $$, esc, ty, ic, src, pl, cap, num, dm, dmy, today, addD, diff, okD, uid, save, sheet, toast, copyT, head, tile, callBtns, em, ga, gaT, dys, tri, TRI, MS, D, P, dayW, cloud, foot, dlg, confirmBox: ask, S: () => S, loss: () => P().status === 'loss', render: t => render(t), route: () => route(), medsT: () => Ca.sumMeds(), babyT: () => Ca.sumBaby(), tr, langP });

/* ---------- события, альбом и книга: js/moments.js ---------- */
const Mo = ANOR_MOMENTS({ $, $$, esc, ty, ic, pl, cap, dm, dmy, today, diff, okD, uid, save, sheet, confirmBox: ask, toast, head, S: () => S, P, ga, gaT, gaM, wkT, wkN, wks, dys, cw, tri, TRI, loss: () => P().status === 'loss', render: t => render(t), route: () => route(), cloud, foot, WDL, D, seg, inD, at, wimg, belly, tile, X, tr, dlg, lenT, wtT, calDay: () => calD, toDay: d => { calD = d; calM = d.slice(0, 7); }, babyName: () => S.baby.me?.n || (P().status === 'born' ? Od.picked()?.n : '') || '', babyMe: () => S.baby.me || {}, langP, picked: () => Od.picked() });

/* ---------- лекарства, первые сорок дней: js/care.js; традиции и имена: js/odat.js ---------- */
const Ca = ANOR_CARE({ $, $$, esc, ty, ic, src, pl, num, dm, dmy, today, addD, diff, okD, uid, save, sheet, confirmBox: ask, toast, head, tile, callBtns, S: () => S, P, ga, dys, loss: () => P().status === 'loss', render: t => render(t), route: () => route(), foot, D, hm, mmss, iso, tr, dlg, copyT, saveF: Mo.saveF, selfCard: X.selfCard });
const Od = ANOR_ODAT({ $, $$, esc, ty, ic, src, uid, save, sheet, toast, head, tile, S: () => S, P, loss: () => P().status === 'loss', render: t => render(t), route: () => route(), foot, copyT, tr, dlg, Mo, uzOn });
const Re = ANOR_REMIND({ $, $$, esc, ty, ic, head, tile, save, toast, uid, today, addD, diff, D, S: () => S, P, ga, at, cw, EM, wkN, wkT, wks, saveF: Mo.saveF, tr, wordOn, foot, render: t => render(t), dlg });

/* ---------- маршруты ---------- */
const R = { today: vToday, baby: vBaby, sizes: vSizes, calendar: vCalendar, visits: vVisits, stages: vStages, tips: vTips, food: vFood, move: vMove, relief: vRelief, myths: vMyths, partner: vPartner, calm: vCalm, help: vHelp, diary: vDiary, kicks: vKicks, contractions: vContr, body: vBody, letters: vLetters, lists: vLists, doctor: vDoctor, 'my-data': vData, sources: vSources, ...X.routes, ...Mo.routes, ...Ca.routes, ...Od.routes, ...Re.routes };
const TAB = { sizes: 'baby', visits: 'calendar', stages: 'calendar', food: 'tips', move: 'tips', relief: 'tips', myths: 'tips', partner: 'tips', calm: 'tips', kicks: 'diary', contractions: 'diary', body: 'diary', letters: 'diary', lists: 'diary', doctor: 'diary', ...X.tab, ...Mo.tab, ...Ca.tab, ...Od.tab, ...Re.tab };
const loss = () => P().status === 'loss';
const route = () => { const h = location.hash.slice(1); return R[h] && !(loss() && !LOSS[h]) ? h : 'today'; };
let last = '';
function render(top) {
  if (window.anorLang && anorLang() !== lang()) { langOn().then(() => render(top)); return; }
  look(P());
  const r = route(), y = scrollY; stopBr(); app.innerHTML = R[r](); document.body.dataset.r = r; document.body.classList.toggle('quiet', loss());
  $$('#tabs a').forEach(a => { const on = a.hash.slice(1) === (TAB[r] || r); on ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'); });
  if (r === 'baby') { bindSpin(); drawGrowth(); const c = $('#strip [aria-current]'), s = $('#strip'); if (c) s.scrollLeft = c.offsetLeft - s.offsetLeft - s.clientWidth / 2 + c.clientWidth / 2; }
  if (r === 'body') drawBody(); if (r === 'visits') canSave().then(ok => { const b = $('#ics'); if (b) b.hidden = !ok; });
  if (top || last !== r) scrollTo(0, r === 'sizes' ? szY : 0); else scrollTo(0, y); last = r; if (deepJ && r === 'baby') $('#deep')?.scrollIntoView(); deepJ = 0; X.after(r); Mo.after(r); Ca.after(r);
}
const LOSS = { diary: 1, letters: 1, doctor: 1, calm: 1, help: 1, tips: 1, body: 1, calendar: 1, 'my-data': 1, sources: 1, today: 1, ask: 1, labs: 1, 'lab-new': 1, lab: 1, moments: 1, event: 1, story: 1, meds: 1 };
const softRender = () => { const a = document.activeElement; if (dlg.open || (a && /INPUT|TEXTAREA|SELECT/.test(a.tagName) && a.type !== 'checkbox')) return; render(); };
const canSave = async () => { try { return !!(window.claude?.use && await claude.use('downloads')); } catch { return false; } };
const day = () => S.days[today()] ||= {};

/* ---------- действия ---------- */
const A = {
  close: () => dlg.close(), yes: () => { const f = sheetFn; dlg.close(); f?.(); },
  cur: () => { viewW = null; }, deep: () => { viewW = null; deepJ = 1; },
  wm: b => { P().wm = b.dataset.v; save('prof'); render(); $(`[data-act=wm][data-v="${b.dataset.v}"]`)?.focus({ preventScroll: true }); },
  wmi: () => { const g = P().edd && !P().status ? ga() : null; sheet(`<h2>Два счёта недель</h2><p>${ty('Акушерские недели считают от первого дня последних месячных. Так считают врачи, на УЗИ и в обменной карте.')}</p><p>${ty('Эмбриональные недели считают от зачатия. Это возраст самого малыша, он примерно на две недели меньше.')}</p>${g ? `<dl class="wmd"><div><dt>Акушерский</dt><dd>${gaT(g)}</dd></div><div><dt>Эмбриональный</dt><dd>${gaC(g)}</dd></div></dl>` : ''}<p>${ty('Врачу и в роддоме всегда называйте акушерский срок.')}</p>`); }, sizes: () => { szY = 0; }, pick: b => { viewW = +b.dataset.w; szY = scrollY; }, wk: b => { viewW = cw(W() + +b.dataset.d); render(); }, setw: b => { viewW = +b.dataset.w; render(); }, spin: () => $('#vw')?.spin(), real: () => real(W()),
  word: () => { wordOff++; $('#word').innerHTML = ty(word()); },
  mood: b => { const i = +b.dataset.i, d = day(); d.m = d.m === i ? undefined : i; save('days'); $('#mood').innerHTML = moodBox(); $(`#mood [data-i="${i}"]`)?.focus(); },
  sym: b => { const d = day(), i = +b.dataset.i; d.s ||= []; d.s = d.s.includes(i) ? d.s.filter(x => x !== i) : [...d.s, i]; save('days'); b.setAttribute('aria-pressed', d.s.includes(i)); $('#symh').innerHTML = symH(); },
  mon: b => { const [y, m] = calM.split('-').map(Number); calM = iso(new Date(y, m - 1 + +b.dataset.d, 1)).slice(0, 7); render(); }, day: b => { calD = b.dataset.d; render(); $(`[data-d="${calD}"]`)?.focus({ preventScroll: true }); },
  visit: b => visitSheet(b.dataset.id),
  delown: b => { S.lists.own = S.lists.own.filter(x => x.id !== b.dataset.id); save('lists'); render(); },
  ff: b => { foodF = b.dataset.k; $$('[data-act=ff]').forEach(x => x.setAttribute('aria-pressed', x === b)); $('#food').innerHTML = foodL(); },
  jump: b => $('#' + b.dataset.k).scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }),
  bmin: b => { brM = +b.dataset.m; $$('[data-act=bmin]').forEach(x => x.setAttribute('aria-pressed', x === b)); },
  breathe: b => { if (b.dataset.on) { render(); return; } if ($('#kb').dataset.on) { $('#kb').textContent = 'Начать подход'; delete $('#kb').dataset.on; $('#kt').innerHTML = '8 раз<br>по 5 секунд'; } runOrb('#orb', '#ot', '#bb', 'Ещё раз', [['Вдох', 4, .55, 1], ['Выдох', 6, 1, .55]], brM * 60, 'Хорошо<br>получилось'); },
  kegel: b => { if (b.dataset.on) { render(); return; } if ($('#bb').dataset.on) { $('#bb').textContent = 'Начать дыхание'; delete $('#bb').dataset.on; $('#ot').innerHTML = 'Вдох<br>и выдох'; } runOrb('#kor', '#kt', '#kb', 'Ещё подход', [['Сожмите', 5, .95, .6], ['Отпустите', 5, .6, .95]], 80, 'Подход<br>сделан'); },
  kstart: () => { S.kicks.now = { s: Date.now(), taps: [] }; save('kicks'); render(); }, kick: () => { const n = S.kicks.now; n.taps.push(Date.now()); save('kicks'); navigator.vibrate?.(18); const b = $('.big b'); b.textContent = n.taps.length; $('.big i').textContent = pl(n.taps.length, 'толчок', 'толчка', 'толчков'); $('[data-act=kundo]').disabled = false; },
  kundo: () => { S.kicks.now.taps.pop(); save('kicks'); render(); },
  kno: () => { S.kicks.now = null; save('kicks'); dlg.close(); render(); toast('Подсчёт отменён'); },
  kend: () => { if (!S.kicks.now.taps.length) { sheet(`<h2>Ни одного толчка</h2><p>${ty('Малыш не двигался или вы передумали считать?')}</p><div class="gap"><button class="btn wide" data-act="kf" data-f="3">Малыш не двигался</button><button class="btn wide lt" data-act="kno">Передумала считать</button></div>`); return; } sheet(`<h2>Как двигался малыш?</h2><div class="gap"><button class="btn wide lt" data-act="kf" data-f="1">Как обычно</button><button class="btn wide lt" data-act="kf" data-f="2">Активнее обычного</button><button class="btn wide" data-act="kf" data-f="3">Меньше обычного</button></div>`); },
  kf: b => { const n = S.kicks.now, f = +b.dataset.f; if (n) { (S.kicks.log ||= []).unshift({ s: n.s, e: Date.now(), n: n.taps.length, f }); S.kicks.now = null; save('kicks'); render(); } const g = P().edd ? ga() : null; if (f === 3 && g && g.w < 24) sheet(`<div class="al amber"><b class="h">${ic('warn')}Пока рано судить по числу</b><p>${ty('До 24 недель шевеления непостоянны: их можно не чувствовать часами и даже днями. Если они уже были регулярными и пропали или вам неспокойно, позвоните врачу.')}</p>${callBtns()}</div>`); else if (f === 3) sheet(`<div class="al red"><b class="h">${ic('warn')}Звоните сейчас</b><p>${ty('Меньше шевелений — причина показаться врачу в тот же час. Чаще всего всё хорошо, но проверить нужно сразу: послушать сердце малыша и сделать КТГ или УЗИ.')}</p>${callBtns()}</div>`); else { dlg.close(); toast('Записано'); } },
  kdel: b => { S.kicks.log.splice(+b.dataset.i, 1); save('kicks'); render(); },
  cstart: () => { S.contr.now = Date.now(); save('contr'); render(); }, cstop: () => { const s = S.contr.now; S.contr.now = 0; if (s) (S.contr.log ||= []).unshift([s, Date.now()]); S.contr.log = S.contr.log.slice(0, 300); save('contr'); render(); }, cdel: b => { S.contr.log.splice(+b.dataset.i, 1); save('contr'); render(); }, cclear: () => ask('Очистить записи о схватках?', 'Вернуть их не получится.', 'Очистить', () => { S.contr = {}; save('contr'); render(); }),
  bpdel: b => { S.body.bp.splice(+b.dataset.i, 1); save('body'); render(); }, wdel: b => { S.body.w.splice(+b.dataset.i, 1); save('body'); render(); }, whide: () => { S.body.hide = !S.body.hide; save('body'); render(); },
  mom: b => { const on = b.getAttribute('aria-pressed') === 'true'; $$('[data-act=mom]').forEach(x => x.setAttribute('aria-pressed', false)); b.setAttribute('aria-pressed', !on); },
  ldel: b => ask('Удалить письмо?', 'Вернуть его не получится.', 'Удалить', () => { S.letters.l = S.letters.l.filter(x => x.id !== b.dataset.id); save('letters'); render(); }), qdel: b => { S.lists.q = S.lists.q.filter(x => x.id !== b.dataset.id); save('lists'); render(); },
  copy: () => copyT(summary().split('\n').map(tr).join('\n'), 'Сводка скопирована'), backup: () => SOLO.backup({ anor: 1, S }, today()).then(() => { toast('Копия сохранена'); if (route() === 'my-data') render(); }).catch(() => {}),
  lg: b => { P().lg = b.dataset.v; uzBad = false; save('prof'); if (dlg.open) dlg.close(); langOn().then(() => { render(); $(`[data-act=lg][data-v="${lang()}"]`)?.focus({ preventScroll: true }); }); },
  col: t => { P().col = t.dataset.pal; save('prof'); look(P()); $$('.sw').forEach(b => b.setAttribute('aria-pressed', b === t)); },
  th: t => { P().th = t.dataset.v; save('prof'); look(P()); $$('[data-act=th]').forEach(b => b.setAttribute('aria-pressed', b === t)); },
  night: () => { P().th = document.documentElement.dataset.l === 'dark' ? 'light' : 'dark'; save('prof'); look(P()); $$('[data-act=th]').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === P().th)); },
  restore: () => sheet(`<h2>Восстановить записи</h2><p>${ty('Выберите файл копии. Нынешние записи заменятся.')}</p><form id="fres" class="gap"><label class="btn wide">${ic('file')}<span>Выбрать файл</span><input type="file" id="rfile" accept=".txt,.json,text/plain" class="vh"></label><details><summary>Или вставьте текст копии</summary><textarea id="rs" name="t"></textarea><button class="btn wide lt">Восстановить</button></details></form>`),
  wipe: () => ask('Удалить все записи?', 'Дата, дневник, события, фотографии, анализы и письма исчезнут отовсюду. Вернуть их не получится.', 'Удалить всё', () => { X.wipe(S.labs.r); Mo.wipe(); const lg = P().lg; S = blank(); if (lg) P().lg = lg; SL.forEach(save); viewW = null; location.hash = '#today'; render(1); toast('Всё удалено'); }),
  born: () => sheet(`<h2>Поздравляем!</h2><form id="fborn" class="gap"><label class="f"><span>День рождения малыша</span><input type="date" id="bdd" name="d" value="${today()}" max="${today()}"></label><button class="btn wide">Сохранить</button></form>`),
  stop: () => sheet(`<h2>Остановить календарь</h2><p>${ty('Счётчик и рисунки малыша исчезнут с экрана. Записи останутся, вернуться можно в любой момент.')}</p><div class="gap"><button class="btn wide lt" data-act="st" data-s="pause">Просто поставить на паузу</button><button class="btn wide lt" data-act="st" data-s="loss">Беременность прервалась</button></div>`),
  st: b => { P().status = b.dataset.s; P().off = today(); save('prof'); dlg.close(); location.hash = '#today'; render(1); }, resume: () => { P().status = ''; delete P().off; save('prof'); location.hash = '#today'; render(1); },
  ics: async () => { try { const dl = await claude.use('downloads'); await dl.save({ filename: 'anor-vizity.ics', data: ics() }); toast('Готово. Откройте файл, чтобы добавить визиты'); } catch (e) { if (e?.code !== 'declined') toast('Здесь файл сохранить нельзя'); } },
  ...X.actions, ...Mo.actions, ...Ca.actions, ...Od.actions, ...Re.actions
};
function ics() {
  const f = s => s.replace(/-/g, ''), x = s => String(s).replace(/([,;\\])/g, '\\$1').replace(/\n/g, '\\n'), ev = (id, t, d, tm, note) => ['BEGIN:VEVENT', `UID:${id}@anor`, `DTSTAMP:${f(today())}T000000Z`, ...(tm ? [`DTSTART:${f(d)}T${tm.replace(':', '')}00`, 'DURATION:PT1H'] : [`DTSTART;VALUE=DATE:${f(d)}`]), `SUMMARY:${x(t)}`, note ? `DESCRIPTION:${x(note)}` : '', 'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${x(t)}`, 'TRIGGER:-P1D', 'END:VALARM', 'END:VEVENT'].filter(Boolean);
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Anor//RU', ...VISITS.filter(v => !S.visits.done?.[v.id] && (!v.rh || P().rh === '-') && winOf(v)[1] >= today()).flatMap(v => { const p = S.visits.at?.[v.id], [a, b] = winOf(v); return ev(v.id, tr(v.t), p?.date || (a < today() ? today() : a), p?.date ? p.time : '', [p?.date ? '' : tr(`Срок: ${span(a, b)}.`), v.what.map(tr).join('. ')].filter(Boolean).join(' ').replace(/\u00A0/g, ' ')); }), ...Mo.all().filter(e => e.d >= today()).flatMap(e => ev(e.id, e.t, e.d, e.tm, e.x)), 'END:VCALENDAR'].join('\r\n');
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-act]'); if (b) { if (b.closest('label')) e.preventDefault(); A[b.dataset.act]?.(b); return; }
  const m = e.target.closest('[data-ring]'); if (m && P().edd && !P().status) { const r = m.getBoundingClientRect(), x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2, q = Math.hypot(x, y) / (r.width / 2); if (q > .7 && q < 1.04) viewW = cw(Math.floor(((Math.atan2(x, -y) * 180 / Math.PI + 360) % 360) / 9) + 1); else viewW = null; location.hash = '#baby'; return; }
  if (e.target === dlg) dlg.close();
  const a = e.target.closest('a[href^="#"]'); if (a && a.hash === location.hash && a.closest('#tabs,#top')) { viewW = null; render(1); }
});
document.addEventListener('change', e => {
  const t = e.target; if (t.dataset.chk) { const c = S.lists.chk ||= {}; t.checked ? c[t.dataset.chk] = true : delete c[t.dataset.chk]; save('lists'); }
  else if (t.dataset.q) { const q = S.lists.q.find(x => x.id === t.dataset.q); if (q) { q.done = t.checked; save('lists'); $('#sum').innerHTML = sumH(); } }
  else if (t.id === 'dm') { const f = t.form, m = t.value; f.dataset.m = m; $('#dl', f).textContent = { lmp: 'Когда они начались', edd: 'Предполагаемая дата родов', us: 'Когда делали УЗИ', con: 'Дата зачатия' }[m] || 'Дата переноса'; $('#dx', f).innerHTML = dExtra(m, {}); }
});
document.addEventListener('input', e => {
  const t = e.target; if (t.id === 'fq') { foodQ = t.value; $('#food').innerHTML = foodL(); } if (t.matches('[data-daynote]')) { day().n = t.value; clearTimeout(t._t); t._t = setTimeout(() => save('days'), 600); }
});
const n0 = s => parseFloat(String(s).replace(',', '.'));
document.addEventListener('submit', e => {
  e.preventDefault(); const f = e.target, v = Object.fromEntries(new FormData(f)); if (X.submit(f, v) || Mo.submit(f, v) || Ca.submit(f, v) || Od.submit(f, v)) return;
  if (f.id === 'fdate') {
    const err = t => { const p = $('#de', f); p.textContent = t; p.hidden = !t; if (t) $('#dd', f).focus(); }, b = { m: v.m, d: v.d }; if (!okD(v.d)) return err('Укажите дату.');
    if (v.m === 'lmp') { b.c = Math.round(n0(v.c)); if (!(b.c >= 21 && b.c <= 45)) return err('Длина цикла обычно от 21 до 45 дней.'); } if (v.m === 'us') { b.w = Math.round(n0(v.w)); b.q = Math.round(n0(v.q)) || 0; if (!(b.w >= 4 && b.w <= 41 && b.q >= 0 && b.q <= 6)) return err('Впишите срок из заключения: недели и дни.'); }
    const ed = calcEdd(b), t = 280 - diff(ed, today()); if (t < 0) return err('По этой дате беременность ещё не началась. Проверьте число и год.'); if (t > 301) return err('По этой дате уже больше 43 недель. Проверьте число и год.');
    err(''); Object.assign(P(), { edd: ed, base: b, status: P().status === 'born' ? '' : P().status || '' }); save('prof'); viewW = null; document.activeElement?.blur(); if (route() !== 'today') location.hash = '#today'; render(1); toast(`Дата родов: ${dm(ed)}`);
  }
  if (f.id === 'fvis') { const id = f.dataset.id, V = S.visits; V.at ||= {}; V.note ||= {}; if (okD(v.date)) V.at[id] = { date: v.date, time: v.time }; else delete V.at[id]; V.note[id] = v.note; V.done ||= {}; v.done ? V.done[id] = true : delete V.done[id]; save('visits'); dlg.close(); render(); toast('Сохранено'); }
  if (f.id === 'fbp') { const s = Math.round(n0(v.s)), d = Math.round(n0(v.di)); if (!(s >= 60 && s <= 260 && d >= 30 && d <= 180 && d < s)) { toast('Проверьте числа: верхнее больше нижнего'); return; } (S.body.bp ||= []).unshift({ d: today(), s, di: d }); save('body'); render(); }
  if (f.id === 'fw') { const x = n0(v.v); if (!(x >= 30 && x <= 250)) { toast('Впишите вес в килограммах'); return; } const l = S.body.w ||= [], i = l.findIndex(q => q.d === today()); i >= 0 ? l[i].v = x : l.unshift({ d: today(), v: x }); save('body'); render(); toast('Вес записан'); }
  if (f.id === 'fh') { const h = n0(v.h), w = n0(v.w0); if (!(h >= 120 && h <= 220 && w >= 30 && w <= 250)) { toast('Рост в сантиметрах, вес в килограммах'); return; } S.body.h = h; S.body.w0 = w; save('body'); render(); toast('Сохранено'); }
  if (f.id === 'flet') { const m = $('[data-act=mom][aria-pressed=true]')?.dataset.m, t = v.t.trim(); if (!t && !m) { toast('Напишите хотя бы слово'); return; } const g = P().edd && !P().status ? ga() : null; (S.letters.l ||= []).unshift({ id: uid(), d: today(), g: g ? gaT(g) : '', t, m: m || '' }); save('letters'); document.activeElement?.blur(); render(); toast('Сохранено'); }
  if (f.classList.contains('fadd')) { const t = v.t.trim(), g = f.dataset.g; if (!t) return; g === 'q' ? (S.lists.q ||= []).push({ id: uid(), t }) : (S.lists.own ||= []).push({ id: uid(), g, t }); save('lists'); render(); $(`#a-${g}`)?.focus({ preventScroll: true }); }
  if (f.id === 'fprof') { Object.assign(P(), { em: v.em.trim(), hos: v.hos.trim(), doc: v.doc.trim(), rh: v.rh }); save('prof'); document.activeElement?.blur(); render(); toast('Сохранено'); }
  if (f.id === 'fborn') { if (!okD(v.d) || v.d > today()) { toast('Укажите дату рождения'); return; } Object.assign(P(), { status: 'born', born: v.d }); save('prof'); dlg.close(); location.hash = '#today'; render(1); }
  if (f.id === 'fres') { try { const j = JSON.parse(SOLO.take() || v.t), ob = x => x && typeof x === 'object' && !Array.isArray(x), ks = SL.filter(k => ob(j.S?.[k]) && Object.keys(j.S[k]).length); if (j.anor !== 1 || !ks.length) throw 0; S = Object.assign(blank(), Object.fromEntries(ks.map(k => [k, j.S[k]]))); SL.forEach(save); dlg.close(); location.hash = '#today'; render(1); SOLO.put(j).then(() => softRender()); toast('Записи восстановлены'); } catch { toast('Это не похоже на копию из «Анора»'); } }
});
setInterval(() => { const k = $('#kc'), c = $('#cc'); if (k && S.kicks.now) k.textContent = mmss(Date.now() - S.kicks.now.s); if (c && S.contr.now) c.textContent = mmss(Date.now() - S.contr.now); }, 500);
let dayNow = today(); document.addEventListener('visibilitychange', () => { if (!document.hidden && today() !== dayNow) { dayNow = today(); calD = calM = null; softRender(); } });
let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { drawGrowth(); drawBody(); tieLabels(); Ca.draw(); }, 150); });
addEventListener('hashchange', () => { if (dlg.open) dlg.close(); render(); });
addEventListener('claude:export', e => { if (route() === 'food') e.detail.setRows('#food', FOODS.map(f => ({ [tr('Продукт')]: tr(f[0]), [tr('Можно ли')]: tr(FS[f[1]][0]), [tr('Почему')]: tr(f[2]) }))); if (route() === 'help') e.detail.setRows('#sgl', SIGNS.map(s => ({ [tr('Признак')]: tr(s.t), [tr('Что делать')]: tr(LV[s.lvl][0]), [tr('Подробнее')]: tr(s.d) }))); });

/* черновики переживают обновление страницы */
const drafts = () => Object.fromEntries($$('main input[id]:not([type=checkbox]),main textarea[id],main select[id]').filter(e => e.value !== (e.defaultValue ?? '') || e.tagName === 'SELECT').map(e => [e.id, e.value]));
const hot = window.claude?.hot; hot?.snapshot(() => ({ d: drafts(), viewW, calM, calD, r: route(), x: X.snap(), m: Mo.snap() }));
const start = async d => { d = d || {}; if (window.anorLang && anorLang() !== lang()) await langOn(); viewW = d.viewW ?? null; calM = d.calM || null; calD = d.calD || null; X.restore(d.x); Mo.restore(d.m); render(1); if (d.r === route()) Object.entries(d.d || {}).forEach(([i, v]) => { const e = document.getElementById(i); if (e && e.value !== v) { e.value = v; if (e.tagName === 'SELECT') e.dispatchEvent(new Event('change', { bubbles: true })); } }); connect(); };
hot?.ready ? hot.ready(start) : start(hot?.data);
}
