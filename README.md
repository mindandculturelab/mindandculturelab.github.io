# Mind & Culture Lab

Static data product for the [Mind & Culture Lab](https://www.mindandculturelab.com/) at Duke University. The published site is [mindandculturelab.github.io](https://mindandculturelab.github.io/). GitHub Pages serves this repository as-is. There is no build, no database, and no server-side query layer.

The part that matters for data work is the split between deposited analysis files and the JSON tables the browser actually charts.

## Run it

```bash
python3 -m http.server 8765
```

Open `http://localhost:8765/`. Explorers load JSON with `fetch`, so opening an HTML file directly will not load the tables.

## Three layers

```text
data/studies.json          catalog: one record per study
studies/<id>/files/        deposited inputs: CSV, R, Python, PDF
studies/<id>/data/         serving table + chart config the site renders
```

`data/studies.json` is the registry. The data browser, the study index, the topic directory, and the field-site globe all read it. A study with an open explorer sets `"explorer": "data/"`. Downloads on the study page are the `downloads` array, which points at files under `studies/<id>/files/`.

`studies/<id>/files/` is the paper deposit: the CSV (or xlsx) the analysis script reads, plus that script. These files are not loaded by the website.

`studies/<id>/data/records.json` is the serving table. `assets/js/study-explorer.js` fetches it and `studies/<id>/data/config.js` declares filters, columns, and figures. Figures are computed in the browser from the rows currently passing the filters. Nothing is pre-aggregated.

The coordination study is the exception. Its serving table is `studies/tsa/data/trials.json`, a JSON array read by `studies/tsa/data/charts.js`. It does not use `records.json`.

There is no transform in this repo that rebuilds a serving table from a CSV. Editing a file under `files/` does not change the explorer. The serving table has to be edited, or generated and checked in, on its own.

## Serving-table contract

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

## What the serving tables leave out

The explorer is a narrow projection: codes, age, condition, and the measures a figure needs. Deposited CSVs are wider. Several still carry coder notes, and the cooperation sheet includes free-text fields from the original coding file. Treat `files/` as research data released with the papers, and use the serving table when you want the column set the site stands behind.

A few deposits do not line up with the serving table by simple row count, because nothing here regenerates one from the other:

- Inequity. `files/all.countries.rxn.time.FINAL.KMC.with.new.ids.csv` is trial grain (11,989 data rows). The serving table is child grain. `meta.totalTrials` is 11,931, and that equals the sum of the `trials` field. `files/prepRawData.R` writes `ddmData.csv`; `files/allModels.py` reads that file with HDDM. `ddmData.csv` is not in the repo.
- Risk and time. `files/fullsample_code.R` calls `read.csv("fullsample_code.csv")`. The deposited table is `files/fullsample_data.csv`. `study1_code.R` and `study2_code.R` do point at the CSVs that are present.
- Epistemic uncertainty. `files/EpistemicPhysicalDeid.csv` has 210 data rows, the same count as the serving table. `files/EpistemicPhysNicaraguaDeid.csv` is a separate deposit and is not part of that table.
- Social status. `files/india_one_week.csv` (43 children) and `files/india_one_year.csv` (665 children) are retest files. Those sample sizes are stored as `meta.oneWeekN` and `meta.oneYearN`, not as extra rows in the cross-cultural table.
- Cooperation. `files/tbxc_finaldata_oct15.csv` has 413 data rows, matching the serving table. `meta.peerNormsN` is 163, the same count as the data rows in `files/childnorms_mar12.csv`. `meta.adultNormsN` is 86, the same count as `files/adultnorms_mar12.csv`. The norm sheets are not rows in `records`.

## Catalog

Each object in `data/studies.json` → `studies` has:

| Field | Role |
|---|---|
| `id` | Directory name under `studies/` |
| `name` | Title |
| `leads`, `authors` | `leads` is who the data browser groups by. `authors` is the paper byline |
| `topic` | Display topic |
| `keywords` | Filter tokens used by the topic index. A study can carry more than one. This is not the same string as `topic` |
| `ageLabel`, `ageMin`, `ageMax`, `ranges` | Age coverage. `ranges` is the structured form; an open upper bound is `"max": null` |
| `downloads` | `{ "label", "href" }` links, relative to the study page |
| `explorer` | `"data/"` when an explorer exists, otherwise omitted |
| `procedure` | Path into `/tasks/?study=<id>` when a 3D walkthrough exists |
| `citation` | Paper citation, or `null` when the study is still in collection |

`data/sites.json` is a separate registry: site id, display name, `lat`/`lng`, `sampleN`, and `studyIds` pointing at catalog ids. The globe reads it together with `studies.json`. `sampleN` is a site total stored on the site record. It is not computed from the serving tables.

Seven studies are in the catalog without a serving table: `has`, `search`, `true-self`, `create`, `sas`, `peers-double-edged-sword`, `directive-adults`. Their pages describe work still being collected. `search` links out to the task code on GitHub and does not ship a results table.

## Adding a dataset

1. Add the deposit under `studies/<id>/files/` and point `downloads` at it from `data/studies.json`.
2. Write `studies/<id>/data/records.json` as an array, or `{ "records", "meta" }`, at the grain you want to chart. Do not point the explorer at the raw CSV. The loader only fetches JSON.
3. Write `studies/<id>/data/config.js`. Set `filters`, `columns`, `summaryText`, `computeStats`, and `renderCharts`. The helpers on the second argument are `meanOf`, `statsOf` (mean and a 1.96·SE interval), `countValid`, `formatPct`, `formatNum`, `renderBarChart`, `renderLineGridChart`, `renderMarkedLines`, `renderScatter`, and `renderStrip`.
4. Add `studies/<id>/data/index.html` using an existing explorer page as the shell. It must load `config.js` and then `assets/js/study-explorer.js`.
5. Set `"explorer": "data/"` on the catalog record.
6. If the study should appear on the globe, add its id to the relevant `studyIds` in `data/sites.json`.

Chart code should compute from the rows it is given. Hard-coded percentages drift the moment a filter changes.

## Site around the data

| Path | Reads |
|---|---|
| `/` | Homepage |
| `/data/` | `data/studies.json` via `data/search.js` |
| `/studies/<id>/` | Study page. Downloads come from the catalog |
| `/studies/<id>/data/` | `records.json` or, for TSA, `trials.json` |
| `/tasks/` | 3D procedure modules. One study is loaded at a time |
| `/sites/` | `data/sites.json` and `data/studies.json` |

Shared header and footer markup is copied into each HTML file. After adding a page or changing navigation:

```bash
python3 scripts/sync-site-chrome.py
```

`site-config.js` holds the public origin used for canonical URLs. `sitemap.xml` has to be updated when a public page is added. Pages ships on push to `main`.

## Stack

HTML, CSS, and vanilla JavaScript. Three.js (loaded from a CDN) draws the globe and the task procedures. Analysis code in `files/` is R, R Markdown, and, for the inequity drift-diffusion models, Python with HDDM. Those scripts are the paper analyses. They are not part of the site build.

## License

MIT. See [LICENSE](LICENSE).
