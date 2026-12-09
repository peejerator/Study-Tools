# Study Tools

Interactive tools for learning the world and the elements: every country's capital, where every country is, every flag and currency, the states and provinces of each country, the periodic table and electron configurations. Each one has a Study mode, a Practice mode that brings your misses back, and a timed Test, all in the browser, with no account.

This is a fork of [SampleSize_1's Geography Tools](https://github.com/SampleSize1/Geography-Tools) (MIT), with my own changes and additions (World Currencies, Periodic Table and Electron Configurations). **Use them at [patrickcanady.com/tools](https://patrickcanady.com/tools/).**

### Geography

| Tool | What you learn | Code |
| --- | --- | --- |
| World Capitals | The capital of every country, on a 3D globe or a flat map | [`capital-atlas/`](capital-atlas/) |
| World Countries | Where every country is, on a 3D globe or a flat map | [`country-atlas/`](country-atlas/) |
| World Flags | The flag of every country, and where it is on the map | [`flag-atlas/`](flag-atlas/) |
| World Currencies | The currency of every country, with its symbol and code | [`currency-atlas/`](currency-atlas/) |
| States & Provinces | The states, provinces and regions of every country, one country at a time | [`state-atlas/`](state-atlas/) |

### Science

| Tool | What you learn | Code |
| --- | --- | --- |
| Periodic Table | The 118 elements: where each is in the table, its symbol and its category | [`periodic-table/`](periodic-table/) |
| Electron Configurations | How the electrons fill each element: configurations, orbital boxes, the filling order and ions | [`electron-config/`](electron-config/) |

Each tool's folder has its own README: what it covers, its files and where its data comes from.

## Run them yourself

They're plain web pages with no build step. Browsers won't load the map files from a page opened straight from disk, so serve the whole repository with any static file server:

```sh
git clone https://github.com/peejerator/Study-Tools.git
cd Study-Tools
python3 -m http.server 8000
```

Then open a tool's folder, such as http://localhost:8000/capital-atlas/. Serve the repository itself, not one tool's folder: the tools load the shared files from the folder above them, and each other's.

## How it's put together

World Capitals is the base. World Countries and World Flags are its page and code with another subject: they run [`capital-atlas/app.js`](capital-atlas/app.js), and everything that differs between the three is in [`capital-atlas/subjects.js`](capital-atlas/subjects.js). States & Provinces has its own code, and draws its globe with World Capitals' map files so the two show the same borders. A change to World Capitals' code changes all three map tools. Periodic Table has its own code and uses only the shared `js/` files. Electron Configurations has its own code too, and uses Periodic Table's elements and the table they share (`js/ptable.js`).

| Shared file | What it is |
| --- | --- |
| `capital-atlas/app.js`, `subjects.js`, `text.js`, `lang/` | World Capitals' code, words and languages, used by World Countries and World Flags too |
| `capital-atlas/geo.js` | [d3-geo](https://github.com/d3/d3-geo) and [topojson-client](https://github.com/topojson/topojson-client), bundled into one file; all four tools draw with it |
| `capital-atlas/data/` | The countries, their shapes at four levels of detail, lakes, rivers and seas; all four tools use them |
| `scripts/` | Rebuild the data files: World Capitals' map files from Natural Earth, World Currencies' currencies, Periodic Table's elements (instructions at the top of each file) |
| `js/progress.js` | Saves progress and best scores in the browser (localStorage) |
| `js/ptable.js`, `js/ptable.css` | The periodic table drawn as buttons, for Periodic Table and Electron Configurations |
| `js/language.js` | Languages: picks one (a `?lang=` link, the one picked before, the browser's), the menu, and the text in it |

## Licences and credits

- **Code and capitals data**: MIT, see [LICENSE](LICENSE).
- **Map**: [Natural Earth](https://www.naturalearthdata.com/) 1:10m country shapes, lakes and rivers, and 1:50m sea names, public domain. Borders are drawn as the UN and most countries recognise them; the list and the reasons are in [World Capitals' README](capital-atlas/README.md#licences-and-credits).
- **Flags**: [country-flags](https://github.com/hjnilsson/country-flags) (from Wikimedia Commons) and [flag-icons](https://github.com/lipis/flag-icons) (MIT), see [`flag-atlas/flags/LICENSES.md`](flag-atlas/flags/LICENSES.md).
- **States and provinces**: Natural Earth (public domain), [geoBoundaries](https://www.geoboundaries.org/) (licence by country: public domain, CC BY or ODbL) and OpenStreetMap (ODbL), see [States & Provinces' README](state-atlas/README.md#licences-and-credits).
- **Names in other languages**: see [`capital-atlas/lang/LICENSES.md`](capital-atlas/lang/LICENSES.md).
- **Elements**: [PubChem](https://pubchem.ncbi.nlm.nih.gov/periodic-table/) (NIH, public domain), with some atomic weights from IUPAC and configurations checked against [NIST](https://physics.nist.gov/PhysRefData/ASD/ionEnergy.html); see [Periodic Table's README](periodic-table/README.md#data).
- **d3-geo, d3-array and topojson-client** by Mike Bostock: ISC, see the [licenses](licenses/) folder.

## Updates and feedback

Spotted an outdated capital, flag or border, a wrong element, or a bug? [Open an issue](https://github.com/peejerator/Study-Tools/issues) and say which tool it's about. Changes from [the original](https://github.com/SampleSize1/Geography-Tools) are merged in from time to time.
