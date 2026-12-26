import loadHighs from "./vendor/highs/highs.mjs";
import { LAB, buildMILP } from "./live-milp-core.js";

let solverPromise = null;
let solveQueue = Promise.resolve();

function getSolver() {
  if (!solverPromise) {
    solverPromise = loadHighs({
      locateFile: (file) => new URL(`./vendor/highs/${file}`, import.meta.url).href,
    });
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
