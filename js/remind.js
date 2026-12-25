/* Напоминания: маленькие дела дня, доброе слово утром и начало каждой недели.
   Само приложение звонить не умеет, поэтому всё можно добавить в календарь телефона (.ics). */
window.ANOR_REMIND = h => {
'use strict';
const { $, $$, esc, ty, ic, head, tile, save, toast, uid, today, addD, diff, D, S, P, ga, at, cw, EM, wkN, wkT, wks, saveF, tr, wordOn, foot, render, dlg } = h;
/* id, значок, дело, пояснение, время, каждый день (0) или день недели, с недели, по неделю, включено сразу, куда ведёт */
const REM = [
  ["water", "drop", "Стакан воды", "Пейте понемногу весь день, в жару больше.", ["10:00", "15:00"], 0, 0, 42, 1, ""],
  ["snack", "ok", "Небольшой перекус", "На пустой желудок тошнит сильнее.", ["11:00", "16:30"], 0, 4, 14, 1, "food"],
  ["walk", "foot", "Прогулка", "Двадцать минут спокойным шагом. Нехорошо себя чувствуете — пропустите.", ["17:30"], 0, 0, 42, 1, "move"],
  ["rest", "calm", "Полежать двадцать минут", "Без телефона. Можно просто закрыть глаза.", ["14:00"], 0, 0, 42, 1, ""],
  ["talk", "chat", "Поговорить с малышом", "Расскажите, как прошёл день, или спойте.", ["19:30"], 0, 18, 42, 1, "letters"],
  ["kick", "foot", "Прислушаться к шевелениям", "Важен привычный ритм. Меньше обычного — звоните врачу сразу.", ["20:30"], 0, 28, 42, 1, "kicks"],
  ["side", "moon", "Засыпать на боку", "Правый или левый, как удобнее. Проснулись на спине — повернитесь.", ["22:00"], 0, 28, 42, 1, ""],
  ["floor", "spark", "Мышцы тазового дна", "Сжать, подержать, отпустить. Таймер есть в разделе «Спокойствие».", ["12:30"], 0, 8, 42, 0, "calm"],
  ["breath", "calm", "Медленное дыхание", "Вдох на 4 счёта, выдох на 6. Хватит трёх минут.", ["21:00"], 0, 0, 42, 0, "calm"],
  ["legs", "wave", "Поднять ноги повыше", "Десять минут на подушке, и отёк уменьшится.", ["20:00"], 0, 20, 42, 0, ""],
  ["bp", "scale", "Измерить давление", "Если дома есть тонометр. 140 на 90 и выше — звоните врачу в тот же день.", ["09:00"], "MO", 20, 42, 0, "body"],
  ["belly", "cam", "Фото живота", "Раз в неделю, на одном и том же месте.", ["12:00"], "SU", 10, 42, 0, "album"],
  ["letter", "pen", "Письмо малышу", "Три строчки о том, какой была неделя.", ["19:00"], "SU", 4, 42, 0, "letters"],
  ["ask", "doc", "Вопросы врачу", "Запишите всё, что накопилось за неделю.", ["18:00"], "FR", 4, 42, 0, "doctor"],
  ["close", "heart", "Позвонить близкому человеку", "Тому, после кого становится легче.", ["19:00"], "WE", 0, 42, 0, ""],
  ["bag", "bag", "Проверить сумку в роддом", "Документы, зарядка, вещи для вас и малыша.", ["12:00"], "SA", 32, 42, 1, "lists"]
];
const DAY = { MO: [1, 'По понедельникам'], WE: [3, 'По средам'], FR: [5, 'По пятницам'], SA: [6, 'По субботам'], SU: [0, 'По воскресеньям'] };
const R = () => S().lists.rem ||= {}, live = () => P().edd && !P().status;
const isOn = r => R().on?.[r[0]] ?? r[8], tms = r => R().tm?.[r[0]] || r[4], own = () => R().own || [], T = /^([01]\d|2[0-3]):[0-5]\d$/;
const sp = k => ({ on: R().sp?.[k]?.on ?? 1, tm: R().sp?.[k]?.tm || (k === 'word' ? '08:30' : '09:00') });
/* дела на сегодня: своё время, своя неделя, свой день недели */
function due() {
  if (!live()) return []; const w = ga().w, wd = new Date().getDay();
  return [...REM.filter(r => isOn(r) && w >= r[6] && w <= r[7] && (!r[5] || DAY[r[5]][0] === wd)).flatMap(r => tms(r).map((t, i) => ({ id: r[0] + '-' + i, t, n: r[2], go: r[9] }))), ...own().map(o => ({ id: o.id, t: o.tm, n: o.t, own: 1 }))].sort((a, b) => a.t < b.t ? -1 : 1);
}
const done = () => R().dn?.d === today() ? R().dn.l : [];
function box() {
  const l = due(), dn = done(), left = l.filter(x => !dn.includes(x.id)); if (!live()) return '';
  return `<div id="rem"><h2 style="margin-bottom:6px">Для себя сегодня</h2>${l.length ? l.map(x => `<label class="chk"><input type="checkbox" data-rdo="${esc(x.id)}" ${dn.includes(x.id) ? 'checked' : ''}><span${x.own ? ' translate="no"' : ''}>${esc(x.n)}</span><i class="tm">${x.t}</i></label>`).join('') : `<p class="mut">${ty('На сегодня ничего не включено.')}</p>`}${l.length && !left.length ? `<p style="margin-top:12px">${ty('На сегодня всё. Вы позаботились о себе.')}</p>` : ''}<a class="tx" href="#remind">Все напоминания</a></div>`;
}
const row = r => { const w = ga()?.w ?? 0, on = isOn(r); return `<li><label class="chk"><input type="checkbox" data-ron="${r[0]}" ${on ? 'checked' : ''}><span><b>${r[2]}</b><small>${ty(r[3])}</small>${w < r[6] ? `<small class="mut">С ${wkN(r[6])}-й недели</small>` : r[5] ? `<small class="mut">${DAY[r[5]][1]}</small>` : ''}</span><i>${ic(r[1])}</i></label><div class="tms" ${on ? '' : 'hidden'}>${tms(r).map((t, i) => `<input type="time" data-rtm="${r[0]}" data-i="${i}" value="${t}" aria-label="Время">`).join('')}</div></li>`; };
const spRow = (k, t, d) => { const s = sp(k); return `<li><label class="chk"><input type="checkbox" data-rsp="${k}" ${s.on ? 'checked' : ''}><span><b>${t}</b><small>${ty(d)}</small></span><i>${ic(k === 'word' ? 'heart' : 'spark')}</i></label><div class="tms" ${s.on ? '' : 'hidden'}><input type="time" data-rspt="${k}" value="${s.tm}" aria-label="Время"></div></li>`; };
function vRemind() {
  if (!live()) return head('Напоминания', '', '', ['diary', 'Дневник']) + `<section class="sec"><div class="in gap"><p>${ty('Напоминания «Анор» могли остаться в календаре телефона. Уберите их там, чтобы они не приходили.')}</p></div></section>${foot}`;
  const w = ga().w, L = REM.filter(r => w <= r[7]);
  return head('Напоминания', 'Небольшие дела для вас и малыша. Включите те, что подходят.', '', ['diary', 'Дневник']) + `<section class="rose sec"><div class="in"><div class="gap" style="max-width:640px"><h2>Чтобы телефон напоминал сам</h2><p>${ty('Приложение само звонить не умеет. Добавьте напоминания в календарь телефона, и сигнал придёт вовремя, даже без интернета.')}</p><ul class="rml">${spRow('word', 'Доброе слово утром', 'Каждый день новое, до самой встречи.')}${spRow('week', 'Новая неделя', 'В день, когда начинается неделя: что нового у малыша.')}</ul><button class="btn wide" data-act="remics">${ic('cal')}Добавить в календарь телефона</button><p class="sm mut">${ty('Телефон спросит, в какой календарь их добавить. Лучше выбрать отдельный: тогда всё легко убрать разом. Поменяли время или список — уберите старые и добавьте снова.')}</p></div></div></section>
  <section class="sec"><div class="in two"><div><h2>Каждый день</h2><ul class="rml">${L.filter(r => !r[5]).map(row).join('')}</ul></div><div><h2>Раз в неделю</h2><ul class="rml">${L.filter(r => r[5]).map(row).join('')}</ul></div></div></section>
  <section class="rose sec"><div class="in"><div class="gap" style="max-width:640px"><h2>Свои</h2>${own().length ? `<ul class="rml">${own().map(o => `<li><div class="chk own"><i>${ic('star')}</i><span><b translate="no">${esc(o.t)}</b><small class="mut">${o.tm}</small></span><button class="icb" data-act="remdel" data-id="${esc(o.id)}" aria-label="Удалить напоминание">${ic('x')}</button></div></li>`).join('')}</ul>` : ''}<form id="frem" class="gap"><label class="f"><span>Что напомнить?</span><input type="text" id="rmt" name="t" maxlength="80"></label><label class="f"><span>Время</span><input type="time" id="rmm" name="m" value="12:00"></label><button class="btn">${ic('plus')}Добавить напоминание</button></form><a class="tx" href="#meds">Лекарства и витамины напоминают о себе отдельно</a></div></div></section>${foot}`;
}
/* ---------- файл для календаря ---------- */
function cal() {
  const f = s => s.replace(/-/g, ''), x = s => String(s).replace(/\u00A0/g, ' ').replace(/([,;\\])/g, '\\$1').replace(/\n/g, '\\n'), t0 = today(), end = at(41, 6), out = [];
  const ev = (id, sum, d, tm, rule, note) => out.push('BEGIN:VEVENT', `UID:${id}@anor`, `DTSTAMP:${f(t0)}T000000Z`, `DTSTART:${f(d)}T${tm.replace(':', '')}00`, 'DURATION:PT10M', ...(rule ? [`RRULE:${rule}`] : []), `SUMMARY:${x(sum)}`, ...(note ? [`DESCRIPTION:${x(note)}`] : []), 'TRANSP:TRANSPARENT', 'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${x(sum)}`, 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT');
  REM.filter(isOn).forEach(r => { let d = at(r[6]) > t0 ? at(r[6]) : t0; const e = r[7] >= 42 ? end : at(r[7], 6); if (r[5]) while (D(d).getDay() !== DAY[r[5]][0]) d = addD(d, 1); if (d <= e) tms(r).forEach((t, i) => ev(`${r[0]}-${i}`, tr(r[2]), d, t, `FREQ=${r[5] ? 'WEEKLY' : 'DAILY'};UNTIL=${f(e)}T235959`, tr(r[3]))); });
  own().forEach(o => ev(o.id, o.t, t0, o.tm, `FREQ=DAILY;UNTIL=${f(end)}T235959`));
  const s1 = sp('word'), s2 = sp('week'), n = Math.max(0, diff(end, t0));
  if (s1.on) for (let i = 1; i <= n; i++) { const d = addD(t0, i); ev('word-' + f(d), tr(wordOn(d)), d, s1.tm); }
  if (s2.on) for (let w = Math.max(1, ga().w + 1); w <= 41; w++) { const m = EM() && w < 3 ? wkT(w) : `Сегодня ${wks(wkN(w))}${EM() ? ' от зачатия' : ''}`; ev('week-' + w, `${tr(m)}. ${tr(WEEKS[w].t)}`, at(w), s2.tm, '', tr(DEEP[w].a)); }
  return out.length ? ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Anor//RU', 'X-WR-CALNAME:' + tr('Анор'), ...out, 'END:VCALENDAR'].map(l => l.length > 36 ? l.match(/.{1,36}/gu).join('\r\n ') : l).join('\r\n') : '';
}
const redraw = () => { const b = $('#rem'); if (b) b.outerHTML = box(); };
document.addEventListener('change', e => { const t = e.target, q = t.dataset; if (!q) return;
  if (q.rdo) { const l = done().filter(x => x !== q.rdo); if (t.checked) l.push(q.rdo); R().dn = { d: today(), l }; save('lists'); redraw(); $(`[data-rdo="${CSS.escape(q.rdo)}"]`)?.focus({ preventScroll: true }); if (t.checked) toast(tr(PRAISE[(l.length + D(today()).getDate()) % PRAISE.length])); }
  else if (q.ron || q.rsp) { if (q.ron) (R().on ||= {})[q.ron] = t.checked ? 1 : 0; else (R().sp ||= {})[q.rsp] = { on: t.checked ? 1 : 0, tm: sp(q.rsp).tm }; save('lists'); const b = t.closest('li').querySelector('.tms'); if (b) b.hidden = !t.checked; }
  else if (q.rtm && T.test(t.value)) { const r = REM.find(x => x[0] === q.rtm), l = [...tms(r)]; l[+q.i] = t.value; (R().tm ||= {})[q.rtm] = l; save('lists'); }
  else if (q.rspt && T.test(t.value)) { (R().sp ||= {})[q.rspt] = { on: 1, tm: t.value }; save('lists'); }
});
document.addEventListener('submit', e => { if (e.target.id !== 'frem') return; e.preventDefault(); const t = $('#rmt').value.trim(), m = $('#rmm').value; if (!t || !T.test(m)) return $('#rmt').focus(); (R().own ||= []).push({ id: uid(), t, tm: m }); save('lists'); render(); });
return {
  routes: { remind: vRemind }, tab: { remind: 'diary' }, box, cal, due,
  tile: () => live() ? tile('remind', 'Напоминания', 'Вода, прогулки, отдых и добрые слова', ic('bell')) : '',
  /* календарь остановлен, а сигналы в телефоне могли остаться */
  left: () => R().ex ? `<p class="mut">${ty('Напоминания «Анор» могли остаться в календаре телефона. Уберите их там, чтобы они не приходили.')}</p>` : '',
  actions: {
    remdel: b => { R().own = own().filter(o => o.id !== b.dataset.id); save('lists'); render(); },
    remics: async () => { const c = cal(); if (!c) return toast('На сегодня ничего не включено.'); if (await saveF('anor-napominaniya.ics', c)) { R().ex = 1; save('lists'); toast('Готово. Откройте файл, чтобы добавить напоминания'); } }
  }
};
};
