// The periodic table drawn as a grid of buttons, shared by Periodic Table and Electron Configurations. Each page
// links ../js/ptable.css and imports this. It draws the empty table (group and period numbers, the gaps and the
// two f rows), a button for each element, and on phones, where the table is wider than the screen, scrolls the
// lit or selected tile into view and fades each side with more table beyond it. What a tile shows, and when,
// is up to the tool: it sets classes on the tiles (see ptable.css).
//
//   const table = createTable({ board, table, elements, onClick, tileHTML });
//   table.tiles.get(26)            the button for iron
//   table.add(html, cls, col, row, span)   anything else in the grid, such as a legend
//   table.flash(26, 'ok')          a short flash: 'ok', 'bad' or 'close'
//   table.follow()                 after a render: bring the lit or selected tile into view (phones)

// Where an element sits. Columns: 1 is the period numbers, then groups 1–18. Rows: 1 the group numbers, 2–8 periods
// 1–7, 9 a gap, 10–11 the lanthanides and actinides.
export function cellOf(e) {
	if (e.block === 'f') return { col: e.n - (e.period === 6 ? 57 : 89) + 4, row: e.period === 6 ? 10 : 11 };
	return { col: e.group + 1, row: e.period + 1 };
}

const defaultTile = (e) => `<span class="num">${e.n}</span><span class="sym">${e.sym}</span><span class="nm">${e.name}</span>`;

export function createTable({ board, table, elements, onClick, tileHTML = defaultTile }) {
	const add = (html, cls, col, row, span) => {
		const d = document.createElement('div');
		d.className = cls;
		d.innerHTML = html;
		d.style.gridColumn = span ? `${col} / ${span}` : col;
		d.style.gridRow = row;
		d.setAttribute('aria-hidden', 'true');
		table.appendChild(d);
		return d;
	};
	for (let g = 1; g <= 18; g++) add(g, 'glabel', g + 1, 1);
	for (let p = 1; p <= 7; p++) add(p, 'plabel', 1, p + 1);
	add('57–71', 'slot', 4, 7);
	add('89–103', 'slot', 4, 8);
	add('Lanthanides', 'flabel', 2, 10, 4);
	add('Actinides', 'flabel', 2, 11, 4);

	const tiles = new Map();
	for (const e of elements) {
		const b = document.createElement('button');
		b.type = 'button';
		b.className = 'el';
		const { col, row } = cellOf(e);
		b.style.gridColumn = col;
		b.style.gridRow = row;
		b.innerHTML = tileHTML(e);
		b.addEventListener('click', () => onClick(e));
		table.appendChild(b);
		tiles.set(e.n, b);
	}

	function flash(n, kind) {
		const b = tiles.get(n);
		b.classList.remove('flash-ok', 'flash-bad', 'flash-close');
		void b.offsetWidth; // restart the animation
		b.classList.add('flash-' + kind);
	}

	// On phones the table is wider than the screen and scrolls sideways (the tiles stay big enough to tap). When the
	// lit or selected tile changes, it's scrolled into view; a fade marks each side with more table beyond it.
	let followed = null;
	function follow() {
		const t = table.querySelector('.el.lit, .el.sel');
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
		const max = board.scrollWidth - board.clientWidth;
		board.classList.toggle('more-left', max > 1 && board.scrollLeft > 1);
		board.classList.toggle('more-right', max > 1 && board.scrollLeft < max - 1);
	}
	board.addEventListener('scroll', markEdges, { passive: true });
	addEventListener('resize', () => {
		markEdges();
		followed = null; // after a turn of the phone, find it again
		follow();
	});
	requestAnimationFrame(markEdges);

	return { tiles, add, flash, follow };
}
