// Periodic Table: Study, Practice and Test over the 118 elements, in the way of the geography tools (World
// Capitals' app.js): a set of elements picked on the left, four kinds of question, misses that come back in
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
const SETS = [
	{ head: 'Elements' },
	{ id: 'all', label: 'All elements', test: () => true },
	{ id: 'first20', label: 'First 20', sub: 'H–Ca', test: (e) => e.n <= 20 },
	{ id: 'first36', label: 'First 36', sub: 'H–Kr', test: (e) => e.n <= 36 },
	{ id: 'main', label: 'Main groups', sub: 's & p', test: (e) => e.block === 's' || e.block === 'p' },
	{ head: 'Periods' },
	...[1, 2, 3, 4, 5, 6, 7].map((p) => ({ id: 'p' + p, label: 'Period ' + p, test: (e) => e.period === p })),
	{ head: 'Blocks' },
	{ id: 'bd', label: 'Transition metals', sub: 'd-block', test: (e) => e.block === 'd' },
	{ id: 'bf', label: 'Lanthanides & actinides', test: (e) => e.block === 'f' },
];
const SET_BY_ID = new Map(SETS.filter((s) => s.id).map((s) => [s.id, s]));

/* ---------------- settings ---------------- */
const oneOf = (v, list, d) => (list.includes(v) ? v : d);
const state = {
	mode: oneOf(store.get('mode', 'study'), ['study', 'practice', 'test'], 'study'),
	format: oneOf(store.get('format', 'click'), ['click', 'type', 'name', 'pick'], 'click'),
	level: oneOf(store.get('level', 'easy'), ['easy', 'hard'], 'easy'),
	set: SET_BY_ID.has(store.get('set', 'all')) ? store.get('set', 'all') : 'all',
};
const FORMAT_LABEL = { click: 'Click the element', type: 'Type the symbol', name: 'Name ↔ symbol', pick: 'Pick the category' };
const setOf = () => SET_BY_ID.get(state.set);
// Pick the category leaves out the elements from meitnerium (109) on: their categories are only predicted
const askable = (e) => state.format !== 'pick' || !e.predicted;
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
		} else if (session) {
			out = out || !askable(e);
			const cur = session.current;
			const isCur = cur && cur.n === e.n;
			if (easy) status = session.result.get(e.n) || null;
			const shown = isCur && (session.phase === 'reveal' || session.busy); // revealed after a miss, or just answered
			// asked about by pointing at it: it lights up
			lit = isCur && (state.format === 'type' || state.format === 'pick' || shown);
			// Pick the category shows the symbols (the question is the category); the others only those answered
			showSym = state.format === 'pick' || !!status || shown;
			showNum = easy || state.format === 'pick' || !!status;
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
		b.setAttribute('aria-label', study || review || showSym ? `${e.name}, ${e.n}` : showNum ? `Element ${e.n}` : 'Element');
	}
}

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
	const where = e.group ? `Group ${e.group} · Period ${e.period}` : `Period ${e.period} (${e.period === 6 ? 'lanthanides' : 'actinides'})`;
	const st = e.state[0].toUpperCase() + e.state.slice(1);
	const alt = e.alt ? ` · also spelled <b>${e.alt.join(', ')}</b>` : '';
	return `${where} · ${e.block}-block · atomic weight <b>${e.mass}</b>${alt}<br>${st} at room temperature${e.predicted ? ' (predicted)' : ''} · ${sup(e.config)}`;
}

/* ---------------- Practice and Test ---------------- */
let session = null, sessionSeq = 0, review = null, timer = null;
const statKey = (n) => `${state.format}:${n}`;
const typed = () => state.format === 'type' || state.format === 'name';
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
	let items = scope();
	if (onlyNs) items = items.filter((e) => onlyNs.includes(e.n));
	shuffle(items);
	if (state.mode === 'practice') {
		// the ones missed most before come first
		const hist = store.get('stats', {});
		const weak = (e) => {
			const h = hist[statKey(e.n)];
			return h ? h[1] - h[0] * 0.5 : 0;
		};
		items = items.map((e, i) => [e, weak(e), i]).sort((a, b) => b[1] - a[1] || a[2] - b[2]).map((x) => x[0]);
	}
	session = {
		id: ++sessionSeq, items, queue: items.slice(), total: items.length, done: 0, attempts: 0, correct: 0, streak: 0,
		start: performance.now(), end: null, current: null, phase: 'ask', everMissed: new Set(), result: new Map(),
		busy: false, tried: new Set(), dir: 'name', choices: [], wrongPicks: new Set(),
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
	// Name ↔ symbol: either way round, at random
	session.dir = Math.random() < 0.5 ? 'name' : 'sym';
	if (state.format === 'pick') {
		const wrong = shuffle(CONFUSED[e.cat].slice()).slice(0, 3);
		session.choices = shuffle([e.cat, ...wrong]);
	}
	$('answer').value = '';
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
	const t = fold(text);
	const wantSym = state.format === 'type' || session.dir === 'sym';
	const wantName = state.format === 'type' || session.dir === 'name';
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
	else if (other && state.level === 'easy') msg = `${esc(text.trim())}: that’s ${other.name} (${other.sym}), number ${other.n}.`;
	else if (!other && state.level === 'easy') msg = `${esc(text.trim())} isn’t an element’s ${wantSym && wantName ? 'symbol or name' : wantSym ? 'symbol' : 'name'}.`;
	else msg = 'Not that one.';
	return { ok: false, msg };
}
function submitAnswer(text) {
	if (!session || !session.current || session.busy || !typed() || review) return;
	const cur = session.current;
	// Enter with nothing typed: Easy leaves this one for later, Hard gives up on it
	if (!text.trim()) {
		if (session.phase !== 'reveal' && typeEasy()) moveQuestion();
		else skip();
		return;
	}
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
		toast(`${cur.name} is ${article(catName(cur))} ${catName(cur).toLowerCase()}.`, 'bad');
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
	else if (state.format === 'type' || state.format === 'name') toast(`<b>${cur.name}</b> (${cur.sym}), number ${cur.n}.`, 'ok');
	else if (state.format === 'pick') toast(`Yes: ${cur.name} is ${article(catName(cur))} ${catName(cur).toLowerCase()}.`, 'ok');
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
	session.attempts++;
	const cur = session.current;
	toast(`It’s <b>${cur.name}</b> (${cur.sym}), number ${cur.n}${state.format === 'pick' ? `: ${catName(cur).toLowerCase()}` : ''}.`);
	missed(cur);
	renderStats();
}
const bestKey = () => `${state.mode}|${state.format}|${state.level}|${state.set}`;
function finishSession() {
	session.end = performance.now();
	session.current = null;
	stopTimer();
	const ms = session.end - session.start;
	const statusOf = (e) => (session.everMissed.has(e.n) ? 'bad' : session.result.get(e.n) === 'close' ? 'close' : 'ok');
	const status = new Map(session.items.map((e) => [e.n, statusOf(e)]));
	const count = (st) => session.items.filter((e) => status.get(e.n) === st).length;
	const close = count('close');
	const firstTry = session.total - session.everMissed.size - close / 2;
	const acc = session.attempts ? Math.round((100 * session.correct) / session.attempts) : 0;
	const score = state.mode === 'test' ? session.correct : firstTry;
	const all = store.get('best', {});
	const prev = all[bestKey()];
	if (session.total && (!prev || score > prev.score || (score === prev.score && ms < prev.ms))) {
		all[bestKey()] = { score, total: session.total, ms };
		store.set('best', all);
	}
	const missedNs = session.items.filter((e) => session.everMissed.has(e.n)).map((e) => e.n);
	review = { status, score, total: session.total, ok: count('ok'), close, bad: count('bad'), acc, ms, best: all[bestKey()], missedNs };
	$('rOk').textContent = review.ok;
	$('rClose').textContent = review.close;
	$('rCloseKey').hidden = !review.close;
	$('rBad').textContent = review.bad;
	$('rOkLabel').textContent = state.mode === 'test' || typeEasy() || pickEasy() ? 'correct' : 'first try';
	$('rBadLabel').textContent = typeEasy() || pickEasy() ? 'gave up' : state.mode === 'test' ? 'missed' : 'needed help';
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
		eyebrow = reveal ? 'Here it is' : `${state.mode === 'test' ? 'Test' : 'Practice'} · ${FORMAT_LABEL[state.format]}`;
		meta = `${session.done} of ${session.total}`;
		bar = session.total ? session.done / session.total : 0;
		if (state.format === 'click') {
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
			tipHtml = reveal ? `It’s ${article(catName(e))} <b>${catName(e).toLowerCase()}</b>. Pick it to go on.` : '';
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
	$('answer').placeholder = state.format === 'type' ? 'Symbol or name' : session?.dir === 'sym' ? 'Symbol' : 'Name';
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
		b.addEventListener('click', () => s.id !== state.set && setSetting('set', s.id));
		rail.appendChild(b);
		railButtons.set(s.id, b);
	}
}
// each set's count (Pick the category has fewer), and which is picked
function renderRail() {
	for (const [id, b] of railButtons) {
		const s = SET_BY_ID.get(id);
		b.setAttribute('aria-pressed', String(id === state.set));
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
	pick: 'An element lights up and you pick its category from four. Elements 109–118 are left out: their categories are only predicted.',
};
const LEVEL_HINT = {
	click: {
		easy: 'The table shows the atomic numbers. Elements you’ve answered stay green or red, and a wrong click tells you which element it was.',
		hard: 'A blank table, and wrong clicks aren’t named. Nothing stays coloured until the end.',
	},
	type: {
		easy: 'The table shows the atomic numbers. Guess as often as you like (Enter with nothing typed leaves it for later), or Show me to see the answer. A name misspelled by a letter or two counts as half a point.',
		hard: 'A blank table, one try per element, spelled right. Enter with nothing typed gives up.',
	},
	pick: {
		easy: 'Pick until you get it right; it counts as given up only if you press Show me.',
		hard: 'One pick per element.',
	},
};
LEVEL_HINT.name = LEVEL_HINT.type;
const KEYS = '<kbd>←</kbd><kbd>→</kbd> previous / next element (Study) · <kbd>1</kbd>–<kbd>4</kbd> pick a category · <kbd>Enter</kbd> with nothing typed: later (Easy) or give up · <kbd>Esc</kbd> show me';
function renderPanel() {
	for (const [seg, key] of [['modeSeg', 'mode'], ['formatSeg', 'format'], ['levelSeg', 'level']]) {
		for (const b of $(seg).querySelectorAll('button')) b.setAttribute('aria-pressed', String(b.dataset.v === state[key]));
	}
	$('formatBox').hidden = $('levelBox').hidden = state.mode === 'study';
	$('searchBox').hidden = state.mode !== 'study';
	$('modeHint').textContent = MODE_HINT[state.mode];
	$('formatHint').textContent = FORMAT_HINT[state.format];
	$('levelHint').textContent = LEVEL_HINT[state.format][state.level];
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
const WHAT = { mode: 'Changing the mode', format: 'Changing the questions', level: 'Changing the difficulty', set: 'Changing the set' };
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
$('answerForm').addEventListener('submit', (ev) => {
	ev.preventDefault();
	submitAnswer($('answer').value);
});
$('pPrev').addEventListener('click', () => studyStep(-1));
$('pNext').addEventListener('click', () => studyStep(1));
$('prevBtn').addEventListener('click', () => studyStep(-1));
$('nextBtn').addEventListener('click', () => studyStep(1));
$('skipBtn').addEventListener('click', () => skip());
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
	} else if (state.format === 'pick' && session && session.current && /^[1-4]$/.test(ev.key)) {
		const k = session.choices[Number(ev.key) - 1];
		if (k) pickChoice(k);
	}
});

buildTable();
buildRail();
startSession();
