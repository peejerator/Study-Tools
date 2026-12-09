// Periodic Table: Study, Practice and Test over the 118 elements, in the way of the geography tools (World
// Capitals' app.js): a set of elements picked on the left, six kinds of question, misses that come back in
// Practice, and a timed Test whose best score is kept for each set. The elements are data/elements.json
// (built by scripts/build-elements.mjs from PubChem).
const $ = (id) => document.getElementById(id);
const store = SiteProgress.tool('periodic-table');

/* ---------------- the elements ---------------- */
const CATS = {
	alkali: 'Alkali metal',
	alkaline: 'Alkaline earth metal',
	transition: 'Transition metal',
	post: 'Post-transition metal',
	metalloid: 'Metalloid',
	nonmetal: 'Nonmetal',
	halogen: 'Halogen',
	noble: 'Noble gas',
	lanthanide: 'Lanthanide',
	actinide: 'Actinide',
};
// Pick the category: the wrong choices are ones it's easily mixed up with
const CONFUSED = {
	alkali: ['alkaline', 'transition', 'post', 'noble'],
	alkaline: ['alkali', 'transition', 'lanthanide', 'post'],
	transition: ['post', 'lanthanide', 'actinide', 'alkaline', 'metalloid'],
	post: ['transition', 'metalloid', 'nonmetal', 'alkaline'],
	metalloid: ['post', 'nonmetal', 'transition', 'halogen'],
	nonmetal: ['halogen', 'metalloid', 'noble', 'post'],
	halogen: ['nonmetal', 'noble', 'metalloid', 'alkali'],
	noble: ['halogen', 'nonmetal', 'alkali', 'metalloid'],
	lanthanide: ['actinide', 'transition', 'alkaline', 'post'],
	actinide: ['lanthanide', 'transition', 'post', 'alkaline'],
};

let ELEMENTS;
try {
	const res = await fetch(new URL('data/elements.json', import.meta.url));
	if (!res.ok) throw new Error(res.status);
	ELEMENTS = await res.json();
} catch {
	$('pEyebrow').textContent = 'Couldn’t load';
	$('pName').textContent = 'Check your connection and reload the page.';
	throw new Error('elements.json did not load');
}
const BY_N = new Map(ELEMENTS.map((e) => [e.n, e]));

// The element sets down the left
// the groups' names, on their buttons in the set list (groups 3–12 are the transition metals' set, the d block)
const GROUP_SUB = { 1: 'H, alkali metals', 2: 'alkaline earth', 13: 'boron group', 14: 'carbon group', 15: 'pnictogens', 16: 'chalcogens', 17: 'halogens', 18: 'noble gases' };
// the names Study gives and Find them all asks about: the ones not already a category
const GROUP_NAME = { 13: 'boron group', 14: 'carbon group', 15: 'pnictogens', 16: 'chalcogens' };
const SETS = [
	{ head: 'Elements' },
	{ id: 'all', label: 'All elements', test: () => true },
	{ id: 'first20', label: 'First 20', sub: 'H–Ca', test: (e) => e.n <= 20 },
	{ id: 'first36', label: 'First 36', sub: 'H–Kr', test: (e) => e.n <= 36 },
	{ id: 'main', label: 'Main groups', sub: 's & p', test: (e) => e.block === 's' || e.block === 'p' },
	{ head: 'Periods' },
	...[1, 2, 3, 4, 5, 6, 7].map((p) => ({ id: 'p' + p, label: 'Period ' + p, half: true, test: (e) => e.period === p })),
	{ head: 'Groups' },
	...[1, 2, 13, 14, 15, 16, 17, 18].map((g) => ({ id: 'g' + g, label: 'Group ' + g, tip: GROUP_SUB[g], half: true, test: (e) => e.group === g })),
	{ head: 'Blocks' },
	{ id: 'bs', label: 's-block', tip: 'groups 1–2 and helium', half: true, test: (e) => e.block === 's' },
	{ id: 'bp', label: 'p-block', tip: 'groups 13–18, but not helium', half: true, test: (e) => e.block === 'p' },
	{ id: 'bd', label: 'd-block', tip: 'the transition metals, groups 3–12', half: true, test: (e) => e.block === 'd' },
	{ id: 'bf', label: 'f-block', tip: 'the lanthanides and actinides', half: true, test: (e) => e.block === 'f' },
];
const SET_BY_ID = new Map(SETS.filter((s) => s.id).map((s) => [s.id, s]));
// Sets can be combined, as regions can in the geography tools: 'p1+p2+p3' is everything in any of them.
// All elements covers the rest, so it's never combined.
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
	format: oneOf(store.get('format', 'click'), ['click', 'type', 'name', 'number', 'pick', 'all'], 'click'),
	level: oneOf(store.get('level', 'easy'), ['easy', 'hard'], 'easy'),
	set: validSet(store.get('set', 'all')),
	mix: store.get('mixSets', false) === true, // the rail's Combine toggle: a click adds or takes away a set
	// Pick the category and Find them all: ask about 109–118 too, by their predicted categories and states
	predicted: store.get('predicted', false) === true,
};
// Name ↔ symbol and Atomic number: both ways round at random, or always one way (session.dir is what's typed)
const WAYS = {
	name: [['both', 'Both'], ['name', 'Symbol → name'], ['sym', 'Name → symbol']],
	number: [['both', 'Both'], ['num', 'Element → number'], ['el', 'Number → element']],
};
{
	const saved = store.get('ways', {});
	state.ways = {};
	for (const [f, opts] of Object.entries(WAYS)) {
		state.ways[f] = oneOf(saved && typeof saved === 'object' ? saved[f] : null, opts.map((o) => o[0]), 'both');
	}
}
const wayOf = () => (WAYS[state.format] ? state.ways[state.format] : 'both');
const FORMAT_LABEL = {
	click: 'Click the element', type: 'Type the symbol', name: 'Name ↔ symbol', number: 'Atomic number', pick: 'Pick the category', all: 'Find them all',
};
let setMemo = null;
function setOf() {
	if (!setMemo || setMemo.id !== state.set) {
		const parts = setIds(state.set).map((k) => SET_BY_ID.get(k));
		setMemo = { id: state.set, test: (e) => parts.some((s) => s.test(e)) };
	}
	return setMemo;
}
// Pick the category leaves out the elements from meitnerium (109) on, unless they're included: their categories
// are only predicted
const askable = (e) => state.format !== 'pick' || !e.predicted || state.predicted;
const usesPredicted = () => state.format === 'pick' || state.format === 'all';
const pred = (e) => (e.predicted ? ' (predicted)' : '');
const keyOf = (item) => item.id ?? item.n; // an element, or a round of Find them all

// Find them all: a round for each category, for the named groups 13–16, and for the gases and the liquids at room
// temperature
const PLURAL = {
	alkali: 'alkali metals', alkaline: 'alkaline earth metals', transition: 'transition metals', post: 'post-transition metals',
	metalloid: 'metalloids', nonmetal: 'nonmetals', halogen: 'halogens', noble: 'noble gases', lanthanide: 'lanthanides', actinide: 'actinides',
};
const ROUNDS = [
	...Object.keys(PLURAL).map((k) => ({ id: 'cat:' + k, label: 'The ' + PLURAL[k], test: (e) => e.cat === k })),
	// where an element is isn't predicted, so 109–118 always count in these
	...Object.entries(GROUP_NAME).map(([g, name]) => ({ id: 'group:' + g, label: 'The ' + name, easyNote: `Group ${g}.`, known: true, test: (e) => e.group === Number(g) })),
	{ id: 'state:gas', label: 'The gases', note: 'At room temperature.', test: (e) => e.state === 'gas' },
	{ id: 'state:liquid', label: 'The liquids', note: 'At room temperature.', test: (e) => e.state === 'liquid' },
];
// this set's rounds: what has to be found, and what may be (109–118, only predicted, unless they're included).
// A round with nothing to find in this set is left out.
function roundsInSet() {
	return ROUNDS.map((r) => {
		const hits = ELEMENTS.filter((e) => inSet(e) && r.test(e));
		const need = (e) => r.known || !e.predicted || state.predicted;
		return { ...r, required: hits.filter(need), optional: hits.filter((e) => !need(e)) };
	}).filter((r) => r.required.length);
}
const inSet = (e) => setOf().test(e);
const scope = () => ELEMENTS.filter((e) => inSet(e) && (state.mode === 'study' || askable(e)));

/* ---------------- small helpers ---------------- */
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const fold = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z]/g, '');
const fmtTime = (ms) => {
	const s = Math.floor(ms / 1000);
	return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};
const fmtScore = (n) => (Number.isInteger(n) ? String(n) : n.toFixed(1));
const article = (word) => (/^[aeiou]/i.test(word) ? 'an' : 'a');
const catName = (e) => CATS[e.cat];
const sup = (config) => esc(config).replace(/([spdf])(\d+)/g, '$1<sup>$2</sup>');
function shuffle(a) {
	for (let i = a.length - 1; i > 0; i--) {
		const j = Math.floor(Math.random() * (i + 1));
		[a[i], a[j]] = [a[j], a[i]];
	}
	return a;
}
function distance(a, b) {
	const d = Array.from({ length: b.length + 1 }, (_, i) => i);
	for (let i = 1; i <= a.length; i++) {
		let prev = d[0];
		d[0] = i;
		for (let j = 1; j <= b.length; j++) {
			const tmp = d[j];
			d[j] = Math.min(d[j] + 1, d[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
			prev = tmp;
		}
	}
	return d[b.length];
}
let toastTimer;
function toast(msg, kind = '') {
	const t = $('toast');
	t.innerHTML = msg;
	t.className = 'toast show ' + kind;
	clearTimeout(toastTimer);
	toastTimer = setTimeout(() => t.classList.remove('show'), 2600);
}
let pulseTimer;
function pulsePrompt(kind) {
	const p = $('prompt');
	p.classList.remove('is-ok', 'is-bad', 'is-close');
	p.classList.add('is-' + kind);
	clearTimeout(pulseTimer);
	pulseTimer = setTimeout(() => p.classList.remove('is-ok', 'is-bad', 'is-close'), 700);
}

/* ---------------- the table ---------------- */
const tiles = new Map();
function cellOf(e) {
	// columns: 1 is the period numbers, then groups 1–18; rows: 1 the group numbers, 2–8 periods 1–7, 9 a gap,
	// 10–11 the lanthanides and actinides
	if (e.block === 'f') return { col: e.n - (e.period === 6 ? 57 : 89) + 4, row: e.period === 6 ? 10 : 11 };
	return { col: e.group + 1, row: e.period + 1 };
}
function buildTable() {
	const t = $('ptable');
	const add = (html, cls, col, row, span) => {
		const d = document.createElement('div');
		d.className = cls;
		d.innerHTML = html;
		d.style.gridColumn = span ? `${col} / ${span}` : col;
		d.style.gridRow = row;
		d.setAttribute('aria-hidden', 'true');
		t.appendChild(d);
		return d;
	};
	for (let g = 1; g <= 18; g++) add(g, 'glabel', g + 1, 1);
	for (let p = 1; p <= 7; p++) add(p, 'plabel', 1, p + 1);
	add('57–71', 'slot', 4, 7);
	add('89–103', 'slot', 4, 8);
	add('Lanthanides', 'flabel', 2, 10, 4);
	add('Actinides', 'flabel', 2, 11, 4);
	const legend = add('', 'catlegend', 4, '2 / 5', 14);
	legend.removeAttribute('aria-hidden');
	legend.id = 'catLegend';
	for (const [k, name] of Object.entries(CATS)) {
		const b = document.createElement('button');
		b.type = 'button';
		b.style.setProperty('--c', `var(--c-${k})`);
		b.innerHTML = `<i></i>${name}`;
		const on = () => focusCat(k);
		b.addEventListener('mouseenter', on);
		b.addEventListener('focus', on);
		b.addEventListener('mouseleave', () => focusCat(null));
		b.addEventListener('blur', () => focusCat(null));
		legend.appendChild(b);
	}
	for (const e of ELEMENTS) {
		const b = document.createElement('button');
		b.type = 'button';
		b.className = 'el';
		const { col, row } = cellOf(e);
		b.style.gridColumn = col;
		b.style.gridRow = row;
		b.style.setProperty('--c', `var(--c-${e.cat})`);
		b.innerHTML = `<span class="num">${e.n}</span><span class="sym">${e.sym}</span><span class="nm">${e.name}</span>`;
		b.addEventListener('click', () => onTile(e));
		t.appendChild(b);
		tiles.set(e.n, b);
	}
}
function focusCat(k) {
	$('ptable').classList.toggle('focus-cat', !!k);
	for (const e of ELEMENTS) tiles.get(e.n).classList.toggle('hl', e.cat === k);
}
function flash(n, kind) {
	const b = tiles.get(n);
	b.classList.remove('flash-ok', 'flash-bad', 'flash-close');
	void b.offsetWidth; // restart the animation
	b.classList.add('flash-' + kind);
}
// how a tile looks now
function renderTable() {
	const study = state.mode === 'study' && !review;
	$('ptable').classList.toggle('colored', study);
	$('catLegend').hidden = !study;
	const easy = state.level === 'easy';
	for (const e of ELEMENTS) {
		const b = tiles.get(e.n);
		let status = null, showSym = true, showNum = true, lit = false, sel = false, out = !inSet(e);
		if (review) {
			status = review.status.get(e.n) || null;
			out = !status;
		} else if (study) {
			sel = studyCur && studyCur.n === e.n;
		} else if (session && state.format === 'all') {
			// Find them all: this round's finds and wrong clicks, and after it the ones missed, lit up
			const rd = session.round;
			if (rd) {
				status = rd.found.has(e.n) ? 'ok' : rd.wrong.has(e.n) ? 'bad' : null;
				lit = !!rd.left && rd.left.has(e.n);
			}
			showSym = showNum = easy || !!status || lit;
		} else if (session) {
			out = out || !askable(e);
			const cur = session.current;
			const isCur = cur && cur.n === e.n;
			if (easy) status = session.result.get(e.n) || null;
			const shown = isCur && (session.phase === 'reveal' || session.busy); // revealed after a miss, or just answered
			if (state.format === 'number') {
				// the numbers are the question: hidden until answered. Easy shows the symbols.
				lit = shown;
				showSym = easy || !!status || shown;
				showNum = !!status || shown;
			} else {
				// asked about by pointing at it: it lights up
				lit = isCur && (state.format === 'type' || state.format === 'pick' || shown);
				// Pick the category shows the symbols (the question is the category); the others only those answered
				showSym = state.format === 'pick' || !!status || shown;
				showNum = easy || state.format === 'pick' || !!status;
			}
		}
		b.classList.toggle('ok', status === 'ok');
		b.classList.toggle('bad', status === 'bad');
		b.classList.toggle('close', status === 'close');
		b.classList.toggle('no-sym', !showSym);
		b.classList.toggle('no-num', !showNum);
		b.classList.toggle('lit', lit);
		b.classList.toggle('sel', sel);
		b.classList.toggle('out', out);
		b.title = study || review ? `${e.name} (${e.sym}), ${e.n}` : '';
		const label = study || review || (showSym && showNum) ? `${e.name}, ${e.n}` : showSym ? e.name : showNum ? `Element ${e.n}` : 'Element';
		b.setAttribute('aria-label', label);
	}
	followTile();
}
// On phones the table is wider than the screen and scrolls sideways (the tiles stay big enough to tap). When the
// lit or selected tile changes, it's scrolled into view; a fade marks each side with more table beyond it.
let followed = null;
function followTile() {
	const board = $('board');
	const t = $('ptable').querySelector('.el.lit, .el.sel');
	const n = t ? [...tiles].find(([, b]) => b === t)[0] : null;
	if (n === followed) return;
	followed = n;
	if (!t || board.scrollWidth <= board.clientWidth) return;
	const bb = board.getBoundingClientRect();
	const tb = t.getBoundingClientRect();
	const pad = 24;
	if (tb.left < bb.left + pad || tb.right > bb.right - pad) {
		board.scrollTo({ left: board.scrollLeft + tb.left - bb.left - (bb.width - tb.width) / 2, behavior: 'smooth' });
	}
}
function markEdges() {
	const board = $('board');
	const max = board.scrollWidth - board.clientWidth;
	board.classList.toggle('more-left', max > 1 && board.scrollLeft > 1);
	board.classList.toggle('more-right', max > 1 && board.scrollLeft < max - 1);
}
$('board').addEventListener('scroll', markEdges, { passive: true });
addEventListener('resize', () => {
	markEdges();
	followed = null; // after a turn of the phone, find it again
	followTile();
});

/* ---------------- Study ---------------- */
let studyItems = [], studyCur = null;
function startStudy(keepN) {
	studyItems = scope();
	studyCur = (keepN && studyItems.find((e) => e.n === keepN)) || studyItems[0] || null;
}
function studyStep(dir) {
	if (!studyItems.length) return;
	const len = studyItems.length;
	const i = studyCur ? studyItems.findIndex((e) => e.n === studyCur.n) : -1;
	if (i >= 0) studyCur = studyItems[(i + dir + len) % len];
	else {
		// an element outside the set (clicked): the next one of the set after it, or the one before it
		const n = studyCur ? studyCur.n : 0;
		studyCur = dir > 0 ? studyItems.find((e) => e.n > n) || studyItems[0] : studyItems.findLast((e) => e.n < n) || studyItems[len - 1];
	}
	renderAll();
}
function describe(e) {
	const where = e.group ? `Group ${e.group}${GROUP_NAME[e.group] ? ` (${GROUP_NAME[e.group]})` : ''} · Period ${e.period}` : `Period ${e.period} (${e.period === 6 ? 'lanthanides' : 'actinides'})`;
	const st = e.state[0].toUpperCase() + e.state.slice(1);
	const alt = e.alt ? ` · also spelled <b>${e.alt.join(', ')}</b>` : '';
	return `${where} · ${e.block}-block · atomic weight <b>${e.mass}</b>${alt}<br>${st} at room temperature${e.predicted ? ' (predicted)' : ''} · ${sup(e.config)}${e.configPredicted ? ' (predicted)' : ''}`;
}

/* ---------------- Practice and Test ---------------- */
let session = null, sessionSeq = 0, review = null, timer = null;
const statKey = (n) => `${state.format}:${n}`;
const typed = () => state.format === 'type' || state.format === 'name' || state.format === 'number';
const typeEasy = () => typed() && state.level === 'easy';
const pickEasy = () => state.format === 'pick' && state.level === 'easy';
function startSession(onlyNs) {
	clearReview();
	if (state.mode === 'study') {
		session = null;
		stopTimer();
		startStudy(studyCur?.n);
		renderAll();
		return;
	}
	let items = state.format === 'all' ? roundsInSet() : scope();
	if (onlyNs) items = items.filter((x) => onlyNs.includes(keyOf(x)));
	shuffle(items);
	if (state.mode === 'practice') {
		// the ones missed most before come first
		const hist = store.get('stats', {});
		const weak = (x) => {
			const h = hist[statKey(keyOf(x))];
			return h ? h[1] - h[0] * 0.5 : 0;
		};
		items = items.map((e, i) => [e, weak(e), i]).sort((a, b) => b[1] - a[1] || a[2] - b[2]).map((x) => x[0]);
	}
	session = {
		id: ++sessionSeq, items, queue: items.slice(), total: items.length, done: 0, attempts: 0, correct: 0, streak: 0,
		start: performance.now(), end: null, current: null, phase: 'ask', everMissed: new Set(), result: new Map(),
		busy: false, tried: new Set(), dir: 'name', choices: [], wrongPicks: new Set(), round: null, pts: 0,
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
	const e = session.current;
	session.phase = 'ask';
	session.wrongPicks = new Set();
	// Name ↔ symbol and Atomic number: either way round, at random
	const flip = Math.random() < 0.5;
	session.dir = wayOf() !== 'both' ? wayOf() : state.format === 'number' ? (flip ? 'num' : 'el') : flip ? 'name' : 'sym';
	// Find them all: what's been clicked in this round, and after it the missed ones still to click (Practice)
	session.round = state.format === 'all' ? { found: new Set(), wrong: new Set(), left: null } : null;
	if (state.format === 'pick') {
		const wrong = shuffle(CONFUSED[e.cat].slice()).slice(0, 3);
		session.choices = shuffle([e.cat, ...wrong]);
	}
	$('answer').value = '';
	$('answer').classList.remove('is-bad');
	renderAll();
	if (typed()) focusAnswer();
}
function focusAnswer() {
	// on phones, focusing would bring up the keyboard over the table: only on a real keyboard
	if (matchMedia('(pointer: fine)').matches) $('answer').focus({ preventScroll: true });
}
// Easy typing: guess as often as you like; moveQuestion leaves this one for later
function moveQuestion() {
	if (!session || !session.current || session.busy || session.phase === 'reveal') return;
	if (!session.queue.length) return toast('That’s the last one.');
	session.queue.push(session.current);
	session.current = session.queue.shift();
	showQuestion();
}
function recordStat(n, ok) {
	const hist = store.get('stats', {});
	const h = hist[statKey(n)] || [0, 0];
	h[ok ? 0 : 1]++;
	hist[statKey(n)] = h;
	store.set('stats', hist);
}
function onTile(e) {
	if (review) {
		const st = review.status.get(e.n);
		return toast(`<b>${e.name}</b> (${e.sym}), ${e.n}: ${catName(e).toLowerCase()}${st ? '' : ' · not in this round'}`, st === 'ok' ? 'ok' : st === 'bad' ? 'bad' : st === 'close' ? 'close' : '');
	}
	if (state.mode === 'study') {
		studyCur = e;
		return renderAll();
	}
	if (!session || !session.current || session.busy) return;
	if (state.format === 'all') return roundClick(e);
	if (state.format !== 'click') return; // the other questions are answered in the card
	if (!inSet(e)) return toast('That one isn’t in this set.', 'bad');
	const cur = session.current;
	// Easy: an element already answered doesn't count again
	if (e.n !== cur.n && state.level === 'easy' && session.result.get(e.n)) return;
	const right = e.n === cur.n;
	if (session.phase === 'reveal') {
		if (right) {
			flash(e.n, 'ok');
			session.busy = true;
			later(350);
		} else {
			flash(e.n, 'bad');
			toast(`That’s not it: ${cur.name} is lit up.`, 'bad');
		}
		return;
	}
	session.attempts++;
	if (right) gotIt(cur);
	else {
		flash(e.n, 'bad');
		toast(state.level === 'easy' ? `That’s ${e.name} (${e.sym}), number ${e.n}.` : 'Not that one.', 'bad');
		missed(cur);
	}
	renderStats();
}
// a typed answer: right (exactly, or close: misspelled by a letter or two, Easy only), or what was typed instead
function check(cur, text) {
	const easy = state.level === 'easy';
	const way = (n) => (easy && state.format === 'number' ? ` Go ${n < cur.n ? 'higher' : 'lower'}.` : '');
	if (state.format === 'number' && session.dir === 'num') {
		const t = text.trim();
		if (!/^\d+$/.test(t)) return { ok: false, msg: 'Type its atomic number, from 1 to 118.' };
		const v = Number(t);
		if (v === cur.n) return { ok: true };
		const other = BY_N.get(v);
		if (!easy) return { ok: false, msg: 'Not that one.' };
		return { ok: false, msg: other ? `${v} is ${other.name} (${other.sym}).${way(v)}` : v > 118 ? 'There are only 118. Go lower.' : 'Go higher.' };
	}
	if (state.format === 'number' && /^\d+$/.test(text.trim())) return { ok: false, msg: 'Type its symbol or name, not a number.' };
	const t = fold(text);
	const either = state.format === 'type' || state.format === 'number';
	const wantSym = either || session.dir === 'sym';
	const wantName = either || session.dir === 'name';
	const names = [cur.name, ...(cur.alt || [])].map(fold);
	if (wantSym && t === cur.sym.toLowerCase()) return { ok: true };
	if (wantName && names.includes(t)) return { ok: true };
	const other = ELEMENTS.find((e) => e.sym.toLowerCase() === t || [e.name, ...(e.alt || [])].some((n) => fold(n) === t));
	if (!other && wantName && state.level === 'easy') {
		for (const n of names) {
			const d = distance(t, n);
			if (d && d <= (n.length >= 8 ? 2 : n.length >= 5 ? 1 : 0)) return { ok: true, close: true };
		}
	}
	let msg;
	if (state.format === 'name' && session.dir === 'sym' && other && other.n === cur.n) msg = `Type the symbol: ${cur.name}’s, not its name.`;
	else if (state.format === 'name' && session.dir === 'name' && other && other.n === cur.n) msg = 'Type the name, not the symbol.';
	else if (other && state.level === 'easy') msg = `${esc(text.trim())}: that’s ${other.name} (${other.sym}), number ${other.n}.${way(other.n)}`;
	else if (!other && state.level === 'easy') msg = `${esc(text.trim())} isn’t an element’s ${wantSym && wantName ? 'symbol or name' : wantSym ? 'symbol' : 'name'}.`;
	else msg = 'Not that one.';
	return { ok: false, msg };
}
function submitAnswer(text) {
	if (!session || !session.current || session.busy || !typed() || review) return;
	const cur = session.current;
	// Enter with nothing typed gives up on it and shows the answer (Later, or Shift+Enter, leaves it for later)
	if (!text.trim()) return skip();
	const res = check(cur, text);
	if (session.phase === 'reveal') {
		if (res.ok) {
			$('answer').value = '';
			flash(cur.n, 'ok');
			session.busy = true;
			later(350);
		} else {
			badInput();
			toast(`Type ${answerOf(cur)} to go on.`, 'bad');
		}
		return;
	}
	session.attempts++;
	$('answer').value = '';
	if (res.ok) gotIt(cur, res.close);
	else if (typeEasy()) {
		// keep guessing; the first wrong guess counts against it in the practice history
		toast(res.msg, 'bad');
		badInput();
		session.streak = 0;
		pulsePrompt('bad');
		if (!session.tried.has(cur.n)) {
			session.tried.add(cur.n);
			recordStat(cur.n, false);
		}
	} else {
		toast(res.msg, 'bad');
		badInput();
		missed(cur);
	}
	renderStats();
}
function pickChoice(cat) {
	if (!session || !session.current || session.busy || state.format !== 'pick' || review) return;
	const cur = session.current;
	const right = cat === cur.cat;
	if (session.phase === 'reveal') {
		if (right) {
			session.busy = true;
			later(350);
		} else toast(`Pick ${catName(cur).toLowerCase()} to go on.`, 'bad');
		return;
	}
	if (session.wrongPicks.has(cat)) return;
	session.attempts++;
	if (right) gotIt(cur);
	else if (pickEasy()) {
		session.wrongPicks.add(cat);
		session.streak = 0;
		pulsePrompt('bad');
		toast(`Not ${article(CATS[cat])} ${CATS[cat].toLowerCase()}.`, 'bad');
		if (!session.tried.has(cur.n)) {
			session.tried.add(cur.n);
			recordStat(cur.n, false);
		}
		renderChoices();
	} else {
		session.wrongPicks.add(cat);
		toast(`${cur.name} is ${article(catName(cur))} ${catName(cur).toLowerCase()}${pred(cur)}.`, 'bad');
		missed(cur);
	}
	renderStats();
}
function badInput() {
	const i = $('answer');
	i.classList.remove('is-bad');
	void i.offsetWidth;
	i.classList.add('is-bad');
}
// the answer to type, for the reveal
function answerOf(e) {
	if (state.format === 'number' && session.dir === 'num') return `<b>${e.n}</b>`;
	if (state.format === 'name' && session.dir === 'sym') return `<b>${e.sym}</b>`;
	if (state.format === 'name') return `<b>${e.name}</b>`;
	return `<b>${e.sym}</b> or <b>${e.name}</b>`;
}
function gotIt(cur, close = false) {
	session.correct += close ? 0.5 : 1;
	session.streak++;
	session.done++;
	recordStat(cur.n, true);
	session.result.set(cur.n, session.everMissed.has(cur.n) ? 'bad' : close ? 'close' : 'ok');
	flash(cur.n, close ? 'close' : 'ok');
	pulsePrompt(close ? 'close' : 'ok');
	if (close) toast(`Nearly: it’s spelled <b>${cur.name}</b>. Half a point.`, 'close');
	else if (typed()) toast(`<b>${cur.name}</b> (${cur.sym}), number ${cur.n}.`, 'ok');
	else if (state.format === 'pick') toast(`Yes: ${cur.name} is ${article(catName(cur))} ${catName(cur).toLowerCase()}${pred(cur)}.`, 'ok');
	session.busy = true;
	renderAll();
	later(state.mode === 'test' ? 450 : 800);
}
function missed(cur) {
	session.streak = 0;
	recordStat(cur.n, false);
	pulsePrompt('bad');
	session.everMissed.add(cur.n);
	if (state.mode === 'test') {
		// tests move on, after showing where it was
		session.result.set(cur.n, 'bad');
		session.done++;
		session.busy = true;
		renderAll();
		later(1300);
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
	if (state.format === 'all') return endRound(); // Show me, or Done on Hard
	session.attempts++;
	const cur = session.current;
	toast(`It’s <b>${cur.name}</b> (${cur.sym}), number ${cur.n}${state.format === 'pick' ? `: ${catName(cur).toLowerCase()}` : ''}.`);
	missed(cur);
	renderStats();
}
/* ---------------- Find them all ---------------- */
const inRound = (list, e) => list.some((x) => x.n === e.n);
function roundClick(e) {
	const cur = session.current;
	const rd = session.round;
	const easy = state.level === 'easy';
	if (!inSet(e)) return toast('That one isn’t in this set.', 'bad');
	if (session.phase === 'reveal') {
		// Practice, after a miss: click the missed ones to go on
		if (!rd.left.has(e.n)) return toast('Click the lit ones to go on.', 'bad');
		rd.left.delete(e.n);
		flash(e.n, 'ok');
		if (!rd.left.size) {
			session.busy = true;
			later(450);
		}
		return renderAll();
	}
	if (rd.found.has(e.n) || rd.wrong.has(e.n)) return;
	session.attempts++;
	if (inRound(cur.required, e) || inRound(cur.optional, e)) {
		rd.found.add(e.n);
		session.correct++;
		flash(e.n, 'ok');
		if (inRound(cur.optional, e)) toast(`${e.name}: yes, by its predicted ${cur.id.startsWith('cat:') ? 'category' : 'state'}.`, 'ok');
		if (easy && cur.required.every((x) => rd.found.has(x.n))) return endRound();
	} else {
		rd.wrong.add(e.n);
		session.streak = 0;
		flash(e.n, 'bad');
		pulsePrompt('bad');
		const what = cur.id.startsWith('cat:') ? `${article(catName(e))} ${catName(e).toLowerCase()}` : `${article(e.state)} ${e.state} at room temperature`;
		toast(easy ? `${e.name} (${e.sym}) is ${what}${pred(e)}.` : 'Not that one.', 'bad');
	}
	renderAll();
}
// the end of a round: all found (Easy), Done (Hard) or Show me. Only the first try at a round scores: a point for
// each one found, less one for each wrong click.
function endRound() {
	const cur = session.current;
	const rd = session.round;
	const missedEls = cur.required.filter((e) => !rd.found.has(e.n));
	if (!session.result.has(cur.id)) {
		session.result.set(cur.id, { found: [...rd.found], wrong: [...rd.wrong], missed: missedEls.map((e) => e.n) });
		session.pts += Math.max(0, cur.required.length - missedEls.length - rd.wrong.size);
		recordStat(cur.id, !missedEls.length && !rd.wrong.size);
	}
	const n = missedEls.length;
	const them = n === 1 ? 'one' : String(n);
	session.busy = true;
	if (!n && !rd.wrong.size) {
		session.done++;
		session.streak++;
		pulsePrompt('ok');
		toast(`All ${cur.required.length} found.`, 'ok');
		renderAll();
		return later(state.mode === 'test' ? 600 : 900);
	}
	session.streak = 0;
	pulsePrompt(n ? 'bad' : 'close');
	session.everMissed.add(cur.id);
	rd.left = new Set(missedEls.map((e) => e.n));
	if (state.mode === 'test') {
		session.done++;
		if (n) toast(`You missed ${them}: ${n === 1 ? 'it’s' : 'they’re'} lit up.`, 'bad');
		renderAll();
		return later(n ? 1800 : 900);
	}
	// Practice: it comes back a few rounds later
	session.queue.splice(Math.min(3, session.queue.length), 0, cur);
	if (!n) {
		toast(`All found, but ${rd.wrong.size} wrong ${rd.wrong.size === 1 ? 'click' : 'clicks'}: it’ll come back.`, 'close');
		renderAll();
		return later(1300);
	}
	session.busy = false;
	session.phase = 'reveal';
	toast(`You missed ${them}.`, 'bad');
	renderAll();
}
const bestKey = () =>
	`${state.mode}|${state.format}|${state.level}|${state.set}${state.predicted && usesPredicted() ? '|predicted' : ''}${wayOf() !== 'both' ? '|' + wayOf() : ''}`;
function finishSession() {
	session.end = performance.now();
	session.current = null;
	stopTimer();
	const ms = session.end - session.start;
	const acc = session.attempts ? Math.round((100 * session.correct) / session.attempts) : 0;
	let status, score, total, ok, close, bad;
	if (state.format === 'all') {
		// each element by the first try at its rounds: found, clicked by mistake, or missed
		status = new Map();
		ok = close = bad = 0;
		for (const r of session.result.values()) {
			for (const n of r.found) ok++, status.has(n) || status.set(n, 'ok');
			for (const n of r.wrong) close++, status.get(n) !== 'bad' && status.set(n, 'close');
			for (const n of r.missed) bad++, status.set(n, 'bad');
		}
		score = session.pts;
		total = session.items.reduce((sum, r) => sum + r.required.length, 0);
	} else {
		const statusOf = (e) => (session.everMissed.has(e.n) ? 'bad' : session.result.get(e.n) === 'close' ? 'close' : 'ok');
		status = new Map(session.items.map((e) => [e.n, statusOf(e)]));
		const count = (st) => session.items.filter((e) => status.get(e.n) === st).length;
		[ok, close, bad] = [count('ok'), count('close'), count('bad')];
		score = state.mode === 'test' ? session.correct : session.total - session.everMissed.size - close / 2;
		total = session.total;
	}
	const all = store.get('best', {});
	const prev = all[bestKey()];
	if (total && (!prev || score > prev.score || (score === prev.score && ms < prev.ms))) {
		all[bestKey()] = { score, total, ms };
		store.set('best', all);
	}
	const missedNs = session.items.filter((x) => session.everMissed.has(keyOf(x))).map(keyOf);
	review = { status, score, total, ok, close, bad, acc, ms, best: all[bestKey()], missedNs };
	$('rOk').textContent = review.ok;
	$('rClose').textContent = review.close;
	$('rCloseKey').hidden = !review.close;
	$('rBad').textContent = review.bad;
	const findAll = state.format === 'all';
	$('rCloseLabel').textContent = findAll ? 'wrong clicks' : 'misspelled (½ point)';
	$('rOkLabel').textContent = findAll ? 'found' : state.mode === 'test' || typeEasy() || pickEasy() ? 'correct' : 'first try';
	$('rBadLabel').textContent = findAll ? 'missed' : typeEasy() || pickEasy() ? 'gave up' : state.mode === 'test' ? 'missed' : 'needed help';
	$('rPractice').hidden = !missedNs.length;
	renderAll();
	$('sTime').textContent = fmtTime(ms);
}
function clearReview() {
	review = null;
}
$('rAgain').addEventListener('click', () => startSession());
$('rPractice').addEventListener('click', () => {
	const ns = review ? review.missedNs.slice() : [];
	setSetting('mode', 'practice', true);
	startSession(ns);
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
function renderPrompt() {
	const p = $('prompt');
	const name = $('pName');
	const tip = $('pTip');
	let eyebrow = '', html = '', meta = '&nbsp;', tipHtml = '', bar = null, nav = false, bigSym = false;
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
			meta = `${e.n} · ${catName(e)}`;
			tipHtml = describe(e);
		}
	} else if (session && session.current) {
		const e = session.current;
		const reveal = session.phase === 'reveal';
		eyebrow = reveal ? (state.format === 'all' ? 'Here they are' : 'Here it is') : `${state.mode === 'test' ? 'Test' : 'Practice'} · ${FORMAT_LABEL[state.format]}`;
		meta = `${session.done} of ${session.total}`;
		bar = session.total ? session.done / session.total : 0;
		if (state.format === 'all') {
			const rd = session.round;
			html = esc(e.label);
			const left = e.required.filter((x) => !rd.found.has(x.n)).length;
			if (reveal) tipHtml = 'The ones you missed are lit up. Click them to go on.';
			else if (session.busy) tipHtml = rd.left && rd.left.size ? 'The ones you missed are lit up.' : '';
			else {
				const note = [e.note, state.level === 'easy' && e.easyNote].filter(Boolean).join(' ');
				tipHtml = (note ? note + ' ' : '') + (state.level === 'easy' ? `Click every one on the table: <b>${left}</b> to go.` : 'Click every one on the table, then <b>Done</b>.');
				if (e.optional.length) tipHtml += ' Elements 109–118 count if you click them, but you don’t need them.';
			}
		} else if (state.format === 'number') {
			if (reveal || session.busy || session.dir === 'num') html = `${esc(e.name)}<span class="psym">${e.sym}</span>`;
			else {
				html = String(e.n);
				bigSym = true;
			}
			if (reveal) tipHtml = `It’s number <b>${e.n}</b>. Type ${answerOf(e)} to go on.`;
			else if (!session.busy) tipHtml = session.dir === 'num' ? 'Type its atomic number.' : 'Which element is this? Type its symbol or name.';
		} else if (state.format === 'click') {
			html = esc(e.name);
			if (reveal) tipHtml = `It’s lit up: number ${e.n}. Click it to go on.`;
			else if (state.level === 'easy' && !session.busy) tipHtml = 'Click it on the table.';
		} else if (state.format === 'type') {
			html = reveal || session.busy ? `${esc(e.name)}<span class="psym">${e.sym}</span>` : 'Which element is lit up?';
			tipHtml = reveal ? `Type ${answerOf(e)} to go on.` : session.busy ? '' : 'Type its symbol or its name.';
		} else if (state.format === 'name') {
			if (reveal || session.busy) html = `${esc(e.name)}<span class="psym">${e.sym}</span>`;
			else if (session.dir === 'name') {
				html = e.sym;
				bigSym = true;
			} else html = esc(e.name);
			tipHtml = reveal ? `Type ${answerOf(e)} to go on.` : session.busy ? '' : session.dir === 'name' ? 'Type its name.' : 'Type its symbol.';
		} else {
			html = `${esc(e.name)}<span class="psym">${e.sym}</span>`;
			tipHtml = reveal ? `It’s ${article(catName(e))} <b>${catName(e).toLowerCase()}</b>${pred(e)}. Pick it to go on.` : '';
		}
	} else {
		eyebrow = FORMAT_LABEL[state.format];
		html = 'Nothing to ask in this set';
	}
	$('pEyebrow').textContent = eyebrow;
	name.innerHTML = html;
	name.classList.toggle('big-sym', bigSym);
	$('pMeta').innerHTML = meta;
	tip.innerHTML = tipHtml;
	tip.hidden = !tipHtml;
	$('pBarWrap').classList.toggle('is-off', bar == null);
	$('pBar').style.width = `${Math.round((bar || 0) * 100)}%`;
	$('pPrev').hidden = $('pNext').hidden = !nav;
	p.classList.toggle('has-nav', nav);
	$('review').hidden = !review;
	const asking = !!(session && session.current && !review);
	$('answerForm').hidden = !(asking && typed());
	const askNum = state.format === 'number' && session?.dir === 'num';
	$('answer').placeholder = askNum ? 'Atomic number' : state.format === 'type' || state.format === 'number' ? 'Symbol or name' : session?.dir === 'sym' ? 'Symbol' : 'Name';
	$('answer').inputMode = askNum ? 'numeric' : 'text';
	$('choices').hidden = !(asking && state.format === 'pick');
	if (asking && state.format === 'pick') renderChoices();
}
function renderChoices() {
	const box = $('choices');
	const cur = session.current;
	box.replaceChildren();
	session.choices.forEach((k, i) => {
		const b = document.createElement('button');
		b.type = 'button';
		b.className = 'btn';
		const showRight = session.phase === 'reveal' || session.busy;
		if (showRight && k === cur.cat) b.classList.add('is-ok');
		if (session.wrongPicks.has(k)) b.classList.add('is-bad');
		b.innerHTML = `<kbd>${i + 1}</kbd>${CATS[k]}`;
		b.addEventListener('click', () => pickChoice(k));
		box.appendChild(b);
	});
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
		if (s.half) b.className = 'half'; // two to a row: the periods, groups and blocks
		if (s.tip) b.setAttribute('aria-description', s.tip);
		b.addEventListener('click', (ev) => {
			let next = s.id;
			// Combine on, or Ctrl/Cmd/Shift-click: add the set to the ones chosen, or take it away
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
// each set's count (Pick the category has fewer), and which is picked
function renderRail() {
	const chosen = setIds(state.set);
	$('mixBtn').setAttribute('aria-pressed', String(state.mix));
	for (const [id, b] of railButtons) {
		const s = SET_BY_ID.get(id);
		b.setAttribute('aria-pressed', String(chosen.includes(id)));
		b.title = [s.tip && s.tip[0].toUpperCase() + s.tip.slice(1), state.mix || id === 'all' ? '' : 'Ctrl/Cmd-click to add it to the sets you have'].filter(Boolean).join('\n');
		b.querySelector('em').textContent = ELEMENTS.filter((e) => s.test(e) && (state.mode === 'study' || askable(e))).length;
	}
}
const MODE_HINT = {
	study: 'Click any element, or step through the set with the arrows, to see what it is. Hover a category in the legend to pick out its elements.',
	practice: 'Misses come back until you get them right. Elements you’ve missed before come up first.',
	test: 'Every element in the set once, timed. Your best score is saved for each set and kind of question.',
};
const FORMAT_HINT = {
	click: 'You get an element’s name and click it on the table.',
	type: 'An element lights up on the table and you type its symbol or its name.',
	name: 'You get a symbol and type the name, or a name and type the symbol.',
	number: 'You get an element and type its atomic number, or a number and type the element’s symbol or name.',
	pick: 'An element lights up and you pick its category from four.',
	all: 'Click every element of a kind on the table: each category, the named groups (boron group, carbon group, pnictogens, chalcogens), and the gases and the liquids at room temperature.',
};
const LEVEL_HINT = {
	click: {
		easy: 'The table shows the atomic numbers. Elements you’ve answered stay green or red, and a wrong click tells you which element it was.',
		hard: 'A blank table, and wrong clicks aren’t named. Nothing stays coloured until the end.',
	},
	type: {
		easy: 'The table shows the atomic numbers. Guess as often as you like, Later to come back to it, or Show me (or Enter with nothing typed) to see the answer. A name misspelled by a letter or two counts as half a point.',
		hard: 'A blank table, one try per element, spelled right. Enter with nothing typed gives up.',
	},
	number: {
		easy: 'The table shows the symbols but not the numbers. Guess as often as you like: a wrong guess tells you to go higher or lower. Later comes back to it; Show me (or Enter with nothing typed) shows the answer.',
		hard: 'A blank table and one try per element. Enter with nothing typed gives up.',
	},
	pick: {
		easy: 'Pick until you get it right; it counts as given up only if you press Show me.',
		hard: 'One pick per element.',
	},
	all: {
		easy: 'The table shows the symbols and numbers and counts down how many are left; the round ends when you’ve found them all. A point for each one found, less one for each wrong click.',
		hard: 'A blank table and no count: press Done (or Enter) when you think you have them all. A point for each one found, less one for each wrong click.',
	},
};
LEVEL_HINT.name = LEVEL_HINT.type;
const KEYS = '<kbd>←</kbd><kbd>→</kbd> previous / next element (Study) · <kbd>1</kbd>–<kbd>4</kbd> pick a category · <kbd>Enter</kbd> with nothing typed or <kbd>Esc</kbd> show me · <kbd>Shift</kbd>+<kbd>Enter</kbd> later (Easy) · <kbd>Enter</kbd> done (Find them all, Hard)';
function renderPanel() {
	for (const [seg, key] of [['modeSeg', 'mode'], ['formatSeg', 'format'], ['levelSeg', 'level']]) {
		for (const b of $(seg).querySelectorAll('button')) b.setAttribute('aria-pressed', String(b.dataset.v === state[key]));
	}
	$('formatBox').hidden = $('levelBox').hidden = state.mode === 'study';
	$('searchBox').hidden = state.mode !== 'study';
	$('modeHint').textContent = MODE_HINT[state.mode];
	$('formatHint').textContent = FORMAT_HINT[state.format];
	$('levelHint').textContent = LEVEL_HINT[state.format][state.level];
	$('predBox').hidden = !usesPredicted();
	$('wayBox').hidden = !WAYS[state.format];
	if (WAYS[state.format] && $('waySeg').dataset.format !== state.format) {
		$('waySeg').dataset.format = state.format;
		$('waySeg').replaceChildren(...WAYS[state.format].map(([v, label]) => {
			const b = document.createElement('button');
			b.type = 'button';
			b.dataset.v = v;
			b.textContent = label;
			return b;
		}));
	}
	for (const b of $('waySeg').querySelectorAll('button')) b.setAttribute('aria-pressed', String(b.dataset.v === wayOf()));
	$('predicted').checked = state.predicted;
	$('predHint').textContent = state.format === 'pick'
		? 'Off: they’re left out. On: they’re asked, by their predicted categories.'
		: 'Off: they count if you click them, but you don’t need them. On: you need them too. In the group rounds you always need them: where they are isn’t predicted.';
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
	// Easy typing: leave this one for later, while there's another to go to
	$('laterBtn').hidden = !(asking && typeEasy() && session.phase !== 'reveal' && !session.busy && session.queue.length);
	$('skipBtn').textContent = session?.phase === 'reveal' ? 'Move on' : state.format === 'all' && state.level === 'hard' ? 'Done' : 'Show me';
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
// mid-test, a change ends the test: asked first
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
const WHAT = {
	mode: 'Changing the mode', format: 'Changing the questions', level: 'Changing the difficulty', set: 'Changing the set', predicted: 'Changing which elements are asked',
	way: 'Changing which way round',
};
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
$('waySeg').addEventListener('click', (ev) => {
	const b = ev.target.closest('button[data-v]');
	if (!b || b.dataset.v === wayOf()) return;
	confirmEnd(WHAT.way, () => {
		state.ways = { ...state.ways, [state.format]: b.dataset.v };
		store.set('ways', state.ways);
		startSession();
	});
});
$('predicted').addEventListener('change', (ev) => {
	const v = ev.target.checked;
	ev.target.checked = state.predicted; // until it's done: a running test asks first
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
$('pPrev').addEventListener('click', () => studyStep(-1));
$('pNext').addEventListener('click', () => studyStep(1));
$('prevBtn').addEventListener('click', () => studyStep(-1));
$('nextBtn').addEventListener('click', () => studyStep(1));
$('skipBtn').addEventListener('click', () => skip());
$('laterBtn').addEventListener('click', () => moveQuestion());
$('answer').addEventListener('keydown', (ev) => {
	if (ev.key === 'Enter' && ev.shiftKey) {
		ev.preventDefault();
		if (typeEasy()) moveQuestion();
	}
});
$('settingsBtn').addEventListener('click', () => document.body.classList.toggle('sheet-open'));
$('closeSheet').addEventListener('click', () => document.body.classList.remove('sheet-open'));
// Find them all, Hard: Enter is Done, unless it's pressing a button: one other than a tile, or a tile reached with Tab
let tabbed = false;
document.addEventListener('pointerdown', () => (tabbed = false), true);
const enterIsDone = (t) => !t.closest?.('button') || (t.classList.contains('el') && !tabbed);
document.addEventListener('keydown', (ev) => {
	if (ev.key === 'Tab') tabbed = true;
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
	} else if (ev.key === 'Enter' && enterIsDone(ev.target) && state.format === 'all' && state.level === 'hard' && session && session.current && !review) {
		ev.preventDefault();
		skip();
	} else if (state.format === 'pick' && session && session.current && /^[1-4]$/.test(ev.key)) {
		const k = session.choices[Number(ev.key) - 1];
		if (k) pickChoice(k);
	}
});

buildTable();
requestAnimationFrame(markEdges);
buildRail();
startSession();
