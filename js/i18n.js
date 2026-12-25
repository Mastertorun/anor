/* Анор: узбекский язык. Русский текст на экране переводится по словарю из uz.js сразу после отрисовки, до показа кадра.
   Ключ словаря — русская фраза без неразрывных пробелов: числа в ней заменены на #, даты на @, «5 недель» и «1 неделя» сведены к «# недель».
   В переводе {1}, {2} — числа и даты по порядку, просто # и @ — следующее по очереди. В шаблонах {a} — слово, которое переводится отдельно, {a!} — слово как есть.
   Записи женщины (translate="no") не переводятся. Кириллица получается из латиницы. */
(() => {
'use strict';
const M = ['января','февраля','марта','апреля','мая','июня','июля','августа','сентября','октября','ноября','декабря'], MU = ['yanvar','fevral','mart','aprel','may','iyun','iyul','avgust','sentabr','oktabr','noyabr','dekabr'];
const MN = ['Январь','Февраль','Март','Апрель','Май','Июнь','Июль','Август','Сентябрь','Октябрь','Ноябрь','Декабрь'], MS = ['янв','фев','мар','апр','мая','июн','июл','авг','сен','окт','ноя','дек'], MSU = ['yan','fev','mar','apr','may','iyn','iyl','avg','sen','okt','noy','dek'];
/* единицы после числа: разные русские формы сводим к одной */
const UN = [['неделя|недели', 'недель'], ['день|дня', 'дней'], ['час|часа', 'часов'], ['толчок|толчка', 'толчков'], ['событие|события', 'событий'], ['запись|записи', 'записей'], ['вопрос|вопроса', 'вопросов'], ['показатель|показателя', 'показателей'], ['страница|страницы', 'страниц'], ['кормление|кормления', 'кормлений'], ['раза', 'раз'], ['письмо|письма', 'писем'], ['фотография|фотографии', 'фотографий'], ['сантиметр|сантиметра', 'сантиметров'], ['минута|минуты', 'минут']].map(([a, b]) => [new RegExp(`# (?:${a})(?![а-яё])`, 'g'), '# ' + b]);
const rD = new RegExp(`(\\d{1,2})(?:–(\\d{1,2}))? (${M.join('|')})(?: (20[1-4]\\d))?(?![а-яё])|(${MN.join('|')}) (\\d{4})|(\\d{1,2}) (${MS.join('|')})(?![а-яё])`, 'g'), rN = /\d+(?:[.,:]\d+)*/g;
let L = 'ru', DIC = null, PAT = [], cache = new Map(), ready = null; const miss = window.__miss = new Set();
const uD = m => m[5] ? `${m[6]}-yil ${MU[MN.indexOf(m[5])]}` : m[7] ? `${m[7]}-${MSU[MS.indexOf(m[8])]}` : `${m[4] ? m[4] + '-yil ' : ''}${m[1]}${m[2] ? '–' + m[2] : ''}-${MU[M.indexOf(m[3])]}`;
const units = k => { UN.forEach(([r, t]) => { k = k.replace(r, t); }); return k; };
function norm(s) {
  s = s.replace(/[\u00A0\s]+/g, ' ').replace(/[\u2060\u00AD]/g, '').trim(); const v = []; let k = '', i = 0, m; rD.lastIndex = 0; const parts = [];
  while ((m = rD.exec(s))) { parts.push(s.slice(i, m.index), uD(m)); i = m.index + m[0].length; } parts.push(s.slice(i));
  parts.forEach((p, j) => { if (j % 2) { v.push(p); k += '@'; } else k += p.replace(rN, x => { v.push(x); return '#'; }); });
  return [units(k), v];
}
const cnt = s => (s.match(/[#@]/g) || []).length;
const put = (t, v) => { let i = 0; return t.replace(/\{(\d)\}|[#@]/g, (a, n) => (n ? v[n - 1] : v[i++]) ?? ''); };
const flip = s => { const c = s[0], u = c.toUpperCase(); return (c === u ? c.toLowerCase() : u) + s.slice(1); };
const get = k => { let t = DIC.get(k); if (t !== undefined) return t; if (!/[.!?…]$/.test(k) && (t = DIC.get(k + '.')) !== undefined) return t.replace(/\.$/, ''); if (/^[А-ЯЁа-яё]/.test(k) && (t = DIC.get(flip(k))) !== undefined) return /^\p{L}/u.test(t) ? flip(t) : t; };
const comp = ([ru, uz]) => { const q = units(ru).split(/\{([a-z]!?)\}/); return [new RegExp('^' + q.map((p, i) => i % 2 ? '(.+?)' : '(' + p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')').join('') + '$'), q, uz]; };
function pat(k, v, d) {
  next: for (const [re, q, uz] of PAT) { const m = re.exec(k); if (!m) continue; let p = 0; const own = [], w = {}; for (let i = 0; i < q.length; i++) { const n = cnt(m[i + 1]), s = v.slice(p, p + n); p += n; if (i % 2 === 0) own.push(...s); else if (q[i][1]) w[q[i][0]] = '{{' + put(m[i + 1], s) + '}}'; else { const r = piece(m[i + 1], s, d + 1); if (r === null) continue next; w[q[i]] = r; } } return put(uz, own).replace(/\{([a-z])!?\}/g, (_, a) => w[a] ?? ''); }
  return null;
}
/* фраза, собранная из частей: переводим по кускам, если известен каждый кусок */
const SEP = [[/([.!?…»]) /g, ' '], [/(;) /g, ' '], [/(:) /g, ' '], [/(,) /g, ' '], [/( —) /g, ' '], [/([#@]) (?=[#@])/g, ' ']];
function piece(k, v, d = 0) {
  if (!/[а-яё]/i.test(k)) return put(k, v); let t = get(k); if (t !== undefined) return put(t, v); if (d > 9) return null;
  if ((t = pat(k, v, d)) !== null) return t;
  const m = k.match(/^(.*[^.!?…:;,—])( —|[.!?…:;,]+)$/) || k.match(/^()$/); if (m && m[1]) { const a = piece(m[1], v, d + 1); if (a !== null) return a + m[2]; }
  for (const [r, j] of SEP) {
    const p = k.replace(r, '$1\u0001').split('\u0001'); if (p.length < 2) continue; let i = 0, a = 0; const out = [];
    /* сначала пробуем взять несколько фраз сразу: в словаре часто лежит целый абзац */
    while (a < p.length) { let y = null, b = a === 0 ? p.length - 1 : p.length; for (; b > a; b--) { const x = p.slice(a, b).join(j), n = cnt(x), w = v.slice(i, i + n); if (b - a > 1) { const t = get(x); y = t === undefined ? null : put(t, w); } else y = piece(x, w, d + 1); if (y !== null) { i += n; break; } } if (y === null) { out.length = 0; break; } out.push(y); a = b; }
    if (out.length) return out.join(j);
  }
  return null;
}
const nb = s => s.replace(/(\d) (?=(kg|g|sm|mm|ml|mkg|mg|°C|%|hafta|kun|soat|daqiqa|oy|marta|yil)(?![a-z]))/g, '$1\u00A0').replace(/ — /g, '\u00A0— ');
/* ---------- латиница → кириллица ---------- */
const DI = [['yo‘', 'йў'], ['o‘', 'ў'], ['g‘', 'ғ'], ['sh', 'ш'], ['ch', 'ч'], ['yo', 'ё'], ['yu', 'ю'], ['ya', 'я'], ['ye', 'е']], ON = { a:'а', b:'б', c:'с', d:'д', e:'е', f:'ф', g:'г', h:'ҳ', i:'и', j:'ж', k:'к', l:'л', m:'м', n:'н', o:'о', p:'п', q:'қ', r:'р', s:'с', t:'т', u:'у', v:'в', x:'х', y:'й', z:'з', '’':'ъ', w:'в' };
let CX = new Map();
/* слово из словаря исключений целиком или по основе, остальное по буквам; большие буквы остаются на своих местах */
function word(w) {
  const l = w.toLowerCase(), big = r => w.length > 1 && w === w.toUpperCase() ? r.toUpperCase() : w[0] !== l[0] ? r[0].toUpperCase() + r.slice(1) : r; let r = CX.get(l); if (r !== undefined) return big(r);
  for (let n = l.length; n > 2; n--) { r = CX.get(l.slice(0, n) + '*'); if (r !== undefined) return big(r) + low(w.slice(n), 1); } return low(w, 0);
}
function low(w, mid) {
  const l = w.toLowerCase(); let r = '', i = 0; const put = (t, n) => { r += w[i] === l[i] ? t : t.length > 1 && w[i + 1] === l[i + 1] ? t[0].toUpperCase() + t.slice(1) : t.toUpperCase(); i += n; }; if (!mid && l[0] === 'e') put('э', 1);
  while (i < l.length) { const d = DI.find(x => l.startsWith(x[0], i)); if (l.startsWith('s’h', i)) put('сҳ', 3); else if (d) put(d[1], d[0].length); else if (l[i] === 'e' && i && /[aeiou‘’]/.test(l[i - 1])) put('э', 1); else put(ON[l[i]] ?? l[i], 1); } return r;
}
const cyr = s => s.replace(/\{\{(.*?)\}\}|[A-Za-z‘’]*[A-Za-z][A-Za-z‘’]*/g, (w, k) => { if (k !== undefined) return k; const [a, b] = w.split('’'); return KEEP.has(w) ? w : b !== undefined && KEEP.has(a) ? a + '’' + low(b, 1) : word(w); });
const KEEP = new Set(['NHS', 'EHD', 'MedlinePlus', 'Mayo', 'Clinic', 'Claude', 'PDF', 'JPEG', 'PNG', 'CDC', 'ACOG', 'NICE', 'HSE', 'FDA', 'MSD', 'MHRA', 'MCH', 'MCHC', 'MPV', 'PDW', 'PCT', 'MCV', 'RDW', 'HBsAg', 'anti', 'HCV', 'PAPP', 'IgG', 'IgM', 'SPF', 'B', 'D', 'C', 'A', 'E', 'K', 'T', 'MoM']);
/* ---------- перевод ---------- */
function T(s) { if (L === 'ru' || !DIC || !/[а-яё]/i.test(s)) return s; const c = cache.get(s); if (c !== undefined) return c; const a = s.match(/^\s*/)[0], z = s.match(/\s*$/)[0], [k, v] = norm(s); let r = piece(k, v); if (r === null) { miss.add(k); r = s; } else { r = a + nb(L === 'uzc' ? cyr(r) : r.replace(/\{\{(.*?)\}\}/g, '$1')) + z; } cache.set(s, r); return r; }
const AT = ['aria-label', 'placeholder', 'title', 'alt'], SKIP = '[translate="no"],.tx2,textarea,script,style';
const done = new WeakMap(); /* что уже поставлено переводчиком: кириллицу второй раз не переводим */
const txt = n => { const s = n.nodeValue; if (/[а-яё]/i.test(s) && done.get(n) !== s && !n.parentElement?.closest(SKIP)) { const t = T(s).replace(/(\d)-(?=\p{L})/gu, '$1-\u2060'); done.set(n, t); if (t !== s) n.nodeValue = t; } }; /* «21-mart» не рвём на дефисе */
const el = e => { for (const a of AT) { const s = e.getAttribute(a); if (s && /[а-яё]/i.test(s) && e.getAttribute('data-t-' + a) !== s && !e.closest('[data-noatt]')) { const t = T(s); if (t !== s) e.setAttribute(a, t); if (L === 'uzc') e.setAttribute('data-t-' + a, t); } } };
function walk(root) { if (root.nodeType === 3) return txt(root); if (root.nodeType !== 1) return; el(root); const w = document.createTreeWalker(root, 5); let n; while ((n = w.nextNode())) n.nodeType === 3 ? txt(n) : el(n); }
let ob = null; const watch = () => { ob ||= new MutationObserver(l => { if (L === 'ru') return; ob.disconnect(); for (const m of l) m.type === 'childList' ? m.addedNodes.forEach(walk) : m.type === 'characterData' ? txt(m.target) : el(m.target); on(); }); on(); }, on = () => ob.observe(document.documentElement, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: AT });
const load = () => ready ||= new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'js/uz.js'; s.onload = () => { DIC = new Map(Object.entries(window.ANOR_UZ)); PAT = (window.ANOR_UP || []).map(comp); CX = new Map(Object.entries(window.ANOR_CX || {})); ok(); }; s.onerror = () => { ready = null; s.remove(); no(new Error('uz.js')); }; document.head.append(s); });
/* словарь грузится только тем, кто выбрал узбекский */
window.anorSet = async l => { if (l === L) return; if (l !== 'ru') await load(); L = l; cache = new Map(); document.documentElement.lang = l === 'ru' ? 'ru' : l === 'uz' ? 'uz' : 'uz-Cyrl'; if (l === 'ru') { ob?.disconnect(); ob = null; } else watch(); };
window.anorT = T; window.anorLang = () => L; window.anorWalk = walk; window.anorNorm = norm; window.anorCyr = cyr;
/* проверка в node: словарь подставляется напрямую */
window.anorTest = (l, a, b, c) => { L = l; DIC = new Map(Object.entries(a)); PAT = b.map(comp); CX = new Map(Object.entries(c)); cache = new Map(); };
})();
