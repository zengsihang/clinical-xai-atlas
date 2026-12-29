/* Clinical XAI Visual Atlas — Large-Font Minimalist Interactive Engine */
(function () {
  "use strict";

  const ATLAS = window.CLINICAL_XAI_ATLAS;
  if (!ATLAS) return;

  const itemsById = Object.fromEntries(ATLAS.items.map((it) => [it.id, it]));
  const catsByName = Object.fromEntries(ATLAS.categories.map((c) => [c.name, c]));

  const state = {
    view: "explore",
    selectedId: "shap-beeswarm",
    activeStep: 0,
    depth: "guide", // 'guide' | 'technical'
    showCallouts: true,
    showReference: false,
    search: "",
    filterCategory: "ALL",
    compareCategory: "Feature Attribution",
    comparePresetId: "imaging-spatial",
    compareSlots: ["grad-cam-saliency-map", "attention-heatmap", "segmentation-mask"],
  };

  function el(id) { return document.getElementById(id); }

  function esc(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function catMeta(name) {
    return catsByName[name] || {
      color: "#3C4854", accent: "#94C7C2", bar: "#C6EAE6", bg: "#E0F6F4", border: "#CBE8E5", shortName: name,
    };
  }

  function applyUrlParams() {
    const p = new URLSearchParams(window.location.search);
    if (["explore", "compare", "taxonomy"].includes(p.get("view"))) state.view = p.get("view");
    if (p.get("item") && itemsById[p.get("item")]) state.selectedId = p.get("item");
    if (p.get("step") !== null && !Number.isNaN(Number(p.get("step")))) state.activeStep = Math.max(0, Number(p.get("step")));
    if (["guide", "technical"].includes(p.get("depth"))) state.depth = p.get("depth");
    if (p.get("callouts") === "0") state.showCallouts = false;
    if (p.get("ref") === "1") state.showReference = true;
    const preset = p.get("preset");
    if (preset) {
      const found = ATLAS.presets.find((pr) => pr.id === preset);
      if (found) {
        state.comparePresetId = found.id;
        state.compareCategory = found.category;
        state.compareSlots = [...found.items];
      }
    }
  }

  function setView(v) {
    state.view = v;
    document.querySelectorAll(".mode-tab").forEach((b) => {
      const on = b.dataset.view === v;
      b.classList.toggle("active", on);
      b.setAttribute("aria-selected", on ? "true" : "false");
    });
    document.querySelectorAll(".view").forEach((s) => s.classList.toggle("active", s.id === `view-${v}`));
    if (v === "explore") renderExplore();
    if (v === "compare") renderCompare();
    if (v === "taxonomy") renderTaxonomy();
  }

  // ── VIEW 1: EXPLORE SINGLE VISUAL ──
  function renderCategorySelect() {
    const sel = el("catFilterSelect");
    const opts = [`<option value="ALL" ${state.filterCategory === "ALL" ? "selected" : ""}>All categories</option>`];
    for (const c of ATLAS.categories) {
      opts.push(`<option value="${esc(c.name)}" ${state.filterCategory === c.name ? "selected" : ""}>${esc(c.shortName)}</option>`);
    }
    sel.innerHTML = opts.join("");
  }

  function renderNavList() {
    const q = state.search.trim().toLowerCase();
    const filtered = ATLAS.items.filter((it) => {
      if (state.filterCategory !== "ALL" && it.category !== state.filterCategory) return false;
      if (!q) return true;
      return it.name.toLowerCase().includes(q) || it.category.toLowerCase().includes(q) || it.keyQuestion.toLowerCase().includes(q);
    });

    const list = el("navList");
    if (!filtered.length) {
      list.innerHTML = `<div style="padding:14px 10px;color:#84919e;font-size:13px;">No matches.</div>`;
      return;
    }

    list.innerHTML = filtered
      .map((it) => {
        const cm = catMeta(it.category);
        const active = it.id === state.selectedId;
        const bgStyle = active ? `style="background:${cm.bg}"` : "";
        return `
          <button class="nav-item" ${bgStyle} data-id="${it.id}">
            <span class="nav-dot" style="background:${cm.accent}"></span>
            <span class="nav-name">${esc(it.name)}</span>
          </button>`;
      })
      .join("");

    list.querySelectorAll(".nav-item").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.selectedId = btn.dataset.id;
        state.activeStep = 0;
        state.showReference = false;
        renderNavList();
        renderExploreDetail();
      });
    });
  }

  function renderExplore() {
    renderCategorySelect();
    renderNavList();
    renderExploreDetail();
  }

  function renderExploreDetail() {
    const it = itemsById[state.selectedId] || ATLAS.items[0];
    const cm = catMeta(it.category);
    if (state.activeStep >= it.steps.length) state.activeStep = 0;

    const tag = el("stageCatTag");
    tag.textContent = it.categoryShort;
    tag.style.background = cm.bg;
    tag.style.color = cm.color;
    el("stageTitle").textContent = it.name;

    const pinsBtn = el("toggleCalloutsBtn");
    pinsBtn.classList.toggle("hidden", !it.hasPins);
    pinsBtn.classList.toggle("active-soft", state.showCallouts);
    pinsBtn.textContent = state.showCallouts ? "Pins: On" : "Pins: Off";

    const refBtn = el("toggleRefBtn");
    const refCard = el("refSideCard");
    if (it.isImaging && it.referenceImage) {
      refBtn.classList.remove("hidden");
      refBtn.classList.toggle("active-soft", state.showReference);
      refBtn.textContent = state.showReference ? "Hide reference" : "Reference";
      el("refImg").src = it.referenceImage;
      refCard.classList.toggle("hidden", !state.showReference);
    } else {
      refBtn.classList.add("hidden");
      refCard.classList.add("hidden");
    }

    const img = el("stageImg");
    img.src = it.image;
    img.alt = it.name;

    const pinLayer = el("pinLayer");
    if (it.hasPins && state.showCallouts) {
      pinLayer.innerHTML = it.steps
        .map((st, idx) => {
          if (!st.pin) return "";
          const active = idx === state.activeStep ? "active" : "";
          return `<button class="callout-pin ${active}" style="left:${st.pin.x}%;top:${st.pin.y}%;" data-step="${idx}" title="${esc(st.title)}">${idx + 1}</button>`;
        })
        .join("");

      pinLayer.querySelectorAll(".callout-pin").forEach((b) => {
        b.addEventListener("click", (e) => {
          e.stopPropagation();
          state.activeStep = Number(b.dataset.step);
          renderExploreDetail();
        });
      });
    } else {
      pinLayer.innerHTML = "";
    }

    const cmpBtn = el("openCompareBtn");
    cmpBtn.style.background = cm.bg;
    cmpBtn.style.color = cm.color;

    const qBox = el("clinicalQuestionBox");
    qBox.style.background = cm.bg;
    el("cqLabel").style.color = cm.color;
    el("clinicalQuestionText").textContent = it.keyQuestion;

    // Toggle between clean Guided Steps vs Technical Details
    el("depthControl").querySelectorAll(".sw-btn").forEach((b) => b.classList.toggle("active", b.dataset.depth === state.depth));
    const isGuide = state.depth === "guide";
    el("guideModeLabel").textContent = isGuide ? "How to Read" : "Plain & Technical Details";
    el("stepsList").classList.toggle("hidden", !isGuide);
    el("detailsPanel").classList.toggle("hidden", isGuide);

    el("stepsList").innerHTML = it.steps
      .map((st, idx) => `
        <button class="step-row ${idx === state.activeStep ? "active" : ""}" data-step="${idx}">
          <span class="step-badge">${idx + 1}</span>
          <div>
            <div class="step-title">${esc(st.title)}</div>
            <div class="step-detail">${esc(st.detail)}</div>
          </div>
        </button>`)
      .join("");

    el("stepsList").querySelectorAll(".step-row").forEach((row) => {
      row.addEventListener("click", () => {
        state.activeStep = Number(row.dataset.step);
        renderExploreDetail();
      });
    });

    el("plainCopy").textContent = it.plainExplanation;
    el("techCopy").textContent = it.technicalExplanation;
    el("openQuizBtn").classList.toggle("hidden", !it.quiz);
    el("pitfallText").textContent = it.commonPitfall;
  }

  // ── VIEW 2: COMPARE WITHIN CATEGORY ──
  function renderCompare() {
    const catSel = el("compareCategorySelect");
    catSel.innerHTML = ATLAS.categories
      .map((c) => `<option value="${esc(c.name)}" ${c.name === state.compareCategory ? "selected" : ""}>${esc(c.shortName)}</option>`)
      .join("");

    el("presetPills").innerHTML = ATLAS.presets
      .map((pr) => {
        const cm = catMeta(pr.category);
        const active = state.comparePresetId === pr.id;
        const style = active ? `style="background:${cm.bg};color:${cm.color}"` : "";
        return `
          <button class="preset-pill" ${style} data-preset="${pr.id}">
            <span class="preset-dot" style="background:${cm.accent}"></span>
            ${esc(pr.title)}
          </button>`;
      })
      .join("");

    el("presetPills").querySelectorAll(".preset-pill").forEach((b) => {
      b.addEventListener("click", () => {
        const pr = ATLAS.presets.find((x) => x.id === b.dataset.preset);
        if (!pr) return;
        state.comparePresetId = pr.id;
        state.compareCategory = pr.category;
        state.compareSlots = [...pr.items];
        renderCompare();
      });
    });

    const catItems = ATLAS.items.filter((x) => x.category === state.compareCategory);
    const slots = state.compareSlots.filter((id) => itemsById[id] && itemsById[id].category === state.compareCategory);
    while (slots.length < 3 && slots.length < catItems.length) {
      const next = catItems.find((x) => !slots.includes(x.id));
      if (!next) break;
      slots.push(next.id);
    }
    state.compareSlots = slots.slice(0, 3);

    const activeItems = state.compareSlots.map((id) => itemsById[id]).filter(Boolean);
    const cm = catMeta(state.compareCategory);
    const preset = ATLAS.presets.find((x) => x.id === state.comparePresetId);

    const badge = el("compareCatBadge");
    badge.textContent = cm.shortName;
    badge.style.background = cm.bg;
    badge.style.color = cm.color;
    el("compareHeadline").textContent = preset ? preset.headline : `Comparing ${cm.shortName}`;

    const letters = ["A", "B", "C"];
    const grid = el("compareCardsGrid");
    grid.className = `compare-grid cols-${activeItems.length}`;
    grid.innerHTML = activeItems
      .map((it, idx) => {
        const opts = catItems
          .map((opt) => `<option value="${opt.id}" ${opt.id === it.id ? "selected" : ""}>${esc(opt.name)}</option>`)
          .join("");
        const imgSrc = it.compareImage || it.image;
        return `
          <div class="compare-panel">
            <div class="compare-panel-head" style="background:${cm.bg}">
              <span class="panel-tag" style="color:${cm.color}">${letters[idx]}</span>
              <select class="panel-select" data-slot="${idx}" aria-label="Panel ${letters[idx]}">${opts}</select>
            </div>
            <div class="compare-img-stage">
              <img src="${imgSrc}" alt="${esc(it.name)}" data-title="${esc(it.name)}" />
            </div>
          </div>`;
      })
      .join("");

    grid.querySelectorAll(".panel-select").forEach((s) => {
      s.addEventListener("change", () => {
        state.comparePresetId = null;
        state.compareSlots[Number(s.dataset.slot)] = s.value;
        renderCompare();
      });
    });

    grid.querySelectorAll(".compare-img-stage img").forEach((img) => {
      img.addEventListener("click", () => openLightbox(img.src, img.dataset.title));
    });

    const headers = activeItems.map((it, idx) => `<th>${letters[idx]}. ${esc(it.name)}</th>`).join("");
    const rows = [
      { dim: "Shows", cls: "", vals: activeItems.map((it) => it.comparison.mechanism) },
      { dim: "Question", cls: "", vals: activeItems.map((it) => it.keyQuestion) },
      { dim: "Pitfall", cls: "pitfall-row", vals: activeItems.map((it) => it.commonPitfall) },
    ];

    el("compareMatrix").innerHTML = `
      <thead><tr><th class="dim-col"></th>${headers}</tr></thead>
      <tbody>
        ${rows.map((r) => `<tr class="${r.cls}"><td class="dim-col">${r.dim}</td>${r.vals.map((v) => `<td>${esc(v)}</td>`).join("")}</tr>`).join("")}
      </tbody>`;

    el("sharedGuardrailText").textContent = preset ? preset.sharedGuardrail : cm.guardrail;
  }

  // ── VIEW 3: OVERVIEW ──
  function renderTaxonomy() {
    el("categoryOverviewGrid").innerHTML = ATLAS.categories
      .map(
        (c) => `
        <div class="ov-card" style="background:${c.bg}">
          <div class="ov-pct" style="color:${c.color}">${c.corpusPct.toFixed(1)}%</div>
          <div class="ov-name">${esc(c.shortName)}</div>
          <div class="ov-desc">${esc(c.plain)}</div>
          <div class="ov-actions">
            <button class="ov-btn" data-open-cat="${esc(c.name)}">Explore</button>
            <button class="ov-btn" data-cmp-cat="${esc(c.name)}">Compare</button>
          </div>
        </div>`
      )
      .join("");

    el("categoryOverviewGrid").querySelectorAll("[data-open-cat]").forEach((b) => {
      b.addEventListener("click", () => {
        state.filterCategory = b.dataset.openCat;
        const first = ATLAS.items.find((x) => x.category === state.filterCategory);
        if (first) state.selectedId = first.id;
        state.activeStep = 0;
        setView("explore");
      });
    });

    el("categoryOverviewGrid").querySelectorAll("[data-cmp-cat]").forEach((b) => {
      b.addEventListener("click", () => {
        state.comparePresetId = null;
        state.compareCategory = b.dataset.cmpCat;
        state.compareSlots = ATLAS.items.filter((x) => x.category === state.compareCategory).slice(0, 3).map((x) => x.id);
        setView("compare");
      });
    });

    el("datasetCardsGrid").innerHTML = ATLAS.datasets
      .map(
        (ds) => `
        <div class="ds-card">
          <div class="eyebrow">${esc(ds.modality)}</div>
          <div class="ds-title">${esc(ds.title)}</div>
          <div class="ds-sub">${esc(ds.sampleSize)}</div>
          <div class="ds-body">${esc(ds.summary)}</div>
        </div>`
      )
      .join("");
  }

  // ── MODALS ──
  function openLightbox(src, title) {
    el("lightboxImg").src = src;
    el("lightboxTitle").textContent = title || "";
    el("lightboxModal").classList.remove("hidden");
  }

  function openQuiz(it) {
    if (!it.quiz) return;
    el("quizTitle").textContent = `Concept Check: ${it.name}`;
    el("quizPrompt").textContent = it.quiz.prompt;
    const fb = el("quizFeedback");
    fb.classList.add("hidden");
    const box = el("quizOptions");
    box.innerHTML = it.quiz.options.map((o, i) => `<button class="quiz-opt" data-i="${i}">${esc(o)}</button>`).join("");
    box.querySelectorAll(".quiz-opt").forEach((b) => {
      b.addEventListener("click", () => {
        const pick = Number(b.dataset.i);
        box.querySelectorAll(".quiz-opt").forEach((opt, i) => {
          opt.disabled = true;
          if (i === it.quiz.correct) opt.classList.add("correct");
          else if (i === pick) opt.classList.add("wrong");
        });
        fb.classList.remove("hidden");
        fb.innerHTML = `<strong>${pick === it.quiz.correct ? "Correct:" : "Takeaway:"}</strong> ${esc(it.quiz.explanation)}`;
      });
    });
    el("quizModal").classList.remove("hidden");
  }

  function bindEvents() {
    document.querySelectorAll(".mode-tab").forEach((b) => b.addEventListener("click", () => setView(b.dataset.view)));
    el("searchInput").addEventListener("input", (e) => { state.search = e.target.value; renderNavList(); });
    el("catFilterSelect").addEventListener("change", (e) => { state.filterCategory = e.target.value; renderNavList(); });
    el("toggleCalloutsBtn").addEventListener("click", () => { state.showCallouts = !state.showCallouts; renderExploreDetail(); });
    el("toggleRefBtn").addEventListener("click", () => { state.showReference = !state.showReference; renderExploreDetail(); });
    el("zoomBtn").addEventListener("click", () => { const it = itemsById[state.selectedId]; openLightbox(it.image, it.name); });
    el("stageImg").addEventListener("click", () => { const it = itemsById[state.selectedId]; openLightbox(it.image, it.name); });

    el("depthControl").querySelectorAll(".sw-btn").forEach((b) => {
      b.addEventListener("click", () => { state.depth = b.dataset.depth; renderExploreDetail(); });
    });

    el("openCompareBtn").addEventListener("click", () => {
      const it = itemsById[state.selectedId];
      const match = ATLAS.presets.find((pr) => pr.items.includes(it.id));
      if (match) {
        state.comparePresetId = match.id;
        state.compareCategory = match.category;
        state.compareSlots = [...match.items];
      } else {
        state.comparePresetId = null;
        state.compareCategory = it.category;
        const others = ATLAS.items.filter((x) => x.category === it.category && x.id !== it.id).map((x) => x.id);
        state.compareSlots = [it.id, ...others].slice(0, 3);
      }
      setView("compare");
    });

    el("openQuizBtn").addEventListener("click", () => openQuiz(itemsById[state.selectedId]));
    el("compareCategorySelect").addEventListener("change", (e) => {
      state.comparePresetId = null;
      state.compareCategory = e.target.value;
      state.compareSlots = ATLAS.items.filter((x) => x.category === state.compareCategory).slice(0, 3).map((x) => x.id);
      renderCompare();
    });

    el("closeLightboxBtn").addEventListener("click", () => el("lightboxModal").classList.add("hidden"));
    el("lightboxModal").addEventListener("click", (e) => { if (e.target === el("lightboxModal")) el("lightboxModal").classList.add("hidden"); });
    el("closeQuizBtn").addEventListener("click", () => el("quizModal").classList.add("hidden"));
    el("quizModal").addEventListener("click", (e) => { if (e.target === el("quizModal")) el("quizModal").classList.add("hidden"); });
  }

  applyUrlParams();
  bindEvents();
  setView(state.view);
})();
