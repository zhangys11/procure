import { LAB, buildMILP } from "./live-milp-core.js";

let solverPromise = null;
let solveQueue = Promise.resolve();
const CDN_BASE = "https://cdn.jsdelivr.net/npm/highs@1.16.1/build/";

async function loadFrom(base) {
  const module = await import(`${base}highs.mjs`);
  return module.default({ locateFile: (file) => `${base}${file}` });
}

function withTimeout(promise, milliseconds) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("Solver runtime timed out.")), milliseconds);
    promise.then(
      (value) => { clearTimeout(timer); resolve(value); },
      (error) => { clearTimeout(timer); reject(error); },
    );
  });
}

function getSolver() {
  if (!solverPromise) {
    // The pinned npm runtime is much faster to fetch from jsDelivr than the
    // large WASM path from a heavily throttled GitHub Pages connection. Keep a
    // vendored, identical fallback for environments where the CDN is blocked.
    solverPromise = withTimeout(loadFrom(CDN_BASE), 15000)
      .catch(() => loadFrom(new URL("./vendor/highs/", import.meta.url).href));
  }
  return solverPromise;
}

async function solve(message) {
  const model = buildMILP({
    protectedPairs: message.protectedPairs,
    lossLimit: message.lossLimit,
  });
  const highs = await getSolver();
  const started = performance.now();
  const result = highs.solve(model.lp, {
    output_flag: false,
    mip_rel_gap: 0,
    time_limit: 5,
    mip_max_nodes: 100000,
  });
  const elapsedMs = Math.round(performance.now() - started);
  if (result.Status !== "Optimal") {
    return { ok: false, status: result.Status, elapsedMs, stats: model.stats };
  }
  const assignment = {};
  for (const job of LAB.jobs) {
    const eligible = LAB.eligible[job.prime];
    assignment[job.id] = eligible.find((b) => {
      const column = result.Columns[`x_${job.id}_${b}`];
      return column && column.Primal > 0.5;
    });
    if (!assignment[job.id]) throw new Error(`No assignment returned for ${job.id}`);
  }
  const reserves = {};
  for (const b of LAB.standby) {
    reserves[b] = Math.max(0, Math.round(result.Columns[`y_${b}`].Primal));
  }
  return {
    ok: true,
    status: result.Status,
    objective: Math.round(result.ObjectiveValue),
    elapsedMs,
    assignment,
    reserves,
    stats: model.stats,
    activePairs: model.activePairs,
    lossLimit: model.lossLimit,
  };
}

self.onmessage = (event) => {
  const message = event.data;
  if (!message || message.type !== "solve") return;
  solveQueue = solveQueue
    .then(() => solve(message))
    .then((payload) => self.postMessage({ type: "result", id: message.id, payload }))
    .catch((error) => self.postMessage({
      type: "error",
      id: message.id,
      error: error && error.message ? error.message : String(error),
    }));
};
