/**
 * Blossom Tree — Preorder Traversal Visualization
 * Vanilla JS binary tree builder + preorder traversal animator
 */

(function () {
  "use strict";

  // ─── State ───────────────────────────────────────────────
  const state = {
    nodes: new Map(), // id -> { id, value, parentId, leftId, rightId, x, y, colorIndex }
    rootId: null,
    selectedId: null,
    nextId: 1,
    traversing: false,
    paused: false,
    traversalSteps: [],
    stepIndex: 0,
    visitedCount: 0,
    output: [],
    soundOn: true,
    night: false,
    autoBuilding: false,
    autoBuildQueue: [],
    autoBuildIndex: 0,
    autoBuildMode: "bst",
    activeTraverseLog: null,
    gradientId: "blossom",
    scrollLockY: 0,
  };

  const GRADIENT_PRESETS = {
    blossom: { label: "Blossom", rootH: 310, leafH: 210 },
    sunset: { label: "Sunset", rootH: 18, leafH: 42 },
    ocean: { label: "Ocean", rootH: 198, leafH: 228 },
    lavender: { label: "Lavender", rootH: 285, leafH: 255 },
    forest: { label: "Forest", rootH: 142, leafH: 168 },
    candy: { label: "Candy", rootH: 335, leafH: 295 },
    peach: { label: "Peach", rootH: 22, leafH: 350 },
    aurora: { label: "Aurora", rootH: 175, leafH: 290 },
  };

  const MASCOT_MSGS = {
    idle: ["Hi friend! Ready to explore?", "Let's plant a cute tree!", "Preorder is fun~"],
    traverse: ["Watch the magic happen", "Root → Left → Right!"],
    visit: ["Good job visiting the nodes", "So satisfying~", "Another node in the sequence!"],
    complete: ["Yay! Traversal complete", "You're a tree superstar!"],
    pause: ["Taking a cozy break~", "Breathe… the tree waits."],
    clear: ["All clean! Ready for a new adventure~"],
    add: ["New friend joined the tree!"],
    autoBuild: ["Building your tree step by step~", "Watch each node appear!"],
    error: ["Oopsie! Try something else~"],
  };

  const TREE_PRESETS = {
    classic: {
      label: "Classic (7 nodes)",
      tree: {
        value: 4,
        left: { value: 2, left: { value: 1 }, right: { value: 3 } },
        right: { value: 6, left: { value: 5 }, right: { value: 7 } },
      },
    },
    small: {
      label: "Small (3 nodes)",
      tree: { value: 10, left: { value: 5 }, right: { value: 15 } },
    },
    leftSkew: {
      label: "Left skew (5 nodes)",
      tree: {
        value: 5,
        left: { value: 4, left: { value: 3, left: { value: 2, left: { value: 1 } } } },
      },
    },
    rightSkew: {
      label: "Right skew (5 nodes)",
      tree: {
        value: 1,
        right: { value: 2, right: { value: 3, right: { value: 4, right: { value: 5 } } } },
      },
    },
    wide: {
      label: "Wide (9 nodes)",
      tree: {
        value: 50,
        left: {
          value: 25,
          left: { value: 12, left: { value: 10 } },
          right: { value: 37, left: { value: 30 } },
        },
        right: {
          value: 75,
          left: { value: 62 },
          right: { value: 87 },
        },
      },
    },
  };

  const TIPS = [
    "Preorder is used to copy a tree or print a prefix expression.",
    "File systems often list folders before their contents (preorder).",
    "Think: greet yourself, then left child, then right child!",
    "The recursion stack depth equals tree height.",
  ];

  // ─── DOM refs ────────────────────────────────────────────
  const $ = (sel) => document.querySelector(sel);
  const dom = {
    bgCanvas: $("#bgCanvas"),
    treeViewport: $("#treeViewport"),
    treeSvg: $("#treeSvg"),
    edgesGroup: $("#edgesGroup"),
    nodesLayer: $("#nodesLayer"),
    treeEmpty: $("#treeEmpty"),
    sequenceChips: $("#sequenceChips"),
    nodeCountBadge: $("#nodeCountBadge"),
    parentSelect: $("#parentSelect"),
    nodeValue: $("#nodeValue"),
    insertMode: $("#insertMode"),
    recursionStack: $("#recursionStack"),
    learningTip: $("#learningTip"),
    statNodes: $("#statNodes"),
    statStep: $("#statStep"),
    statVisited: $("#statVisited"),
    statHeight: $("#statHeight"),
    statOutput: $("#statOutput"),
    mascotMsg: $("#mascotMsg"),
    mascotFace: $("#mascotFace"),
    achievementPopup: $("#achievementPopup"),
    achievementBadge: $("#achievementBadge"),
    achievementText: $("#achievementText"),
    speedRange: $("#speedRange"),
    speedLabel: $("#speedLabel"),
    treePreset: $("#treePreset"),
    btnLoadPreset: $("#btnLoadPreset"),
    btnGenerate: $("#btnGenerate"),
    btnTraverse: $("#btnTraverse"),
    btnPause: $("#btnPause"),
    btnReset: $("#btnReset"),
    btnClear: $("#btnClear"),
    btnAdd: $("#btnAdd"),
    btnEdit: $("#btnEdit"),
    btnDelete: $("#btnDelete"),
    autoBuildValues: $("#autoBuildValues"),
    autoBuildMode: $("#autoBuildMode"),
    autoBuildStatus: $("#autoBuildStatus"),
    btnAutoBuild: $("#btnAutoBuild"),
    btnAutoBuildStop: $("#btnAutoBuildStop"),
    btnFillPreset: $("#btnFillPreset"),
    decisionLog: $("#decisionLog"),
    logEmpty: $("#logEmpty"),
    btnClearLog: $("#btnClearLog"),
    sequenceTrack: $("#sequenceTrack"),
    traversalAnswer: $("#traversalAnswer"),
    gradientSwatches: $("#gradientSwatches"),
    btnOpenBuilder: $("#btnOpenBuilder"),
    btnOpenStats: $("#btnOpenStats"),
    btnOpenLearn: $("#btnOpenLearn"),
    sheetBackdrop: $("#sheetBackdrop"),
    builderSheet: $("#builderSheet"),
    statsSheet: $("#statsSheet"),
    learnSheet: $("#learnSheet"),
    onboarding: $("#onboarding"),
    onboardClose: $("#onboardClose"),
    themeToggle: $("#themeToggle"),
    soundToggle: $("#soundToggle"),
  };

  let traversalTimer = null;
  let autoBuildTimer = null;
  let audioCtx = null;
  let dragState = null;
  let bgAnimId = null;

  // ─── Audio (cute Web Audio beeps) ────────────────────────
  function getAudio() {
    if (!audioCtx) {
      try {
        audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      } catch (_) {
        return null;
      }
    }
    return audioCtx;
  }

  function playSound(type) {
    if (!state.soundOn) return;
    const ctx = getAudio();
    if (!ctx) return;
    if (ctx.state === "suspended") ctx.resume();

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);

    const now = ctx.currentTime;
    const presets = {
      pop: { freq: 520, dur: 0.12, type: "sine" },
      chime: { freq: 660, dur: 0.2, type: "triangle" },
      soft: { freq: 400, dur: 0.08, type: "sine" },
      whoosh: { freq: 280, dur: 0.15, type: "sine" },
      visit: { freq: 740, dur: 0.15, type: "triangle" },
      complete: { freq: 880, dur: 0.35, type: "sine" },
    };
    const p = presets[type] || presets.soft;
    osc.type = p.type;
    osc.frequency.setValueAtTime(p.freq, now);
    osc.frequency.exponentialRampToValueAtTime(p.freq * 1.4, now + p.dur * 0.5);
    gain.gain.setValueAtTime(0.15, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + p.dur);
    osc.start(now);
    osc.stop(now + p.dur);
  }

  // ─── UI helpers ──────────────────────────────────────────
  function setMascotMsg(key) {
    if (key === "generate") {
      dom.mascotFace.textContent = "🐱";
      dom.mascotMsg.textContent = "Wow, what a lovely tree!";
      return;
    }
    const pool = MASCOT_MSGS[key] || MASCOT_MSGS.idle;
    dom.mascotMsg.textContent = pool[Math.floor(Math.random() * pool.length)];
    dom.mascotFace.textContent = "🐰";
  }

  function showAchievement(badge, text) {
    dom.achievementBadge.textContent = badge;
    dom.achievementText.textContent = text;
    dom.achievementPopup.classList.add("show");
    setTimeout(() => dom.achievementPopup.classList.remove("show"), 2800);
  }

  function getSpeedMs() {
    const v = Number(dom.speedRange.value);
    const labels = ["Snail", "Slow", "Chill", "Cozy", "Nice", "Bouncy", "Zippy", "Quick", "Fast", "Zoom"];
    dom.speedLabel.textContent = labels[v - 1] || "Cozy";
    return 1100 - v * 90;
  }

  function getBuildDelayMs() {
    return Math.max(180, getSpeedMs() * 0.55);
  }

  function countNodes() {
    return state.nodes.size;
  }

  function getHeight(id) {
    if (!id) return 0;
    const n = state.nodes.get(id);
    if (!n) return 0;
    return 1 + Math.max(getHeight(n.leftId), getHeight(n.rightId));
  }

  function getNodeDepth(id) {
    let depth = 0;
    let node = state.nodes.get(id);
    while (node?.parentId) {
      depth++;
      node = state.nodes.get(node.parentId);
    }
    return depth;
  }

  function lerpHue(h1, h2, t) {
    const diff = ((h2 - h1 + 540) % 360) - 180;
    return (h1 + diff * t + 360) % 360;
  }

  function depthGradient(depth) {
    const g = GRADIENT_PRESETS[state.gradientId] || GRADIENT_PRESETS.blossom;
    const maxD = Math.max(getHeight(state.rootId) - 1, 1);
    const t = Math.min(depth / maxD, 1);
    const h1 = lerpHue(g.rootH, g.leafH, t);
    const h2 = lerpHue(g.rootH, g.leafH, Math.min(t + 0.12, 1));
    return `linear-gradient(145deg, hsl(${h1} 78% 74%), hsl(${h2} 72% 64%))`;
  }

  function getChipGradient() {
    const g = GRADIENT_PRESETS[state.gradientId] || GRADIENT_PRESETS.blossom;
    return `linear-gradient(135deg, hsl(${g.rootH} 78% 70%), hsl(${g.leafH} 72% 62%))`;
  }

  function lockPageScroll() {
    state.scrollLockY = window.scrollY;
    document.body.classList.add("scroll-locked");
    document.body.style.top = `-${state.scrollLockY}px`;
  }

  function unlockPageScroll() {
    if (!document.body.classList.contains("scroll-locked")) return;
    const y = state.scrollLockY;
    document.body.classList.remove("scroll-locked");
    document.body.style.top = "";
    window.scrollTo({ top: y, left: 0, behavior: "instant" });
  }

  function keepPageScroll(fn) {
    const y = window.scrollY;
    fn();
    requestAnimationFrame(() => {
      if (window.scrollY !== y) {
        window.scrollTo({ top: y, left: 0, behavior: "instant" });
      }
    });
  }

  function scrollDecisionLogEnd() {
    if (!dom.decisionLog) return;
    const el = dom.decisionLog;
    el.scrollTop = el.scrollHeight;
  }

  function initGradientSwatches() {
    if (!dom.gradientSwatches) return;
    dom.gradientSwatches.innerHTML = "";
    Object.entries(GRADIENT_PRESETS).forEach(([id, g]) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "gradient-swatch";
      btn.dataset.gradient = id;
      btn.setAttribute("role", "radio");
      btn.setAttribute("aria-checked", id === state.gradientId ? "true" : "false");
      btn.setAttribute("aria-label", g.label);
      btn.title = g.label;
      btn.style.background = `linear-gradient(145deg, hsl(${g.rootH} 78% 72%), hsl(${g.leafH} 72% 64%))`;
      if (id === state.gradientId) btn.classList.add("selected");
      btn.addEventListener("click", () => selectGradient(id));
      dom.gradientSwatches.appendChild(btn);
    });
  }

  function selectGradient(id) {
    if (!GRADIENT_PRESETS[id]) return;
    state.gradientId = id;
    localStorage.setItem("blossom-gradient", id);
    dom.gradientSwatches.querySelectorAll(".gradient-swatch").forEach((btn) => {
      const active = btn.dataset.gradient === id;
      btn.classList.toggle("selected", active);
      btn.setAttribute("aria-checked", active ? "true" : "false");
    });
    renderTree();
    dom.sequenceChips.querySelectorAll(".seq-chip").forEach((chip) => {
      chip.style.background = getChipGradient();
    });
    playSound("soft");
  }

  function escapeHtml(text) {
    return String(text)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
  }

  function clearDecisionLog() {
    dom.decisionLog.querySelectorAll(".log-entry").forEach((el) => el.remove());
    if (dom.logEmpty) dom.logEmpty.style.display = "";
    state.activeTraverseLog = null;
  }

  function addDecisionEntry(kind, title, lines) {
    if (dom.logEmpty) dom.logEmpty.style.display = "none";
    const entry = document.createElement("article");
    entry.className = `log-entry ${kind}`;
    const list = lines.map((l) => `<li>${escapeHtml(l)}</li>`).join("");
    entry.innerHTML = `<div class="log-entry-title">${escapeHtml(title)}</div><ul>${list}</ul>`;
    dom.decisionLog.appendChild(entry);
    scrollDecisionLogEnd();
    return entry;
  }

  function appendToLogEntry(entry, line) {
    if (!entry) return;
    const ul = entry.querySelector("ul");
    if (!ul) return;
    const li = document.createElement("li");
    li.textContent = line;
    ul.appendChild(li);
    scrollDecisionLogEnd();
  }

  function updateStats() {
    const n = countNodes();
    dom.statNodes.textContent = n;
    dom.statHeight.textContent = state.rootId ? getHeight(state.rootId) : 0;
    dom.nodeCountBadge.textContent = `${n} node${n !== 1 ? "s" : ""}`;
    dom.treeEmpty.classList.toggle("hidden", n > 0);
    dom.statVisited.textContent = state.visitedCount;
    dom.statOutput.textContent = state.output.length ? state.output.join(" → ") : "—";
    dom.statStep.textContent = state.traversing
      ? `${state.stepIndex + 1} / ${state.traversalSteps.length}`
      : "—";
  }

  function refreshParentSelect() {
    const sel = dom.parentSelect;
    const prev = sel.value;
    sel.innerHTML = '<option value="">Select parent node…</option>';
    state.nodes.forEach((node) => {
      const opt = document.createElement("option");
      opt.value = node.id;
      opt.textContent = `Node ${node.value} (id ${node.id})`;
      sel.appendChild(opt);
    });
    if (prev && state.nodes.has(Number(prev))) sel.value = prev;
  }

  // ─── Layout (compute positions) ──────────────────────────
  function layoutTree() {
    if (!state.rootId) return;
    const vp = dom.treeViewport.getBoundingClientRect();
    const w = vp.width || 600;
    const h = vp.height || 420;
    const levelHeight = Math.min(90, (h - 80) / (getHeight(state.rootId) + 1));

    function assign(id, depth, left, right) {
      if (!id) return;
      const node = state.nodes.get(id);
      if (!node) return;
      node.x = (left + right) / 2;
      node.y = 50 + depth * levelHeight;
      const mid = (left + right) / 2;
      const spread = (right - left) / 4;
      assign(node.leftId, depth + 1, left, mid);
      assign(node.rightId, depth + 1, mid, right);
    }

    assign(state.rootId, 0, 40, w - 40);
  }

  // ─── Render ──────────────────────────────────────────────
  function renderEdges() {
    dom.edgesGroup.innerHTML = "";
    state.nodes.forEach((node) => {
      [node.leftId, node.rightId].forEach((childId) => {
        if (!childId) return;
        const child = state.nodes.get(childId);
        if (!child) return;
        const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
        const mx = (node.x + child.x) / 2;
        const d = `M ${node.x} ${node.y + 28} Q ${mx} ${(node.y + child.y) / 2 + 20} ${child.x} ${child.y - 28}`;
        path.setAttribute("d", d);
        path.classList.add("edge");
        path.dataset.from = node.id;
        path.dataset.to = childId;
        dom.edgesGroup.appendChild(path);
      });
    });
  }

  function createNodeEl(node) {
    let el = document.getElementById(`node-${node.id}`);
    const isNew = !el;

    if (!el) {
      el = document.createElement("div");
      el.id = `node-${node.id}`;
      el.className = "tree-node";
      el.dataset.id = node.id;
      dom.nodesLayer.appendChild(el);

      el.addEventListener("pointerdown", onNodePointerDown);
      el.addEventListener("click", (e) => {
        if (dragState?.moved) return;
        selectNode(node.id);
        playSound("soft");
      });
    }

    el.className = "tree-node";
    if (state.selectedId === node.id) el.classList.add("selected");
    else el.classList.remove("selected");

    el.classList.remove("visiting", "visited", "current", "insert-pop");
    if (node._visiting) el.classList.add("visiting");
    if (node._visited) el.classList.add("visited");
    if (node._current) el.classList.add("current");
    if (isNew) el.classList.add("insert-pop");

    el.style.left = `${node.x}px`;
    el.style.top = `${node.y}px`;
    el.style.background = depthGradient(getNodeDepth(node.id));
    el.innerHTML = `<span class="node-value">${node.value}</span>`;
    return el;
  }

  function renderTree() {
    layoutTree();
    renderEdges();

    const existing = new Set();
    state.nodes.forEach((node) => {
      createNodeEl(node);
      existing.add(node.id);
    });

    dom.nodesLayer.querySelectorAll(".tree-node").forEach((el) => {
      const id = Number(el.dataset.id);
      if (!existing.has(id)) el.remove();
    });

    refreshParentSelect();
    updateStats();
  }

  function selectNode(id) {
    state.selectedId = id;
    renderTree();
    const node = state.nodes.get(id);
    if (node) {
      dom.nodeValue.value = node.value;
      dom.parentSelect.value = node.parentId || "";
    }
  }

  function spawnSparkle(x, y) {
    const s = document.createElement("span");
    s.className = "sparkle";
    s.style.left = `${x}px`;
    s.style.top = `${y}px`;
    dom.treeViewport.appendChild(s);
    setTimeout(() => s.remove(), 900);
  }

  // ─── Tree operations ─────────────────────────────────────
  function createNode(value, parentId = null, side = null) {
    const id = state.nextId++;
    const node = {
      id,
      value,
      parentId,
      leftId: null,
      rightId: null,
      x: 300,
      y: 200,
      colorIndex: id % 5,
    };
    state.nodes.set(id, node);

    if (parentId && side) {
      const parent = state.nodes.get(parentId);
      if (parent) parent[`${side}Id`] = id;
    } else if (!state.rootId) {
      state.rootId = id;
    }

    return node;
  }

  function removeNodeSubtree(id) {
    const node = state.nodes.get(id);
    if (!node) return;
    if (node.leftId) removeNodeSubtree(node.leftId);
    if (node.rightId) removeNodeSubtree(node.rightId);
    state.nodes.delete(id);
  }

  function detachNode(id) {
    const node = state.nodes.get(id);
    if (!node) return;
    if (node.parentId) {
      const parent = state.nodes.get(node.parentId);
      if (parent) {
        if (parent.leftId === id) parent.leftId = null;
        if (parent.rightId === id) parent.rightId = null;
      }
    } else {
      state.rootId = null;
    }
  }

  function clearTree() {
    stopTraversal();
    stopAutoBuild();
    state.nodes.clear();
    state.rootId = null;
    state.selectedId = null;
    state.output = [];
    state.visitedCount = 0;
    dom.sequenceChips.innerHTML = "";
    clearStackVisual();
    clearDecisionLog();
    renderTree();
    setMascotMsg("clear");
    playSound("whoosh");
  }

  function insertLevelOrder(val) {
    if (!state.rootId) {
      const n = createNode(val);
      state.rootId = n.id;
      return n;
    }
    const queue = [state.rootId];
    while (queue.length) {
      const id = queue.shift();
      const node = state.nodes.get(id);
      if (!node.leftId) {
        return createNode(val, id, "left");
      }
      if (!node.rightId) {
        return createNode(val, id, "right");
      }
      queue.push(node.leftId, node.rightId);
    }
    return null;
  }

  function flattenPreorder(def) {
    if (!def) return [];
    return [
      def.value,
      ...flattenPreorder(def.left),
      ...flattenPreorder(def.right),
    ];
  }

  function parseBuildValues(str) {
    return str
      .split(/[\s,;]+/)
      .map((s) => s.trim())
      .filter(Boolean)
      .map((s) => parseInt(s, 10))
      .filter((n) => !Number.isNaN(n) && n >= 0 && n <= 99);
  }

  function resetTreeSilent() {
    stopTraversal();
    stopAutoBuild();
    state.nodes.clear();
    state.rootId = null;
    state.selectedId = null;
    state.nextId = 1;
    state.output = [];
    state.visitedCount = 0;
    dom.sequenceChips.innerHTML = "";
    clearStackVisual();
    highlightPseudocode(-1);
    dom.edgesGroup.querySelectorAll(".edge").forEach((e) => e.classList.remove("active"));
  }

  function updateControlLock() {
    const locked = state.autoBuilding || state.traversing;
    dom.btnAutoBuild.disabled = locked;
    dom.btnAutoBuildStop.disabled = !state.autoBuilding;
    dom.btnTraverse.disabled = locked;
    dom.btnPause.disabled = !state.traversing;
    dom.btnAdd.disabled = locked;
    dom.btnEdit.disabled = locked;
    dom.btnDelete.disabled = locked;
    dom.btnGenerate.disabled = locked;
    dom.btnLoadPreset.disabled = locked;
    dom.treePreset.disabled = locked;
    dom.autoBuildValues.disabled = state.autoBuilding;
    dom.autoBuildMode.disabled = state.autoBuilding;
    dom.btnFillPreset.disabled = locked;
  }

  function stopAutoBuild() {
    if (!state.autoBuilding && !autoBuildTimer) return;
    state.autoBuilding = false;
    clearTimeout(autoBuildTimer);
    autoBuildTimer = null;
    updateControlLock();
    dom.autoBuildStatus.textContent = `Stopped at ${countNodes()} node${countNodes() !== 1 ? "s" : ""}.`;
    renderTree();
  }

  function finishAutoBuild() {
    const total = countNodes();
    stopAutoBuild();
    renderTree();
    setMascotMsg("add");
    showAchievement("!", `Auto-built ${total} nodes`);
    playSound("complete");
    dom.autoBuildStatus.textContent = `Done — ${total} node${total !== 1 ? "s" : ""} ready. Start traversal when you like!`;
  }

  function runAutoBuildStep() {
    if (!state.autoBuilding) return;

    if (state.autoBuildIndex >= state.autoBuildQueue.length) {
      finishAutoBuild();
      return;
    }

    const val = state.autoBuildQueue[state.autoBuildIndex];
    if (state.autoBuildMode === "level") {
      addDecisionEntry("insert", `Insert ${val}`, [
        `Level-order — place ${val} in the next open spot (left to right).`,
      ]);
    } else {
      logAutoBuildInsert(val);
    }
    const inserted =
      state.autoBuildMode === "level" ? insertLevelOrder(val) : insertBSTValueQuiet(val);

    state.autoBuildIndex++;
    renderTree();

    const node = inserted;
    if (node) {
      spawnSparkle(node.x, node.y);
      dom.nodeValue.value = node.value;
      selectNode(node.id);
    }

    playSound("pop");
    dom.autoBuildStatus.textContent = `Building ${state.autoBuildIndex} / ${state.autoBuildQueue.length} — added ${val}`;

    autoBuildTimer = setTimeout(runAutoBuildStep, getBuildDelayMs());
  }

  function startAutoBuild() {
    if (state.autoBuilding) return;
    if (state.traversing) stopTraversal();

    const values = parseBuildValues(dom.autoBuildValues.value);
    if (!values.length) {
      setMascotMsg("error");
      dom.autoBuildStatus.textContent = "Enter at least one number (0–99), separated by commas or spaces.";
      return;
    }

    resetTreeSilent();
    state.autoBuilding = true;
    state.autoBuildQueue = values;
    state.autoBuildIndex = 0;
    state.autoBuildMode = dom.autoBuildMode.value;
    updateControlLock();
    dom.autoBuildStatus.textContent = `Building 0 / ${values.length}…`;
    setMascotMsg("autoBuild");
    playSound("chime");
    runAutoBuildStep();
  }

  function fillAutoBuildFromPreset() {
    const preset = TREE_PRESETS[dom.treePreset.value];
    if (!preset) {
      dom.autoBuildStatus.textContent = "Pick a preset above first.";
      return;
    }
    const values = flattenPreorder(preset.tree);
    dom.autoBuildValues.value = values.join(", ");
    dom.autoBuildStatus.textContent = `Filled ${values.length} values (preorder) from ${preset.label}.`;
    playSound("soft");
  }

  function insertBSTValue(val, options = {}) {
    const log = options.log !== false && !state.autoBuilding;
    const lines = [];

    if (!state.rootId) {
      const n = createNode(val);
      state.rootId = n.id;
      if (log) {
        addDecisionEntry("insert", `Insert ${val}`, [`Empty tree — ${val} becomes the root.`]);
      }
      return n;
    }

    if (log) lines.push(`Insert ${val} — start at root (${state.nodes.get(state.rootId).value})`);

    let cur = state.rootId;
    while (true) {
      const c = state.nodes.get(cur);
      if (val < c.value) {
        if (log) lines.push(`${val} < ${c.value} — go left`);
        if (!c.leftId) {
          if (log) lines.push(`Empty left child — place ${val} here.`);
          const n = createNode(val, cur, "left");
          if (log) addDecisionEntry("insert", `Insert ${val}`, lines);
          return n;
        }
        cur = c.leftId;
      } else if (val > c.value) {
        if (log) lines.push(`${val} > ${c.value} — go right`);
        if (!c.rightId) {
          if (log) lines.push(`Empty right child — place ${val} here.`);
          const n = createNode(val, cur, "right");
          if (log) addDecisionEntry("insert", `Insert ${val}`, lines);
          return n;
        }
        cur = c.rightId;
      } else {
        if (log) lines.push(`${val} = ${c.value} — go right (duplicate)`);
        if (!c.rightId) {
          if (log) lines.push(`Empty right child — place ${val} here.`);
          const n = createNode(val, cur, "right");
          if (log) addDecisionEntry("insert", `Insert ${val}`, lines);
          return n;
        }
        cur = c.rightId;
      }
    }
  }

  function insertBSTValueQuiet(val) {
    return insertBSTValue(val, { log: false });
  }

  function logAutoBuildInsert(val) {
    const lines = [];
    if (!state.rootId) {
      addDecisionEntry("insert", `Insert ${val}`, [`Empty tree — ${val} becomes the root.`]);
      return;
    }
    lines.push(`Insert ${val} — start at root (${state.nodes.get(state.rootId).value})`);
    let cur = state.rootId;
    while (true) {
      const c = state.nodes.get(cur);
      if (val < c.value) {
        lines.push(`${val} < ${c.value} — go left`);
        if (!c.leftId) {
          lines.push(`Empty left child — place ${val} here.`);
          addDecisionEntry("insert", `Insert ${val}`, lines);
          return;
        }
        cur = c.leftId;
      } else if (val > c.value) {
        lines.push(`${val} > ${c.value} — go right`);
        if (!c.rightId) {
          lines.push(`Empty right child — place ${val} here.`);
          addDecisionEntry("insert", `Insert ${val}`, lines);
          return;
        }
        cur = c.rightId;
      } else {
        lines.push(`${val} = ${c.value} — go right`);
        if (!c.rightId) {
          lines.push(`Empty right child — place ${val} here.`);
          addDecisionEntry("insert", `Insert ${val}`, lines);
          return;
        }
        cur = c.rightId;
      }
    }
  }

  function buildTreeFromNested(def, parentId = null, side = null) {
    if (!def) return;
    const node = createNode(def.value, parentId, side);
    if (!parentId) state.rootId = node.id;
    if (def.left) buildTreeFromNested(def.left, node.id, "left");
    if (def.right) buildTreeFromNested(def.right, node.id, "right");
  }

  function loadPreset(presetKey) {
    const preset = TREE_PRESETS[presetKey];
    if (!preset) return;

    stopTraversal();
    stopAutoBuild();
    state.nodes.clear();
    state.rootId = null;
    state.selectedId = null;
    state.nextId = 1;
    state.output = [];
    state.visitedCount = 0;
    dom.sequenceChips.innerHTML = "";
    clearStackVisual();

    buildTreeFromNested(preset.tree);
    fillAutoBuildFromPreset();
    renderTree();
    addDecisionEntry("info", `Loaded ${preset.label}`, [
      `Tree has ${countNodes()} nodes.`,
      `Preorder: ${flattenPreorder(preset.tree).join(" → ")}`,
    ]);
    setMascotMsg("generate");
    showAchievement("!", `${preset.label} loaded`);
    playSound("pop");
  }

  function generateRandomTree() {
    clearTree();
    const pool = shuffle([2, 4, 6, 8, 10, 12, 14, 16, 18, 20, 22, 24, 26, 28]);
    const count = 6 + Math.floor(Math.random() * 3);
    const values = pool.slice(0, count);
    for (const val of values) {
      insertBSTValueQuiet(val);
    }
    renderTree();
    addDecisionEntry("info", "Generated random BST", [
      `Inserted ${values.length} values: ${values.join(", ")}`,
    ]);
    setMascotMsg("generate");
    showAchievement("!", `Random tree — ${countNodes()} nodes`);
    playSound("pop");
  }

  function shuffle(arr) {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }

  function addNode() {
    const val = parseInt(dom.nodeValue.value, 10);
    if (isNaN(val)) {
      setMascotMsg("error");
      return;
    }

    const mode = dom.insertMode.value;
    const parentId = dom.parentSelect.value ? Number(dom.parentSelect.value) : null;

    if (mode === "root") {
      if (state.rootId) {
        setMascotMsg("error");
        showAchievement("!", "Root already exists — pick a parent!");
        return;
      }
      const n = createNode(val);
      state.rootId = n.id;
      addDecisionEntry("insert", `Insert ${val}`, [`Empty tree — ${val} becomes the root.`]);
    } else {
      if (!parentId) {
        setMascotMsg("error");
        return;
      }
      const parent = state.nodes.get(parentId);
      const side = mode === "left" ? "left" : "right";
      if (parent[`${side}Id`]) {
        setMascotMsg("error");
        showAchievement("!", `That ${side} spot is taken!`);
        return;
      }
      createNode(val, parentId, side);
      addDecisionEntry("insert", `Insert ${val}`, [
        `Manual place — ${val} as ${side} child of node ${parent.value}.`,
      ]);
    }

    renderTree();
    setMascotMsg("add");
    playSound("pop");
    spawnSparkle(200 + Math.random() * 200, 150 + Math.random() * 100);
  }

  function editNode() {
    if (!state.selectedId) return;
    const val = parseInt(dom.nodeValue.value, 10);
    if (isNaN(val)) return;
    state.nodes.get(state.selectedId).value = val;
    renderTree();
    playSound("soft");
  }

  function tracePathToNode(targetId) {
    const lines = [];
    const target = state.nodes.get(targetId);
    if (!target || !state.rootId) return lines;
    if (targetId === state.rootId) {
      lines.push("Target is the root.");
      return lines;
    }
    let cur = state.rootId;
    lines.push(`Find ${target.value} — start at root (${state.nodes.get(cur).value})`);
    while (cur && cur !== targetId) {
      const c = state.nodes.get(cur);
      if (target.value < c.value) {
        lines.push(`${target.value} < ${c.value} — go left`);
        cur = c.leftId;
      } else if (target.value > c.value) {
        lines.push(`${target.value} > ${c.value} — go right`);
        cur = c.rightId;
      } else {
        lines.push(`${target.value} = ${c.value} — go right`);
        cur = c.rightId;
      }
      if (!cur) {
        lines.push("Node not found on this path.");
        break;
      }
    }
    if (cur === targetId) lines.push(`Found node ${target.value} — remove subtree.`);
    return lines;
  }

  function deleteNode() {
    if (!state.selectedId) return;
    const id = state.selectedId;
    const val = state.nodes.get(id).value;
    const pathLines = tracePathToNode(id);
    detachNode(id);
    removeNodeSubtree(id);
    if (state.rootId === id) state.rootId = state.nodes.size ? [...state.nodes.keys()][0] : null;
    // fix root if needed
    state.nodes.forEach((n) => {
      if (!n.parentId && state.rootId !== n.id) state.rootId = n.id;
    });
    state.selectedId = null;
    addDecisionEntry("delete", `Delete ${val}`, pathLines);
    renderTree();
    playSound("whoosh");
  }

  // ─── Drag nodes ──────────────────────────────────────────
  function onNodePointerDown(e) {
    if (state.traversing) return;
    const el = e.currentTarget;
    const id = Number(el.dataset.id);
    const node = state.nodes.get(id);
    if (!node) return;

    dragState = {
      id,
      el,
      startX: e.clientX,
      startY: e.clientY,
      origX: node.x,
      origY: node.y,
      moved: false,
    };
    el.setPointerCapture(e.pointerId);
    el.addEventListener("pointermove", onNodePointerMove);
    el.addEventListener("pointerup", onNodePointerUp);
    el.addEventListener("pointercancel", onNodePointerUp);
  }

  function onNodePointerMove(e) {
    if (!dragState) return;
    const dx = e.clientX - dragState.startX;
    const dy = e.clientY - dragState.startY;
    if (Math.abs(dx) > 4 || Math.abs(dy) > 4) dragState.moved = true;

    const node = state.nodes.get(dragState.id);
    const rect = dom.treeViewport.getBoundingClientRect();
    node.x = Math.max(30, Math.min(rect.width - 30, dragState.origX + dx));
    node.y = Math.max(30, Math.min(rect.height - 30, dragState.origY + dy));
    dragState.el.style.left = `${node.x}px`;
    dragState.el.style.top = `${node.y}px`;
    renderEdges();
  }

  function onNodePointerUp(e) {
    if (!dragState) return;
    const el = dragState.el;
    el.releasePointerCapture(e.pointerId);
    el.removeEventListener("pointermove", onNodePointerMove);
    el.removeEventListener("pointerup", onNodePointerUp);
    el.removeEventListener("pointercancel", onNodePointerUp);
    setTimeout(() => { dragState = null; }, 50);
  }

  // ─── Preorder traversal steps ────────────────────────────
  function buildTraversalSteps() {
    const steps = [];
    function preorder(id, depth) {
      if (!id) {
        steps.push({ type: "null", depth });
        return;
      }
      const node = state.nodes.get(id);
      steps.push({ type: "enter", id, value: node.value, depth });
      steps.push({ type: "visit", id, value: node.value, depth });
      steps.push({ type: "call-left", id, depth });
      preorder(node.leftId, depth + 1);
      steps.push({ type: "return-left", id, depth });
      steps.push({ type: "call-right", id, depth });
      preorder(node.rightId, depth + 1);
      steps.push({ type: "return-right", id, depth });
    }
    preorder(state.rootId, 0);
    return steps;
  }

  function clearNodeHighlights() {
    state.nodes.forEach((n) => {
      delete n._visiting;
      delete n._visited;
      delete n._current;
    });
  }

  function updateStackVisual(stack) {
    if (!stack.length) {
      dom.recursionStack.innerHTML = '<span class="stack-empty">Stack is empty — start a traversal!</span>';
      return;
    }
    dom.recursionStack.innerHTML = stack
      .map((f) => `<div class="stack-frame">preorder(${f})</div>`)
      .join("");
  }

  const PSEUDO_LINES = [
    "preorder(node):",
    "  if node is null: return",
    "  visit(node)",
    "  preorder(node.left)",
    "  preorder(node.right)",
  ];

  function initPseudocode() {
    const code = document.querySelector(".pseudocode code");
    if (!code || code.dataset.built) return;
    code.dataset.built = "1";
    code.innerHTML = PSEUDO_LINES.map(
      (l, i) => `<span class="code-line" data-i="${i}">${escapeHtml(l)}</span>`
    ).join("");
  }

  function highlightPseudocode(line) {
    const code = document.querySelector(".pseudocode code");
    if (!code) return;
    initPseudocode();
    code.querySelectorAll(".code-line").forEach((el) => {
      el.classList.toggle("active", Number(el.dataset.i) === line);
    });
  }

  function addSequenceChip(value) {
    const chip = document.createElement("span");
    chip.className = "seq-chip latest";
    chip.textContent = value;
    chip.style.background = getChipGradient();
    dom.sequenceChips.querySelectorAll(".latest").forEach((c) => c.classList.remove("latest"));
    dom.sequenceChips.appendChild(chip);
    if (dom.sequenceTrack) {
      dom.sequenceTrack.scrollLeft = dom.sequenceTrack.scrollWidth;
    }
  }

  function processStep(step) {
    const stack = [];
    state.nodes.forEach((n) => {
      delete n._current;
    });

    switch (step.type) {
      case "enter":
        stack.push(`node ${step.value}`);
        updateStackVisual(stack);
        highlightPseudocode(0);
        {
          const n = state.nodes.get(step.id);
          if (n) n._current = true;
        }
        setMascotMsg("traverse");
        break;
      case "call-left":
        highlightPseudocode(3);
        updateStackVisual([`node ${state.nodes.get(step.id).value}`, "→ left"]);
        break;
      case "return-left":
        highlightPseudocode(3);
        break;
      case "call-right":
        highlightPseudocode(4);
        updateStackVisual([`node ${state.nodes.get(step.id).value}`, "→ right"]);
        break;
      case "return-right":
        highlightPseudocode(4);
        break;
      case "visit": {
        highlightPseudocode(2);
        updateStackVisual([`visit(${step.value})`]);
        const n = state.nodes.get(step.id);
        if (n) {
          n._visiting = true;
          n._visited = true;
          n._current = true;
          spawnSparkle(n.x, n.y - 10);
          spawnSparkle(n.x + 15, n.y);
        }
        state.output.push(step.value);
        state.visitedCount++;
        addSequenceChip(step.value);
        appendToLogEntry(state.activeTraverseLog, `Visit ${step.value}`);
        playSound("visit");
        setMascotMsg("visit");

        dom.edgesGroup.querySelectorAll(".edge").forEach((edge) => {
          if (Number(edge.dataset.to) === step.id) edge.classList.add("active");
        });
        break;
      }
      case "null":
        highlightPseudocode(1);
        updateStackVisual(["null"]);
        break;
      default:
        break;
    }

    keepPageScroll(() => {
      renderTree();
      updateStats();
    });
  }

  function stopTraversal() {
    state.traversing = false;
    state.paused = false;
    clearTimeout(traversalTimer);
    traversalTimer = null;
    dom.btnPause.textContent = "Pause";
    clearNodeHighlights();
    highlightPseudocode(-1);
    updateControlLock();
    unlockPageScroll();
  }

  function runTraversalStep() {
    if (!state.traversing || state.paused) return;
    if (state.stepIndex >= state.traversalSteps.length) {
      finishTraversal();
      return;
    }
    keepPageScroll(() => {
      processStep(state.traversalSteps[state.stepIndex]);
      state.stepIndex++;
      updateStats();
    });
    traversalTimer = setTimeout(runTraversalStep, getSpeedMs());
  }

  function finishTraversal() {
    const answer = state.output.join(" → ");
    keepPageScroll(() => {
      if (dom.traversalAnswer) dom.traversalAnswer.textContent = answer;
      appendToLogEntry(state.activeTraverseLog, `Answer: ${answer}`);
    });
    state.activeTraverseLog = null;
    stopTraversal();
    showAchievement("Done", "Traversal complete!");
    playSound("complete");
    setMascotMsg("complete");
    dom.learningTip.textContent = `Tip: ${TIPS[Math.floor(Math.random() * TIPS.length)]}`;
  }

  function startTraversal() {
    if (!state.rootId || state.traversing || state.autoBuilding) return;
    stopTraversal();
    lockPageScroll();
    clearNodeHighlights();
    state.output = [];
    state.visitedCount = 0;
    state.stepIndex = 0;
    dom.sequenceChips.innerHTML = "";
    if (dom.traversalAnswer) dom.traversalAnswer.textContent = "";
    if (dom.sequenceTrack) dom.sequenceTrack.scrollLeft = 0;
    state.activeTraverseLog = addDecisionEntry("traverse", "Preorder traversal", [
      "Visit root, then left subtree, then right subtree.",
    ]);
    dom.edgesGroup.querySelectorAll(".edge").forEach((e) => e.classList.remove("active"));

    state.traversalSteps = buildTraversalSteps();
    state.traversing = true;
    updateControlLock();
    playSound("chime");
    setMascotMsg("traverse");
    runTraversalStep();
  }

  function resetTraversal() {
    state.activeTraverseLog = null;
    stopTraversal();
    state.output = [];
    state.visitedCount = 0;
    state.stepIndex = 0;
    dom.sequenceChips.innerHTML = "";
    if (dom.traversalAnswer) dom.traversalAnswer.textContent = "";
    clearNodeHighlights();
    dom.edgesGroup.querySelectorAll(".edge").forEach((e) => e.classList.remove("active"));
    clearStackVisual();
    highlightPseudocode(-1);
    renderTree();
    updateStats();
    playSound("soft");
  }

  function clearStackVisual() {
    dom.recursionStack.innerHTML = '<span class="stack-empty">Stack is empty — start a traversal!</span>';
  }

  function togglePause() {
    if (!state.traversing) return;
    state.paused = !state.paused;
    dom.btnPause.textContent = state.paused ? "Resume" : "Pause";
    if (state.paused) {
      setMascotMsg("pause");
      clearTimeout(traversalTimer);
    } else {
      runTraversalStep();
    }
  }

  // ─── Background canvas animation ─────────────────────────
  const bgParticles = [];

  function initBgParticles() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    bgParticles.length = 0;
    const types = ["cloud", "star", "heart", "bubble", "sparkle"];
    for (let i = 0; i < 35; i++) {
      bgParticles.push({
        x: Math.random() * w,
        y: Math.random() * h,
        vx: (Math.random() - 0.5) * 0.3,
        vy: (Math.random() - 0.5) * 0.25,
        size: 4 + Math.random() * 12,
        type: types[Math.floor(Math.random() * types.length)],
        alpha: 0.2 + Math.random() * 0.4,
        phase: Math.random() * Math.PI * 2,
      });
    }
  }

  function drawBg() {
    const canvas = dom.bgCanvas;
    const ctx = canvas.getContext("2d");
    const w = (canvas.width = window.innerWidth);
    const h = (canvas.height = window.innerHeight);

    ctx.clearRect(0, 0, w, h);
    const night = state.night;

    bgParticles.forEach((p) => {
      p.x += p.vx;
      p.y += p.vy + Math.sin(Date.now() / 2000 + p.phase) * 0.15;
      if (p.x < -20) p.x = w + 20;
      if (p.x > w + 20) p.x = -20;
      if (p.y < -20) p.y = h + 20;
      if (p.y > h + 20) p.y = -20;

      ctx.globalAlpha = p.alpha * (night ? 0.7 : 1);
      ctx.beginPath();

      switch (p.type) {
        case "cloud":
          ctx.fillStyle = night ? "#4a4568" : "#ffffff";
          ctx.ellipse(p.x, p.y, p.size * 1.5, p.size * 0.8, 0, 0, Math.PI * 2);
          ctx.fill();
          break;
        case "star":
          ctx.fillStyle = night ? "#fff9c4" : "#ffe082";
          drawStar(ctx, p.x, p.y, 5, p.size, p.size / 2);
          ctx.fill();
          break;
        case "heart":
          ctx.fillStyle = night ? "#ff8fab" : "#ffb3c6";
          drawHeart(ctx, p.x, p.y, p.size);
          ctx.fill();
          break;
        case "bubble":
          ctx.strokeStyle = night ? "#8fd4ff55" : "#bde8ff88";
          ctx.lineWidth = 2;
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.stroke();
          break;
        default:
          ctx.fillStyle = night ? "#e2d4ff" : "#fff0f5";
          ctx.arc(p.x, p.y, p.size * 0.4, 0, Math.PI * 2);
          ctx.fill();
      }
    });

    ctx.globalAlpha = 1;
    bgAnimId = requestAnimationFrame(drawBg);
  }

  function drawStar(ctx, cx, cy, spikes, outer, inner) {
    let rot = (Math.PI / 2) * 3;
    const step = Math.PI / spikes;
    ctx.beginPath();
    ctx.moveTo(cx, cy - outer);
    for (let i = 0; i < spikes; i++) {
      ctx.lineTo(cx + Math.cos(rot) * outer, cy + Math.sin(rot) * outer);
      rot += step;
      ctx.lineTo(cx + Math.cos(rot) * inner, cy + Math.sin(rot) * inner);
      rot += step;
    }
    ctx.closePath();
  }

  function drawHeart(ctx, x, y, size) {
    ctx.beginPath();
    const topCurveHeight = size * 0.3;
    ctx.moveTo(x, y + topCurveHeight);
    ctx.bezierCurveTo(x, y, x - size / 2, y, x - size / 2, y + topCurveHeight);
    ctx.bezierCurveTo(x - size / 2, y + (size + topCurveHeight) / 2, x, y + (size + topCurveHeight) / 1.2, x, y + size);
    ctx.bezierCurveTo(x, y + (size + topCurveHeight) / 1.2, x + size / 2, y + (size + topCurveHeight) / 2, x + size / 2, y + topCurveHeight);
    ctx.bezierCurveTo(x + size / 2, y, x, y, x, y + topCurveHeight);
    ctx.closePath();
  }

  // ─── Event wiring ────────────────────────────────────────
  function openSheet(sheetEl) {
    if (!sheetEl) return;
    closeAllSheets();
    sheetEl.classList.remove("hidden");
    dom.sheetBackdrop?.classList.remove("hidden");
  }

  function closeAllSheets() {
    [dom.builderSheet, dom.statsSheet, dom.learnSheet].forEach((sheet) => {
      if (sheet) sheet.classList.add("hidden");
    });
    dom.sheetBackdrop?.classList.add("hidden");
  }

  function bindEvents() {
    dom.btnOpenBuilder?.addEventListener("click", () => openSheet(dom.builderSheet));
    dom.btnOpenStats?.addEventListener("click", () => openSheet(dom.statsSheet));
    dom.btnOpenLearn?.addEventListener("click", () => openSheet(dom.learnSheet));
    dom.sheetBackdrop?.addEventListener("click", closeAllSheets);
    document.querySelectorAll("[data-close-sheet]").forEach((btn) => {
      btn.addEventListener("click", closeAllSheets);
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") closeAllSheets();
    });

    dom.btnLoadPreset.addEventListener("click", () => {
      if (dom.treePreset.value) loadPreset(dom.treePreset.value);
    });
    dom.treePreset.addEventListener("change", () => {
      if (dom.treePreset.value) loadPreset(dom.treePreset.value);
    });
    dom.btnGenerate.addEventListener("click", generateRandomTree);
    dom.btnTraverse.addEventListener("click", startTraversal);
    dom.btnPause.addEventListener("click", togglePause);
    dom.btnReset.addEventListener("click", resetTraversal);
    dom.btnClear.addEventListener("click", clearTree);
    dom.btnAdd.addEventListener("click", addNode);
    dom.btnEdit.addEventListener("click", editNode);
    dom.btnDelete.addEventListener("click", deleteNode);
    dom.btnAutoBuild.addEventListener("click", startAutoBuild);
    dom.btnAutoBuildStop.addEventListener("click", stopAutoBuild);
    dom.btnFillPreset.addEventListener("click", fillAutoBuildFromPreset);
    dom.btnClearLog.addEventListener("click", () => {
      clearDecisionLog();
      playSound("soft");
    });
    dom.speedRange.addEventListener("input", getSpeedMs);

    dom.onboardClose.addEventListener("click", () => {
      dom.onboarding.classList.add("hidden");
      localStorage.setItem("blossom-onboarded", "1");
      playSound("chime");
    });

    dom.themeToggle.addEventListener("click", () => {
      state.night = !state.night;
      document.body.classList.toggle("night", state.night);
      playSound("soft");
    });

    dom.soundToggle.addEventListener("click", () => {
      state.soundOn = !state.soundOn;
      dom.soundToggle.setAttribute("aria-pressed", state.soundOn);
      dom.soundToggle.textContent = state.soundOn ? "Sound" : "Muted";
    });

    let resizeTimer;
    window.addEventListener("resize", () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        initBgParticles();
        renderTree();
      }, 150);
    });
  }

  // ─── Init ────────────────────────────────────────────────
  function init() {
    if (!localStorage.getItem("blossom-onboarded")) {
      dom.onboarding.classList.remove("hidden");
    } else {
      dom.onboarding.classList.add("hidden");
    }

    dom.learningTip.textContent = `Tip: ${TIPS[0]}`;
    state.gradientId = localStorage.getItem("blossom-gradient") || "blossom";
    if (!GRADIENT_PRESETS[state.gradientId]) state.gradientId = "blossom";
    initGradientSwatches();
    initPseudocode();
    bindEvents();
    updateControlLock();
    initBgParticles();
    drawBg();
    updateStats();
    setMascotMsg("idle");

    if (!countNodes()) {
      loadPreset(dom.treePreset.value || "classic");
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
