# Periodic Table

Learn the 118 elements: where each one is in the periodic table, its symbol and its category. It looks and works
like the geography tools (Study, Practice, Test, Easy and Hard), but has its own code. It uses only the shared
`../js/` files: saved progress, the folded setting explanations, and the Preferences and Keys windows.

- **Study**: click any element, or step through the set with the arrows, to see its name, symbol, number,
  category, group, period, block, atomic weight, state at room temperature and electron configuration. The
  legend above the transition metals colours the table by category. Hover one to pick out its elements.
- **Click the element**: you get an element's name and click it on the table.
- **Type the symbol**: an element lights up on a blank table and you type its symbol or its name.
- **Name ↔ symbol**: you get a symbol and type the name, or a name and type the symbol, at random.
- **Pick the category**: an element lights up and you pick its category from four. The wrong choices are the
  ones it's most easily mixed up with. Elements 109–118 are left out because their categories are only predicted.

**Sets** (down the left): all elements, the first 20 or 36, the main groups (s and p blocks), each period, the
transition metals (d block) and the lanthanides and actinides (f block).

**Easy** shows the atomic numbers on the table and keeps answered elements coloured. It lets you keep guessing
typed answers, and a name misspelled by a letter or two scores half a point. **Hard** gives a blank table and
one try. Practice puts the elements you've missed most first and brings misses back until you get them right.
Test asks each element once, timed, and keeps the best score for each set, question type and difficulty.
Everything is saved in the browser (`ss1.periodic-table.*` in localStorage).

## Files

| File | What |
| --- | --- |
| `index.html` | The page and its styles |
| `app.js` | Everything it does |
| `data/elements.json` | The elements (built by `scripts/build-elements.mjs`) |

## Data

`node scripts/build-elements.mjs` downloads [PubChem's periodic table](https://pubchem.ncbi.nlm.nih.gov/periodic-table/)
(NIH, public domain) and writes `data/elements.json`, with these fields:

- From PubChem: the symbol, name, category, state and electron configuration.
- Worked out from the atomic number: the period, group and block, in the usual 18-column layout, with La–Lu
  and Ac–Lr in the two rows below.

PubChem's data is changed in three ways:

- **Atomic weights**: IUPAC's abridged standard atomic weights (2021) where PubChem cuts them short or rounds
  them wrongly. For example, lithium is 6.94, not 7.0, and lead is 207.2, not 207. Elements with no standard
  atomic weight (technetium, promethium, and polonium onwards apart from thorium, protactinium and uranium)
  show the mass number of their longest-lived isotope in brackets, as IUPAC's table does.
- **Other spellings**: Aluminium, Sulphur and Caesium also count as typed answers.
- **Left out**: the discovery years, because some are wrong (PubChem gives aluminium and calcium as known since
  ancient times).

The categories are PubChem's: alkali metal, alkaline earth metal, transition metal, post-transition metal,
metalloid, nonmetal, halogen, noble gas, lanthanide and actinide. Where tables disagree, this one follows
PubChem: polonium is a metalloid, lanthanum and actinium are a lanthanide and an actinide, and lutetium and
lawrencium are in the f rows.
