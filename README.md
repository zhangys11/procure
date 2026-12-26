# Standby capacity under joint prime failures — interactive illustration

Live site: **https://zhangys11.github.io/procure/**

![Preview of the standby-capacity interactive illustration](assets/social-card.png)

A self-contained, static companion to the manuscript
*Reallocating and expanding standby capacity under joint failures of prime
contractors* by Qian Shang, Xiaoyu Zhang, Yingfeng Zhao, and Yinsheng Zhang.

The page uses no backend, analytics, external fonts, or third-party JavaScript.
All Texas values are read from saved optimization results; no mixed-integer
solver runs in the browser.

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
4. **Approval timing.** Click through the four Texas approval rules. Final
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

`scripts/build_data.py` converts the two CSV files into `assets/demo-data.js`.
The interface, labels, and small examples are in `index.html`,
`assets/styles.css`, and `assets/app.js`. `index.html` has no build step: serve
the directory with any static file server.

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
- The page is a research illustration, not a procurement recommendation or a
  legal opinion.

## People and funding

Authors: Qian Shang · Xiaoyu Zhang · Yingfeng Zhao · Yinsheng Zhang.

This work was supported by the National Key Research and Development Program of
China under Grant No. 2023YFD1600400.
