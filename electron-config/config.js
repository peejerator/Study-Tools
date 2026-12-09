// Electron configurations: reading them, writing them out, the Aufbau prediction, ions and orbital boxes. No page
// code here, so it can be checked in Node. A configuration is held as an object of subshell → electrons, such as
// { '1s': 2, '2s': 2, '2p': 6, '3s': 2, '3p': 6, '4s': 2, '3d': 6 } for iron.

const LETTERS = 'spdf';
export const CAP = { s: 2, p: 6, d: 10, f: 14 }; // electrons a subshell holds: two in each of its orbitals (boxes)
const lOf = (sub) => LETTERS.indexOf(sub[1]);
const nOf = (sub) => Number(sub[0]);
export const capOf = (sub) => CAP[sub[1]];

// The order subshells fill in (the Madelung rule: by n + l, then by n), as far as the 118 elements go: 1s 2s 2p 3s
// 3p 4s 3d 4p 5s 4d 5p 6s 4f 5d 6p 7s 5f 6d 7p
export const FILL_ORDER = [];
for (let n = 1; n <= 7; n++) for (let l = 0; l < Math.min(n, 4); l++) if (n + l <= 8) FILL_ORDER.push(n + LETTERS[l]);
FILL_ORDER.sort((a, b) => nOf(a) + lOf(a) - (nOf(b) + lOf(b)) || nOf(a) - nOf(b));
const RANK = Object.fromEntries(FILL_ORDER.map((s, i) => [s, i]));

// Written in filling order ([Ar]4s2 3d6) or shell order, by n then l ([Ar]3d6 4s2)
export function sortSubs(subs, order = 'fill') {
	return subs.slice().sort(order === 'shell' ? (a, b) => nOf(a) - nOf(b) || lOf(a) - lOf(b) : (a, b) => RANK[a] - RANK[b]);
}

// What the Aufbau rule predicts: z electrons filled in order
export function aufbau(z) {
	const c = {};
	let left = z;
	for (const sub of FILL_ORDER) {
		if (!left) break;
		c[sub] = Math.min(left, capOf(sub));
		left -= c[sub];
	}
	return c;
}

export const NOBLE = { He: 2, Ne: 10, Ar: 18, Kr: 36, Xe: 54, Rn: 86 };
const NOBLE_NAME = { He: 'helium', Ne: 'neon', Ar: 'argon', Kr: 'krypton', Xe: 'xenon', Rn: 'radon' };
// The noble-gas core written in front of an element's configuration: the noble gas before it
export function coreOf(z) {
	let core = null;
	for (const [sym, n] of Object.entries(NOBLE)) if (n < z) core = sym;
	return core;
}
export const electrons = (c) => Object.values(c).reduce((s, v) => s + v, 0);
export const same = (a, b) => {
	const ka = Object.keys(a).filter((k) => a[k]);
	return ka.length === Object.keys(b).filter((k) => b[k]).length && ka.every((k) => a[k] === b[k]);
};
// the noble gas with this configuration, if any (for "the same as argon's")
export function nobleLike(c) {
	const sym = Object.keys(NOBLE).find((s) => same(c, aufbau(NOBLE[s])));
	return sym ? { sym, name: NOBLE_NAME[sym] } : null;
}

// a stored configuration ("[Ar]4s2 3d6", from elements.json) as subshell → electrons
export function fromStored(text) {
	const m = text.match(/^(?:\[(\w+)\])?(.*)$/);
	const c = m[1] ? aufbau(NOBLE[m[1]]) : {};
	for (const [, sub, k] of m[2].matchAll(/([1-7][spdf])(\d+)/g)) c[sub] = Number(k);
	return c;
}

// Written out: with a noble-gas core in front if given (every subshell of the core must be full), in filling or
// shell order, as text (3d6) or HTML (3d<sup>6</sup>)
export function format(c, { core = null, order = 'fill', html = false } = {}) {
	const inCore = core ? aufbau(NOBLE[core]) : {};
	const subs = sortSubs(Object.keys(c).filter((s) => c[s] && !inCore[s]), order);
	const parts = subs.map((s) => (html ? `${s}<sup>${c[s]}</sup>` : s + c[s]));
	return (core ? `[${core}]` : '') + parts.join(' ');
}

// ---------------- reading what's typed ----------------
// Accepted: "[Ne] 3s2 3p4", "ne 3s2 3p4", "Ne3s²3p⁴", "1s2 2s2 2p6 3s2 3p4", "3s^2 3p^4", in any order, any case,
// with spaces, commas or dots between or nothing. A count left out is 1 (3s = 3s1). Returns { c } or { error }.
const SUPERS = '⁰¹²³⁴⁵⁶⁷⁸⁹';
export function parseTyped(text) {
	let t = text.trim().replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]/g, (ch) => String(SUPERS.indexOf(ch))).toLowerCase();
	t = t.replace(/\^/g, '').replace(/[\s,.;·]+/g, ' ').trim();
	if (!t) return { error: 'Type a configuration, such as [Ne] 3s2 3p4.' };
	const c = {};
	// the noble-gas core: in brackets anywhere ([Ne], (Ne)), or the symbol on its own at the start (ne 3s2)
	const core = t.match(/[[({]\s*([a-z]{1,2})\s*[\])}]/) || t.match(/^([a-z]{1,2})(?=[\s\d]|$)/);
	let core0 = null;
	if (core) {
		const sym = core[1][0].toUpperCase() + core[1].slice(1);
		if (!NOBLE[sym]) return { error: `[${esc(sym)}] isn’t a noble gas: start with [He], [Ne], [Ar], [Kr], [Xe] or [Rn], or write it all out.` };
		Object.assign(c, aufbau(NOBLE[sym]));
		core0 = sym;
		t = (t.slice(0, core.index) + ' ' + t.slice(core.index + core[0].length)).trim();
	}
	const seen = new Set();
	let i = 0;
	while (i < t.length) {
		if (t[i] === ' ') {
			i++;
			continue;
		}
		const m = t.slice(i).match(/^(\d)\s*([a-z])/);
		if (!m) return { error: `Couldn’t read “${esc(t.slice(i).split(' ')[0])}”. Write each subshell like 3p4.` };
		const [n, letter] = [Number(m[1]), m[2]];
		if (!'spdf'.includes(letter)) return { error: `“${n}${letter}” isn’t a subshell: they’re s, p, d and f.` };
		const sub = n + letter;
		if (n < 1 || n > 7 || lOf(sub) >= n) return { error: `There’s no ${sub} subshell${lOf(sub) >= n && n >= 1 ? `: shell ${n} has ${LETTERS.slice(0, n).split('').join(', ')}` : ''}.` };
		i += m[0].length;
		// the count: one or two digits, two only if they fit (4f14 5d1 typed as 4f145d1 is 4f14 then 5d1)
		let k = 1;
		const d = t.slice(i).match(/^\d{1,2}/);
		if (d) {
			const two = d[0].length === 2 && Number(d[0]) <= capOf(sub);
			k = Number(two ? d[0] : d[0][0]);
			i += two ? 2 : 1;
		}
		if (k > capOf(sub)) return { error: `${sub} holds at most ${capOf(sub)} electrons.` };
		if (seen.has(sub)) return { error: `${sub} is written twice.` };
		if (core0 && c[sub]) return { error: `${sub} is already in [${core0}].` };
		seen.add(sub);
		if (k) c[sub] = k;
	}
	return { c };
}
const esc = (s) => String(s).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch]);

// ---------------- ions ----------------
// Common ions, asked about in the Ions questions and listed in Study. An ion's configuration is worked out from the
// element's: a positive ion loses the electrons beyond its noble-gas core from the highest n first, and from the
// highest l within it (so iron loses its 4s electrons before 3d: Fe²⁺ is [Ar]3d6); a negative ion gains them in
// filling order.
export const IONS = [
	'H-', 'Li+', 'Be2+', 'N3-', 'O2-', 'F-', 'Na+', 'Mg2+', 'Al3+', 'P3-', 'S2-', 'Cl-', 'K+', 'Ca2+',
	'Sc3+', 'Ti2+', 'Ti3+', 'Ti4+', 'V2+', 'V3+', 'Cr2+', 'Cr3+', 'Mn2+', 'Mn3+', 'Mn4+', 'Fe2+', 'Fe3+', 'Co2+', 'Co3+',
	'Ni2+', 'Cu+', 'Cu2+', 'Zn2+', 'Ga3+', 'Se2-', 'Br-', 'Rb+', 'Sr2+', 'Y3+', 'Zr4+', 'Pd2+', 'Ag+', 'Cd2+', 'In3+',
	'Sn2+', 'Sn4+', 'Te2-', 'I-', 'Cs+', 'Ba2+', 'La3+', 'Ce3+', 'Ce4+', 'Eu2+', 'Eu3+', 'Gd3+', 'Yb3+', 'Lu3+',
	'Pt2+', 'Pt4+', 'Au+', 'Au3+', 'Hg2+', 'Tl+', 'Tl3+', 'Pb2+', 'Pb4+', 'Bi3+', 'Th4+', 'U4+', 'U6+',
].map((id) => {
	const [, sym, k, sign] = id.match(/^([A-Z][a-z]?)(\d?)([+-])$/);
	return { id, sym, charge: (sign === '+' ? 1 : -1) * Number(k || 1) };
});
export const SUPER = (s) => s.replace(/[0-9+-]/g, (ch) => '⁰¹²³⁴⁵⁶⁷⁸⁹'['0123456789'.indexOf(ch)] || (ch === '+' ? '⁺' : '⁻'));
export const ionLabel = (ion) => ion.sym + SUPER(`${Math.abs(ion.charge) === 1 ? '' : Math.abs(ion.charge)}${ion.charge > 0 ? '+' : '-'}`);

export function ionConfig(z, atom, charge) {
	const c = { ...atom };
	if (charge > 0) {
		const core = coreOf(z);
		const inCore = core ? aufbau(NOBLE[core]) : {};
		const outer = Object.keys(c).filter((s) => c[s] && !inCore[s]).sort((a, b) => nOf(b) - nOf(a) || lOf(b) - lOf(a));
		let left = charge;
		for (const s of outer) {
			const take = Math.min(left, c[s]);
			c[s] -= take;
			if (!c[s]) delete c[s];
			left -= take;
			if (!left) break;
		}
		if (left) throw new Error(`can't take ${charge} electrons from element ${z}`);
	} else {
		let left = -charge;
		for (const s of FILL_ORDER) {
			const room = capOf(s) - (c[s] || 0);
			const put = Math.min(room, left);
			if (put) c[s] = (c[s] || 0) + put;
			left -= put;
			if (!left) break;
		}
	}
	return c;
}
// The common mistake for a positive ion: taking the electrons off the end in filling order (Fe²⁺ as [Ar]4s2 3d4)
export function ionFromEnd(atom, charge) {
	const c = { ...atom };
	let left = charge;
	for (const s of FILL_ORDER.slice().reverse()) {
		if (!c[s]) continue;
		const take = Math.min(left, c[s]);
		c[s] -= take;
		if (!c[s]) delete c[s];
		left -= take;
		if (!left) break;
	}
	return c;
}

// ---------------- orbital boxes ----------------
// The subshells of a period, the ones drawn as boxes after the noble-gas core: ns, (n−2)f, (n−1)d, np
export function periodSubs(period) {
	const n = period;
	return [n + 's', ...(n >= 6 ? [n - 2 + 'f'] : []), ...(n >= 4 ? [n - 1 + 'd'] : []), ...(n >= 2 ? [n + 'p'] : [])];
}
// Hund's rule: a subshell's boxes each get one electron before any gets two. As a list of 0, 1 or 2 per box.
export function boxesOf(sub, k) {
	const m = capOf(sub) / 2;
	const paired = Math.max(0, k - m);
	return Array.from({ length: m }, (_, i) => (i < paired ? 2 : i < k ? 1 : 0));
}
// a subshell's boxes as filled in: right if the electrons are right and the boxes follow Hund's rule (in any
// order: a single electron in the third box is as good as in the first)
export function checkBoxes(sub, boxes, k) {
	const got = boxes.reduce((s, v) => s + v, 0);
	if (got !== k) return { ok: false, count: got };
	const want = boxesOf(sub, k);
	const pairs = (list) => list.filter((v) => v === 2).length;
	return pairs(boxes) === pairs(want) ? { ok: true } : { ok: false, hund: true };
}

// ---------------- the exceptions ----------------
// Why an element's configuration isn't the Aufbau prediction, in a sentence; null if it is.
export function exceptionNote(e, c) {
	const pred = aufbau(e.n);
	if (same(c, pred)) return null;
	const gained = Object.keys(c).filter((s) => (c[s] || 0) > (pred[s] || 0));
	const lost = Object.keys(pred).filter((s) => (pred[s] || 0) > (c[s] || 0));
	const g = gained[0], l = lost[0];
	const moved = (c[g] || 0) - (pred[g] || 0);
	const what = `${moved === 1 ? 'One' : moved === 2 ? 'Both' : moved} ${l} electron${moved === 1 ? '' : 's'} ${moved === 1 ? 'moves' : 'move'} to ${g}`;
	if (g[1] === 'd' && l[1] === 's' && c[g] === 5) return `${what}, making ${g} exactly half full (${g}5), which is more stable.`;
	if (g[1] === 'd' && l[1] === 's' && c[g] === 10) return `${what}, filling ${g} (${g}10), which is more stable.`;
	if (g[1] === 'd' && l[1] === 'f') {
		const half = c[l] === 7 ? `, which keeps ${l} exactly half full (${l}7)` : '';
		const them = moved === 1 ? `The electron the filling order puts in ${l} goes` : `The ${moved} electrons the filling order puts in ${l} go`;
		return `${them} into ${g} instead${half}. ${g} and ${l} are very close in energy here.`;
	}
	if (g[1] === 'p') return `The last electron goes into ${g} instead of ${l}: in an atom this heavy, relativity lowers the energy of ${g}.`;
	return `${what}. In this part of the table, ${g} and ${l} are so close in energy that the order changes.`;
}
