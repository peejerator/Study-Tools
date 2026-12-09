#!/usr/bin/env node
// Builds periodic-table/data/elements.json for Periodic Table: the 118 elements, with where each sits in the
// table. The source is PubChem's periodic table (NIH, public domain), downloaded when it runs:
//   https://pubchem.ncbi.nlm.nih.gov/rest/pug/periodictable/JSON
// From it: the symbol, name, atomic weight, category (PubChem's "GroupBlock"), state at room temperature and
// electron configuration. The period, group and block come from the atomic number (the usual 18-column layout,
// with the lanthanides and actinides, La–Lu and Ac–Lr, in the two rows below). Changes to PubChem's data are in
// WEIGHT, ALT_NAMES and CONFIG below, each with its reason; the configurations are also put in filling order.
// PubChem's discovery years are left out: some are wrong (it has aluminium and calcium as known since ancient
// times).
//
//   node scripts/build-elements.mjs              downloads the table from PubChem
//   node scripts/build-elements.mjs table.json   uses a copy of it
//
// It stops if there aren't exactly 118 elements numbered 1 to 118.
import { readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(ROOT, 'periodic-table', 'data', 'elements.json');
const PUBCHEM = 'https://pubchem.ncbi.nlm.nih.gov/rest/pug/periodictable/JSON';

// Atomic weights that differ from PubChem's, from IUPAC's abridged standard atomic weights (2021): PubChem
// has these cut short or rounded off (lithium 7.0, argon 39.9, lead 207)
const WEIGHT = {
	3: '6.94', 16: '32.06', 18: '39.95', 20: '40.078', 26: '55.845', 29: '63.546', 30: '65.38',
	44: '101.07', 52: '127.60', 62: '150.36', 76: '190.23', 82: '207.2',
};
// Elements with no standard atomic weight (no stable isotope, nor one long-lived enough to fix the mix found in
// nature): shown as the mass number of the longest-lived isotope, in brackets, as IUPAC's table does
const NO_STANDARD_WEIGHT = (n) => n === 43 || n === 61 || (n >= 84 && ![90, 91, 92].includes(n));
// Other spellings accepted as typed answers (PubChem's names are the American ones)
const ALT_NAMES = {
	13: ['Aluminium'],
	16: ['Sulphur'],
	55: ['Caesium'],
};
// Electron configurations that differ from PubChem's, from NIST's Atomic Spectra Database (ground states of the
// neutral atoms, which it gives up to hassium, 108). Checked on 2026-12-09: this is the only difference.
const CONFIG = {
	103: '[Rn]5f14 7s2 7p1', // PubChem has 6d1; the 2015 measurement of its ionization energy fits 7p1, as NIST has it
};
// From rutherfordium (104) on, the configurations are calculated, not measured
const CONFIG_PREDICTED = (n) => n >= 104;
// Each configuration is written in the order the subshells fill (the Madelung rule: by n + l, then by n), the
// way the Aufbau diagram reads. PubChem mixes orders: Cr [Ar]3d5 4s1 but Cu [Ar]4s1 3d10, and from 113 on
// [Rn]7s2 7p2 5f14 6d10.
const L = { s: 0, p: 1, d: 2, f: 3 };
const CORE = { He: 2, Ne: 10, Ar: 18, Kr: 36, Xe: 54, Rn: 86 };
function tidyConfig(n, raw) {
	const m = raw.trim().match(/^(?:\[(\w+)\])?\s*(.*)$/);
	if (m[1] && !CORE[m[1]]) throw new Error(`${n}: unknown core [${m[1]}]`);
	const subs = m[2].split(/\s+/).filter(Boolean).map((s) => {
		const x = s.match(/^([1-7])([spdf])(\d+)$/);
		if (!x) throw new Error(`${n}: can't read "${s}" in "${raw}"`);
		return { s, n: Number(x[1]), l: L[x[2]], count: Number(x[3]) };
	});
	const electrons = (CORE[m[1]] || 0) + subs.reduce((sum, x) => sum + x.count, 0);
	if (electrons !== n) throw new Error(`${n}: "${raw}" has ${electrons} electrons`);
	subs.sort((a, b) => a.n + a.l - (b.n + b.l) || a.n - b.n);
	return (m[1] ? `[${m[1]}]` : '') + subs.map((x) => x.s).join(' ');
}
// PubChem's categories, as the page names them, in the order of the legend
const CATEGORIES = {
	'Alkali metal': 'alkali',
	'Alkaline earth metal': 'alkaline',
	'Transition metal': 'transition',
	'Post-transition metal': 'post',
	Metalloid: 'metalloid',
	Nonmetal: 'nonmetal',
	Halogen: 'halogen',
	'Noble gas': 'noble',
	Lanthanide: 'lanthanide',
	Actinide: 'actinide',
};

// period, group (null for the lanthanides and actinides) and block, from the atomic number
const PERIOD_STARTS = [1, 3, 11, 19, 37, 55, 87, 119];
function place(n) {
	const period = PERIOD_STARTS.findIndex((s, i) => n >= s && n < PERIOD_STARTS[i + 1]) + 1;
	const i = n - PERIOD_STARTS[period - 1]; // position in the period, from 0
	if (period === 1) return { period, group: n === 1 ? 1 : 18, block: 's' };
	if (period <= 3) {
		if (i < 2) return { period, group: i + 1, block: 's' };
		return { period, group: i + 11, block: 'p' };
	}
	if (period <= 5) {
		if (i < 2) return { period, group: i + 1, block: 's' };
		if (i < 12) return { period, group: i + 1, block: 'd' };
		return { period, group: i + 1, block: 'p' };
	}
	// periods 6 and 7: two s, then fifteen f (La–Lu, Ac–Lr), then nine d (groups 4–12), then six p
	if (i < 2) return { period, group: i + 1, block: 's' };
	if (i < 17) return { period, group: null, block: 'f' };
	if (i < 26) return { period, group: i - 13, block: 'd' };
	return { period, group: i - 13, block: 'p' };
}

async function load() {
	const file = process.argv[2];
	if (file) return JSON.parse(await readFile(file, 'utf8'));
	const res = await fetch(PUBCHEM);
	if (!res.ok) throw new Error(`PubChem: HTTP ${res.status}`);
	return res.json();
}

const table = (await load()).Table;
const cols = table.Columns.Column;
const rows = table.Row.map((r) => Object.fromEntries(cols.map((c, i) => [c, r.Cell[i]])));
const elements = rows.map((r) => {
	const n = Number(r.AtomicNumber);
	const cat = CATEGORIES[r.GroupBlock];
	if (!cat) throw new Error(`${r.Symbol}: unknown category "${r.GroupBlock}"`);
	let mass = WEIGHT[n] || r.AtomicWeight;
	if (WEIGHT[n]) console.log(`${r.Symbol}: atomic weight ${mass} (PubChem has ${r.AtomicWeight})`);
	if (NO_STANDARD_WEIGHT(n)) mass = `[${Math.round(Number(r.AtomicWeight))}]`;
	const predicted = /expected/i.test(r.StandardState) || /predicted|calculated/i.test(r.ElectronConfiguration);
	const state = r.StandardState.replace(/^Expected to be an? /i, '').toLowerCase();
	const pubchemConfig = r.ElectronConfiguration.replace(/\s*\((predicted|calculated)\)/i, '').trim();
	if (CONFIG[n]) console.log(`${r.Symbol}: configuration ${CONFIG[n]} (PubChem has ${pubchemConfig})`);
	const config = tidyConfig(n, CONFIG[n] || pubchemConfig);
	return {
		n, sym: r.Symbol, name: r.Name, ...(ALT_NAMES[n] ? { alt: ALT_NAMES[n] } : {}),
		mass, cat, ...place(n), state, config, ...(CONFIG_PREDICTED(n) ? { configPredicted: true } : {}),
		...(predicted ? { predicted: true } : {}),
	};
});
elements.sort((a, b) => a.n - b.n);
if (elements.length !== 118 || elements.some((e, i) => e.n !== i + 1)) throw new Error('expected the elements 1 to 118');

const json = '[\n' + elements.map((e) => JSON.stringify(e)).join(',\n') + '\n]\n';
await writeFile(OUT, json);
console.log(`Wrote ${elements.length} elements to ${OUT}`);
