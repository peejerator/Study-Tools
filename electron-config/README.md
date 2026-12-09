# Electron Configurations

Learn how the electrons fill each element: its configuration, its orbital boxes, the order the subshells fill in,
the exceptions to that order, and the configurations of common ions. It works like Periodic Table (Study,
Practice, Test, Easy and Hard, and the same sets) and draws the same table, coloured by block.

- **Study**: click any element, or step through the set with the arrows, to see its configuration (after its noble
  gas, and written out in full), its orbital boxes, and the configurations of its common ions. For an exception, it
  shows what the filling order predicts and why the element is different.
- **The filling-order chart** sits above the transition metals: the subshells in a grid, with an arrow along each
  diagonal (the Aufbau diagram). Following the arrows one after another gives the order they fill in, numbered in
  each box. The boxes fill up with the electrons of the element shown. Hover a box to pick out the part of the
  table that fills it: 3d is scandium to zinc. Each tile shows the subshell its block fills.
- **Click the element**: you get a configuration and click its element.
- **Type the configuration**: an element lights up and you type its configuration. Anything that says the same
  counts: in full (`1s2 2s2 2p6 3s2 3p4`) or after a noble gas (`[Ne] 3s2 3p4`, `ne 3s2 3p4`), with the subshells
  in any order, and with or without superscripts (`3p⁴`, `3p^4`).
- **Fill the boxes**: an element lights up and you fill in its orbital boxes after its noble gas: click a box for
  one electron, again for two, right-click to take one away. The electrons have to be right and follow Hund's rule
  (one in each box of a subshell before any pair up), in any boxes.
- **Ions**: you get a common ion, such as Fe²⁺ or Cl⁻, and type its configuration.

**Easy** colours the table by block, shows the subshell labels and the chart, and lets you try as often as you
like, saying what's off: how many electrons there should be, which subshells to look at again, Hund's rule, or,
for a positive ion, that it loses its outermost electrons first (Fe²⁺ is `[Ar]3d6`, not `[Ar]4s2 3d4`). For one of
the 20 exceptions (chromium, copper, palladium…), answering as the filling order predicts doesn't count against
you: it explains the exception and you try again. **Hard** has no colours, labels or chart, one try each, and
the filling order's prediction for an exception is a miss.

**Write them in** shows configurations in filling order (`[Ar]4s2 3d6`, the order of the chart, as most
textbooks write them) or shell order (`[Ar]3d6 4s2`, as NIST does). Typed answers count in either order.

**Sets** are Periodic Table's, with **Exceptions** added. Elements 104–118 have configurations that are
calculated, not measured; they're marked "(predicted)" and asked about unless **Include elements 104–118** is
turned off. Best scores are kept for each set, kind of question and difficulty, in the browser
(`ss1.electron-config.*` in localStorage). A link with `?el=26` opens Study on iron; Periodic Table's Study links
each configuration here that way.

## Files

| File | What |
| --- | --- |
| `index.html` | The page and its styles |
| `app.js` | The page: Study, the questions, the chart and the boxes |
| `config.js` | Configurations: reading what's typed, writing them out, the filling order, ions, Hund's rule and the exceptions. No page code, so it runs in Node too |

The table is drawn by the shared `../js/ptable.js` and `../js/ptable.css`.

## Data

The elements and their configurations are Periodic Table's, in `../periodic-table/data/elements.json`: PubChem's,
checked against the ground states in NIST's Atomic Spectra Database, which agree apart from lawrencium (see
[Periodic Table's README](../periodic-table/README.md#data)).

Worked out here, not stored:

- **The filling order**: the Madelung rule, by n + l and then by n. An element whose configuration isn't that
  prediction is an exception, and the explanation is written from how they differ: an s electron moving to make
  d half full or full (Cr, Cu, Mo, Pd, Ag, Au), a d electron in place of an f one (La, Ce, Gd, Ac, Th, Pa, U, Np,
  Cm), 7p in place of 6d (Lr), or subshells so close in energy that the order changes (Nb, Ru, Rh, Pt).
- **Ions**: a positive ion loses the electrons beyond its noble-gas core from the highest shell first, and from the
  highest subshell within it (so 4s before 3d, and 6s, then 5d, then 4f for the lanthanides); a negative ion gains
  them in filling order. The ions asked about are 71 common ones, listed in `config.js`.
