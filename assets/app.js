(() => {
  "use strict";

  const DATA = window.STANDBY_DATA;
  if (!DATA) return;

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));

  // ── Failure lab ─────────────────────────────────────────────────────────
  const roster = {
    current: "M",
    extra: false,
    assignments: {
      M: { bryan: "Firm 15", lufkin: "Firm 10" },
      A: { bryan: "Firm 10", lufkin: "Firm 10" },
    },
  };

  function renderStress() {
    const assigned = roster.assignments[roster.current];
    const capacity10 = roster.extra ? 2 : 1;
    const calls10 = roster.current === "A" ? 2 : 1;
    const direct = roster.current === "M" ? 1 : 0;
    const overload = Math.max(0, calls10 - capacity10);
    const total = direct + overload;

    $("#standby-bryan").textContent = assigned.bryan;
    $("#standby-lufkin").textContent = assigned.lufkin;
    $("#firm10-load").textContent = `${calls10} ${calls10 === 1 ? "call" : "calls"} · ${capacity10} ${capacity10 === 1 ? "slot" : "slots"}`;
    $("#loss-direct").textContent = direct;
    $("#loss-overload").textContent = overload;
    $("#loss-total").textContent = total;

    const pips = $("#firm10-pips");
    pips.replaceChildren();
    for (let i = 0; i < capacity10; i += 1) {
      const pip = document.createElement("span");
      pip.className = "slot-pip";
      if (i < calls10) pip.classList.add("is-used");
      else if (roster.extra) pip.classList.add("is-extra");
      pips.appendChild(pip);
    }

    const message = $("#stress-message");
    if (roster.current === "M" && !roster.extra) {
      message.textContent = "Bryan's only authorized standby, Firm 15, fails. Firm 10 survives, but Bryan is not authorized to call it. The uncovered job is a direct loss.";
    } else if (roster.current === "M" && roster.extra) {
      message.textContent = "Firm 10 now has a spare slot, but Bryan is still authorized only to call Firm 15. Additional capacity changes nothing here: the roster must change first.";
    } else if (roster.current === "A" && !roster.extra) {
      message.textContent = "Both jobs authorize Firm 10, but two calls arrive for its one slot. One job is uncovered as overload. Buying one slot there would cover both.";
    } else {
      message.textContent = "Both jobs authorize Firm 10, and it now has two slots. Direct loss and overload both fall to zero. The extra slot has value only because the standby assignment already exists.";
    }

    $$("[data-roster]").forEach((button) => {
      const active = button.dataset.roster === roster.current;
      button.classList.toggle("is-active", active);
      button.setAttribute("aria-pressed", String(active));
    });
  }

  $$("[data-roster]").forEach((button) => {
    button.addEventListener("click", () => {
      roster.current = button.dataset.roster;
      renderStress();
    });
  });
  $("#extra-slot").addEventListener("change", (event) => {
    roster.extra = event.target.checked;
    renderStress();
  });
  renderStress();

  // ── Budget frontier lab ─────────────────────────────────────────────────
  const frontier = DATA.frontier;
  const W_MAX = 20;
  const R_MAX = 23;
  const wInput = $("#w-slider");
  const rInput = $("#r-slider");
  const svg = $("#frontier-chart");
  const svgNS = "http://www.w3.org/2000/svg";

  const minimumJ = (w, r) => {
    let best = Infinity;
    for (const point of frontier) {
      if (point.w <= w && point.r <= r) best = Math.min(best, point.j);
    }
    return best;
  };

  const bestPoint = (w, r, value) => frontier.find(
    (point) => point.w <= w && point.r <= r && point.j === value
  );

  function deltaLabel(next, current) {
    const diff = next - current;
    if (diff === 0) return `${next} · no change`;
    return `${next} · ${diff < 0 ? "−" : "+"}${Math.abs(diff)}`;
  }

  function mixColor(a, b, t) {
    return `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * t)).join(",")})`;
  }

  function svgElement(tag, attrs = {}, text = "") {
    const element = document.createElementNS(svgNS, tag);
    for (const [key, value] of Object.entries(attrs)) element.setAttribute(key, value);
    if (text) element.textContent = text;
    return element;
  }

  function drawFrontier(w, r, value) {
    const width = 700;
    const height = 390;
    const left = 62;
    const right = 24;
    const top = 28;
    const bottom = 60;
    const x = (v) => left + (v / W_MAX) * (width - left - right);
    const y = (v) => height - bottom - (v / R_MAX) * (height - top - bottom);
    const children = [];
    svg.setAttribute("viewBox", `0 0 ${width} ${height}`);

    children.push(svgElement("title", { id: "frontier-title" }, "Texas budget frontier: blocked prime pairs by transfers and new slots"));
    children.push(svgElement("desc", { id: "frontier-desc" }, `At ${w} moved slots and ${r} new slots, the minimum number of blocked prime pairs is ${value}.`));

    for (let tick = 0; tick <= W_MAX; tick += 5) {
      children.push(svgElement("line", { class: "chart-grid", x1: x(tick), x2: x(tick), y1: y(0), y2: y(R_MAX) }));
      children.push(svgElement("text", { class: "chart-label", x: x(tick), y: y(0) + 20, "text-anchor": "middle" }, String(tick)));
    }
    for (let tick = 0; tick <= 20; tick += 5) {
      children.push(svgElement("line", { class: "chart-grid", x1: x(0), x2: x(W_MAX), y1: y(tick), y2: y(tick) }));
      children.push(svgElement("text", { class: "chart-label", x: x(0) - 12, y: y(tick) + 3.5, "text-anchor": "end" }, String(tick)));
    }
    children.push(svgElement("line", { class: "chart-axis", x1: x(0), x2: x(W_MAX), y1: y(0), y2: y(0) }));
    children.push(svgElement("line", { class: "chart-axis", x1: x(0), x2: x(0), y1: y(0), y2: y(R_MAX) }));
    children.push(svgElement("text", { class: "chart-note", x: (x(0) + x(W_MAX)) / 2, y: height - 14, "text-anchor": "middle" }, "Existing slots moved  (w)"));
    children.push(svgElement("text", { class: "chart-note", x: 18, y: height / 2, "text-anchor": "middle", transform: `rotate(-90 18 ${height / 2})` }, "New slots  (r)"));

    const active = bestPoint(w, r, value);
    const orange = [213, 94, 0];
    const blue = [0, 114, 178];
    const values = frontier.map((point) => point.j);
    const lo = Math.min(...values);
    const hi = Math.max(...values);

    frontier.forEach((point) => {
      const t = hi === lo ? 0 : (point.j - lo) / (hi - lo);
      const group = svgElement("g");
      group.appendChild(svgElement("title", {}, `w = ${point.w}, r = ${point.r}, J = ${point.j}`));
      group.appendChild(svgElement("circle", {
        cx: x(point.w), cy: y(point.r), r: 5.2,
        fill: mixColor(blue, orange, t), class: "chart-point",
      }));
      children.push(group);
    });
    if (active) {
      children.push(svgElement("circle", {
        cx: x(active.w), cy: y(active.r), r: 11, class: "chart-point-active",
      }));
    }
    // Direct labels for the endpoints give readers an orientation without a colour key.
    children.push(svgElement("text", { class: "chart-note", x: x(frontier[0].w) + 9, y: y(frontier[0].r) - 10 }, String(frontier[0].j)));
    const last = frontier[frontier.length - 1];
    children.push(svgElement("text", { class: "chart-note", x: x(last.w) - 5, y: y(last.r) + 21, "text-anchor": "end" }, String(last.j)));
    children.push(svgElement("text", { class: "chart-label", x: x(W_MAX) - 1, y: y(R_MAX) - 10, "text-anchor": "end" }, "better service ↓ (lower J)"));
    svg.replaceChildren(...children);
    svg.setAttribute("aria-label", `Texas budget frontier. At ${w} moved slots and ${r} new slots, the minimum number of blocked prime pairs is ${value}.`);
  }

  function renderBudget() {
    const w = Number(wInput.value);
    const r = Number(rInput.value);
    const value = minimumJ(w, r);
    const canW = w < W_MAX;
    const canR = r < R_MAX;
    const moreW = canW ? minimumJ(w + 1, r) : null;
    const moreR = canR ? minimumJ(w, r + 1) : null;
    const both = canW && canR ? minimumJ(w + 1, r + 1) : null;

    $("#w-value").textContent = w;
    $("#r-value").textContent = r;
    $("#j-value").textContent = value;
    $("#next-w").textContent = moreW === null ? "At cap" : deltaLabel(moreW, value);
    $("#next-r").textContent = moreR === null ? "At cap" : deltaLabel(moreR, value);
    $("#next-both").textContent = both === null ? "At cap" : deltaLabel(both, value);

    const note = $("#budget-note");
    if (w === 19 && r === 22) {
      note.textContent = "A joint threshold: neither one extra transfer nor one extra purchased slot changes 145. Doing both lowers the minimum to 144.";
    } else if (w === 20 && r === 23) {
      note.textContent = "At the displayed staged budget, the frontier reaches 144 blocked pairs. The saved solution uses the full-transfer and addition caps.";
    } else if (w === 0 && r === 0) {
      note.textContent = "With no added transfer or expansion, unlimited job reassignments can reduce the reference roster’s 162 blocked pairs to 161.";
    } else if (both !== null && both < value && moreW === value && moreR === value) {
      note.textContent = "This setting is a joint threshold: only the two additional permissions together lower J.";
    } else if (moreW !== null && moreW < value) {
      note.textContent = "Moving one more reservation would lower J. A change in the other slider is not necessary for that gain.";
    } else if (moreR !== null && moreR < value) {
      note.textContent = "Buying one more slot would lower J. A change in the other slider is not necessary for that gain.";
    } else if (value === 144) {
      note.textContent = "The minimum shown on this frontier. Further increases in these two caps cannot lower J below 144 in this view.";
    } else {
      note.textContent = "No one-step increase in these two caps improves this value at the current setting.";
    }

    drawFrontier(w, r, value);
  }

  wInput.addEventListener("input", renderBudget);
  rInput.addEventListener("input", renderBudget);
  $$("[data-preset]").forEach((button) => {
    button.addEventListener("click", () => {
      const [w, r] = button.dataset.preset.split(",").map(Number);
      wInput.value = String(w);
      rInput.value = String(r);
      renderBudget();
    });
  });

  const tableBody = $("#frontier-table-body");
  frontier.forEach((point) => {
    const row = document.createElement("tr");
    for (const value of [point.w, point.r, point.j]) {
      const cell = document.createElement("td");
      cell.textContent = String(value);
      row.appendChild(cell);
    }
    tableBody.appendChild(row);
  });
  renderBudget();

  // ── Hitting-set lab ─────────────────────────────────────────────────────
  const chosenFirms = new Set();
  const hitSets = [
    { id: "12", firms: [1, 2] },
    { id: "23", firms: [2, 3] },
    { id: "13", firms: [1, 3] },
  ];

  function renderHitSet() {
    $$("[data-firm]").forEach((button) => {
      const active = chosenFirms.has(Number(button.dataset.firm));
      button.classList.toggle("is-active", active);
      button.setAttribute("aria-pressed", String(active));
    });

    let uncovered = 0;
    hitSets.forEach((set) => {
      const covered = set.firms.some((firm) => chosenFirms.has(firm));
      if (!covered) uncovered += 1;
      const row = $(`[data-hit-set="${set.id}"]`);
      row.classList.toggle("is-covered", covered);
      $(".set-state", row).textContent = covered ? "hit" : "not yet hit";
    });

    const count = chosenFirms.size;
    $("#hit-count").textContent = count;
    const message = $("#hit-message");
    if (count === 0) {
      message.textContent = "Select a firm to begin.";
    } else if (uncovered > 0) {
      message.textContent = `${uncovered} shortage ${uncovered === 1 ? "set is" : "sets are"} still open. Add another firm location.`;
    } else if (count === 2) {
      message.textContent = "All three sets are hit with 2 firms. That is the minimum: any one firm misses one set.";
    } else {
      message.textContent = "All three sets are hit, using 3 firms. A minimum solution needs only 2; clear one to see it.";
    }
  }

  $$("[data-firm]").forEach((button) => {
    button.addEventListener("click", () => {
      const firm = Number(button.dataset.firm);
      if (chosenFirms.has(firm)) chosenFirms.delete(firm);
      else chosenFirms.add(firm);
      renderHitSet();
    });
  });
  $("#hit-example").addEventListener("click", () => {
    chosenFirms.clear();
    chosenFirms.add(1);
    chosenFirms.add(2);
    renderHitSet();
  });
  $("#hit-reset").addEventListener("click", () => {
    chosenFirms.clear();
    renderHitSet();
  });
  renderHitSet();

  // ── Approval timing lab ────────────────────────────────────────────────
  const timingStates = [
    {
      title: "Staged approval",
      text: "The interim roster must pass single-failure coverage, the group loss standard G, and the exception-count cap H before added slots count.",
    },
    {
      title: "Drop the initial H cap",
      text: "The interim roster must meet single-failure coverage and the group loss standard G. The initial cap on the number of excess-loss scenarios is gone.",
    },
    {
      title: "Drop G too",
      text: "Only single-failure coverage remains at the original per-group capacity. Added slots still count only after that initial check.",
    },
    {
      title: "One-step approval",
      text: "There is no interim roster. The buyer submits revised assignments and added capacity together for the final checks only.",
    },
  ];
  const timingValues = DATA.approval.tx.values;
  let timingIndex = 0;

  function renderTiming(index = timingIndex) {
    timingIndex = index;
    const value = timingValues[index];
    const previous = index > 0 ? timingValues[index - 1] : null;
    $$("[data-timing]").forEach((button) => {
      const active = Number(button.dataset.timing) === index;
      button.classList.toggle("is-active", active);
      button.setAttribute("aria-pressed", String(active));
      button.querySelector("strong").textContent = timingValues[Number(button.dataset.timing)];
    });
    $("#timing-value").textContent = value;
    $("#timing-title").textContent = timingStates[index].title;
    $("#timing-text").textContent = timingStates[index].text;
    $("#timing-delta").textContent = previous === null ? "baseline" : `↓ ${previous - value} blocked pairs`;
  }

  $$("[data-timing]").forEach((button) => {
    button.addEventListener("click", () => renderTiming(Number(button.dataset.timing)));
  });
  renderTiming(0);

  const sampleNames = { tx: "Texas", linked: "Matched Texas", wi: "Wisconsin" };
  const approvalTable = $("#approval-table-body");
  ["tx", "linked", "wi"].forEach((key) => {
    const sample = DATA.approval[key];
    const row = document.createElement("tr");
    const cells = [sampleNames[key], `(${sample.caps.join(", ")})`, ...sample.values];
    cells.forEach((value, i) => {
      const cell = document.createElement(i === 0 ? "th" : "td");
      if (i === 0) cell.scope = "row";
      cell.textContent = String(value);
      row.appendChild(cell);
    });
    approvalTable.appendChild(row);
  });
})();
