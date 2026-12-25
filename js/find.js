/* Поиск «Можно ли…» по всему приложению. Ответы на частые вопросы — в ASKS, остальное собирается из готовых разделов. */
Object.assign(SRC, {
  nhst: ['NHS, поездки', 'Поездки и перелёты во время беременности', 'https://www.nhs.uk/pregnancy/keeping-well/Travelling/'],
  nhss: ['NHS, баня', 'Сауна, джакузи и парная во время беременности', 'https://www.nhs.uk/common-health-questions/pregnancy/is-it-safe-to-use-a-sauna-or-Jacuzzi-if-i-am-pregnant/'],
  nhsh: ['NHS, краска', 'Краска для волос во время беременности', 'https://www.nhs.uk/start-for-life/pregnancy/using-hair-dye-in-pregnancy-is-it-safe/'],
  nhsx: ['NHS, близость', 'Секс во время беременности', 'https://www.nhs.uk/pregnancy/keeping-well/sex/'],
  nhsc: ['NHS, курение', 'Как бросить курить во время беременности', 'https://www.nhs.uk/pregnancy/keeping-well/stop-smoking/'],
  pbb: ['Pregnancy, Birth and Baby', 'Служба правительства Австралии: чего избегать во время беременности', 'https://www.pregnancybirthbaby.org.au/pregnancy/nutrition-and-lifestyle/things-to-avoid-during-pregnancy'],
  alb: ['Здравоохранение Альберты', 'Канада: косметика, химия и рентген во время беременности', 'https://myhealth.alberta.ca/health/pages/conditions.aspx?Hwid=tn7383'],
  ucla: ['UCLA Health', 'Клиника Калифорнийского университета: частые вопросы о беременности', 'https://www.uclahealth.org/medical-services/birthplace/pregnancy-education/prenatal-education/your-pregnancy/pregnancy-frequently-asked-questions'],
  rama: ['BMC Pregnancy, 2018', 'Glazier J. и соавт. Пост в Рамадан и исходы беременности: систематический обзор', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6202808'],
  ramd: ['Frontiers, 2022', 'Kumar S., Diamond T. Пост в Рамадан и диабет беременных: обзор', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC9263982']
});
/* [о чём, можно ли, ответ, источники, слова, по которым ищут] */
const ASKS = [
  ['Летать на самолёте', 'ok', 'При обычной беременности можно, удобнее всего с четвёртого по шестой месяц. После 28 недель авиакомпания может попросить справку, к 37 неделям может не пустить. Летите дольше четырёх часов — пейте воду и вставайте раз в полчаса.', ['nhst'], 'самолет лететь полет перелет путешествие отпуск рейс авиа', 'samolyot uchish parvoz sayohat'],
  ['Долгая дорога в машине', 'care', 'Останавливайтесь и разминайтесь, не ведите машину всю дорогу одна. Ремень нужен всегда: нижняя лента под животом, верхняя между грудями.', ['nhst'], 'машина авто ехать дорога ремень водить руль поезд автобус поездка', 'mashina yol haydash kamar safar'],
  ['Баня, сауна, джакузи', 'no', 'Лучше отложить. В жару тело перегревается, и может закружиться голова. Исследований мало, поэтому врачи советуют осторожность.', ['nhss', 'pbb'], 'баня хаммам сауна парная джакузи горячая ванна спа парилка', 'hammom sauna issiq vanna bug'],
  ['Краска для волос', 'ok', 'Обычно можно: через кожу головы проникает очень мало. Многие ждут 12 недель. Красьте в проветренной комнате, в перчатках, и не держите краску дольше, чем написано.', ['nhsh', 'pbb'], 'красить покрасить волосы краска окрашивание мелирование осветлить хна басма', 'soch boyash boyoq xina'],
  ['Близость', 'ok', 'При обычной беременности можно, выкидыша и ранних родов это не вызывает. Нельзя, если было сильное кровотечение, плацента лежит низко, отошли воды или запретил врач.', ['nhsx'], 'секс близость интим половая жизнь спать с мужем оргазм супружеская', 'jinsiy aloqa yaqinlik seks er xotin'],
  ['Держать пост в Рамадан', 'care', 'Беременным разрешено не поститься. При диабете врачи советуют не держать пост совсем. В большом обзоре вес малышей от поста не отличался, но про другие риски данных мало. Решайте вместе с врачом.', ['rama', 'ramd'], 'рамадан пост поститься руза ораза ифтар сахар держать', 'ramazon roza rozа tutish iftor saharlik'],
  ['Лечить зубы', 'ok', 'Лечите, не откладывайте, и скажите стоматологу о беременности. Местное обезболивание и нужный снимок зуба считаются безопасными.', ['ucla', 'pbb'], 'болит зуб зубы стоматолог дантист анестезия укол пломба десна лечить удалить', 'ogriyapti tish stomatolog davolash ogriqsizlantirish plomba'],
  ['Рентген', 'care', 'Сразу скажите, что беременны. Снимок отложат или заменят на УЗИ или МРТ. Один снимок, где живота нет в кадре, даёт малышу очень малую дозу.', ['pbb', 'alb'], 'рентген снимок флюорография облучение кт томография мрт', 'rentgen flyuorografiya suratga nurlanish'],
  ['Кальян, вейп, сигареты, насвай', 'no', 'Нет, ни в каком виде: никотин и вредные вещества проходят к малышу через плаценту. Бросить полезно на любом сроке, врач подскажет, как.', ['nhsc', 'pbb'], 'кальян вейп курить курение сигарета насвай насвой никотин табак айкос дым', 'chilim veyp chekish sigaret nos nosvoy tamaki'],
  ['Массаж', 'care', 'Можно у специалиста, который знает, что вы беременны. Помогает, когда устали спина и ноги. Сначала спросите врача.', ['pbb'], 'массаж массажист размять', 'massaj uqalash'],
  ['Красить стены и делать ремонт', 'care', 'Современные краски на воде пахнут, но почти не опасны. Старую краску не шкурьте: в ней бывает свинец. Лучше пусть красит кто-то другой, особенно в первые месяцы.', ['pbb'], 'ремонт красить стены краска лак клей обои запах растворитель', 'remont devor boyash yelim hid'],
  ['Кошка дома', 'care', 'Отдавать её не нужно. Лоток пусть чистит другой: через него можно заразиться токсоплазмозом. В саду работайте в перчатках и мойте руки перед едой.', ['pbb'], 'кошка кот котенок лоток токсоплазмоз туалет сад земля', 'mushuk toksoplazmoz bog tuproq'],
  ['Лак для ногтей и маникюр', 'ok', 'Обычно можно, но в проветренной комнате: у лаков и жидкостей сильный запах, а исследований мало.', ['alb'], 'маникюр ногти лак гель педикюр наращивание', 'tirnoq lak manikyur pedikyur'],
  ['Солярий и автозагар', 'no', 'Солярий пропустите: он повышает риск рака кожи. Крем-автозагар можно, а спрей лучше не вдыхать.', ['pbb'], 'солярий загар загорать автозагар солнце', 'solyariy qorayish quyosh'],
  ['Поднимать тяжёлое', 'care', 'Штангу и тяжёлую технику отложите, мебель и сумки отдайте другим. Если тяжести входят в вашу работу, скажите врачу.', ['pbb'], 'тяжелое тяжести поднимать сумки мебель нести штанга ведро коляска', 'ogir kotarish yuk sumka mebel'],
  ['Прививки', 'ok', 'Неживые прививки безопасны. Живые обычно откладывают до родов. Какие нужны вам, скажет врач.', ['nhst'], 'прививка вакцина вакцинация грипп коклюш укол ковид', 'emlash vaksina gripp kokyol'],
  ['Лекарство от боли и простуды', 'care', 'От боли и жара чаще выбирают парацетамол. Ибупрофен и похожие лекарства обычно не советуют, а с 20 недель они опасны. Любую таблетку сначала покажите врачу.', ['sps'], 'лекарство таблетка парацетамол ибупрофен нурофен аспирин анальгин но-шпа ношпа цитрамон простуда насморк кашель грипп жар антибиотик', 'dori tabletka paratsetamol ibuprofen aspirin shamollash tumov yotal ogriq qoldiruvchi antibiotik'],
  ['Спать на спине или животе', 'care', 'Сначала спите, как удобно. После 28 недель засыпайте на боку, правом или левом. Проснулись на спине — просто повернитесь.', ['nhs'], 'спать сон спина бок живот поза лежать спине боку животе', 'uxlash uyqu orqa yonbosh qorin yotish']
];
/* слова, которых нет в самих названиях: по-русски и по-узбекски */
const ALSO = [
  ['подходит', 'йога бассейн плавание плавать фитнес зал зарядка велосипед пилатес yoga basseyn suzish fitnes mashq velosiped'], ['отложить', 'бег прыжки лыжи ролики коньки каток борьба лошадь дайвинг sakrash chang ot minish'],
  ['алкогол', 'вино пиво водка шампанское коньяк спирт глинтвейн vino pivo aroq shampan spirt ichimlik'], ['кофе', 'кофеин капучино латте эспрессо энергетик кола qahva kofe kola energetik'], ['чай', 'choy'], ['сыр', 'pishloq бри камамбер'], ['рыб', 'baliq селедка сельдь'], ['яйц', 'tuxum яичница'], ['печен', 'jigar'],
  ['мед', 'asal'], ['молоко', 'sut'], ['тошнот', 'мутит рвота токсикоз konglim aynish qayt qusish toksikoz'], ['изжог', 'zarda qaynash жжет'], ['запор', 'qabziyat стул туалет геморрой'], ['отек', 'shish опухли отекли'], ['спин', 'поясница bel ogrigi'], ['бессонниц', 'не могу уснуть uyqusizlik'], ['судорог', 'сводит ногу икры tomir tortish'], ['анеми', 'гемоглобин железо ферритин gemoglobin temir']
];
const POPQ = ['Самолёт', 'Баня', 'Краска для волос', 'Рамадан', 'Кофе', 'Зубы', 'Близость', 'Кошка'];

const ANOR_FIND = h => {
'use strict';
const { $, esc, ty, ic, src, head, foot, tr, S, P, save, uid, toast, render, X, EM, wkN } = h;
const STOP = new Set('можно ли мне нам нельзя беременным беременной беременная беременна беременности при во время что чтобы если как а и в на с со у я меня почему сейчас есть это или для от до по за не ни же бы то ей жене она он мы mumkinmi mumkin boladimi bolmaydimi homilador homiladorlik homiladorlikda homiladorlar ayol uchun qilsa bolsa va yoki bilan men menga nima nega qanday kerak kerakmi'.split(' '));
const LAT = Object.fromEntries('а a б b в v г g д d е e ж j з z и i й y к k л l м m н n о o п p р r с s т t у u ф f х x ц ts ч ch ш sh щ sh ы i э e ю yu я ya ў o қ q ғ g ҳ h'.split(' ').map((x, i, a) => i % 2 ? null : [x, a[i + 1]]).filter(Boolean));
const low = s => String(s).toLowerCase().replace(/ё/g, 'е').replace(/[\u00AD\u2060]/g, '').replace(/[‘’ʻʼ'`´]/g, ''), lat = s => s.replace(/[ъь]/g, '').replace(/[а-яўқғҳ]/g, c => LAT[c] ?? c), W = s => low(s).split(/[^a-zа-яўқғҳ0-9]+/).filter(Boolean);
/* основа слова: у русских и узбекских слов меняется конец */
const stem = w => w.length > 7 ? w.slice(0, -3) : w.length > 5 ? w.slice(0, -2) : w.length > 3 ? w.slice(0, -1) : w;
const near = (a, b) => { if (Math.abs(a.length - b.length) > 1) return false; let i = 0, j = 0, e = 0; while (i < a.length && j < b.length) { if (a[i] === b[j]) { i++; j++; continue; } if (++e > 1) return false; if (a.length > b.length) i++; else if (a.length < b.length) j++; else { i++; j++; } } return e + (a.length - i) + (b.length - j) < 2; };
let ix = null, lg = '', q = '';
function build() {
  const l = [], add = (t, x, o) => l.push({ t, x, ...o });
  ASKS.forEach(a => add(a[0], a[2], { v: a[1], s: a[3], k: a[4] + ' ' + a[5], w: 3 }));
  FOODS.filter(f => !/^Насвай/.test(f[0])).forEach(f => add(f[0], f[2], { v: f[1], n: 'Еда', go: 'food', w: 2 }));
  SIGNS.forEach(s => add(s.t, s.d, { lv: s.lvl, s: [s.src], n: 'Когда к врачу', go: 'help', w: 2 }));
  RELIEF.forEach(r => add(r[0], r[1], { n: 'Что поможет', go: 'relief', w: 2 })); MYTHS.forEach(m => add(m[0], `${m[1]}. ${m[2]}`, { n: 'Мифы и приметы', go: 'myths', w: 1 })); MOVE.forEach(m => add(m[0], m[1], { n: 'Движение', go: 'move', w: 1 }));
  ODAT.forEach(g => g[1].forEach(o => add(o[0], o[4], { k: o[1], n: 'Традиции', go: 'odat', w: 1 }))); VISITS.forEach(v => add(v.t, `${v.what.slice(0, 4).join('. ')}.`, { n: 'Визиты', go: 'visits', w: 1 }));
  LABS.list.forEach(z => z.w && add(z.n, z.w, { n: 'Анализы', go: 'labs', w: 1 }));
  WEEKS.forEach((w, i) => w && w.n.forEach(x => { const [k, tx, s] = x.split('|'); if (k !== 'b') add(k === 't' ? 'Совет недели' : 'Что вы можете чувствовать', tx, { s: [s], wk: i, w: 0 }); }));
  l.forEach(e => { const u = tr(e.t) + ' ' + tr(e.x), al = ALSO.filter(a => low(e.t).split(/[^а-я]+/).some(w => w.startsWith(a[0]))).map(a => a[1]).join(' ');
    e.a = [...new Set([...W(e.t), ...W(tr(e.t)), ...W((e.k || '') + ' ' + al)].map(lat))]; e.b = [...new Set([...W(e.x), ...W(u)].map(lat))]; });
  return l;
}
function look(text) {
  if (!ix || lg !== (window.anorLang?.() || 'ru')) { ix = build(); lg = window.anorLang?.() || 'ru'; }
  const ts = [...new Set(W(text).filter(w => !STOP.has(w) && !STOP.has(lat(w)) && w.length > 1).map(lat))]; if (!ts.length) return [];
  const hit = (w, t, z) => { const s = stem(t); return w === t ? 1 : w.startsWith(t) && t.length > 2 ? .9 : s.length > 2 && w.startsWith(s) && (t.length > 5 || w.length <= t.length + 1) ? .75 : z && t.length > 4 && near(w.slice(0, t.length), t) ? .5 : 0; };
  /* редкое слово важнее частого: «болит зуб» — это про зуб. Опечатки прощаем, только если точных слов не нашлось */
  const run = z => { const M = ix.map(e => ts.map(t => [Math.max(0, ...e.a.map(w => hit(w, t, z))) * 6, Math.max(0, ...e.b.map(w => hit(w, t) > .7 ? 1 : 0))])), idf = ts.map((_, i) => 1 / Math.sqrt(1 + M.filter(m => m[i][0]).length));
    return ix.map((e, j) => { let sc = 0, n = 0, top = 0; M[j].forEach(([x, y], i) => { const m = Math.max(x, y) * idf[i]; if (m) { n++; top += x > 0; } sc += m; }); return !n || n < ts.length / 2 ? null : { e, top, sc: (sc * (n / ts.length) * 4 + e.w / 2) * (top ? 1 : .4) }; }).filter(Boolean).sort((a, b) => b.sc - a.sc); };
  let l = run(0); if (!l.some(x => x.top)) { const f = run(1); if (f.some(x => x.top)) l = f; }
  return l.filter(x => x.sc >= l[0].sc * .42 && (l[0].top < ts.length || x.top === ts.length)).slice(0, 6).map(x => x.e);
}
const V = { ok: ['Можно', 'ok'], care: ['С оговоркой', 'bang'], no: ['Лучше не надо', 'x'] }, LV = { red: 'Сейчас: врач или скорая', amber: 'Сегодня: позвоните врачу', green: 'Обычно это норма' };
const card = e => `<li class="fnd"><div class="row" style="gap:8px;flex-wrap:wrap">${e.v ? `<span class="s ${e.v}">${ic(V[e.v][1])}</span><b class="fv">${V[e.v][0]}</b>` : e.lv ? `<b class="fv lv-${e.lv}">${LV[e.lv]}</b>` : `<span class="sm mut">${e.wk ? `Неделя ${wkN(e.wk)}` : e.n}</span>`}</div><h2>${ty(e.t)}</h2><p>${ty(e.x)}</p><div class="row wrap" style="gap:2px 18px">${(e.s || []).map(src).join('')}${e.go ? `<a class="tx" href="#${e.go}">${e.n}</a>` : ''}</div></li>`;
const list = () => {
  if (!q.trim()) return `<div class="gap"><p class="mut">${ty('Например:')}</p><div class="chips" style="flex-wrap:wrap;overflow:visible">${POPQ.map(x => `<button class="chip" data-act="fpop" data-q="${x}">${x}</button>`).join('')}</div></div>`;
  const fl = X.flag(q), l = look(q).filter(e => !fl || e.lv === 'red'), red = fl ? X.flagCard(fl) : '';
  return red + (fl && !l.length ? '' : l.length ? `<ul class="fnl">${l.map(card).join('')}</ul>` : `<div class="gap"><p>${ty('Такого ответа пока нет. Сохраните вопрос, чтобы не забыть спросить врача.')}</p></div>`) + `<div class="row wrap" style="margin-top:18px"><button class="btn lt" data-act="fask">${ic('doc')}Спросить врача об этом</button>${X.askBar('') ? `<a class="btn ln" href="#ask">${ic('chat')}Спросить помощника</a>` : ''}</div>`;
};
const field = (id, ph) => `<label class="srch">${ic('find')}<input type="search" id="${id}" placeholder="${ph}" aria-label="${ph}" value="${id === 'ff' ? esc(q) : ''}" maxlength="120" autocomplete="off" enterkeyhint="search"></label>`;
const vFind = () => head('Можно ли…', 'Еда, симптомы, анализы, приметы и всё, о чём обычно спрашивают.', '', ['tips', 'Советы']) + `<section class="sec"><div class="in gap" style="max-width:760px">${field('ff', 'Самолёт, баня, болит спина')}<div id="fres2" aria-live="polite">${list()}</div></div></section>${foot}`;
let tm = 0; const show = () => { const b = $('#fres2'); if (b) b.innerHTML = list(); };
document.addEventListener('input', e => { if (e.target.id !== 'ff') return; q = e.target.value; clearTimeout(tm); tm = setTimeout(show, 160); });
return {
  routes: { find: vFind }, tab: { find: 'tips' }, look,
  /* поле на других страницах просто открывает поиск */
  bar: () => `<a class="fbar" href="#find">${ic('find')}<span>${ty('Можно ли… Спросите о чём угодно')}</span></a>`,
  after: r => { if (r === 'find' && !q) $('#ff')?.focus({ preventScroll: true }); },
  actions: {
    fpop: b => { q = tr(b.dataset.q); $('#ff').value = q; show(); },
    fask: () => { const t = q.trim(); if (!t) return; (S().lists.q ||= []).push({ id: uid(), t: t[0].toUpperCase() + t.slice(1) }); save('lists'); toast('Вопрос сохранён для врача'); }
  }
};
};
