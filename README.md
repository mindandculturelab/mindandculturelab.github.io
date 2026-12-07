# Mind & Culture Lab

Static site for the [Mind & Culture Lab](https://www.mindandculturelab.com/) at Duke University. The published site is [mindandculturelab.github.io](https://mindandculturelab.github.io/). GitHub Pages serves this repository as-is. There is no build step, no database, and no server-side query layer.

## Executive summary

The Mind & Culture Lab studies how culture shapes cognitive development. The lab works with families in Durham and at field sites, and this website is the public home for the procedures, the datasets, and the walkthroughs that go with those studies. A visitor can read a study, open its dataset, and, where a procedure has been modeled, walk through the apparatus in 3D.

The pipeline is a batch file drop. A published study is checked in as two folders. `studies/<id>/files/` holds the paper deposit: the CSV or spreadsheet, the R or Python analysis, and the PDF. `studies/<id>/data/` holds the narrower JSON table the site charts, plus the config that names the filters and figures. `data/studies.json` is the catalog that makes the study visible. A file that is in the tree but missing from the catalog does not appear.

Git is the store. A push to `main` is the release. GitHub Pages serves those files over HTTPS. There is no database and no build step. The browser does the querying. It fetches that one JSON table, keeps a row only when every active filter matches, and draws the figures from the rows that remain. Means skip nulls. A missing measure is null, not zero.

The paper analyses stay in `files/`. The site does not rerun them, and editing a deposited CSV does not change a chart until the JSON table is updated too. Inequity is the clearest case: the deposit is trial grain, 11,989 data rows, and the serving table is child grain, 808 rows. Participant ids in the serving tables are codes, not names.

Fifteen studies are in the catalog. Eight have an explorer. Ten have a 3D procedure. Seven are still in collection and have no results table. The same catalog drives the study pages, the topic directory, the field-site globe, and the task walkthroughs. A walkthrough loads one procedure at a time, at `/tasks/<slug>/`: the coordination box, the dice game, the trust apparatus, the inequity game, the cooperation battery, forgiveness, marble-draw, the MacArthur ladder, the novel toy, and the volcano game. On a phone, the step text sits above the 3D view, and the online task card is the same size as the in-person cards. Where a procedure exists, the study page and the data page link to that slug, so the button opens that study rather than a default one.

To add a study, add the HTML page, register it in `data/studies.json`, and, if it has open data, check in the JSON table and the chart config. Push to `main`.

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

**Procedures.** `/tasks/` renders a picker immediately, then dynamically imports the one scene module named by the path slug (or legacy `?study=`). Unknown slugs fall back to the coordination study. Scene modules share geometry helpers in `tasks/scene-kit.js` and do not import one another.

The paper deposit never feeds a chart directly. There is no script in this repo that rebuilds a serving table from a CSV.

## Data engineering

Each heading below is a part of a data-engineering system, followed by the piece of this site that does that job. The site is a static publication of small tables. A warehouse, a message queue, a scheduler, and a container are the wrong tools for that job, and this repo does not include them.

### Project repository and collaboration

The public repository is [mindandculturelab/mindandculturelab.github.io](https://github.com/mindandculturelab/mindandculturelab.github.io). `main` is the branch GitHub Pages publishes. The git history is the change log: each commit is a reviewable change to pages, tables, or procedure code. [LICENSE](LICENSE) is MIT. [.gitignore](.gitignore) keeps `.env` files and editor metadata out of the tree.

Work lands by editing the files, committing, and pushing to `origin`. Shared header and footer markup is copied from one source by [scripts/sync-site-chrome.py](scripts/sync-site-chrome.py), so a navigation change is one edit plus that script, rather than a hand edit on every HTML file. The repository does not ship an issue template, a review bot, or a pull-request check.

### Data ingestion

Ingestion here is a batch file drop done by a person. A published study arrives as two check-ins. `studies/<id>/files/` receives the paper deposit: CSV or spreadsheet, the R or Python script that analyzed it, and PDFs. `studies/<id>/data/` receives the narrower JSON table the site will chart. Nothing polls an API, a database, or a queue.

Checking the files in is the ingest step. The catalog record in [data/studies.json](data/studies.json) is what makes that study visible. The data browser, the topic directory, and the globe all read the catalog. A file that is in the tree but missing from the catalog does not appear as a study.

### Data storage

Git is the system of record. GitHub Pages is the copy a visitor reads. The same three stores from the architecture diagram stay separate:

- `studies/<id>/files/` is the paper deposit. The website does not chart it.
- `studies/<id>/data/records.json` is the serving table. The coordination study uses `studies/tsa/data/trials.json` instead.
- `data/studies.json` and `data/sites.json` are the catalogs: one record per study, and one record per field site.

These tables are small enough to ship as JSON. The largest explorer table is inequity aversion, 808 child rows. `pid` on a row is a participant code from the paper deposit, not a name. Versioning is git history. There is no separate warehouse, and there is no database to migrate.

### Data querying

Queries run in the browser over one table that has already been fetched. [assets/js/study-explorer.js](assets/js/study-explorer.js) loads the study’s JSON, then `filteredRecords()` keeps a row only when every active filter matches. A filter is either equality on a field or a `match` function supplied by that study’s `config.js`. Filter ids match the `<select>` ids on the explorer page. Changing a filter recomputes the summary and redraws the SVG figures from the rows that remain.

The topic directory and [data/search.js](data/search.js) query the catalog the same way: in memory, over `studies.json`, by keyword, age, and person. The coordination study is the exception. [studies/tsa/data/charts.js](studies/tsa/data/charts.js) fetches `trials.json` and draws its own bars. There is no SQL layer. The largest table is 808 rows, and every query is the set of rows the visitor just filtered.

### Data transformation and analysis

Two transforms exist, and they are not chained.

The paper analyses live in `studies/<id>/files/`. They are R, R Markdown, and, for the inequity drift-diffusion models, Python with HDDM. Those scripts are the published analysis. This repository does not rerun them, and nothing in the tree rebuilds a serving table from a CSV. Inequity is the clearest case. `files/all.countries.rxn.time.FINAL.KMC.with.new.ids.csv` is trial grain, 11,989 data rows. The serving table is child grain, 808 rows. `meta.totalTrials` is 11,931, which equals the sum of the `trials` field. Editing the CSV leaves the chart unchanged until someone edits `records.json`.

The live transform is in the browser, on the rows that passed the filters. Each study’s `computeStats` uses the shared helpers: `meanOf`, `statsOf` (a mean and a 1.96·SE interval), `countValid`, and the chart drawers `renderBarChart`, `renderLineGridChart`, `renderMarkedLines`, `renderScatter`, and `renderStrip`. Nulls are skipped in means. A missing measure is `null`, not zero, and the row still counts as a row.

### Architecture and orchestration

The shape of the system is the Architecture section above: HTML pages, the two catalogs, the serving tables, the paper deposits, and one procedure module loaded on demand.

Orchestration is the order of a deploy and the order of a page load. Pushing `main` is the release. GitHub Pages publishes that tree as static files. An explorer page then runs in a fixed order: `config.js` assigns `window.STUDY_EXPLORER_CONFIG`, `study-explorer.js` starts, `fetch` loads the JSON, and a filter change calls `computeStats` and `renderCharts`. On `/tasks/`, [tasks/procedure.js](tasks/procedure.js) reads the procedure slug from the path (or a legacy `?study=` id/slug) and dynamic-imports that one scene module. A workflow engine is the wrong tool here. Releases are infrequent, a person checks the serving table before it is committed, and no job has to run on a clock.

### Containerization, CI/CD, and testing

Continuous delivery is GitHub Pages. A push to `main` is the deploy, and there is no build step in front of it. The runtime is the visitor’s browser plus a static file host, so the repository has no Dockerfile and no image to build. A container would only wrap a server this site does not run. Local preview is:

```bash
python3 -m http.server 8765
```

Open `http://localhost:8765/`. Explorers load JSON with `fetch`, so a file opened directly from disk will not show the tables.

There is no automated test job. The checks that do exist are the serving-table contract later in this file (grain, keys, and nulls for each table) and loading an explorer in a browser, where a broken JSON file shows up as an empty figure.

### Undercurrents of data engineering

These are the concerns that sit under the lifecycle in *Fundamentals of Data Engineering* (Reis and Housley). Each one is already a property of this repo.

**Security.** The site is public and read-only, served over HTTPS by GitHub Pages. There are no accounts and no write API. [.gitignore](.gitignore) ignores `.env` and `.env.*`, so a local secret is not part of the tree. Participant identifiers in the serving tables are codes (`pid`), not names.

**Data management.** [data/studies.json](data/studies.json) is the metadata store: title, leads, topic, keywords, ages, downloads, and whether an explorer or a procedure exists. Grain and keys for each serving table are listed under Serving-table contract. A measure that was not collected is JSON `null`. Seven studies (`has`, `search`, `true-self`, `create`, `sas`, `peers-double-edged-sword`, `directive-adults`) have catalog records and study pages and no serving table, because collection is still open. `search` and `peers-double-edged-sword` still have 3D procedures.

**DataOps.** Every table and page is a versioned file, and one branch publishes. There is no scheduled job that can drift away from the file a person reviewed. The cost of that choice is the one already stated: a change to a deposited CSV does not flow through to a chart.

**Data architecture.** Pages, data, and procedures share the catalog and otherwise stay separate. Scene modules do not import one another. An explorer reads one study’s JSON, not the whole deposit.

**Orchestration.** The deploy-on-push and the page-load order in Architecture and orchestration are the whole schedule.

**Software engineering.** One shared explorer, [assets/js/study-explorer.js](assets/js/study-explorer.js), draws every open dataset except the coordination study. Each of those studies keeps its own `studies/<id>/data/config.js`. Procedure code is one module per study under `tasks/scenes-*.js`, with shared props in [tasks/scene-kit.js](tasks/scene-kit.js). Layout that must match across pages is copied by [scripts/sync-site-chrome.py](scripts/sync-site-chrome.py).

### Additional components and tools

Three.js 0.170, loaded from jsDelivr, draws the task procedures and the field-site globe. Charts on the data pages are SVG built in the page by the helpers in `study-explorer.js`, not by a chart library. Google Fonts and [site-config.js](site-config.js) are presentation. `site-config.js` holds the public origin used for canonical URLs. They are not on the data path.

The analysis stack stays with the papers. R, R Markdown, and Python with HDDM live under `studies/<id>/files/` and are not imported by the site. [scripts/generate-procedure-thumbs.py](scripts/generate-procedure-thumbs.py) is an offline helper. The thumbnails a visitor sees are captured in the browser by [tasks/procedure.js](tasks/procedure.js) from the apparatus bounds of the loaded scene.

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
| Task picker | `tasks/picker.js`, `tasks/study-meta.js` | Renders the task cards before Three.js finishes loading, and resolves the procedure from `/tasks/<slug>/` or a legacy `?study=` param |
| Procedure host | `tasks/procedure.js` | Loads one scene module, runs the step walkthrough, and snapshots thumbnails |
| Scene kit | `tasks/scene-kit.js` | Shared table, chair, child, and material helpers |
| Scene modules | `tasks/scenes-*.js` | One procedure: coordination, dice, trust, inequity, cooperation battery, forgiveness, marble-draw, ladder, novel toy, volcano |
| Globe | `sites/globe.js` | Draws `sites.json` and links each pin to its studies and tasks |
| Researchers | `data/researchers/people.js` | Lab members. Each email is `firstname.lastname@duke.edu` |
| Chrome sync | `scripts/sync-site-chrome.py` | Copies the shared header and footer into HTML pages after a nav change |

`keywords` on a catalog record are the topic-index filter tokens. `topic` is the label shown on the study. A study can carry more than one keyword. They are not the same string.

## Implementation

### Run it

```bash
python3 -m http.server 8765
```

Open `http://localhost:8765/`. Explorers load JSON with `fetch`, so opening an HTML file directly will not load the tables.

### What a page does

A study page is static HTML. Its "Experience the procedure in 3D" link, when the study has a modeled procedure, is `/tasks/<slug>/`. Studies still in collection do not get that link. Data pages for a modeled procedure use the same pattern, with a path relative to `studies/<id>/data/`.

An explorer page loads `config.js`, then `assets/js/study-explorer.js`. The config sets `window.STUDY_EXPLORER_CONFIG`. The explorer fetches `records.json` (or the URL in `dataUrl`), keeps the parsed rows, and on each filter change calls the config's `computeStats` and `renderCharts` with the rows that passed. Helpers passed into chart code are `meanOf`, `statsOf` (mean and a 1.96·SE interval), `countValid`, `formatPct`, `formatNum`, `renderBarChart`, `renderLineGridChart`, `renderMarkedLines`, `renderScatter`, and `renderStrip`.

The tasks page is the exception to "one HTML file, no loader." `tasks/picker.js` paints the cards first. On a screen 860px wide or narrower, the step text sits above the canvas so both fit in one view, and the online task card uses the same grid as the in-person cards. `tasks/procedure.js` then imports only the scene named by the path slug, or by a legacy `?study=` id. Each entry in `PROCEDURE_LOADERS` dynamic-imports one module and returns its builder: `scenes-tsa.js`, `scenes-epistemic.js`, `scenes-trust.js`, `scenes-inequity.js`, `scenes-coop.js`, `scenes-forgiveness.js`, `scenes-risk-time.js`, `scenes-ladder.js`, `scenes-pedagogy.js`, and `scenes-search.js`. The builder returns the steps, the cameras, the clickable objects, and a Three.js root. The volcano task is a flat 2D board (`mode: "flat2d"`) rather than a 3D room. Thumbnails are drawn from the apparatus bounds of that root, with the room and the actors hidden.

### Three layers

```text
data/studies.json          catalog: one record per study
studies/<id>/files/        deposited inputs: CSV, R, Python, PDF
studies/<id>/data/         serving table + chart config the site renders
```

`data/studies.json` is the registry. A study with an open explorer sets `"explorer": "data/"`. Downloads on the study page are the `downloads` array, which points at files under `studies/<id>/files/`. `"procedure"` is the path into `/tasks/<slug>/` when a walkthrough exists.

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
| `procedure` | Path into `/tasks/<slug>/` when a 3D walkthrough exists |
| `citation` | Paper citation, or `null` when the study is still in collection |

`data/sites.json` is a separate registry: site id, display name, `lat`/`lng`, `sampleN`, and `studyIds` pointing at catalog ids. `sampleN` is a site total stored on the site record. It is not computed from the serving tables.

Seven studies are in the catalog without a serving table: `has`, `search`, `true-self`, `create`, `sas`, `peers-double-edged-sword`, `directive-adults`. Their pages describe work still being collected. `search` and `peers-double-edged-sword` still have 3D procedures. `search` links out to the task code on GitHub and does not ship a results table.

### Adding a dataset

1. Add the deposit under `studies/<id>/files/` and point `downloads` at it from `data/studies.json`.
2. Write `studies/<id>/data/records.json` as an array, or `{ "records", "meta" }`, at the grain you want to chart. Do not point the explorer at the raw CSV. The loader only fetches JSON.
3. Write `studies/<id>/data/config.js`. Set `filters`, `columns`, `summaryText`, `computeStats`, and `renderCharts`.
4. Add `studies/<id>/data/index.html` using an existing explorer page as the shell. It must load `config.js` and then `assets/js/study-explorer.js`.
5. Set `"explorer": "data/"` on the catalog record. If a 3D procedure exists, set `"procedure"` to the `/tasks/<slug>/` path as well.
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
| `/tasks/<slug>/` | One procedure module (e.g. `/tasks/novel-object-exploration/#task-simulation`) |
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
