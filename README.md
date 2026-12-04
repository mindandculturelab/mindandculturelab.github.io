# Mind & Culture Lab

Static site for the [Mind & Culture Lab](https://www.mindandculturelab.com/) at Duke University. The published site is [mindandculturelab.github.io](https://mindandculturelab.github.io/). GitHub Pages serves this repository as-is. There is no build step, no database, and no server-side query layer.

## Executive summary

The Mind & Culture Lab studies how culture shapes cognitive development. The lab works with families in Durham and at field sites, and it publishes the procedures, datasets, and analysis scripts that go with those studies. This website is the public home for that material. A visitor can read a study, open its dataset, and, where a procedure has been modeled, walk through the apparatus in 3D.

The site is a static collection of HTML, CSS, and JavaScript. GitHub Pages publishes the `main` branch. The browser does the work that a server would otherwise do: it fetches a catalog of studies, fetches the JSON table for the study the visitor is looking at, filters that table, and draws the figures from the rows that remain. Nothing is pre-aggregated, and nothing is queried from a database.

Fifteen studies are in the catalog. Eight of them have an interactive data explorer backed by a checked-in JSON table. Ten have a 3D procedure. Seven studies are still in data collection. Their pages say so, and they do not pretend to have a results table. Where a 3D procedure exists, the study page and the data page link to `/tasks/?study=<id>`, so the button opens that study rather than a default one.

Two kinds of files sit next to each published study, and they are not the same thing. `studies/<id>/files/` holds the deposit that accompanies the paper: CSV or spreadsheet, R or Python analysis scripts, and PDFs. The website does not chart those files. `studies/<id>/data/` holds the narrower JSON table the explorer actually reads, plus a small config that says which filters, columns, and figures to draw. Editing a deposited CSV does not change a chart. The serving table has to be updated on its own.

The 3D procedures are a separate module per study. The tasks page loads one of them at a time, from Three.js, and walks the visitor through the steps of the procedure: the coordination box, the dice game, the trust apparatus, the inequity game, the four-task cooperation battery, forgiveness, marble-draw, the MacArthur ladder, the novel toy, and the volcano game. The field-site globe is the same idea at a smaller scale: a static JSON list of sites, drawn in the browser.

The practical consequence for anyone maintaining the site is small. Add a page as HTML, register the study in `data/studies.json`, and, if it has open data, check in a JSON table and a chart config. Push to `main`. There is no build to run and no schema migration to apply.

## Architecture

The browser is the application runtime. GitHub Pages only sends files.

```text
Visitor
  │
  ├─ HTML pages (study, data, tasks, sites, participate)
  │
  ├─ data/studies.json          catalog of every study
  ├─ data/sites.json            field sites and which studies ran there
  │
  ├─ studies/<id>/data/         JSON the charts read
  │     records.json + config.js, or trials.json + charts.js
  │
  ├─ studies/<id>/files/        paper deposit (CSV, R, Python, PDF)
  │     not fetched by the charts
  │
  └─ tasks/scenes-*.js          one 3D procedure module, loaded on demand
        Three.js from a CDN
```

Three planes share the catalog and otherwise stay separate.

**Pages.** Each public URL is an HTML file. The header and footer are copied into every page. `site-config.js` supplies the public origin for canonical URLs. `assets/css/styles.css` is the single stylesheet.

**Data.** `data/studies.json` is the registry. The data browser, the study index, the topic directory, and the globe all read it. An explorer page then fetches only its own serving table and redraws when a filter changes. Figures are computed in the browser from the rows that pass.

**Procedures.** `/tasks/` renders a picker immediately, then dynamically imports the one scene module named by `?study=`. Unknown ids fall back to the coordination study. Scene modules share geometry helpers in `tasks/scene-kit.js` and do not import one another.

The paper deposit never feeds a chart directly. There is no script in this repo that rebuilds a serving table from a CSV.

## Key components

| Component | Path | Role |
|---|---|---|
| Catalog | `data/studies.json` | One record per study: title, leads, topic, keywords, ages, downloads, and whether an explorer or a 3D procedure exists |
| Field sites | `data/sites.json` | Site name, coordinates, sample size, and the catalog ids that ran there |
| Data browser | `data/index.html`, `data/search.js` | Filter the catalog by study, person, or topic |
| Topic directory | `data/topics/directory.js` | Filter by keyword, age band, and researcher. Links to data and to a 3D procedure only when the catalog record has one |
| Study pages | `studies/<id>/index.html` | Research question, participants, measures, and links. Downloads come from the catalog |
| Explorer | `assets/js/study-explorer.js` | Shared chart and table runtime. A study config assigns `window.STUDY_EXPLORER_CONFIG` before this script runs |
| Study chart config | `studies/<id>/data/config.js` | Filters, columns, summary, and figures for one explorer |
| Serving tables | `studies/<id>/data/records.json` | The rows the explorer charts |
| Coordination charts | `studies/tsa/data/charts.js` | The one explorer that does not use the shared runtime. It reads `trials.json` |
| Task picker | `tasks/picker.js`, `tasks/study-meta.js` | Renders the task cards before Three.js finishes loading, and reads `?study=` |
| Procedure host | `tasks/procedure.js` | Loads one scene module, runs the step walkthrough, and snapshots thumbnails |
| Scene kit | `tasks/scene-kit.js` | Shared table, chair, child, and material helpers |
| Scene modules | `tasks/scenes-*.js` | One procedure: coordination, dice, trust, inequity, cooperation battery, forgiveness, marble-draw, ladder, novel toy, volcano |
| Globe | `sites/globe.js` | Draws `sites.json` and links each pin to its studies and tasks |
| Chrome sync | `scripts/sync-site-chrome.py` | Copies the shared header and footer into HTML pages after a nav change |

`keywords` on a catalog record are the topic-index filter tokens. `topic` is the label shown on the study. A study can carry more than one keyword. They are not the same string.

## Implementation

### Run it

```bash
python3 -m http.server 8765
```

Open `http://localhost:8765/`. Explorers load JSON with `fetch`, so opening an HTML file directly will not load the tables.

### What a page does

A study page is static HTML. Its "Experience the procedure in 3D" link, when the study has a modeled procedure, is `/tasks/?study=<id>`. Studies still in collection do not get that link. Data pages for a modeled procedure use the same pattern, with a path relative to `studies/<id>/data/`.

An explorer page loads `config.js`, then `assets/js/study-explorer.js`. The config sets `window.STUDY_EXPLORER_CONFIG`. The explorer fetches `records.json` (or the URL in `dataUrl`), keeps the parsed rows, and on each filter change calls the config's `computeStats` and `renderCharts` with the rows that passed. Helpers passed into chart code are `meanOf`, `statsOf` (mean and a 1.96·SE interval), `countValid`, `formatPct`, `formatNum`, `renderBarChart`, `renderLineGridChart`, `renderMarkedLines`, `renderScatter`, and `renderStrip`.

The tasks page is the exception to "one HTML file, no loader." `tasks/picker.js` paints the cards first. `tasks/procedure.js` then imports only the scene named in the query string. Each entry in `PROCEDURE_LOADERS` dynamic-imports one module and returns its builder: `scenes-tsa.js`, `scenes-epistemic.js`, `scenes-trust.js`, `scenes-inequity.js`, `scenes-coop.js`, `scenes-forgiveness.js`, `scenes-risk-time.js`, `scenes-ladder.js`, `scenes-pedagogy.js`, and `scenes-search.js`. The builder returns the steps, the cameras, the clickable objects, and a Three.js root. The volcano task is a flat 2D board (`mode: "flat2d"`) rather than a 3D room. Thumbnails are drawn from the apparatus bounds of that root, with the room and the actors hidden.

### Three layers

```text
data/studies.json          catalog: one record per study
studies/<id>/files/        deposited inputs: CSV, R, Python, PDF
studies/<id>/data/         serving table + chart config the site renders
```

`data/studies.json` is the registry. A study with an open explorer sets `"explorer": "data/"`. Downloads on the study page are the `downloads` array, which points at files under `studies/<id>/files/`. `"procedure"` is the path into `/tasks/?study=<id>` when a walkthrough exists.

`studies/<id>/files/` is the paper deposit: the CSV (or xlsx) the analysis script reads, plus that script. These files are not loaded by the website.

`studies/<id>/data/records.json` is the serving table. Figures are computed from the rows currently passing the filters.

The coordination study is the exception. Its serving table is `studies/tsa/data/trials.json`, a JSON array read by `studies/tsa/data/charts.js`. It does not use `records.json`. Test-trial and generalization success are bar charts. Strategy mix is a stacked bar chart.

### Serving-table contract

`study-explorer.js` accepts either a JSON array or an object `{ "records": [...], "meta": { ... } }`. `meta` is optional and is study-specific. `config.js` assigns `window.STUDY_EXPLORER_CONFIG` before the explorer script runs. Column tuples are `[field, label]` or `[field, label, "num2"]`. Filter ids match `<select>` ids in the explorer page and `field` is a key on each row.

Nulls are JSON `null`. The explorer skips nulls in means. A row with a null measure still counts as a row.

`pid` is a participant code from the paper deposit, not a name. It is a primary key in some serving tables and not in others. Check before joining.

| Study | File | Grain | Rows | Key |
|---|---|---|---|---|
| Trustworthiness vs. generosity | `trustworthiness-generosity/data/records.json` | one child | 118 | `pid` |
| Accidental harms | `accidental-harms/data/records.json` | one child | 257 | `pid` is repeated for `MB3` and `P69` (255 distinct) |
| Epistemic vs. physical uncertainty | `epistemic-uncertainty/data/records.json` | one session row | 210 | `pid` is repeated for `7wv2`, `MYNF`, and `VM4K` (207 distinct) |
| Cooperative behaviors | `cooperative-behaviors/data/records.json` | one child | 413 | `pid` |
| Inequity aversion | `inequity-aversion/data/records.json` | one child | 808 | `pid` |
| Risk and time preferences | `risk-time-preferences/data/records.json` | one child in one society | 400 | `(pid, society)`. `pid` alone has 341 distinct values |
| Subjective social status | `subjective-social-status/data/records.json` | one child | 363 | `pid` |
| Dyads and triads | `tsa/data/trials.json` | one trial in one group | 160 | `(group, trial)` across 40 groups |

Measures that were not collected for a child are null, not zero. On the cooperation table, 46 of 413 rows have at least one null. On trust, 35 of 118 rows have a null `expectation`.

### What the serving tables leave out

The explorer is a narrow projection: codes, age, condition, and the measures a figure needs. Deposited CSVs are wider. Several still carry coder notes, and the cooperation sheet includes free-text fields from the original coding file. Treat `files/` as research data released with the papers, and use the serving table when you want the column set the site stands behind.

A few deposits do not line up with the serving table by simple row count, because nothing here regenerates one from the other:

- Inequity. `files/all.countries.rxn.time.FINAL.KMC.with.new.ids.csv` is trial grain (11,989 data rows). The serving table is child grain. `meta.totalTrials` is 11,931, and that equals the sum of the `trials` field. `files/prepRawData.R` writes `ddmData.csv`; `files/allModels.py` reads that file with HDDM. `ddmData.csv` is not in the repo.
- Risk and time. `files/fullsample_code.R` calls `read.csv("fullsample_code.csv")`. The deposited table is `files/fullsample_data.csv`. `study1_code.R` and `study2_code.R` do point at the CSVs that are present.
- Epistemic uncertainty. `files/EpistemicPhysicalDeid.csv` has 210 data rows, the same count as the serving table. `files/EpistemicPhysNicaraguaDeid.csv` is a separate deposit and is not part of that table.
- Social status. `files/india_one_week.csv` (43 children) and `files/india_one_year.csv` (665 children) are retest files. Those sample sizes are stored as `meta.oneWeekN` and `meta.oneYearN`, not as extra rows in the cross-cultural table.
- Cooperation. `files/tbxc_finaldata_oct15.csv` has 413 data rows, matching the serving table. `meta.peerNormsN` is 163, the same count as the data rows in `files/childnorms_mar12.csv`. `meta.adultNormsN` is 86, the same count as `files/adultnorms_mar12.csv`. The norm sheets are not rows in `records`.

### Catalog fields

Each object in `data/studies.json` → `studies` has:

| Field | Role |
|---|---|
| `id` | Directory name under `studies/` |
| `name` | Title |
| `leads`, `authors` | `leads` is who the data browser groups by. `authors` is the paper byline |
| `topic` | Display topic |
| `keywords` | Filter tokens used by the topic index. A study can carry more than one |
| `ageLabel`, `ageMin`, `ageMax`, `ranges` | Age coverage. `ranges` is the structured form; an open upper bound is `"max": null` |
| `downloads` | `{ "label", "href" }` links, relative to the study page |
| `explorer` | `"data/"` when an explorer exists, otherwise omitted |
| `procedure` | Path into `/tasks/?study=<id>` when a 3D walkthrough exists |
| `citation` | Paper citation, or `null` when the study is still in collection |

`data/sites.json` is a separate registry: site id, display name, `lat`/`lng`, `sampleN`, and `studyIds` pointing at catalog ids. `sampleN` is a site total stored on the site record. It is not computed from the serving tables.

Seven studies are in the catalog without a serving table: `has`, `search`, `true-self`, `create`, `sas`, `peers-double-edged-sword`, `directive-adults`. Their pages describe work still being collected. `search` and `peers-double-edged-sword` still have 3D procedures. `search` links out to the task code on GitHub and does not ship a results table.

### Adding a dataset

1. Add the deposit under `studies/<id>/files/` and point `downloads` at it from `data/studies.json`.
2. Write `studies/<id>/data/records.json` as an array, or `{ "records", "meta" }`, at the grain you want to chart. Do not point the explorer at the raw CSV. The loader only fetches JSON.
3. Write `studies/<id>/data/config.js`. Set `filters`, `columns`, `summaryText`, `computeStats`, and `renderCharts`.
4. Add `studies/<id>/data/index.html` using an existing explorer page as the shell. It must load `config.js` and then `assets/js/study-explorer.js`.
5. Set `"explorer": "data/"` on the catalog record. If a 3D procedure exists, set `"procedure"` to the `/tasks/?study=<id>` path as well.
6. If the study should appear on the globe, add its id to the relevant `studyIds` in `data/sites.json`.

Chart code should compute from the rows it is given. Hard-coded percentages drift the moment a filter changes.

### Routes

| Path | Reads |
|---|---|
| `/` | Homepage |
| `/data/` | `data/studies.json` via `data/search.js` |
| `/data/topics/` | Catalog, filtered by keyword. `/explore/` redirects here |
| `/studies/<id>/` | Study page. Downloads come from the catalog |
| `/studies/<id>/data/` | `records.json` or, for TSA, `trials.json` |
| `/tasks/?study=<id>` | One procedure module |
| `/sites/` | `data/sites.json` and `data/studies.json` |
| `/participate/` | How to take part, in Durham and online |

Shared header and footer markup is copied into each HTML file. After adding a page or changing navigation:

```bash
python3 scripts/sync-site-chrome.py
```

`site-config.js` holds the public origin used for canonical URLs. `sitemap.xml` has to be updated when a public page is added. Pages ships on push to `main`.

### Stack

HTML, CSS, and vanilla JavaScript. Three.js 0.170, loaded from a CDN, draws the globe and the task procedures. Analysis code in `files/` is R, R Markdown, and, for the inequity drift-diffusion models, Python with HDDM. Those scripts are the paper analyses. They are not part of the site build.

### License

MIT. See [LICENSE](LICENSE).
