// Electron Configurations: Study, Practice and Test on how the electrons fill each element, in the way of Periodic
// Table (and the geography tools before it): a set of elements picked on the left, four kinds of question, misses
// that come back in Practice, and a timed Test whose best score is kept for each set. The elements are Periodic
// Table's (../periodic-table/data/elements.json), the table is drawn by ../js/ptable.js, and the configurations
// are read, written out and worked out by config.js.
import { createTable } from '../js/ptable.js';
import * as C from './config.js';

const $ = (id) => document.getElementById(id);
const store = SiteProgress.tool('electron-config');

/* ---------------- the elements and ions ---------------- */
let ELEMENTS;
try {
	const res = await fetch(new URL('../periodic-table/data/elements.json', import.meta.url));
	if (!res.ok) throw new Error(res.status);
	ELEMENTS = await res.json();
} catch {
	$('pEyebrow').textContent = 'Couldn’t load';
	$('pName').textContent = 'Check your connection and reload the page.';
	throw new Error('elements.json did not load');
}
// the subshell that the element's block fills, by where it is in the table: 3d for Sc–Zn
const posSub = (e) => (e.block === 's' ? e.period + 's' : e.block === 'p' ? e.period + 'p' : e.block === 'd' ? e.period - 1 + 'd' : e.period - 2 + 'f');
for (const e of ELEMENTS) {
	e.c = C.fromStored(e.config);
	e.core = C.coreOf(e.n);
	e.note = C.exceptionNote(e, e.c); // why it isn't what the Aufbau rule predicts; null if it is
	e.sub = posSub(e);
}
const BY_N = new Map(ELEMENTS.map((e) => [e.n, e]));
const BY_SYM = new Map(ELEMENTS.map((e) => [e.sym, e]));
const IONS = C.IONS.map((ion) => {
	const e = BY_SYM.get(ion.sym);
	return { ...ion, e, core: e.core, c: C.ionConfig(e.n, e.c, ion.charge), label: C.ionLabel(ion) };
});
const ionsOf = (e) => IONS.filter((ion) => ion.e === e);

// The element sets down the left, as in Periodic Table, and the exceptions to the filling order
const GROUP_SUB = { 1: 'H, alkali metals', 2: 'alkaline earth', 13: 'boron group', 14: 'carbon group', 15: 'pnictogens', 16: 'chalcogens', 17: 'halogens', 18: 'noble gases' };
const SETS = [
	{ head: 'Elements' },
	{ id: 'all', label: 'All elements', test: () => true },
	{ id: 'first20', label: 'First 20', sub: 'H–Ca', test: (e) => e.n <= 20 },
	{ id: 'first36', label: 'First 36', sub: 'H–Kr', test: (e) => e.n <= 36 },
	{ id: 'main', label: 'Main groups', sub: 's & p', test: (e) => e.block === 's' || e.block === 'p' },
	{ id: 'exc', label: 'Exceptions', sub: 'Cr, Cu…', tip: 'the ones that don’t follow the filling order', test: (e) => !!e.note },
	{ head: 'Periods' },
	...[1, 2, 3, 4, 5, 6, 7].map((p) => ({ id: 'p' + p, label: 'Period ' + p, half: true, test: (e) => e.period === p })),
	{ head: 'Groups' },
	...[1, 2, 13, 14, 15, 16, 17, 18].map((g) => ({ id: 'g' + g, label: 'Group ' + g, tip: GROUP_SUB[g], half: true, test: (e) => e.group === g })),
	{ head: 'Blocks' },
	{ id: 'bs', label: 's-block', tip: 'groups 1–2 and helium: filling an s subshell', half: true, test: (e) => e.block === 's' },
	{ id: 'bp', label: 'p-block', tip: 'groups 13–18, but not helium: filling a p subshell', half: true, test: (e) => e.block === 'p' },
	{ id: 'bd', label: 'd-block', tip: 'the transition metals, groups 3–12: filling a d subshell', half: true, test: (e) => e.block === 'd' },
	{ id: 'bf', label: 'f-block', tip: 'the lanthanides and actinides: filling an f subshell', half: true, test: (e) => e.block === 'f' },
];
const SET_BY_ID = new Map(SETS.filter((s) => s.id).map((s) => [s.id, s]));
// Sets can be combined, as in Periodic Table: 'p1+p2+p3' is everything in any of them
const SET_ORDER = SETS.filter((s) => s.id).map((s) => s.id);
function normSet(ids) {
	const ks = [...new Set(ids)].filter((k) => SET_BY_ID.has(k));
	if (!ks.length || ks.includes('all')) return 'all';
	return ks.sort((a, b) => SET_ORDER.indexOf(a) - SET_ORDER.indexOf(b)).join('+');
}
const setIds = (v) => v.split('+');
const validSet = (v) => (typeof v === 'string' && setIds(v).every((k) => SET_BY_ID.has(k)) ? normSet(setIds(v)) : 'all');

/* ---------------- settings ---------------- */
const oneOf = (v, list, d) => (list.includes(v) ? v : d);
const state = {
	mode: oneOf(store.get('mode', 'study'), ['study', 'practice', 'test'], 'study'),
	format: oneOf(store.get('format', 'type'), ['click', 'type', 'boxes', 'ion'], 'type'),
	level: oneOf(store.get('level', 'easy'), ['easy', 'hard'], 'easy'),
	set: validSet(store.get('set', 'all')),
	mix: store.get('mixSets', false) === true,
	// rutherfordium (104) on: their configurations are only calculated. Asked about unless turned off.
	predicted: store.get('predicted', true) !== false,
	order: oneOf(store.get('order', 'fill'), ['fill', 'shell'], 'fill'), // how configurations are written out
};
// A link from Periodic Table (?el=26) opens Study on that element
const linked = BY_N.get(Number(new URLSearchParams(location.search).get('el')));
if (linked) state.mode = 'study';

const FORMAT_LABEL = { click: 'Click the element', type: 'Type the configuration', boxes: 'Fill the boxes', ion: 'Ions' };
let setMemo = null;
function setOf() {
	if (!setMemo || setMemo.id !== state.set) {
		const parts = setIds(state.set).map((k) => SET_BY_ID.get(k));
		setMemo = { id: state.set, test: (e) => parts.some((s) => s.test(e)) };
	}
	return setMemo;
}
const inSet = (e) => setOf().test(e);
const askable = (e) => !e.configPredicted || state.predicted;
const isIon = (x) => !!x.id;
const keyOf = (x) => x.id ?? x.n; // an element, or an ion ('Fe2+')
const elOf = (x) => x.e ?? x;
// what's asked about in this set: the elements, or for Ions the ions of its elements
function scope() {
	if (state.mode === 'study') return ELEMENTS.filter(inSet);
	if (state.format === 'ion') return IONS.filter((ion) => inSet(ion.e));
	return ELEMENTS.filter((e) => inSet(e) && askable(e));
}

/* ---------------- small helpers ---------------- */
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const fold = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z]/g, '');
const fmtTime = (ms) => {
	const s = Math.floor(ms / 1000);
	return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};
const fmtScore = (n) => (Number.isInteger(n) ? String(n) : n.toFixed(1));
const lower = (e) => e.name.toLowerCase();
// a configuration written out, with its noble-gas core, in the chosen order; HTML with superscripts
const conf = (c, core) => C.format(c, { core, order: state.order, html: true });
const confOf = (x) => conf(x.c, x.core);
const fullOf = (x) => conf(x.c, null);
const predTag = (x) => (elOf(x).configPredicted && !isIon(x) ? '<span class="pred">(predicted)</span>' : '');
const listSubs = (subs) => {
	const s = C.sortSubs(subs, state.order);
	return s.length === 1 ? s[0] : `${s.slice(0, -1).join(', ')} and ${s.at(-1)}`;
};
function shuffle(a) {
	for (let i = a.length - 1; i > 0; i--) {
		const j = Math.floor(Math.random() * (i + 1));
		[a[i], a[j]] = [a[j], a[i]];
	}
	return a;
}
let toastTimer;
function toast(msg, kind = '', ms = 2600) {
	const t = $('toast');
	t.innerHTML = msg;
	t.className = 'toast show ' + kind;
	clearTimeout(toastTimer);
	toastTimer = setTimeout(() => t.classList.remove('show'), ms);
}
let pulseTimer;
function pulsePrompt(kind) {
	const p = $('prompt');
	p.classList.remove('is-ok', 'is-bad', 'is-close');
	p.classList.add('is-' + kind);
	clearTimeout(pulseTimer);
	pulseTimer = setTimeout(() => p.classList.remove('is-ok', 'is-bad', 'is-close'), 700);
}

/* ---------------- the table and the filling-order chart ---------------- */
let table, tiles;
function buildTable() {
	table = createTable({
		board: $('board'), table: $('ptable'), elements: ELEMENTS, onClick: onTile,
		tileHTML: (e) => `<span class="num">${e.n}</span><span class="sym">${e.sym}</span><span class="sub">${e.sub}</span>`,
	});
	tiles = table.tiles;
	for (const e of ELEMENTS) tiles.get(e.n).style.setProperty('--c', `var(--c-${e.block})`);
	buildChart(table.add('', 'chart', 4, '2 / 5', 14));
}
// The Aufbau diagram: the subshells in a grid, n across and s, p, d, f down, with an arrow along each diagonal.
// Following the arrows one after another gives the filling order (numbered in each box). Each box fills up with
// the electrons of the element or ion shown; hovering one picks out the part of the table that fills it.
const chartCells = new Map();
function buildChart(box) {
	box.removeAttribute('aria-hidden');
	box.id = 'chart';
	const cw = 100, ch = 40, gx = 14, gy = 12, top = 16;
	const x = (n) => (n - 1) * (cw + gx);
	const y = (l) => top + l * (ch + gy);
	const W = 7 * cw + 6 * gx, H = top + 4 * ch + 3 * gy + 14;
	const ns = 'http://www.w3.org/2000/svg';
	const el = (tag, attrs, parent) => {
		const n = document.createElementNS(ns, tag);
		for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
		parent.appendChild(n);
		return n;
	};
	const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, preserveAspectRatio: 'xMidYMid meet', role: 'img', 'aria-label': 'The filling order: ' + C.FILL_ORDER.join(', ') }, box);
	// the arrows, under the boxes: along each diagonal of equal n + l, from high l to low
	const step = [cw + gx, -(ch + gy)];
	const len = Math.hypot(...step);
	const L = (sub) => 'spdf'.indexOf(sub[1]);
	for (let k = 1; k <= 8; k++) {
		const cells = C.FILL_ORDER.filter((s) => Number(s[0]) + L(s) === k);
		if (!cells.length) continue;
		const centre = (s) => [x(Number(s[0])) + cw / 2, y(L(s)) + ch / 2];
		const [x0, y0] = centre(cells[0]);
		const [x1, y1] = centre(cells.at(-1));
		const a = [x0 - step[0] * 0.42, y0 - step[1] * 0.42];
		const b = [x1 + step[0] * 0.5, y1 + step[1] * 0.5];
		el('line', { class: 'arrow', x1: a[0], y1: a[1], x2: b[0], y2: b[1] }, svg);
		const [ux, uy] = [step[0] / len, step[1] / len];
		const tip = [b[0] + ux * 7, b[1] + uy * 7];
		const side = (s) => [b[0] - uy * 5 * s, b[1] + ux * 5 * s];
		el('polygon', { class: 'arrowhead', points: [tip, side(1), side(-1)].map((p) => p.join(',')).join(' ') }, svg);
	}
	C.FILL_ORDER.forEach((sub, i) => {
		const n = Number(sub[0]), l = L(sub);
		const g = el('g', { class: 'cell', style: `--c: var(--c-${sub[1]})` }, svg);
		el('rect', { x: x(n), y: y(l), width: cw, height: ch, rx: 7 }, g);
		const bar = el('rect', { class: 'bar', x: x(n) + 2, y: y(l) + 2, width: 0, height: ch - 4, rx: 5 }, g);
		el('text', { class: 'idx', x: x(n) + 6, y: y(l) + 13 }, g).textContent = i + 1;
		const name = el('text', { class: 'name', x: x(n) + cw / 2, y: y(l) + ch / 2 + 7, 'text-anchor': 'middle' }, g);
		name.textContent = sub;
		const count = el('tspan', { class: 'count', dy: -8 }, name);
		chartCells.set(sub, { g, bar, count, cap: C.capOf(sub), w: cw - 4 });
		g.addEventListener('mouseenter', () => focusSub(sub));
		g.addEventListener('mouseleave', () => focusSub(null));
	});
	el('text', { class: 'caption', x: 0, y: y(3) + ch / 2 + 5 }, svg).innerHTML = '<tspan>Filling order</tspan>: follow the arrows';
}
function focusSub(sub) {
	$('ptable').classList.toggle('focus', !!sub);
	for (const e of ELEMENTS) tiles.get(e.n).classList.toggle('hl', e.sub === sub);
	for (const [s, cell] of chartCells) cell.g.classList.toggle('hl', s === sub);
}
// the chart, filled with a configuration (or empty), or hidden
function renderChart(c, show) {
	$('chart').classList.toggle('is-off', !show);
	for (const [sub, cell] of chartCells) {
		const k = (c && c[sub]) || 0;
		cell.bar.setAttribute('width', (cell.w * k) / cell.cap);
		cell.g.classList.toggle('full', k === cell.cap);
		cell.count.textContent = k ? String(k) : '';
	}
}
// how a tile looks now
function renderTable() {
	const study = state.mode === 'study' && !review;
	const easy = state.level === 'easy';
	let colored = study || !!review, subs = study || !!review;
	let chartConf = null;
	const cur = session && session.current;
	const shown = cur && (session.phase === 'reveal' || session.busy);
	if (study && studyCur) chartConf = studyCur.c;
	else if (cur && shown) chartConf = cur.c;
	if (session && !review) colored = subs = easy;
	renderChart(chartConf, study || !!review || easy);
	$('ptable').classList.toggle('colored', colored);
	$('ptable').classList.toggle('no-sub', !subs);
	for (const e of ELEMENTS) {
		const b = tiles.get(e.n);
		let status = null, showSym = true, showNum = true, lit = false, sel = false, out = !inSet(e);
		if (review) {
			status = review.status.get(e.n) || null;
			out = !status;
		} else if (study) {
			sel = studyCur && studyCur.n === e.n;
		} else if (session) {
			out = out || (state.format !== 'ion' && !askable(e)) || (state.format === 'ion' && !ionsOf(e).length);
			const isCur = cur && elOf(cur).n === e.n;
			if (easy && state.format !== 'ion') status = session.result.get(e.n) || null;
			if (state.format === 'click') {
				// the question is the configuration: where it is on the table. Easy shows the symbols.
				lit = isCur && shown;
				showSym = easy || !!status || (isCur && shown);
				showNum = !!status || (isCur && shown);
			} else {
				lit = isCur;
				showNum = easy || !!status;
			}
		}
		b.classList.toggle('ok', status === 'ok');
		b.classList.toggle('bad', status === 'bad');
		b.classList.toggle('close', false);
		b.classList.toggle('no-sym', !showSym);
		b.classList.toggle('no-num', !showNum);
		b.classList.toggle('lit', lit);
		b.classList.toggle('sel', sel);
		b.classList.toggle('out', out);
		b.title = study || review ? `${e.name} (${e.sym}), ${e.n}: ${C.format(e.c, { core: e.core, order: state.order })}` : '';
		b.setAttribute('aria-label', study || review || (showSym && showNum) ? `${e.name}, ${e.n}` : showSym ? e.name : 'Element');
	}
	table.follow();
}

/* ---------------- orbital boxes ---------------- */
const ARROWS = ['', '↑', '↑↓'];
const BOX_WORDS = ['empty', 'one electron', 'two electrons'];
// The boxes for an element: its noble-gas core, then one box per orbital of each subshell of its period. Shown
// filled (Study, and the answer), or to be filled in (Fill the boxes).
function renderBoxes(e, edit) {
	const box = $('boxes');
	box.replaceChildren();
	box.classList.toggle('shown', !edit);
	if (e.core) {
		const core = document.createElement('div');
		core.className = 'bx-core';
		core.textContent = `[${e.core}]`;
		box.appendChild(core);
	}
	for (const sub of C.sortSubs(C.periodSubs(e.period), state.order)) {
		const g = document.createElement('div');
		g.className = 'bx-g';
		g.style.setProperty('--c', `var(--c-${sub[1]})`);
		const mark = edit && session.boxMarks[sub];
		if (mark) g.classList.add('is-' + mark);
		const row = document.createElement('div');
		row.className = 'bx-row';
		const vals = edit ? session.boxes[sub] : C.boxesOf(sub, e.c[sub] || 0);
		vals.forEach((v, i) => {
			const b = document.createElement(edit ? 'button' : 'span');
			b.className = 'bx';
			b.textContent = ARROWS[v];
			b.setAttribute('aria-label', `${sub}, box ${i + 1}: ${BOX_WORDS[v]}`);
			if (edit) {
				b.type = 'button';
				const turn = (by) => {
					if (session.busy || session.phase === 'reveal') return;
					session.boxes[sub][i] = (session.boxes[sub][i] + by + 3) % 3;
					delete session.boxMarks[sub];
					renderBoxes(e, true);
					box.querySelectorAll('.bx-g')[C.sortSubs(C.periodSubs(e.period), state.order).indexOf(sub)].querySelectorAll('.bx')[i].focus();
				};
				b.addEventListener('click', () => turn(1));
				b.addEventListener('contextmenu', (ev) => {
					ev.preventDefault();
					turn(-1);
				});
			}
			row.appendChild(b);
		});
		const lbl = document.createElement('span');
		lbl.className = 'lbl';
		lbl.textContent = sub;
		g.append(row, lbl);
		box.appendChild(g);
	}
}
function emptyBoxes(e) {
	session.boxes = Object.fromEntries(C.periodSubs(e.period).map((s) => [s, Array(C.capOf(s) / 2).fill(0)]));
	session.boxMarks = {};
}

/* ---------------- Study ---------------- */
let studyItems = [], studyCur = null;
function startStudy(keepN) {
	studyItems = scope();
	studyCur = (keepN && BY_N.get(keepN)) || studyItems[0] || null;
}
function studyStep(dir) {
	if (!studyItems.length) return;
	const len = studyItems.length;
	const i = studyCur ? studyItems.findIndex((e) => e.n === studyCur.n) : -1;
	if (i >= 0) studyCur = studyItems[(i + dir + len) % len];
	else {
		const n = studyCur ? studyCur.n : 0;
		studyCur = dir > 0 ? studyItems.find((e) => e.n > n) || studyItems[0] : studyItems.findLast((e) => e.n < n) || studyItems[len - 1];
	}
	renderAll();
}
// the exception's explanation, with what Aufbau predicts
const exceptionHTML = (e) =>
	`<span class="note"><b>An exception.</b> The filling order predicts ${conf(C.aufbau(e.n), e.core)}, but ${lower(e)} is ${confOf(e)}. ${esc(e.note)}</span>`;
function describe(e) {
	const parts = [];
	if (e.core) parts.push(`Written out in full: <span class="full">${fullOf(e)}</span>`);
	const ions = ionsOf(e);
	if (ions.length) parts.push('Ions: ' + ions.map((ion) => `<b>${ion.label}</b> ${confOf(ion)}`).join(' · '));
	if (e.configPredicted) parts.push('Calculated, not measured: elements this heavy are made only a few atoms at a time.');
	let html = parts.join('<br>');
	if (e.note) html += exceptionHTML(e);
	return html;
}

/* ---------------- Practice and Test ---------------- */
let session = null, sessionSeq = 0, review = null, timer = null;
const statKey = (k) => `${state.format}:${k}`;
const typed = () => state.format === 'type' || state.format === 'ion';
const easy = () => state.level === 'easy';
function startSession(onlyKeys) {
	review = null;
	if (state.mode === 'study') {
		session = null;
		stopTimer();
		startStudy(studyCur?.n);
		renderAll();
		return;
	}
	let items = scope();
	if (onlyKeys) items = items.filter((x) => onlyKeys.includes(keyOf(x)));
	shuffle(items);
	if (state.mode === 'practice') {
		// the ones missed most before come first
		const hist = store.get('stats', {});
		const weak = (x) => {
			const h = hist[statKey(keyOf(x))];
			return h ? h[1] - h[0] * 0.5 : 0;
		};
		items = items.map((x, i) => [x, weak(x), i]).sort((a, b) => b[1] - a[1] || a[2] - b[2]).map((x) => x[0]);
	}
	session = {
		id: ++sessionSeq, items, queue: items.slice(), total: items.length, done: 0, attempts: 0, correct: 0, streak: 0,
		start: performance.now(), end: null, current: null, phase: 'ask', everMissed: new Set(), result: new Map(),
		busy: false, tried: new Set(), note: '', boxes: {}, boxMarks: {},
	};
	startTimer();
	nextItem();
}
function later(ms) {
	const id = session && session.id;
	setTimeout(() => {
		if (session && session.id === id) nextItem();
	}, ms);
}
function nextItem() {
	if (!session) return;
	session.busy = false;
	if (!session.queue.length) return finishSession();
	session.current = session.queue.shift();
	showQuestion();
}
function showQuestion() {
	session.phase = 'ask';
	session.note = '';
	if (state.format === 'boxes') emptyBoxes(session.current);
	$('answer').value = '';
	$('answer').classList.remove('is-bad');
	renderAll();
	if (typed()) focusAnswer();
}
function focusAnswer() {
	if (matchMedia('(pointer: fine)').matches) $('answer').focus({ preventScroll: true });
}
// Easy: leave this one for later
function moveQuestion() {
	if (!session || !session.current || session.busy || session.phase === 'reveal') return;
	if (!session.queue.length) return toast('That’s the last one.');
	session.queue.push(session.current);
	session.current = session.queue.shift();
	showQuestion();
}
function recordStat(k, ok) {
	const hist = store.get('stats', {});
	const h = hist[statKey(k)] || [0, 0];
	h[ok ? 0 : 1]++;
	hist[statKey(k)] = h;
	store.set('stats', hist);
}
function onTile(e) {
	if (review) {
		const st = review.status.get(e.n);
		return toast(`<b>${e.name}</b> (${e.sym}): ${confOf(e)}${st ? '' : ' · not in this round'}`, st === 'ok' ? 'ok' : st === 'bad' ? 'bad' : '');
	}
	if (state.mode === 'study') {
		studyCur = e;
		return renderAll();
	}
	if (!session || !session.current || session.busy || state.format !== 'click') return;
	if (!inSet(e)) return toast('That one isn’t in this set.', 'bad');
	const cur = session.current;
	if (e.n !== cur.n && easy() && session.result.get(e.n)) return; // Easy: one already answered doesn't count again
	const right = e.n === cur.n;
	if (session.phase === 'reveal') {
		if (right) {
			table.flash(e.n, 'ok');
			session.busy = true;
			later(350);
		} else {
			table.flash(e.n, 'bad');
			toast(`That’s not it: ${cur.name} is lit up.`, 'bad');
		}
		return;
	}
	session.attempts++;
	if (right) gotIt(cur);
	else {
		table.flash(e.n, 'bad');
		toast(easy() ? `That’s ${e.name}: ${confOf(e)}.` : 'Not that one.', 'bad');
		missed(cur);
	}
	renderStats();
}
// What was typed, or filled in, against the answer. Returns { ok }, or { invalid, msg } for something that can't be
// read (it doesn't count), or { msg, soft } for a wrong answer; soft is the Aufbau prediction for an exception,
// which on Easy doesn't count against you.
function judge(cur, c) {
	const want = cur.c;
	if (C.same(c, want)) return { ok: true };
	const name = isIon(cur) ? cur.label : lower(cur);
	const e = elOf(cur);
	const got = C.electrons(c), need = C.electrons(want);
	// an exception, answered as the filling order predicts
	if (!isIon(cur) && e.note && C.same(c, C.aufbau(e.n))) {
		return { soft: true, msg: `That’s what the filling order predicts, but ${lower(e)} is an exception.`, note: `<span class="note"><b>An exception.</b> ${esc(e.note)}</span>` };
	}
	if (isIon(cur) && C.same(c, e.c)) return { msg: `That’s the neutral atom. ${name} has ${cur.charge > 0 ? 'lost' : 'gained'} ${Math.abs(cur.charge)} electron${Math.abs(cur.charge) === 1 ? '' : 's'}.` };
	if (isIon(cur) && cur.charge > 0 && C.same(c, C.ionFromEnd(e.c, cur.charge))) {
		// taken from the subshell that filled last (3d) instead of the outermost shell (4s)
		const subs = Object.keys(e.c);
		const kept = subs.find((s) => (c[s] || 0) > (want[s] || 0));
		const took = subs.find((s) => (c[s] || 0) < (want[s] || 0));
		return {
			msg: 'Nearly: but they come off the outermost shell first.',
			note: `<span class="note"><b>Ions lose their outermost electrons first.</b> ${kept} is further out than ${took}, so it empties first, even though it filled first.</span>`,
		};
	}
	if (got !== need) {
		const other = !isIon(cur) && BY_N.get(got);
		const whose = other && C.same(c, other.c) ? ` That’s ${lower(other)}’s configuration.` : '';
		return { msg: `That’s ${got} electrons; ${name} has ${need}.${whose}` };
	}
	const diff = [...new Set([...Object.keys(c), ...Object.keys(want)])].filter((s) => (c[s] || 0) !== (want[s] || 0));
	return { msg: diff.length <= 3 ? `Not quite: look again at ${listSubs(diff)}.` : 'Not quite.' };
}
function submitAnswer(text) {
	if (!session || !session.current || session.busy || !typed() || review) return;
	const cur = session.current;
	if (!text.trim()) return skip();
	const parsed = C.parseTyped(text);
	if (parsed.error) {
		badInput();
		return toast(parsed.error, 'bad', 4000);
	}
	const res = judge(cur, parsed.c);
	if (session.phase === 'reveal') {
		if (res.ok) {
			$('answer').value = '';
			session.busy = true;
			if (!isIon(cur)) table.flash(cur.n, 'ok');
			later(350);
		} else {
			badInput();
			toast('Type it as shown to go on, or press Move on.', 'bad');
		}
		return;
	}
	answered(cur, res);
}
function checkBoxes() {
	if (!session || !session.current || session.busy || state.format !== 'boxes' || review) return;
	const cur = session.current;
	if (session.phase === 'reveal') return nextItem();
	const c = { ...(cur.core ? C.aufbau(C.NOBLE[cur.core]) : {}) };
	for (const [sub, vals] of Object.entries(session.boxes)) {
		const k = vals.reduce((s, v) => s + v, 0);
		if (k) c[sub] = k;
	}
	if (!Object.values(session.boxes).some((v) => v.some(Boolean))) return toast('Click a box to put an electron in it; click again for two.', 'bad');
	let res = judge(cur, c);
	// right electrons, but paired up too soon: Hund's rule
	if (res.ok) {
		const hund = Object.keys(session.boxes).filter((s) => !C.checkBoxes(s, session.boxes[s], cur.c[s] || 0).ok);
		if (hund.length) res = { msg: `Hund’s rule: in ${listSubs(hund)}, each box gets one electron before any gets two.` };
	}
	session.boxMarks = {};
	if (!res.ok && easy() && !res.soft) {
		for (const s of Object.keys(session.boxes)) {
			const right = C.checkBoxes(s, session.boxes[s], cur.c[s] || 0).ok;
			if (!right) session.boxMarks[s] = 'bad';
		}
	}
	answered(cur, res);
}
// a typed or boxed answer, judged
function answered(cur, res) {
	session.attempts++;
	session.note = '';
	if (res.ok) return gotIt(cur);
	if (easy()) {
		// keep trying; the first wrong try counts against it in the practice history, but not an exception
		// answered as the filling order predicts
		toast(res.msg, res.soft ? 'close' : 'bad', 4000);
		session.note = res.note || '';
		badInput();
		pulsePrompt(res.soft ? 'close' : 'bad');
		if (!res.soft) {
			session.streak = 0;
			if (!session.tried.has(keyOf(cur))) {
				session.tried.add(keyOf(cur));
				recordStat(keyOf(cur), false);
			}
		}
		renderAll();
	} else {
		toast(res.msg, 'bad', 4000);
		session.note = res.note || '';
		badInput();
		missed(cur);
	}
	renderStats();
}
function badInput() {
	if (state.format === 'boxes') return;
	const i = $('answer');
	i.classList.remove('is-bad');
	void i.offsetWidth;
	i.classList.add('is-bad');
}
function gotIt(cur) {
	session.correct++;
	session.streak++;
	session.done++;
	recordStat(keyOf(cur), true);
	session.result.set(keyOf(cur), session.everMissed.has(keyOf(cur)) ? 'bad' : 'ok');
	if (!isIon(cur)) table.flash(cur.n, 'ok');
	pulsePrompt('ok');
	if (state.format !== 'boxes') $('answer').value = '';
	if (state.format === 'click') toast(`<b>${cur.name}</b>, ${cur.n} electrons.`, 'ok');
	else toast(`Yes: ${isIon(cur) ? cur.label : cur.name} is ${confOf(cur)}.`, 'ok');
	session.busy = true;
	renderAll();
	later(state.mode === 'test' ? 600 : 1100);
}
function missed(cur) {
	session.streak = 0;
	recordStat(keyOf(cur), false);
	pulsePrompt('bad');
	session.everMissed.add(keyOf(cur));
	if (state.mode === 'test') {
		session.result.set(keyOf(cur), 'bad');
		session.done++;
		session.busy = true;
		renderAll();
		later(1800);
		return;
	}
	// practice: show it, have it answered, and bring it back a few questions later
	session.queue.splice(Math.min(3, session.queue.length), 0, cur);
	session.phase = 'reveal';
	renderAll();
	if (typed()) focusAnswer();
}
function skip() {
	if (state.mode === 'study' || !session || !session.current || session.busy || review) return;
	if (session.phase === 'reveal') return nextItem();
	session.attempts++;
	session.note = '';
	missed(session.current);
	renderStats();
}
const bestKey = () => `${state.mode}|${state.format}|${state.level}|${state.set}${!state.predicted && state.format !== 'ion' ? '|no104' : ''}`;
function finishSession() {
	session.end = performance.now();
	session.current = null;
	stopTimer();
	const ms = session.end - session.start;
	const acc = session.attempts ? Math.round((100 * session.correct) / session.attempts) : 0;
	// each element by how it went: for Ions, missed if any of its ions was
	const status = new Map();
	for (const x of session.items) {
		const st = session.everMissed.has(keyOf(x)) ? 'bad' : 'ok';
		const n = elOf(x).n;
		if (status.get(n) !== 'bad') status.set(n, st);
	}
	const bad = session.items.filter((x) => session.everMissed.has(keyOf(x))).length;
	const ok = session.items.length - bad;
	const score = state.mode === 'test' ? session.correct : session.total - session.everMissed.size;
	const total = session.total;
	const all = store.get('best', {});
	const prev = all[bestKey()];
	if (total && (!prev || score > prev.score || (score === prev.score && ms < prev.ms))) {
		all[bestKey()] = { score, total, ms };
		store.set('best', all);
	}
	const missedKeys = session.items.filter((x) => session.everMissed.has(keyOf(x))).map(keyOf);
	review = { status, score, total, ok, bad, acc, ms, best: all[bestKey()], missedKeys };
	$('rOk').textContent = ok;
	$('rBad').textContent = bad;
	$('rOkLabel').textContent = state.mode === 'test' || easy() ? 'correct' : 'first try';
	$('rBadLabel').textContent = easy() ? 'gave up' : state.mode === 'test' ? 'missed' : 'needed help';
	$('rPractice').hidden = !missedKeys.length;
	renderAll();
	$('sTime').textContent = fmtTime(ms);
}
$('rAgain').addEventListener('click', () => startSession());
$('rPractice').addEventListener('click', () => {
	const keys = review ? review.missedKeys.slice() : [];
	setSetting('mode', 'practice', true);
	startSession(keys);
});
function startTimer() {
	stopTimer();
	timer = setInterval(() => session && !session.end && ($('sTime').textContent = fmtTime(performance.now() - session.start)), 500);
}
function stopTimer() {
	clearInterval(timer);
	timer = null;
}

/* ---------------- rendering ---------------- */
// examples for the answer box, none of them the one asked
const EXAMPLES = ['[He] 2s2 2p2', '[Ne] 3s2 3p4', '1s2 2s2 2p6 3s1', '[Ar] 4s2 3d2'];
function renderPrompt() {
	const p = $('prompt');
	let eyebrow = '', html = '', meta = '&nbsp;', confHtml = '', tipHtml = '', bar = null, nav = false, boxes = null;
	p.classList.toggle('is-reveal', !!(session && session.phase === 'reveal' && !review));
	if (review) {
		eyebrow = `${state.mode === 'test' ? 'Test' : 'Practice'} · done`;
		html = `${fmtScore(review.score)} / ${review.total}`;
		const best = review.best ? ` · best ${fmtScore(review.best.score)}/${review.best.total}` : '';
		meta = `${review.acc}% accuracy · ${fmtTime(review.ms)}${best}`;
	} else if (state.mode === 'study') {
		const e = studyCur;
		nav = studyItems.length > 1;
		if (!e) {
			eyebrow = 'Study';
			html = 'Nothing in this set';
		} else {
			const i = studyItems.findIndex((x) => x.n === e.n);
			eyebrow = i >= 0 ? `Study · ${i + 1} of ${studyItems.length}` : 'Study · not in this set';
			html = `${esc(e.name)}<span class="psym">${e.sym}</span>`;
			meta = `${e.n} electrons · ${e.block}-block · period ${e.period}`;
			confHtml = confOf(e) + predTag(e);
			boxes = { e, edit: false };
			tipHtml = describe(e);
		}
	} else if (session && session.current) {
		const cur = session.current;
		const e = elOf(cur);
		const reveal = session.phase === 'reveal';
		const shown = reveal || session.busy;
		eyebrow = reveal ? 'Here it is' : `${state.mode === 'test' ? 'Test' : 'Practice'} · ${FORMAT_LABEL[state.format]}`;
		meta = `${session.done} of ${session.total}`;
		bar = session.total ? session.done / session.total : 0;
		if (state.format === 'click') {
			html = shown ? `${esc(cur.name)}<span class="psym">${cur.sym}</span>` : 'Which element is this?';
			confHtml = confOf(cur) + predTag(cur);
			if (reveal) tipHtml = `It’s lit up: ${lower(cur)}, with ${cur.n} electrons. Click it to go on.`;
			else if (!shown) tipHtml = easy() ? 'Click it on the table. The electrons add up to its atomic number.' : 'Click it on the table.';
		} else {
			html = isIon(cur) ? `<span class="ion">${cur.label}</span>` : `${esc(cur.name)}<span class="psym">${cur.sym}</span>`;
			if (isIon(cur) && easy()) meta = `${e.name}, ${cur.charge > 0 ? 'less' : 'plus'} ${Math.abs(cur.charge)} electron${Math.abs(cur.charge) === 1 ? '' : 's'} · ${meta}`;
			if (shown) confHtml = confOf(cur) + predTag(cur);
			if (state.format === 'boxes') {
				boxes = { e: cur, edit: !shown };
				if (reveal) tipHtml = 'This is how they fill. Press <b>Move on</b> (or Enter) to go on.';
				else if (!shown) tipHtml = `Fill in the electrons${cur.core ? ` after <b>[${cur.core}]</b>` : ''}: click a box for one, again for two. Right-click takes one away.`;
			} else if (reveal) tipHtml = 'Type it to go on, or press <b>Move on</b>.';
			else if (!shown) tipHtml = `Type its configuration, in full or after a noble gas: ${esc(EXAMPLES.find((x) => !C.same(C.parseTyped(x).c, cur.c)))}.`;
			if (session.note) tipHtml = session.note + (tipHtml ? '<br>' + tipHtml : '');
			else if (reveal && !isIon(cur) && cur.note) tipHtml = exceptionHTML(cur) + '<br>' + tipHtml;
		}
	} else {
		eyebrow = FORMAT_LABEL[state.format];
		html = 'Nothing to ask in this set';
		if (state.format === 'ion') tipHtml = 'None of the common ions are in this set.';
	}
	$('pEyebrow').textContent = eyebrow;
	$('pName').innerHTML = html;
	$('pMeta').innerHTML = meta;
	$('pConf').innerHTML = confHtml;
	$('pConf').hidden = !confHtml;
	$('pTip').innerHTML = tipHtml;
	$('pTip').hidden = !tipHtml;
	$('boxes').hidden = !boxes;
	if (boxes) renderBoxes(boxes.e, boxes.edit);
	$('pBarWrap').classList.toggle('is-off', bar == null);
	$('pBar').style.width = `${Math.round((bar || 0) * 100)}%`;
	$('pPrev').hidden = $('pNext').hidden = !nav;
	p.classList.toggle('has-nav', nav);
	$('review').hidden = !review;
	const asking = !!(session && session.current && !review);
	$('answerForm').hidden = !(asking && typed());
	$('boxActions').hidden = !(asking && state.format === 'boxes' && session.phase !== 'reveal' && !session.busy);
}
function renderStats() {
	if (state.mode === 'study' || !session) {
		$('sAcc').textContent = '–';
		$('sStreak').textContent = '0';
		if (!session) $('sTime').textContent = '0:00';
		return;
	}
	$('sAcc').textContent = session.attempts ? `${Math.round((100 * session.correct) / session.attempts)}%` : '–';
	$('sStreak').textContent = session.streak;
}
const railButtons = new Map();
function buildRail() {
	const rail = $('rail');
	const mix = document.createElement('button');
	mix.type = 'button';
	mix.className = 'mix';
	mix.id = 'mixBtn';
	mix.title = 'Pick several sets at once (or Ctrl/Cmd-click a set)';
	mix.textContent = 'Combine sets';
	mix.addEventListener('click', () => {
		state.mix = !state.mix;
		store.set('mixSets', state.mix);
		renderRail();
	});
	rail.appendChild(mix);
	for (const s of SETS) {
		if (s.head) {
			const h = document.createElement('div');
			h.className = 'rail-title';
			h.textContent = s.head;
			rail.appendChild(h);
			continue;
		}
		const b = document.createElement('button');
		b.type = 'button';
		b.innerHTML = `<span>${s.label}${s.sub ? `<small>${s.sub}</small>` : ''}</span><em></em>`;
		if (s.half) b.className = 'half';
		if (s.tip) b.setAttribute('aria-description', s.tip);
		b.addEventListener('click', (ev) => {
			let next = s.id;
			if (s.id !== 'all' && (state.mix || ev.ctrlKey || ev.metaKey || ev.shiftKey)) {
				const cur = state.set === 'all' ? [] : setIds(state.set);
				next = normSet(cur.includes(s.id) ? cur.filter((k) => k !== s.id) : [...cur, s.id]);
			}
			if (next !== state.set) setSetting('set', next);
		});
		rail.appendChild(b);
		railButtons.set(s.id, b);
	}
}
// each set's count (of ions, for Ions), and which is picked
function renderRail() {
	const chosen = setIds(state.set);
	$('mixBtn').setAttribute('aria-pressed', String(state.mix));
	for (const [id, b] of railButtons) {
		const s = SET_BY_ID.get(id);
		b.setAttribute('aria-pressed', String(chosen.includes(id)));
		b.title = [s.tip && s.tip[0].toUpperCase() + s.tip.slice(1), state.mix || id === 'all' ? '' : 'Ctrl/Cmd-click to add it to the sets you have'].filter(Boolean).join('\n');
		const n = state.mode !== 'study' && state.format === 'ion'
			? IONS.filter((ion) => s.test(ion.e)).length
			: ELEMENTS.filter((e) => s.test(e) && (state.mode === 'study' || askable(e))).length;
		b.querySelector('em').textContent = n;
	}
}
const MODE_HINT = {
	study: 'Click any element, or step through the set with the arrows, to see its configuration and orbital boxes. Hover a box in the filling-order chart to see which part of the table fills it.',
	practice: 'Misses come back until you get them right. The ones you’ve missed before come up first.',
	test: 'Every question in the set once, timed. Your best score is saved for each set and kind of question.',
};
const FORMAT_HINT = {
	click: 'You get a configuration and click its element on the table.',
	type: 'An element lights up and you type its configuration, written out in full or after a noble gas ([Ne] 3s2 3p4), with the subshells in any order.',
	boxes: 'An element lights up and you fill in its orbital boxes: how many electrons, and Hund’s rule (one in each box before any pair up).',
	ion: 'You get a common ion, such as Fe²⁺ or Cl⁻, and type its configuration.',
};
const LEVEL_HINT = {
	click: {
		easy: 'The table shows the symbols, the blocks and the subshell each one fills, and the filling-order chart. A wrong click tells you which element it was.',
		hard: 'A blank table and no chart. Wrong clicks aren’t named.',
	},
	type: {
		easy: 'The table shows the blocks and the filling-order chart. Try as often as you like: a wrong try says what’s off. Answering an exception as the filling order predicts doesn’t count against you.',
		hard: 'No colours and no chart, and one try each. An exception answered as the filling order predicts is a miss.',
	},
};
LEVEL_HINT.boxes = LEVEL_HINT.type;
LEVEL_HINT.ion = LEVEL_HINT.type;
const KEYS = '<kbd>←</kbd><kbd>→</kbd> previous / next element (Study) · <kbd>Enter</kbd> check · <kbd>Enter</kbd> with nothing typed or <kbd>Esc</kbd> show me · <kbd>Shift</kbd>+<kbd>Enter</kbd> later (Easy) · right-click a box to take an electron away';
function renderPanel() {
	for (const [seg, key] of [['modeSeg', 'mode'], ['formatSeg', 'format'], ['levelSeg', 'level'], ['orderSeg', 'order']]) {
		for (const b of $(seg).querySelectorAll('button')) b.setAttribute('aria-pressed', String(b.dataset.v === state[key]));
	}
	$('formatBox').hidden = $('levelBox').hidden = state.mode === 'study';
	$('searchBox').hidden = state.mode !== 'study';
	$('modeHint').textContent = MODE_HINT[state.mode];
	$('formatHint').textContent = FORMAT_HINT[state.format];
	$('levelHint').textContent = LEVEL_HINT[state.format][state.level];
	$('predBox').hidden = state.format === 'ion';
	$('predicted').checked = state.predicted;
	$('keysHint').innerHTML = KEYS;
	const best = state.mode === 'study' ? null : store.get('best', {})[bestKey()];
	$('best').innerHTML = state.mode === 'study' ? '' : best ? `Best here: <b>${fmtScore(best.score)}/${best.total}</b> in <b>${fmtTime(best.ms)}</b>` : 'No saved result for this selection yet.';
	$('restartBtn').textContent = state.mode === 'study' ? 'Back to the first' : 'Restart';
}
function renderDock() {
	const study = state.mode === 'study';
	$('prevBtn').hidden = $('nextBtn').hidden = !study;
	const asking = !study && session && session.current && !review;
	$('skipBtn').hidden = !asking;
	$('laterBtn').hidden = !(asking && easy() && state.format !== 'click' && session.phase !== 'reveal' && !session.busy && session.queue.length);
	$('skipBtn').textContent = session?.phase === 'reveal' ? 'Move on' : 'Show me';
}
function renderAll() {
	renderPrompt();
	renderTable();
	renderStats();
	renderRail();
	renderPanel();
	renderDock();
}

/* ---------------- settings: changing them ---------------- */
function testRunning() {
	return state.mode === 'test' && session && !review && session.current && (session.done > 0 || session.attempts > 0);
}
function confirmEnd(what, go) {
	if (!testRunning()) return go();
	$('confirmMsg').textContent = `You’ve answered ${session.done} of ${session.total}. ${what} ends this test, and it won’t count toward your best score.`;
	$('confirm').hidden = false;
	$('confirmNo').focus();
	const close = (yes) => {
		$('confirm').hidden = true;
		$('confirmYes').onclick = $('confirmNo').onclick = null;
		if (yes) go();
	};
	$('confirmYes').onclick = () => close(true);
	$('confirmNo').onclick = () => close(false);
}
const WHAT = { mode: 'Changing the mode', format: 'Changing the questions', level: 'Changing the difficulty', set: 'Changing the set', predicted: 'Changing which elements are asked' };
function setSetting(key, v, noStart) {
	confirmEnd(WHAT[key], () => {
		state[key] = v;
		store.set(key, v);
		if (key === 'mode' && v === 'study') session = null;
		if (!noStart) startSession();
	});
}
for (const [seg, key] of [['modeSeg', 'mode'], ['formatSeg', 'format'], ['levelSeg', 'level']]) {
	$(seg).addEventListener('click', (ev) => {
		const b = ev.target.closest('button[data-v]');
		if (b && b.dataset.v !== state[key]) setSetting(key, b.dataset.v);
	});
}
// the order configurations are written in changes only how they look: no restart
$('orderSeg').addEventListener('click', (ev) => {
	const b = ev.target.closest('button[data-v]');
	if (!b || b.dataset.v === state.order) return;
	state.order = b.dataset.v;
	store.set('order', state.order);
	renderAll();
});
$('predicted').addEventListener('change', (ev) => {
	const v = ev.target.checked;
	ev.target.checked = state.predicted;
	setSetting('predicted', v);
});
$('restartBtn').addEventListener('click', () => {
	if (state.mode === 'study') {
		studyCur = studyItems[0] || null;
		return renderAll();
	}
	confirmEnd('Restarting', () => startSession());
});

/* ---------------- Study search ---------------- */
$('search').addEventListener('input', () => {
	const q = $('search').value.trim();
	const list = $('searchList');
	list.replaceChildren();
	if (!q) return;
	const f = fold(q);
	const hits = ELEMENTS.filter((e) => String(e.n) === q || e.sym.toLowerCase() === f || [e.name, ...(e.alt || [])].some((n) => fold(n).startsWith(f)))
		.sort((a, b) => (b.sym.toLowerCase() === f) - (a.sym.toLowerCase() === f) || a.n - b.n)
		.slice(0, 8);
	for (const e of hits) {
		const li = document.createElement('li');
		const b = document.createElement('button');
		b.type = 'button';
		b.innerHTML = `<span>${e.name}</span><span>${e.sym} · ${e.n}</span>`;
		b.addEventListener('click', () => {
			studyCur = e;
			document.body.classList.remove('sheet-open');
			renderAll();
		});
		li.appendChild(b);
		list.appendChild(li);
	}
});
$('search').addEventListener('keydown', (ev) => {
	if (ev.key === 'Enter') $('searchList').querySelector('button')?.click();
});

/* ---------------- the rest of the controls ---------------- */
$('answer').addEventListener('input', () => $('answer').classList.remove('is-bad'));
$('answerForm').addEventListener('submit', (ev) => {
	ev.preventDefault();
	submitAnswer($('answer').value);
});
$('checkBtn').addEventListener('click', () => checkBoxes());
$('clearBtn').addEventListener('click', () => {
	if (!session || !session.current || session.busy) return;
	emptyBoxes(session.current);
	renderAll();
});
$('pPrev').addEventListener('click', () => studyStep(-1));
$('pNext').addEventListener('click', () => studyStep(1));
$('prevBtn').addEventListener('click', () => studyStep(-1));
$('nextBtn').addEventListener('click', () => studyStep(1));
$('skipBtn').addEventListener('click', () => skip());
$('laterBtn').addEventListener('click', () => moveQuestion());
$('answer').addEventListener('keydown', (ev) => {
	if (ev.key === 'Enter' && ev.shiftKey) {
		ev.preventDefault();
		if (easy()) moveQuestion();
	}
});
$('settingsBtn').addEventListener('click', () => document.body.classList.toggle('sheet-open'));
$('closeSheet').addEventListener('click', () => document.body.classList.remove('sheet-open'));
document.addEventListener('keydown', (ev) => {
	if (ev.metaKey || ev.ctrlKey || ev.altKey || !$('confirm').hidden) return;
	const inField = ev.target.closest?.('input, textarea, select');
	if (ev.key === 'Escape') {
		if (document.body.classList.contains('sheet-open')) return document.body.classList.remove('sheet-open');
		if (state.mode !== 'study') {
			ev.preventDefault();
			skip();
		}
		return;
	}
	if (inField) return;
	if (state.mode === 'study' && (ev.key === 'ArrowLeft' || ev.key === 'ArrowRight')) {
		ev.preventDefault();
		studyStep(ev.key === 'ArrowLeft' ? -1 : 1);
	} else if (ev.key === 'Enter' && state.format === 'boxes' && session && session.current && !review && !ev.target.closest?.('button')) {
		// Fill the boxes: Enter checks (or moves on), unless it's pressing a button
		ev.preventDefault();
		if (ev.shiftKey && easy()) moveQuestion();
		else checkBoxes();
	}
});

buildTable();
buildRail();
if (linked) {
	studyCur = linked;
	store.set('mode', 'study');
}
startSession();
