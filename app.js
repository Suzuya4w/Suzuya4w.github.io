(() => {
  "use strict";

  const GITHUB_USER = "Suzuya4w";
  const CACHE_KEY = "suzu_gh_telemetry_v4";
  const CACHE_TTL_MS = 5 * 60 * 1000;
  const BOOT_SEEN_KEY = "suzu_boot_seen_v5";

  // Repos to hide from auto-rendered cards & telemetry (lowercase names)
  const HIDDEN_REPOS = new Set([
    `${GITHUB_USER.toLowerCase()}.github.io`,
  ]);

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  /* ========================================================================
     TOAST HELPER
     ======================================================================== */
  let toastTimer = null;
  function showToast(message) {
    const el = $("#toast");
    if (!el) return;
    el.textContent = message;
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      el.hidden = true;
    }, 2400);
  }

  /* ========================================================================
     1. MINIMALIST SUZUYA4W SIGNATURE PRELOADER + BRIEF TEXT FLICKER
     ======================================================================== */
  const bootScreen = $("#boot-screen");
  const bootWordmark = $("#boot-wordmark");
  const bootPercent = $("#boot-percent");
  const bootBarFill = $("#boot-bar-fill");
  const bootSkipBtn = $("#boot-skip-btn");
  const heroTitleEl = $("#hero-title");

  const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");

  function playHeroTitleEntrance() {
    if (!heroTitleEl || reducedMotionQuery.matches) return;
    heroTitleEl.classList.remove("is-entering");
    void heroTitleEl.offsetWidth;
    heroTitleEl.classList.add("is-entering");
  }

  function triggerTextFlicker(el) {
    if (!el || reducedMotionQuery.matches) return;
    el.classList.remove("is-flickering");
    void el.offsetWidth;
    el.classList.add("is-flickering");
    el.addEventListener(
      "animationend",
      () => el.classList.remove("is-flickering"),
      { once: true }
    );
  }

  let bootRaf = null;
  let bootFinishTimer = null;

  function finishBoot(immediate = false) {
    if (!bootScreen) return;
    cancelAnimationFrame(bootRaf);
    clearTimeout(bootFinishTimer);
    try {
      sessionStorage.setItem(BOOT_SEEN_KEY, "1");
    } catch (_) {}

    if (immediate) {
      bootScreen.classList.add("is-hidden");
      bootScreen.classList.remove("is-opening");
      return;
    }

    bootScreen.classList.add("is-opening");
    setTimeout(() => playHeroTitleEntrance(), 160);
    bootFinishTimer = setTimeout(() => {
      bootScreen.classList.add("is-hidden");
      bootScreen.classList.remove("is-opening");
    }, 640);
  }

  function resetBootChars() {
    $$(".boot-outline-text").forEach((ch) => {
      ch.style.animation = "none";
      void ch.getBoundingClientRect();
      ch.style.animation = "";
    });
  }

  function runBootSequence(force = false) {
    if (!bootScreen) return;
    let alreadySeen = false;
    try {
      alreadySeen = sessionStorage.getItem(BOOT_SEEN_KEY) === "1";
    } catch (_) {}

    if (!force && (alreadySeen || reducedMotionQuery.matches)) {
      finishBoot(true);
      return;
    }

    cancelAnimationFrame(bootRaf);
    clearTimeout(bootFinishTimer);
    bootScreen.classList.remove("is-hidden", "is-opening");
    resetBootChars();

    const durationMs = 1350;
    const startTime = performance.now();
    let didBootFlicker = false;

    function tick(now) {
      const t = Math.min(1, (now - startTime) / durationMs);
      const eased = 1 - Math.pow(1 - t, 2.4);
      const pct = Math.min(100, Math.round(eased * 100));

      if (bootPercent) bootPercent.textContent = `${String(pct).padStart(3, "0")}%`;
      if (bootBarFill) bootBarFill.style.width = `${pct}%`;

      if (!didBootFlicker && pct >= 86) {
        didBootFlicker = true;
        triggerTextFlicker(bootWordmark);
      }

      if (t < 1) {
        bootRaf = requestAnimationFrame(tick);
      } else {
        bootFinishTimer = setTimeout(() => finishBoot(false), 200);
      }
    }

    bootRaf = requestAnimationFrame(tick);
  }

  bootSkipBtn?.addEventListener("click", () => finishBoot(false));
  $("#replay-boot-btn")?.addEventListener("click", () => runBootSequence(true));

  /* ========================================================================
     2. SCROLL REVEALS + BRIEF FLICKER ON SECTION TITLES WHEN SCROLLED INTO VIEW
     ======================================================================== */
  const sectionTitles = $$(".section-title");
  if (sectionTitles.length > 0 && "IntersectionObserver" in window && !reducedMotionQuery.matches) {
    const lastFlickerByEl = new WeakMap();
    const titleObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const el = entry.target;
          const now = performance.now();
          const last = lastFlickerByEl.get(el) || 0;
          if (now - last > 900) {
            lastFlickerByEl.set(el, now);
            setTimeout(() => triggerTextFlicker(el), 160);
          }
        });
      },
      { threshold: 0.35 }
    );
    sectionTitles.forEach((el) => titleObserver.observe(el));
  }

  const revealItems = $$(".reveal-item");
  let revealObserver = null;
  if ("IntersectionObserver" in window && !reducedMotionQuery.matches) {
    revealObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            revealObserver.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -30px 0px" }
    );
    revealItems.forEach((el, idx) => {
      el.style.transitionDelay = `${Math.min(idx * 55, 220)}ms`;
      revealObserver.observe(el);
    });
  } else {
    revealItems.forEach((el) => el.classList.add("is-visible"));
  }

  /* ========================================================================
     3. INTERACTIVE 3D WIREFRAME VIEWPORT ENGINE (PURE CANVAS 3D)
     ======================================================================== */
  class Blueprint3DEngine {
    constructor(canvas, container) {
      this.canvas = canvas;
      this.container = container;
      this.ctx = canvas.getContext("2d");

      this.width = 600;
      this.height = 540;
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);

      this.yaw = 0.55;
      this.pitch = 0.30;
      this.dragYawOffset = 0;
      this.dragPitchOffset = 0;
      this.mouseNormX = 0;
      this.mouseNormY = 0;
      this.panX = 0;
      this.panY = 0;

      this.isDragging = false;
      this.lastPointerX = 0;
      this.lastPointerY = 0;
      this.autoSpin = 0;

      this.currentModelKey = "cube";
      this.models = {
        cube: this.buildTacticalCube(),
        octa: this.buildRadarOctahedron(),
        torus: this.buildTorusArray(),
      };

      this.hudAngles = $("#hud-angles");
      this.hudFps = $("#hud-fps");
      this.hudCursor = $("#hud-cursor");
      this.fpsFrames = 0;
      this.fpsLastCheck = performance.now();
      this.lastFrameTime = performance.now();

      this.bindEvents();
      this.resize();
      requestAnimationFrame((t) => this.loop(t));
    }

    setModel(key) {
      if (!this.models[key]) return;
      this.currentModelKey = key;
      $$(".model-chip").forEach((btn) => {
        btn.classList.toggle("is-active", btn.dataset.model === key);
      });
      showToast(`3D MODEL · ${key.toUpperCase()}`);
    }

    buildTacticalCube() {
      const vertices = [];
      const edges = [];

      const o = 1.12;
      const outerStart = vertices.length;
      for (const x of [-o, o]) {
        for (const y of [-o, o]) {
          for (const z of [-o, o]) {
            vertices.push({ x, y, z, accent: false, outer: true });
          }
        }
      }
      const cubePairs = [
        [0, 1], [2, 3], [4, 5], [6, 7],
        [0, 2], [1, 3], [4, 6], [5, 7],
        [0, 4], [1, 5], [2, 6], [3, 7],
      ];
      cubePairs.forEach(([a, b]) => edges.push([outerStart + a, outerStart + b, "primary"]));

      const c = 0.56;
      const coreStart = vertices.length;
      for (const x of [-c, c]) {
        for (const y of [-c, c]) {
          for (const z of [-c, c]) {
            vertices.push({ x, y, z, accent: true, outer: false });
          }
        }
      }
      cubePairs.forEach(([a, b]) => edges.push([coreStart + a, coreStart + b, "acid"]));

      for (let i = 0; i < 8; i++) {
        edges.push([outerStart + i, coreStart + i, "muted"]);
      }

      const ringStart = vertices.length;
      const segs = 32;
      const r = 1.72;
      for (let i = 0; i < segs; i++) {
        const a = (i / segs) * Math.PI * 2;
        vertices.push({ x: Math.cos(a) * r, y: 0, z: Math.sin(a) * r, accent: i % 8 === 0 });
      }
      for (let i = 0; i < segs; i++) {
        edges.push([ringStart + i, ringStart + ((i + 1) % segs), "ring"]);
      }

      const axisStart = vertices.length;
      vertices.push({ x: 0, y: -1.55, z: 0, accent: true });
      vertices.push({ x: 0, y: 1.55, z: 0, accent: true });
      edges.push([axisStart, axisStart + 1, "acid"]);

      return { vertices, edges };
    }

    buildRadarOctahedron() {
      const vertices = [];
      const edges = [];

      const r = 1.46;
      const pts = [
        [0, r, 0], [0, -r, 0],
        [r, 0, 0], [-r, 0, 0],
        [0, 0, r], [0, 0, -r],
      ];
      const oStart = vertices.length;
      pts.forEach(([x, y, z]) => vertices.push({ x, y, z, accent: true, outer: true }));

      const octaPairs = [
        [0, 2], [0, 3], [0, 4], [0, 5],
        [1, 2], [1, 3], [1, 4], [1, 5],
        [2, 4], [4, 3], [3, 5], [5, 2],
      ];
      octaPairs.forEach(([a, b]) => edges.push([oStart + a, oStart + b, "primary"]));

      const ir = 0.64;
      const iStart = vertices.length;
      pts.forEach(([x, y, z]) => vertices.push({ x: (x / r) * ir, y: (y / r) * ir, z: (z / r) * ir, accent: true }));
      octaPairs.forEach(([a, b]) => edges.push([iStart + a, iStart + b, "acid"]));

      const segs = 32;
      const gr = 1.76;
      const ringA = vertices.length;
      for (let i = 0; i < segs; i++) {
        const a = (i / segs) * Math.PI * 2;
        vertices.push({ x: Math.cos(a) * gr, y: Math.sin(a) * gr * 0.25, z: Math.sin(a) * gr, accent: i % 8 === 0 });
      }
      for (let i = 0; i < segs; i++) {
        edges.push([ringA + i, ringA + ((i + 1) % segs), "ring"]);
      }

      const ringB = vertices.length;
      for (let i = 0; i < segs; i++) {
        const a = (i / segs) * Math.PI * 2;
        vertices.push({ x: Math.cos(a) * gr * 0.85, y: Math.sin(a) * gr * 0.85, z: 0, accent: false });
      }
      for (let i = 0; i < segs; i++) {
        edges.push([ringB + i, ringB + ((i + 1) % segs), "muted"]);
      }

      return { vertices, edges };
    }

    buildTorusArray() {
      const vertices = [];
      const edges = [];
      const majorSegs = 18;
      const minorSegs = 8;
      const R = 1.16;
      const r = 0.42;

      for (let i = 0; i < majorSegs; i++) {
        const u = (i / majorSegs) * Math.PI * 2;
        const cosU = Math.cos(u);
        const sinU = Math.sin(u);
        for (let j = 0; j < minorSegs; j++) {
          const v = (j / minorSegs) * Math.PI * 2;
          const x = (R + r * Math.cos(v)) * cosU;
          const y = r * Math.sin(v);
          const z = (R + r * Math.cos(v)) * sinU;
          vertices.push({ x, y, z, accent: i % 3 === 0 && j === 0, outer: j === 0 });
        }
      }

      for (let i = 0; i < majorSegs; i++) {
        const nextI = (i + 1) % majorSegs;
        for (let j = 0; j < minorSegs; j++) {
          const nextJ = (j + 1) % minorSegs;
          const idx = i * minorSegs + j;
          edges.push([idx, nextI * minorSegs + j, j === 0 ? "acid" : "primary"]);
          edges.push([idx, i * minorSegs + nextJ, "muted"]);
        }
      }

      const s = vertices.length;
      vertices.push({ x: 0, y: -1.35, z: 0, accent: true });
      vertices.push({ x: 0, y: 1.35, z: 0, accent: true });
      edges.push([s, s + 1, "acid"]);

      return { vertices, edges };
    }

    bindEvents() {
      window.addEventListener("pointermove", (e) => {
        const nx = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
        const ny = (e.clientY / Math.max(1, window.innerHeight)) * 2 - 1;
        this.mouseNormX = nx;
        this.mouseNormY = ny;

        if (this.hudCursor) {
          const px = String(Math.round(e.clientX)).padStart(4, "0");
          const py = String(Math.round(e.clientY)).padStart(4, "0");
          this.hudCursor.textContent = `${px}, ${py}`;
        }

        if (this.isDragging) {
          const dx = e.clientX - this.lastPointerX;
          const dy = e.clientY - this.lastPointerY;
          this.dragYawOffset += dx * 0.0085;
          this.dragPitchOffset = Math.max(-1.1, Math.min(1.1, this.dragPitchOffset + dy * 0.0075));
          this.lastPointerX = e.clientX;
          this.lastPointerY = e.clientY;
        }
      }, { passive: true });

      this.container.addEventListener("pointerdown", (e) => {
        if (e.target.closest("button")) return;
        this.isDragging = true;
        this.lastPointerX = e.clientX;
        this.lastPointerY = e.clientY;
      });

      window.addEventListener("pointerup", () => {
        this.isDragging = false;
      });

      $$(".model-chip").forEach((btn) => {
        btn.addEventListener("click", () => this.setModel(btn.dataset.model));
      });

      const ro = new ResizeObserver(() => this.resize());
      ro.observe(this.container);
    }

    resize() {
      const rect = this.container.getBoundingClientRect();
      this.width = Math.max(280, Math.floor(rect.width));
      this.height = Math.max(320, Math.floor(rect.height));
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.canvas.width = Math.floor(this.width * this.dpr);
      this.canvas.height = Math.floor(this.height * this.dpr);
      this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    }

    projectPoint(p, cosY, sinY, cosX, sinX, scale, cx, cy) {
      const x1 = p.x * cosY - p.z * sinY;
      const z1 = p.x * sinY + p.z * cosY;
      const y2 = p.y * cosX - z1 * sinX;
      const z2 = p.y * sinX + z1 * cosX;

      const camDist = 5.0;
      const perspective = camDist / (camDist - z2);
      return {
        sx: cx + x1 * scale * perspective,
        sy: cy + y2 * scale * perspective,
        z: z2,
        accent: p.accent,
        outer: p.outer,
      };
    }

    drawFloorReference(ctx, cosY, sinY, cosX, sinX, scale, cx, cy) {
      ctx.strokeStyle = "rgba(255, 255, 255, 0.055)";
      ctx.lineWidth = 1;
      const yFloor = 1.62;
      const half = 1.8;
      const step = 0.6;
      for (let g = -half; g <= half + 0.01; g += step) {
        const a = this.projectPoint({ x: g, y: yFloor, z: -half }, cosY, sinY, cosX, sinX, scale, cx, cy);
        const b = this.projectPoint({ x: g, y: yFloor, z: half }, cosY, sinY, cosX, sinX, scale, cx, cy);
        ctx.beginPath();
        ctx.moveTo(a.sx, a.sy);
        ctx.lineTo(b.sx, b.sy);
        ctx.stroke();

        const c = this.projectPoint({ x: -half, y: yFloor, z: g }, cosY, sinY, cosX, sinX, scale, cx, cy);
        const d = this.projectPoint({ x: half, y: yFloor, z: g }, cosY, sinY, cosX, sinX, scale, cx, cy);
        ctx.beginPath();
        ctx.moveTo(c.sx, c.sy);
        ctx.lineTo(d.sx, d.sy);
        ctx.stroke();
      }
    }

    loop(now) {
      const dt = Math.min(0.05, (now - this.lastFrameTime) / 1000);
      this.lastFrameTime = now;

      if (!this.isDragging) {
        this.autoSpin += dt * 0.24;
      }

      const targetYaw = this.autoSpin + this.mouseNormX * 1.15 + this.dragYawOffset;
      const targetPitch = 0.26 + this.mouseNormY * 0.62 + this.dragPitchOffset;
      const targetPanX = this.mouseNormX * 26;
      const targetPanY = this.mouseNormY * 14;

      const damp = 1 - Math.exp(-7.0 * dt);
      this.yaw += (targetYaw - this.yaw) * damp;
      this.pitch += (targetPitch - this.pitch) * damp;
      this.panX += (targetPanX - this.panX) * damp;
      this.panY += (targetPanY - this.panY) * damp;

      this.render();

      this.fpsFrames++;
      if (now - this.fpsLastCheck >= 350) {
        const fps = Math.round((this.fpsFrames * 1000) / (now - this.fpsLastCheck));
        if (this.hudFps) this.hudFps.textContent = `${Math.min(144, fps)} FPS`;
        this.fpsFrames = 0;
        this.fpsLastCheck = now;
      }
      if (this.hudAngles) {
        const yawDeg = (((this.yaw * 180) / Math.PI) % 360 + 360) % 360;
        const pitchDeg = (this.pitch * 180) / Math.PI;
        const pSign = pitchDeg >= 0 ? "+" : "-";
        this.hudAngles.textContent = `${yawDeg.toFixed(1).padStart(5, "0")}° · ${pSign}${Math.abs(pitchDeg).toFixed(1).padStart(4, "0")}°`;
      }

      requestAnimationFrame((t) => this.loop(t));
    }

    render() {
      const ctx = this.ctx;
      const w = this.width;
      const h = this.height;
      ctx.clearRect(0, 0, w, h);

      const cx = w * 0.5 + this.panX;
      const cy = h * 0.5 + this.panY;
      const scale = Math.min(w, h) * 0.215;

      const cosY = Math.cos(this.yaw);
      const sinY = Math.sin(this.yaw);
      const cosX = Math.cos(this.pitch);
      const sinX = Math.sin(this.pitch);

      this.drawFloorReference(ctx, cosY, sinY, cosX, sinX, scale, cx, cy);

      const model = this.models[this.currentModelKey];
      const projected = model.vertices.map((v) =>
        this.projectPoint(v, cosY, sinY, cosX, sinX, scale, cx, cy)
      );

      const sortedEdges = model.edges
        .map(([i, j, style]) => {
          const a = projected[i];
          const b = projected[j];
          return { a, b, style, depth: (a.z + b.z) * 0.5 };
        })
        .sort((e1, e2) => e1.depth - e2.depth);

      for (const edge of sortedEdges) {
        const depthAlpha = Math.max(0.20, Math.min(1, (edge.depth + 2.2) / 3.8));
        ctx.beginPath();
        ctx.moveTo(edge.a.sx, edge.a.sy);
        ctx.lineTo(edge.b.sx, edge.b.sy);

        if (edge.style === "acid") {
          ctx.strokeStyle = `rgba(198, 255, 0, ${Math.min(1, depthAlpha + 0.14)})`;
          ctx.lineWidth = 1.65;
        } else if (edge.style === "primary") {
          ctx.strokeStyle = `rgba(242, 243, 238, ${depthAlpha * 0.85})`;
          ctx.lineWidth = 1.2;
        } else if (edge.style === "ring") {
          ctx.strokeStyle = `rgba(198, 255, 0, ${depthAlpha * 0.35})`;
          ctx.lineWidth = 1;
        } else {
          ctx.strokeStyle = `rgba(156, 163, 175, ${depthAlpha * 0.28})`;
          ctx.lineWidth = 1;
        }
        ctx.stroke();
      }

      // Smooth glowing nodes on key vertices
      for (const pt of projected) {
        if (!pt.accent && !pt.outer) continue;
        ctx.beginPath();
        ctx.arc(pt.sx, pt.sy, pt.accent ? 2.5 : 1.8, 0, Math.PI * 2);
        ctx.fillStyle = pt.accent ? "#C6FF00" : "rgba(242, 243, 238, 0.85)";
        ctx.fill();
      }
    }
  }

  let engine3D = null;
  const canvas = $("#blueprint-canvas");
  const viewportContainer = $("#viewport-container");
  if (canvas && viewportContainer) {
    engine3D = new Blueprint3DEngine(canvas, viewportContainer);
  }

  /* ========================================================================
     4. MULTI-LAYER 3D TILT + CURSOR SPOTLIGHT ON BENTO PROJECT CARDS
     ======================================================================== */
  function attach3DCardEffect(card) {
    if (!card || card.dataset.tiltBound === "1" || reducedMotionQuery.matches) return;
    card.dataset.tiltBound = "1";
    const core = card.querySelector(".project-core");

    card.addEventListener("pointerenter", () => {
      card.classList.add("is-tilting");
    });

    card.addEventListener("pointermove", (e) => {
      const rect = card.getBoundingClientRect();
      const relX = e.clientX - rect.left;
      const relY = e.clientY - rect.top;
      const x = relX / rect.width - 0.5;
      const y = relY / rect.height - 0.5;
      const rotY = (x * 13).toFixed(2);
      const rotX = (-y * 11).toFixed(2);
      card.style.transform = `perspective(1000px) rotateX(${rotX}deg) rotateY(${rotY}deg) scale3d(1.012, 1.012, 1.012)`;
      if (core) {
        core.style.setProperty("--mx", `${relX}px`);
        core.style.setProperty("--my", `${relY}px`);
      }
    });

    card.addEventListener("pointerleave", () => {
      card.classList.remove("is-tilting");
      card.style.transform = "";
    });
  }

  $$(".tilt-card").forEach(attach3DCardEffect);

  function attachCopyButton(btn) {
    if (!btn || btn.dataset.copyBound === "1") return;
    btn.dataset.copyBound = "1";
    btn.addEventListener("click", async () => {
      const text = btn.dataset.copy;
      if (!text) return;
      try {
        await navigator.clipboard.writeText(text);
        showToast("COPIED URL TO CLIPBOARD");
      } catch (_) {
        showToast(text);
      }
    });
  }

  /* ========================================================================
     5. LIVE GITHUB API TELEMETRY + AUTO-ADD NEW PUBLIC REPO BENTO CARDS
     ======================================================================== */
  const PINNED_STATIC_REPOS = new Set([
    "suzudownloader",
    "suzu-save-editor",
  ]);

  function formatRepoDisplayTitle(repoName) {
    return repoName
      .replace(/[-_]+/g, " ")
      .replace(/([a-z])([A-Z])/g, "$1 $2")
      .toUpperCase();
  }

  function createArrowSvg(size = 13) {
    return `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 17 17 7"/><path d="M7 7h10v10"/></svg>`;
  }

  function buildDynamicRepoCard(repo, unitIndex, spanClass) {
    const article = document.createElement("article");
    article.className = `bezel-shell ${spanClass} tilt-card reveal-item dynamic-repo-card`;
    article.dataset.repo = repo.name;

    const core = document.createElement("div");
    core.className = "bezel-core project-core";

    const spotlight = document.createElement("div");
    spotlight.className = "card-spotlight";
    spotlight.setAttribute("aria-hidden", "true");
    core.appendChild(spotlight);

    // Top row
    const top = document.createElement("div");
    top.className = "card-top";
    const unitBadge = document.createElement("span");
    unitBadge.className = "eyebrow-pill";
    unitBadge.textContent = `UNIT ${String(unitIndex).padStart(2, "0")} · ${(repo.language || "OPEN SOURCE").toUpperCase()}`;
    const stars = document.createElement("span");
    stars.className = "mono-meta";
    stars.textContent = `★ ${repo.stargazers_count ?? 0}`;
    top.append(unitBadge, stars);
    core.appendChild(top);

    // Title group
    const titleGroup = document.createElement("div");
    titleGroup.className = "card-title-group";
    const h3 = document.createElement("h3");
    h3.className = "project-name";
    h3.textContent = formatRepoDisplayTitle(repo.name);
    const slug = document.createElement("p");
    slug.className = "project-slug";
    slug.textContent = `github.com/${GITHUB_USER}/${repo.name}`;
    titleGroup.append(h3, slug);
    core.appendChild(titleGroup);

    // Description
    const desc = document.createElement("p");
    desc.className = "project-desc";
    desc.textContent = repo.description?.trim() || "Public engineering repository synced automatically from GitHub.";
    core.appendChild(desc);

    // Spec grid
    const dl = document.createElement("dl");
    dl.className = "spec-grid";
    const specs = [
      ["PRIMARY LANGUAGE", repo.language || "Multi-language"],
      ["LAST UPDATE", formatDateIso(repo.pushed_at)],
    ];
    specs.forEach(([k, v]) => {
      const cell = document.createElement("div");
      cell.className = "spec-cell";
      const dt = document.createElement("dt");
      dt.textContent = k;
      const dd = document.createElement("dd");
      dd.textContent = v;
      cell.append(dt, dd);
      dl.appendChild(cell);
    });
    core.appendChild(dl);

    // Topics chips (from GitHub topics if configured)
    const topics = Array.isArray(repo.topics) && repo.topics.length > 0
      ? repo.topics.slice(0, 5)
      : [repo.language || "Open Source", "Auto-Synced"];
    const ul = document.createElement("ul");
    ul.className = "tag-cloud";
    topics.forEach((t) => {
      const li = document.createElement("li");
      li.textContent = t;
      ul.appendChild(li);
    });
    core.appendChild(ul);

    // Action buttons
    const actions = document.createElement("div");
    actions.className = "card-actions";

    const repoLink = document.createElement("a");
    repoLink.href = repo.html_url;
    repoLink.target = "_blank";
    repoLink.rel = "noopener noreferrer";
    repoLink.className = "pill-btn pill-acid pill-sm";
    repoLink.innerHTML = `<span class="pill-label">Repository</span><span class="pill-icon-circle" aria-hidden="true">${createArrowSvg(13)}</span>`;
    actions.appendChild(repoLink);

    if (repo.homepage && /^https?:\/\//i.test(repo.homepage.trim())) {
      const demoLink = document.createElement("a");
      demoLink.href = repo.homepage.trim();
      demoLink.target = "_blank";
      demoLink.rel = "noopener noreferrer";
      demoLink.className = "pill-btn pill-glass pill-sm";
      demoLink.innerHTML = `<span class="pill-label">Website</span><span class="pill-icon-circle" aria-hidden="true">${createArrowSvg(13)}</span>`;
      actions.appendChild(demoLink);
    }

    const copyBtn = document.createElement("button");
    copyBtn.type = "button";
    copyBtn.className = "pill-btn pill-subtle pill-sm copy-btn";
    copyBtn.dataset.copy = repo.html_url;
    copyBtn.textContent = "Copy URL";
    attachCopyButton(copyBtn);
    actions.appendChild(copyBtn);

    core.appendChild(actions);
    article.appendChild(core);
    attach3DCardEffect(article);

    if (revealObserver) {
      revealObserver.observe(article);
    } else {
      article.classList.add("is-visible");
    }
    return article;
  }

  function formatDateIso(isoStr) {
    if (!isoStr) return "Active";
    const d = new Date(isoStr);
    if (Number.isNaN(d.getTime())) return "Active";
    return d.toISOString().slice(0, 10);
  }

  function applyTelemetry(repos, latestRelease) {
    const syncStatus = $("#github-sync-status");
    const repoCountEl = $("#hud-repo-count");
    const latestTagEl = $("#hud-latest-tag");

    if (Array.isArray(repos) && repos.length > 0) {
      // Only original (non-fork), non-archived, non-hidden repos
      const ownRepos = repos.filter(
        (r) => !r.fork && !r.archived && !HIDDEN_REPOS.has(r.name.toLowerCase())
      );

      if (repoCountEl) repoCountEl.textContent = String(ownRepos.length).padStart(2, "0");
      if (syncStatus) syncStatus.textContent = `LIVE · ${ownRepos.length} ORIGINAL REPOS`;

      const byName = new Map(ownRepos.map((r) => [r.name.toLowerCase(), r]));

      const dlRepo = byName.get("suzudownloader");
      if (dlRepo) {
        const dlCard = $('[data-repo="SuzuDownloader"]');
        const starsEl = dlCard?.querySelector('[data-field="stars"]');
        if (starsEl) starsEl.textContent = `★ ${dlRepo.stargazers_count ?? 0}`;
      }

      const seRepo = byName.get("suzu-save-editor");
      if (seRepo) {
        const seCard = $('[data-repo="suzu-save-editor"]');
        const starsEl = seCard?.querySelector('[data-field="stars"]');
        if (starsEl) starsEl.textContent = `★ ${seRepo.stargazers_count ?? 0}`;
        const langEl = $("#suzu-se-lang");
        if (langEl && seRepo.language) langEl.textContent = seRepo.language;
        const updEl = $("#suzu-se-updated");
        if (updEl && seRepo.pushed_at) updEl.textContent = formatDateIso(seRepo.pushed_at);
      }

      // Auto-render Bento cards for any additional original (non-fork) public repos on GitHub
      const bentoContainer = $("#bento-projects");
      if (bentoContainer) {
        $$(".dynamic-repo-card", bentoContainer).forEach((el) => el.remove());
        const extraRepos = ownRepos.filter(
          (r) => !PINNED_STATIC_REPOS.has(r.name.toLowerCase())
        );
        extraRepos.forEach((repo, idx) => {
          const isLoneTrailing = extraRepos.length % 2 === 1 && idx === extraRepos.length - 1;
          const spanClass = isLoneTrailing ? "bento-span-12" : "bento-span-6";
          const card = buildDynamicRepoCard(repo, idx + 3, spanClass);
          bentoContainer.appendChild(card);
        });
      }

      const tbody = $("#repo-table-body");
      if (tbody && ownRepos.length > 0) {
        tbody.innerHTML = "";
        ownRepos.forEach((repo, idx) => {
          const tr = document.createElement("tr");

          const tdIdx = document.createElement("td");
          tdIdx.className = "mono-dim";
          tdIdx.textContent = String(idx + 1).padStart(2, "0");

          const tdName = document.createElement("td");
          const titleDiv = document.createElement("div");
          titleDiv.className = "repo-title-cell";
          titleDiv.textContent = repo.name;
          tdName.appendChild(titleDiv);
          if (repo.description) {
            const sub = document.createElement("div");
            sub.className = "repo-sub-cell";
            sub.textContent = repo.description;
            tdName.appendChild(sub);
          }

          const tdLang = document.createElement("td");
          const langPill = document.createElement("span");
          langPill.className = "lang-pill";
          langPill.textContent = repo.language || "Multi";
          tdLang.appendChild(langPill);

          const tdStars = document.createElement("td");
          tdStars.className = "mono-dim";
          tdStars.textContent = `★ ${repo.stargazers_count ?? 0}`;

          const tdUpdated = document.createElement("td");
          tdUpdated.className = "mono-dim";
          tdUpdated.textContent = formatDateIso(repo.pushed_at);

          const tdLink = document.createElement("td");
          tdLink.className = "td-right";
          const a = document.createElement("a");
          a.href = repo.html_url;
          a.target = "_blank";
          a.rel = "noopener noreferrer";
          a.className = "row-link";
          a.textContent = "Open ↗";
          tdLink.appendChild(a);

          tr.append(tdIdx, tdName, tdLang, tdStars, tdUpdated, tdLink);
          tbody.appendChild(tr);
        });
      }
    }

    if (latestRelease && latestRelease.tag_name) {
      const tag = latestRelease.tag_name;
      if (latestTagEl) latestTagEl.textContent = `LATEST ${tag.toUpperCase()}`;
      const relOut = $("#suzu-dl-release");
      if (relOut) relOut.textContent = `${tag} · ${formatDateIso(latestRelease.published_at)}`;

      const apkAsset = Array.isArray(latestRelease.assets)
        ? latestRelease.assets.find((a) => typeof a.name === "string" && a.name.toLowerCase().endsWith(".apk"))
        : null;
      const apkBtn = $("#suzu-dl-apk-btn");
      if (apkBtn) {
        apkBtn.href = apkAsset?.browser_download_url || latestRelease.html_url || apkBtn.href;
        const labelSpan = apkBtn.querySelector(".pill-label");
        if (labelSpan) labelSpan.textContent = apkAsset ? `Download ${tag} APK` : `Release ${tag}`;
      }
    } else if (latestTagEl && latestTagEl.textContent.includes("SYNCING")) {
      latestTagEl.textContent = "GITHUB RELEASES";
    }
  }

  async function syncGitHubTelemetry() {
    const syncStatus = $("#github-sync-status");
    try {
      const rawCached = sessionStorage.getItem(CACHE_KEY);
      if (rawCached) {
        const parsed = JSON.parse(rawCached);
        if (Date.now() - parsed.ts < CACHE_TTL_MS) {
          applyTelemetry(parsed.repos, parsed.latestRelease);
          return;
        }
      }
    } catch (_) {}

    try {
      const [reposRes, relRes] = await Promise.all([
        fetch(`https://api.github.com/users/${GITHUB_USER}/repos?sort=updated&per_page=30`, {
          headers: { Accept: "application/vnd.github+json" },
        }),
        fetch(`https://api.github.com/repos/${GITHUB_USER}/SuzuDownloader/releases/latest`, {
          headers: { Accept: "application/vnd.github+json" },
        }),
      ]);

      const repos = reposRes.ok ? await reposRes.json() : null;
      const latestRelease = relRes.ok ? await relRes.json() : null;

      if (repos || latestRelease) {
        applyTelemetry(repos, latestRelease);
        try {
          sessionStorage.setItem(CACHE_KEY, JSON.stringify({ ts: Date.now(), repos, latestRelease }));
        } catch (_) {}
      } else if (syncStatus) {
        syncStatus.textContent = "STATIC ARCHIVE";
      }
    } catch (_) {
      if (syncStatus) syncStatus.textContent = "OFFLINE · STATIC ARCHIVE";
      const latestTagEl = $("#hud-latest-tag");
      if (latestTagEl) latestTagEl.textContent = "GITHUB RELEASES";
    }
  }

  /* ========================================================================
     6. COPY URL BUTTONS
     ======================================================================== */
  $$(".copy-btn").forEach(attachCopyButton);

  /* ========================================================================
     7. COMMAND PALETTE (CTRL+K)
     ======================================================================== */
  const cmdModal = $("#cmd-modal");
  const cmdInput = $("#cmd-input");
  const cmdList = $("#cmd-list");
  let cmdSelectedIdx = 0;

  const COMMANDS = [
    {
      label: "Open Suzu Downloader Repository",
      tag: "GitHub",
      run: () => window.open("https://github.com/Suzuya4w/SuzuDownloader", "_blank", "noopener"),
    },
    {
      label: "Download Latest Suzu Downloader Release",
      tag: "APK",
      run: () => {
        const href = $("#suzu-dl-apk-btn")?.href || "https://github.com/Suzuya4w/SuzuDownloader/releases/latest";
        window.open(href, "_blank", "noopener");
      },
    },
    {
      label: "Open Suzu Save Editor (RPG & Visual Novel)",
      tag: "GitHub",
      run: () => window.open("https://github.com/Suzuya4w/suzu-save-editor", "_blank", "noopener"),
    },
    {
      label: "3D Viewport · Switch to Cube Core",
      tag: "3D",
      run: () => engine3D?.setModel("cube"),
    },
    {
      label: "3D Viewport · Switch to Radar Octa",
      tag: "3D",
      run: () => engine3D?.setModel("octa"),
    },
    {
      label: "3D Viewport · Switch to Torus Array",
      tag: "3D",
      run: () => engine3D?.setModel("torus"),
    },
    {
      label: "Replay Intro Preloader",
      tag: "Motion",
      run: () => runBootSequence(true),
    },
    {
      label: "Open Suzuya4w GitHub Profile",
      tag: "Profile",
      run: () => window.open("https://github.com/Suzuya4w", "_blank", "noopener"),
    },
  ];

  let filteredCommands = COMMANDS.slice();

  function renderCommands() {
    if (!cmdList) return;
    cmdList.innerHTML = "";
    filteredCommands.forEach((cmd, idx) => {
      const li = document.createElement("li");
      li.className = "cmd-item" + (idx === cmdSelectedIdx ? " is-selected" : "");
      li.setAttribute("role", "option");
      li.innerHTML = `<span>${cmd.label}</span><span class="cmd-item-tag">${cmd.tag}</span>`;
      li.addEventListener("click", () => {
        closeCmd();
        cmd.run();
      });
      cmdList.appendChild(li);
    });
  }

  function openCmd() {
    if (!cmdModal || !cmdInput) return;
    cmdModal.hidden = false;
    cmdInput.value = "";
    filteredCommands = COMMANDS.slice();
    cmdSelectedIdx = 0;
    renderCommands();
    cmdInput.focus();
  }

  function closeCmd() {
    if (!cmdModal) return;
    cmdModal.hidden = true;
  }

  $("#cmd-open-btn")?.addEventListener("click", openCmd);
  $("#footer-cmd-btn")?.addEventListener("click", openCmd);
  $$("[data-close-cmd]").forEach((el) => el.addEventListener("click", closeCmd));

  cmdInput?.addEventListener("input", () => {
    const q = cmdInput.value.trim().toLowerCase();
    filteredCommands = COMMANDS.filter(
      (c) => c.label.toLowerCase().includes(q) || c.tag.toLowerCase().includes(q)
    );
    cmdSelectedIdx = 0;
    renderCommands();
  });

  window.addEventListener("keydown", (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      if (cmdModal?.hidden) openCmd();
      else closeCmd();
      return;
    }

    if (e.key === "Escape") {
      if (bootScreen && !bootScreen.classList.contains("is-hidden")) {
        finishBoot(false);
      } else if (cmdModal && !cmdModal.hidden) {
        closeCmd();
      }
      return;
    }

    if (cmdModal && !cmdModal.hidden && filteredCommands.length > 0) {
      if (e.key === "ArrowDown") {
        e.preventDefault();
        cmdSelectedIdx = (cmdSelectedIdx + 1) % filteredCommands.length;
        renderCommands();
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        cmdSelectedIdx = (cmdSelectedIdx - 1 + filteredCommands.length) % filteredCommands.length;
        renderCommands();
      } else if (e.key === "Enter") {
        e.preventDefault();
        const chosen = filteredCommands[cmdSelectedIdx];
        closeCmd();
        chosen?.run();
      }
    }
  });

  /* ========================================================================
     INIT
     ======================================================================== */
  runBootSequence(false);
  syncGitHubTelemetry();
})();
