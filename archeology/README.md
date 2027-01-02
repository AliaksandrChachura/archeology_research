# Stratum

Stratum (v0.1) is a browser app for recording and analysing archeological excavations. It is built with React 19, TypeScript and Vite.

## Quick start

You need Node.js 20.19+, 22.13+ or 24+. Run all commands from this folder (`archeology/`).

```bash
npm install
npm run dev
```

Open the address shown in the terminal (usually <http://localhost:5173>).

| Command | What it does |
| --- | --- |
| `npm run dev` | Starts the development server with live reload |
| `npm run build` | Checks types and builds the app into `dist/` |
| `npm run preview` | Serves the built app locally (run `build` first) |
| `npm run lint` | Checks the code with ESLint |

## Using the app

Choose a page in the left menu. Each page also has its own address.

| Page | Address | Status |
| --- | --- | --- |
| Sites map | `#/sites` (default) | Placeholder |
| Layers & contexts | `#/contexts` | Placeholder |
| Finds catalog | `#/finds` | Working, with sample data |
| Periods timeline | `#/periods` | Placeholder |
| Jar reconstruction | `#/vessels` | Placeholder |

### What each section is for

The sections follow the path from excavation site to reconstructed jar. For the placeholder pages, this describes the planned design.

- **Sites map**: the starting point. Shows all excavation sites on a map and in a table, with each site's period, status and number of contexts, sherds and vessels. Use it to compare sites or add a new one.
- **Layers & contexts**: the record of what was dug in each trench. A *context* is one layer or feature in the ground, such as a floor or a pit. A section drawing shows the layers by depth, with later layers on top. Each context has a record with its depth, soil colour, period, description, links to neighbouring contexts and the finds from it.
- **Finds catalog**: the list of everything found, mainly *sherds* (pieces of broken pottery). Use it to search and filter finds, and to pick out the sherds that belong to the same jar so they can be grouped into a *vessel*.
- **Periods timeline**: shows when each site was in use, from the Neolithic to the Medieval period. Period dates can be edited, because they differ by region. Selecting a period shows its contexts and vessels.
- **Jar reconstruction**: rebuilds the shape of a whole jar from its grouped sherds. You draw the jar's profile (its side outline), check the measurements and 3D preview, then export the profile or a script that builds the jar in Blender, a 3D modelling program.

### What works now

In the **Finds catalog** you can:

- search by code, type, fabric, site, context, period or vessel; several words narrow the search
- filter by sherd type: rim, body, base or handle
- switch between table and card views
- select sherds and clear the selection

Current limits:

- The 10,000 finds are generated sample data, **not real excavation records**.
- **Group into vessel** and the buttons on the placeholder pages do nothing yet.
- Nothing is saved: selections are lost when you leave the page or reload.

## Project structure

```text
archeology/
├── README.md                             This guide
├── index.html                            HTML page that loads the app
├── package.json                          Commands and dependencies
├── vite.config.ts                        Build settings
├── eslint.config.js                      Lint rules
├── tsconfig*.json                        TypeScript settings
├── public/                               Files served as they are (favicon, icons)
└── src/
    ├── main.tsx                          Starts React
    ├── App.tsx                           Connects each page ID to its component
    ├── navigation.ts                     Menu items and page addresses
    ├── index.css                         Global styles: colors, fonts, menu width
    ├── pages/
    │   ├── FindsPage.tsx                 Finds catalog
    │   └── Pages.tsx                     The four placeholder pages
    ├── components/
    │   ├── Layout/                       App frame: menu and main area
    │   ├── Sidebar/                      Left menu and its icons
    │   ├── PageWrapper/                  Page title, subtitle and action buttons
    │   └── virtual/                      Fast lists and grids that render only visible items
    ├── hooks/
    │   └── useFilteredItems.ts           Search and filtering for big lists
    ├── data/
    │   ├── finds.ts                      Find type, sample data, imports from online collections
    │   └── loaders.ts                    Loaders for data files and API responses
    └── assets/                           Images (not used by the app yet)
```

The folder above this one holds the design and research files:

| File | Contents |
| --- | --- |
| `Archeology App Screens.html` | App screen designs (open in a browser) |
| `2 · Layers & contexts.pdf` | Design of the Layers & contexts page |
| `Stratum_Big_Data_Rendering_Report.pdf` | How the finds catalog handles big lists, with benchmarks |

## Where to find things

| I want to… | Go to (inside `src/`) |
| --- | --- |
| Change menu names or order | `navigation.ts` |
| Add a page | `navigation.ts` (`PageId`, `NAV_ITEMS`), `App.tsx` (`PAGES`), `components/Sidebar/icons.tsx`, then a component in `pages/` |
| Fill in a placeholder page | `pages/Pages.tsx` |
| Change the finds table or cards | `pages/FindsPage.tsx` and `pages/FindsPage.css` |
| Change colors or fonts | `index.css` |
| Change the fields of a find | `Find` in `data/finds.ts` |
| Change which fields search looks in | `findSearchText` in `data/finds.ts` |
| Change the sample data | `generateSampleFinds` in `data/finds.ts` |
| Show another long list | `components/virtual/VirtualList.tsx` or `VirtualGrid.tsx` |

## Data sources

The code below is written but **not connected to any page yet**.

**Online collections** (`src/data/finds.ts`):

| Source | Function | Provides |
| --- | --- | --- |
| Portable Antiquities Scheme | `importPasFinds` | Finds from England and Wales |
| Open Context | `importOpenContextFinds` | Published excavation and survey data |
| Europeana | `importLithuanianFinds`, `importPolishFinds`, `importEuropeanaFinds` | Museum finds, with ready searches for Lithuania and Poland |
| PeriodO | `importPeriodLabels` | Names of archaeological periods (large download) |
| NID, Poland | `buildAzpSheetsUrl` | Address for the AZP survey grid; builds the URL only |

The same file has notes and links for the Lithuanian Register of Cultural Property. Check each source's licence before reusing its data; `FIND_SOURCES` has a summary.

**Files and APIs** (`src/data/loaders.ts`): reads JSON, NDJSON, GeoJSON, CSV, TSV, SQL dumps, XML and plain text, from a URL or an uploaded file. `loadAny` detects the format:

```ts
import { loadAny } from './data/loaders'   // path from src/

const { format, data } = await loadAny(fileOrUrl)
```

### Europeana key

Without a key, Europeana requests use its rate-limited public demo key. To use your own [free key](https://pro.europeana.eu/page/get-api), create `.env.local` in this folder:

```text
VITE_EUROPEANA_KEY=your_key
```

Restart `npm run dev` afterwards. Git ignores this file, but Vite puts `VITE_` values into the built app, so visitors can see the key.
