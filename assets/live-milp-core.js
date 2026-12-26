// A deliberately small, constructed instance for the browser-side MILP lab.
// It is not a subset of the Texas results and is not used in the paper's numbers.
export const LAB = Object.freeze({
  primes: ["A", "B", "C"],
  standby: ["A", "B", "C", "S1", "S2"],
  jobs: [
    { id: "A1", prime: "A" }, { id: "A2", prime: "A" }, { id: "A3", prime: "A" },
    { id: "B1", prime: "B" }, { id: "B2", prime: "B" },
    { id: "C1", prime: "C" },
  ],
  eligible: {
    A: ["B", "C", "S1", "S2"],
    B: ["A", "C", "S1", "S2"],
    C: ["A", "B", "S1", "S2"],
  },
  pairs: [
    { id: "AB", left: "A", right: "B" },
    { id: "AC", left: "A", right: "C" },
    { id: "BC", left: "B", right: "C" },
  ],
});

export const pairById = (id) => LAB.pairs.find((pair) => pair.id === id);
export const xName = (job, standby) => `x_${job}_${standby}`;
export const oName = (pair, standby) => `o_${pair}_${standby}`;

/**
 * Build the small MILP in CPLEX LP format.
 *
 * Variables: binary standby assignments x, integer reserves y, and continuous
 * overload auxiliaries o.  Objective: minimise total reserved slots K.
 */
export function buildMILP({ protectedPairs = LAB.pairs.map((pair) => pair.id), lossLimit = 0 } = {}) {
  const chosen = new Set(protectedPairs);
  const activePairs = LAB.pairs.filter((pair) => chosen.has(pair.id));
  const limit = Math.max(0, Math.trunc(Number(lossLimit)));
  const xVars = [];
  const yVars = LAB.standby.map((b) => `y_${b}`);
  const oVars = [];
  const rows = [];

  for (const job of LAB.jobs) {
    const terms = LAB.eligible[job.prime].map((b) => xName(job.id, b));
    xVars.push(...terms);
    rows.push(`${terms.join(" + ")} = 1`);
  }

  // Single-failure coverage, equation (1) of the manuscript.
  for (const i of LAB.primes) {
    const jobsOfPrime = LAB.jobs.filter((job) => job.prime === i);
    for (const b of LAB.standby) {
      const terms = jobsOfPrime
        .filter((job) => LAB.eligible[i].includes(b))
        .map((job) => xName(job.id, b));
      rows.push(`${terms.length ? `${terms.join(" + ")} - ` : "-"}y_${b} <= 0`);
    }
  }

  // One nonnegative overload auxiliary per surviving standby in each protected
  // joint-failure scenario.  Sum of auxiliaries plus direct loss is D_e.
  for (const pair of activePairs) {
    const failed = new Set([pair.left, pair.right]);
    const affected = LAB.jobs.filter((job) => failed.has(job.prime));
    for (const b of LAB.standby) {
      if (failed.has(b)) continue;
      const aux = oName(pair.id, b);
      oVars.push(aux);
      const calls = affected
        .filter((job) => LAB.eligible[job.prime].includes(b))
        .map((job) => xName(job.id, b));
      rows.push(`${calls.join(" + ")} - y_${b} - ${aux} <= 0`);
    }
    const direct = [];
    for (const job of LAB.jobs) {
      if (job.prime === pair.left && LAB.eligible[job.prime].includes(pair.right)) {
        direct.push(xName(job.id, pair.right));
      }
      if (job.prime === pair.right && LAB.eligible[job.prime].includes(pair.left)) {
        direct.push(xName(job.id, pair.left));
      }
    }
    const overload = LAB.standby
      .filter((b) => !failed.has(b))
      .map((b) => oName(pair.id, b));
    rows.push(`${[...direct, ...overload].join(" + ")} <= ${limit}`);
  }

  const lp = [
    "Minimize",
    ` obj: ${yVars.join(" + ")}`,
    "Subject To",
    ...rows.map((row, i) => ` c${String(i + 1).padStart(2, "0")}: ${row}`),
    "Bounds",
    ...xVars.map((name) => ` 0 <= ${name} <= 1`),
    ...yVars.map((name) => ` 0 <= ${name}`),
    ...oVars.map((name) => ` 0 <= ${name}`),
    "Generals",
    ...[...xVars, ...yVars].map((name) => ` ${name}`),
    "End",
  ].join("\n");

  return {
    lp,
    activePairs: activePairs.map((pair) => pair.id),
    lossLimit: limit,
    xVars,
    yVars,
    oVars,
    stats: {
      binary: xVars.length,
      integer: yVars.length,
      continuous: oVars.length,
      rows: rows.length,
    },
  };
}

export function lossFor(assignment, reserves, pair) {
  const failed = new Set([pair.left, pair.right]);
  let direct = 0;
  let overload = 0;
  for (const job of LAB.jobs) {
    if (job.prime === pair.left && assignment[job.id] === pair.right) direct += 1;
    if (job.prime === pair.right && assignment[job.id] === pair.left) direct += 1;
  }
  for (const b of LAB.standby) {
    if (failed.has(b)) continue;
    const calls = LAB.jobs.filter(
      (job) => failed.has(job.prime) && assignment[job.id] === b
    ).length;
    overload += Math.max(0, calls - (reserves[b] || 0));
  }
  return { direct, overload, total: direct + overload };
}
