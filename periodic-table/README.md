# Periodic Table

Learn the 118 elements: where each one is in the periodic table, its symbol, its number and its category. It
looks and works like the geography tools (Study, Practice, Test, Easy and Hard), but has its own code. It uses
only the shared `../js/` files: saved progress, the folded setting explanations, the Preferences and Keys
windows, and the table itself (`ptable.js` and `ptable.css`, which Electron Configurations draws its table with too).


- **Study**: click any element, or step through the set with the arrows, to see its name, symbol, number,
  category, group, period, block, atomic weight, state at room temperature and electron configuration (a link to
  it in [Electron Configurations](../electron-config/), with its orbital boxes). The
  legend above the transition metals colours the table by category. Hover one to pick out its elements.
- **Click the element**: you get an element's name and click it on the table.
- **Type the symbol**: an element lights up on a blank table and you type its symbol or its name.
- **Name ↔ symbol**: you get a symbol and type the name, or a name and type the symbol, at random.
- **Atomic number**: you get an element and type its number, or a number and type the element's symbol or name.
  The numbers are hidden on the table; Easy shows the symbols and tells you to go higher or lower.

  Name ↔ symbol and Atomic number ask both ways round at random, or always one way if you choose it under the
  question types. Each way keeps its own best scores.
- **Pick the category**: an element lights up and you pick its category from four. The wrong choices are the
  ones it's most easily mixed up with.
- **Find them all**: click every element of a kind on the table, a round for each category, the named groups
  (boron group, carbon group, pnictogens, chalcogens; Easy gives the group number) and the gases and the liquids at
  room temperature. Rounds with nothing to find in the set are left out. A point for each one
  found, less one for each wrong click; Easy counts down how many are left, Hard has you press Done.

Elements 109–118 have only predicted categories and states. By default Pick the category leaves them out and
Find them all lets you click them without needing them. **Include elements 109–118** (shown for those two)
asks them by their predicted categories and states, with its own best scores. The group rounds always need them:
where they are isn't predicted.

**Sets** (down the left): all elements, the first 20 or 36, the main groups (s and p blocks), each period, groups
1, 2 and 13–18 (their names show on hover), and each block: s, p, d (the transition metals) and f (the
lanthanides and actinides). Sets can be combined, as regions can in
the geography tools: turn on **Combine sets** (or Ctrl/Cmd-click) and pick Periods 1, 2 and 3, say, or Period 2
and the transition metals. Each combination keeps its own best scores.

**Easy** shows the atomic numbers on the table and keeps answered elements coloured. It lets you keep guessing
typed answers or leave one for later (**Later**, or Shift+Enter), and a name misspelled by a letter or two
scores half a point. **Hard** gives a blank table and one try. In both, Enter with nothing typed shows the
answer. Practice puts the elements you've missed most first and brings misses back until you get them right.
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

PubChem's data is changed in four ways:

- **Atomic weights**: IUPAC's abridged standard atomic weights (2021) where PubChem cuts them short or rounds
  them wrongly. For example, lithium is 6.94, not 7.0, and lead is 207.2, not 207. Elements with no standard
  atomic weight (technetium, promethium, and polonium onwards apart from thorium, protactinium and uranium)
  show the mass number of their longest-lived isotope in brackets, as IUPAC's table does.
- **Other spellings**: Aluminium, Sulphur and Caesium also count as typed answers.
- **Electron configurations**: checked against the ground states in
  [NIST's Atomic Spectra Database](https://physics.nist.gov/PhysRefData/ASD/ionEnergy.html), which go up to
  hassium (108). They agree apart from lawrencium, which is NIST's `[Rn]5f14 7s2 7p1` (PubChem has 6d1). Each is
  written in the order the subshells fill (`[Ar]4s2 3d6`), as PubChem does for most of them but not all. From
  rutherfordium (104) on they're calculated, not measured, and Study marks them "(predicted)".
- **Left out**: the discovery years, because some are wrong (PubChem gives aluminium and calcium as known since
  ancient times).

The categories are PubChem's: alkali metal, alkaline earth metal, transition metal, post-transition metal,
metalloid, nonmetal, halogen, noble gas, lanthanide and actinide. Where tables disagree, this one follows
PubChem: polonium is a metalloid, lanthanum and actinium are a lanthanide and an actinide, and lutetium and
lawrencium are in the f rows.
