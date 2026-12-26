# Standby capacity under joint prime failures — interactive illustration

Live site: **https://zhangys11.github.io/procure/**

![Preview of the standby-capacity interactive illustration](assets/social-card.png)

A self-contained, static companion to the manuscript
*Reallocating and expanding standby capacity under joint failures of prime
contractors* by Qian Shang, Xiaoyu Zhang, Yingfeng Zhao, and Yinsheng Zhang.

The page uses no backend, analytics, or external fonts. All Texas values are
read from saved optimization results. A separate six-job teaching model is
solved live in the browser by HiGHS WebAssembly. The pinned 4 MB runtime is
normally fetched from `highs@1.16.1` on jsDelivr for speed, with an identical
vendored copy under `assets/vendor/highs/` as a local fallback.

## What the site shows

1. **Failure lab.** Switch between the reference roster M and alternative
   roster A from Fig. 1, then add a reserved slot at Firm 10. The lab isolates
   direct loss (a failed standby assignment) from overload (requests beyond a
   surviving standby's reserved slots).
2. **Resource frontier.** Move the `w` (existing slots moved) and `r` (new
   slots bought) sliders across the saved Texas redesign frontier. At
   19 moved / 22 added, neither one extra permission alone helps; both reach
   144 blocked pairs.
3. **Covering lab.** A three-set hitting-set example. Any two firms hit every
   shortage set; no one firm does. This is the combinatorial structure behind
   the paper's set-multicover repair problem.
4. **Live MILP.** Choose which joint failures to protect and the allowed loss
   per pair. The page builds a small integer program from a constructed
   six-job instance and solves it locally in a Web Worker with HiGHS 1.16.1
   WebAssembly. The lab shows the chosen assignments, reserved slots, scenario
   losses, model statistics, and the generated LP file.
5. **Approval timing.** Click through the four Texas approval rules. Final
   tests and resource caps stay fixed, but blocked pairs move from 144 to 120
   as the initial review is relaxed. The order of relaxation matters.

The `Method` section summarizes the two loss channels, the repairability test,
the set-multicover reformulation, HiGHS/SciPy MILPs, and the nondominated
`(W, R_F, J)` frontiers.

## Data provenance

| File | Source |
|---|---|
| `data/tx_budget_frontier.csv` | Copy of the Texas three-dimensional frontier used for Fig. 2A (19 nondominated rows). |
| `data/approval_checkpoints.csv` | Copy of the saved approval checkpoint table; the timed comparison uses the Texas row with caps `(20, 23, 42)`. |
| `assets/example.svg` | Fig. 1 from the current manuscript. |
| `assets/live-milp-core.js` | Data and LP builder for the constructed six-job lab instance; not Texas data. |
| `assets/vendor/highs/` | Vendored highs-js 1.16.1 runtime (`highs.mjs`, `highs.wasm`) and MIT licence; local fallback for the pinned jsDelivr runtime used by the Live MILP lab. |

`scripts/build_data.py` converts the two CSV files into `assets/demo-data.js`.
The interface, labels, and small examples are in `index.html`,
`assets/styles.css`, and `assets/app.js`. `index.html` has no build step: serve
the directory with any static file server.

The six-job instance has three jobs for A, two for B and one for C. Any other
firm is eligible as that job's standby, and S1/S2 are standby-only firms. The
MILP chooses binary standby assignments `x`, integer reserves `y` and
nonnegative overload auxiliaries `o`, minimises `sum_b y_b`, enforces
single-failure coverage, and requires `D_e <= d` for each protected pair. The
default key numbers (all pairs; `d = 0, 1, 2`) are 5, 4 and 3 slots. These are
constructed teaching results, not Texas results.

The solver runs only after the section approaches the viewport. The first solve
downloads roughly 4 MB of WebAssembly from the pinned jsDelivr runtime, or
falls back to the vendored copy if the CDN is unavailable after 15 seconds;
later solves are local and normally take tens of milliseconds for this small
model. Results state the solver status, objective, wall-clock solve time,
assignments and losses. A result is shown only after its protected-pair
constraints are independently checked in the page.

## Local preview

```bash
cd web_demo
python3 -m http.server 8000
```

Open <http://localhost:8000>. To rebuild only the generated data file:

```bash
python3 scripts/build_data.py
```

## Scope and limits

- The standby agreements and failures are constructed scenarios. The paper
  assumes no probability distribution over the failure set.
- A slot is an abstract unit of takeover capacity for one job; the calculations
  do not identify crews, incremental capacity prices, or actual monetary
  savings.
- The Live MILP lab is a constructed six-job teaching instance. Its outputs are
  not estimates for Texas and are not used in the paper's results.
- The page is a research illustration, not a procurement recommendation or a
  legal opinion.

## People and funding

Authors: Qian Shang · Xiaoyu Zhang · Yingfeng Zhao · Yinsheng Zhang.

This work was supported by the National Key Research and Development Program of
China under Grant No. 2023YFD1600400.
