(() => {
  "use strict";

  const GITHUB_USER = "Suzuya4w";
  const CACHE_KEY = "suzu_gh_telemetry_v1";
  const CACHE_TTL_MS = 5 * 60 * 1000;
  const BOOT_SEEN_KEY = "suzu_boot_seen_v1";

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
     1. GAME-STYLE TACTICAL BOOT PRELOADER
     ======================================================================== */
  const bootScreen = $("#boot-screen");
  const bootPercent = $("#boot-percent");
  const bootBarFill = $("#boot-bar-fill");
  const bootLog = $("#boot-log");
  const bootSkipBtn = $("#boot-skip-btn");

  const BOOT_STEPS = [
    { at: 12, text: "> [OK] MOUNTING 1PX INDUSTRIAL BLUEPRINT GRID" },
    { at: 36, text: "> [OK] COMPILING 3D WIREFRAME PROJECTION ENGINE" },
    { at: 62, text: "> [OK] CALIBRATING CURSOR TELEMETRY & GYRO DAMPING" },
    { at: 84, text: "> [OK] LINKING GITHUB ARCHIVE // SUZUYA4W" },
    { at: 100, text: "> [READY] DEPLOYMENT VIEWPORT ONLINE" },
  ];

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
    bootFinishTimer = setTimeout(() => {
      bootScreen.classList.add("is-hidden");
      bootScreen.classList.remove("is-opening");
    }, 580);
  }

  function runBootSequence(force = false) {
    if (!bootScreen) return;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let alreadySeen = false;
    try {
      alreadySeen = sessionStorage.getItem(BOOT_SEEN_KEY) === "1";
    } catch (_) {}

    if (!force && (alreadySeen || reducedMotion)) {
      finishBoot(true);
      return;
    }

    cancelAnimationFrame(bootRaf);
    clearTimeout(bootFinishTimer);
    bootScreen.classList.remove("is-hidden", "is-opening");

    const durationMs = 1150;
    const startTime = performance.now();
    let lastStepIdx = -1;

    function tick(now) {
      const t = Math.min(1, (now - startTime) / durationMs);
      // Eased mechanical acceleration curve
      const eased = t < 0.8 ? (t / 0.8) * 0.88 : 0.88 + ((t - 0.8) / 0.2) * 0.12;
      const pct = Math.min(100, Math.round(eased * 100));

      if (bootPercent) bootPercent.textContent = `${String(pct).padStart(3, "0")}%`;
      if (bootBarFill) bootBarFill.style.width = `${pct}%`;

      for (let i = BOOT_STEPS.length - 1; i >= 0; i--) {
        if (pct >= BOOT_STEPS[i].at && i > lastStepIdx) {
          lastStepIdx = i;
          if (bootLog) {
            bootLog.innerHTML = `<samp>${BOOT_STEPS[i].text}</samp>`;
          }
          break;
        }
      }

      if (t < 1) {
        bootRaf = requestAnimationFrame(tick);
      } else {
        bootFinishTimer = setTimeout(() => finishBoot(false), 140);
      }
    }

    bootRaf = requestAnimationFrame(tick);
  }

  bootSkipBtn?.addEventListener("click", () => finishBoot(false));
  $("#replay-boot-btn")?.addEventListener("click", () => runBootSequence(true));

  /* ========================================================================
     2. INTERACTIVE 3D BLUEPRINT WIREFRAME ENGINE (PURE CANVAS 3D)
     ======================================================================== */
  class Blueprint3DEngine {
    constructor(canvas, container) {
      this.canvas = canvas;
      this.container = container;
      this.ctx = canvas.getContext("2d");

      this.width = 600;
      this.height = 560;
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);

      // Smooth damped orientation + horizontal/vertical cursor parallax
      this.yaw = 0.55;
      this.pitch = 0.32;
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
      $$(".model-btn").forEach((btn) => {
        btn.classList.toggle("is-active", btn.dataset.model === key);
      });
      showToast(`3D SCHEMATIC // ${key.toUpperCase()}`);
    }

    buildTacticalCube() {
      const vertices = [];
      const edges = [];

      // Outer structural cube (radius 1.15)
      const o = 1.15;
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

      // Inner core cube (radius 0.56) highlighted in Acid/Lime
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

      // Diagonal truss struts linking outer cube to inner core
      for (let i = 0; i < 8; i++) {
        edges.push([outerStart + i, coreStart + i, "muted"]);
      }

      // Equatorial azimuth calibration ring (24 segments)
      const ringStart = vertices.length;
      const segs = 24;
      const r = 1.72;
      for (let i = 0; i < segs; i++) {
        const a = (i / segs) * Math.PI * 2;
        vertices.push({ x: Math.cos(a) * r, y: 0, z: Math.sin(a) * r, accent: i % 6 === 0 });
      }
      for (let i = 0; i < segs; i++) {
        edges.push([ringStart + i, ringStart + ((i + 1) % segs), "ring"]);
      }

      // Vertical axis spindle
      const axisStart = vertices.length;
      vertices.push({ x: 0, y: -1.65, z: 0, accent: true });
      vertices.push({ x: 0, y: 1.65, z: 0, accent: true });
      edges.push([axisStart, axisStart + 1, "acid"]);

      return { vertices, edges };
    }

    buildRadarOctahedron() {
      const vertices = [];
      const edges = [];

      // Outer octahedron
      const r = 1.48;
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

      // Inner inverted diamond
      const ir = 0.65;
      const iStart = vertices.length;
      pts.forEach(([x, y, z]) => vertices.push({ x: (x / r) * ir, y: (y / r) * ir, z: (z / r) * ir, accent: true }));
      octaPairs.forEach(([a, b]) => edges.push([iStart + a, iStart + b, "acid"]));

      // Dual orthogonal gimbal rings
      const segs = 28;
      const gr = 1.78;
      const ringA = vertices.length;
      for (let i = 0; i < segs; i++) {
        const a = (i / segs) * Math.PI * 2;
        vertices.push({ x: Math.cos(a) * gr, y: Math.sin(a) * gr * 0.25, z: Math.sin(a) * gr, accent: i % 7 === 0 });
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
      const majorSegs = 16;
      const minorSegs = 8;
      const R = 1.18;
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
          vertices.push({ x, y, z, accent: i % 4 === 0 && j === 0, outer: j === 0 });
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

      // Central vertical spindle
      const s = vertices.length;
      vertices.push({ x: 0, y: -1.4, z: 0, accent: true });
      vertices.push({ x: 0, y: 1.4, z: 0, accent: true });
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
          this.hudCursor.textContent = `X:${px} Y:${py}`;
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

      $$(".model-btn").forEach((btn) => {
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
      // Rotate around Y (left/right yaw)
      const x1 = p.x * cosY - p.z * sinY;
      const z1 = p.x * sinY + p.z * cosY;
      // Rotate around X (up/down pitch)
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
      ctx.strokeStyle = "rgba(152, 160, 172, 0.14)";
      ctx.lineWidth = 1;
      const yFloor = 1.65;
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

      // Gentle mechanical idle rotation + strong left/right mouse cursor reactivity
      if (!this.isDragging) {
        this.autoSpin += dt * 0.22;
      }

      const targetYaw = this.autoSpin + this.mouseNormX * 1.15 + this.dragYawOffset;
      const targetPitch = 0.28 + this.mouseNormY * 0.65 + this.dragPitchOffset;
      const targetPanX = this.mouseNormX * 26;
      const targetPanY = this.mouseNormY * 14;

      const damp = 1 - Math.exp(-7.5 * dt);
      this.yaw += (targetYaw - this.yaw) * damp;
      this.pitch += (targetPitch - this.pitch) * damp;
      this.panX += (targetPanX - this.panX) * damp;
      this.panY += (targetPanY - this.panY) * damp;

      this.render();

      // Update telemetry readouts cleanly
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
        this.hudAngles.textContent = `YAW ${yawDeg.toFixed(1).padStart(5, "0")}° // PITCH ${pSign}${Math.abs(pitchDeg).toFixed(1).padStart(4, "0")}°`;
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
      const scale = Math.min(w, h) * 0.21;

      // Subtle center technical crosshair reticle behind 3D model
      ctx.strokeStyle = "rgba(198, 255, 0, 0.16)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(cx - 18, cy);
      ctx.lineTo(cx + 18, cy);
      ctx.moveTo(cx, cy - 18);
      ctx.lineTo(cx, cy + 18);
      ctx.stroke();

      const cosY = Math.cos(this.yaw);
      const sinY = Math.sin(this.yaw);
      const cosX = Math.cos(this.pitch);
      const sinX = Math.sin(this.pitch);

      // Draw 3D ground blueprint plane
      this.drawFloorReference(ctx, cosY, sinY, cosX, sinX, scale, cx, cy);

      const model = this.models[this.currentModelKey];
      const projected = model.vertices.map((v) =>
        this.projectPoint(v, cosY, sinY, cosX, sinX, scale, cx, cy)
      );

      // Depth-sort edges back-to-front
      const sortedEdges = model.edges
        .map(([i, j, style]) => {
          const a = projected[i];
          const b = projected[j];
          return { a, b, style, depth: (a.z + b.z) * 0.5 };
        })
        .sort((e1, e2) => e1.depth - e2.depth);

      for (const edge of sortedEdges) {
        const depthAlpha = Math.max(0.22, Math.min(1, (edge.depth + 2.2) / 3.8));
        ctx.beginPath();
        ctx.moveTo(edge.a.sx, edge.a.sy);
        ctx.lineTo(edge.b.sx, edge.b.sy);

        if (edge.style === "acid") {
          ctx.strokeStyle = `rgba(198, 255, 0, ${Math.min(1, depthAlpha + 0.15)})`;
          ctx.lineWidth = 1.6;
        } else if (edge.style === "primary") {
          ctx.strokeStyle = `rgba(234, 235, 230, ${depthAlpha * 0.92})`;
          ctx.lineWidth = 1.25;
        } else if (edge.style === "ring") {
          ctx.strokeStyle = `rgba(198, 255, 0, ${depthAlpha * 0.42})`;
          ctx.lineWidth = 1;
        } else {
          ctx.strokeStyle = `rgba(152, 160, 172, ${depthAlpha * 0.35})`;
          ctx.lineWidth = 1;
        }
        ctx.stroke();
      }

      // Draw crisp square CAD node markers on key vertices
      for (const pt of projected) {
        if (!pt.accent && !pt.outer) continue;
        const size = pt.accent ? 4 : 3;
        ctx.fillStyle = pt.accent ? "#C6FF00" : "#EAEBE6";
        ctx.fillRect(Math.round(pt.sx - size / 2), Math.round(pt.sy - size / 2), size, size);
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
     3. MECHANICAL 3D PERSPECTIVE TILT ON PROJECT CARDS
     ======================================================================== */
  if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    $$(".tilt-card").forEach((card) => {
      card.addEventListener("pointermove", (e) => {
        const rect = card.getBoundingClientRect();
        const x = (e.clientX - rect.left) / rect.width - 0.5;
        const y = (e.clientY - rect.top) / rect.height - 0.5;
        card.style.transform = `perspective(1000px) rotateY(${(x * 4.5).toFixed(2)}deg) rotateX(${(-y * 4.5).toFixed(2)}deg)`;
      });
      card.addEventListener("pointerleave", () => {
        card.style.transform = "";
      });
    });
  }

  /* ========================================================================
     4. LIVE GITHUB API TELEMETRY (WITH 5-MIN CACHE & STATIC SEO FALLBACK)
     ======================================================================== */
  function formatDateIso(isoStr) {
    if (!isoStr) return "ACTIVE";
    const d = new Date(isoStr);
    if (Number.isNaN(d.getTime())) return "ACTIVE";
    return d.toISOString().slice(0, 10);
  }

  function applyTelemetry(repos, latestRelease) {
    const syncStatus = $("#github-sync-status");
    const repoCountEl = $("#hud-repo-count");
    const latestTagEl = $("#hud-latest-tag");

    if (Array.isArray(repos) && repos.length > 0) {
      if (repoCountEl) repoCountEl.textContent = String(repos.length).padStart(2, "0");
      if (syncStatus) syncStatus.textContent = `[ LIVE SYNC OK // ${repos.length} REPOS ]`;

      const byName = new Map(repos.map((r) => [r.name.toLowerCase(), r]));

      // Enrich SuzuDownloader card
      const dlRepo = byName.get("suzudownloader");
      if (dlRepo) {
        const dlCard = $('[data-repo="SuzuDownloader"]');
        const starsEl = dlCard?.querySelector('[data-field="stars"]');
        if (starsEl) starsEl.textContent = `★ ${dlRepo.stargazers_count ?? 0}`;
      }

      // Enrich suzu-save-editor card
      const seRepo = byName.get("suzu-save-editor");
      if (seRepo) {
        const seCard = $('[data-repo="suzu-save-editor"]');
        const starsEl = seCard?.querySelector('[data-field="stars"]');
        if (starsEl) starsEl.textContent = `★ ${seRepo.stargazers_count ?? 0}`;
        const langEl = $("#suzu-se-lang");
        if (langEl && seRepo.language) langEl.textContent = seRepo.language.toUpperCase();
        const updEl = $("#suzu-se-updated");
        if (updEl && seRepo.pushed_at) updEl.textContent = formatDateIso(seRepo.pushed_at);
      }

      // Populate full telemetry table cleanly
      const tbody = $("#repo-table-body");
      if (tbody) {
        tbody.innerHTML = "";
        repos.forEach((repo, idx) => {
          const tr = document.createElement("tr");

          const tdIdx = document.createElement("td");
          tdIdx.textContent = String(idx + 1).padStart(2, "0");

          const tdName = document.createElement("td");
          const strong = document.createElement("strong");
          strong.textContent = repo.name;
          tdName.appendChild(strong);
          if (repo.description) {
            const sub = document.createElement("div");
            sub.className = "table-sub";
            sub.textContent = repo.description;
            tdName.appendChild(sub);
          }

          const tdLang = document.createElement("td");
          tdLang.textContent = (repo.language || "MULTI").toUpperCase();

          const tdStars = document.createElement("td");
          tdStars.textContent = `★ ${repo.stargazers_count ?? 0}`;

          const tdUpdated = document.createElement("td");
          tdUpdated.textContent = formatDateIso(repo.pushed_at);

          const tdLink = document.createElement("td");
          const a = document.createElement("a");
          a.href = repo.html_url;
          a.target = "_blank";
          a.rel = "noopener noreferrer";
          a.className = "table-link";
          a.textContent = "OPEN ↗";
          tdLink.appendChild(a);

          tr.append(tdIdx, tdName, tdLang, tdStars, tdUpdated, tdLink);
          tbody.appendChild(tr);
        });
      }
    }

    if (latestRelease && latestRelease.tag_name) {
      const tag = latestRelease.tag_name.toUpperCase();
      if (latestTagEl) latestTagEl.textContent = tag;
      const relOut = $("#suzu-dl-release");
      if (relOut) relOut.textContent = `${tag} (${formatDateIso(latestRelease.published_at)})`;

      const apkAsset = Array.isArray(latestRelease.assets)
        ? latestRelease.assets.find((a) => typeof a.name === "string" && a.name.toLowerCase().endsWith(".apk"))
        : null;
      const apkBtn = $("#suzu-dl-apk-btn");
      if (apkBtn) {
        apkBtn.href = apkAsset?.browser_download_url || latestRelease.html_url || apkBtn.href;
        apkBtn.textContent = apkAsset ? `DOWNLOAD ${tag} APK ↓` : `RELEASE ${tag} ↓`;
      }
    } else if (latestTagEl && latestTagEl.textContent === "SYNCING…") {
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
        fetch(`https://api.github.com/users/${GITHUB_USER}/repos?sort=updated&per_page=12`, {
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
        syncStatus.textContent = "[ STATIC FALLBACK MODE ]";
      }
    } catch (_) {
      if (syncStatus) syncStatus.textContent = "[ OFFLINE // STATIC ARCHIVE ]";
      const latestTagEl = $("#hud-latest-tag");
      if (latestTagEl) latestTagEl.textContent = "GITHUB RELEASES";
    }
  }

  /* ========================================================================
     5. COPY BUTTONS & CRT SCANLINE TOGGLE
     ======================================================================== */
  $$(".copy-btn").forEach((btn) => {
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
  });

  const scanlineBtn = $("#scanline-toggle-btn");
  function toggleScanlines() {
    const active = document.body.classList.toggle("scanlines-on");
    if (scanlineBtn) {
      scanlineBtn.textContent = active ? "CRT:ON" : "CRT:OFF";
      scanlineBtn.setAttribute("aria-pressed", String(active));
    }
    showToast(active ? "CRT SCANLINES ENABLED" : "CRT SCANLINES DISABLED");
  }
  scanlineBtn?.addEventListener("click", toggleScanlines);

  /* ========================================================================
     6. COMMAND PALETTE (CTRL+K)
     ======================================================================== */
  const cmdModal = $("#cmd-modal");
  const cmdInput = $("#cmd-input");
  const cmdList = $("#cmd-list");
  let cmdSelectedIdx = 0;

  const COMMANDS = [
    {
      label: "OPEN SUZU DOWNLOADER REPOSITORY",
      tag: "GITHUB",
      run: () => window.open("https://github.com/Suzuya4w/SuzuDownloader", "_blank", "noopener"),
    },
    {
      label: "DOWNLOAD LATEST SUZU DOWNLOADER RELEASE",
      tag: "APK",
      run: () => {
        const href = $("#suzu-dl-apk-btn")?.href || "https://github.com/Suzuya4w/SuzuDownloader/releases/latest";
        window.open(href, "_blank", "noopener");
      },
    },
    {
      label: "OPEN SUZU SAVE EDITOR (RPG & VISUAL NOVEL)",
      tag: "GITHUB",
      run: () => window.open("https://github.com/Suzuya4w/suzu-save-editor", "_blank", "noopener"),
    },
    {
      label: "3D VIEWPORT // SWITCH TO CUBE_CORE",
      tag: "3D CAD",
      run: () => engine3D?.setModel("cube"),
    },
    {
      label: "3D VIEWPORT // SWITCH TO RADAR_OCTA",
      tag: "3D CAD",
      run: () => engine3D?.setModel("octa"),
    },
    {
      label: "3D VIEWPORT // SWITCH TO TORUS_ARRAY",
      tag: "3D CAD",
      run: () => engine3D?.setModel("torus"),
    },
    {
      label: "REPLAY TACTICAL BOOT PRELOADER",
      tag: "SYSTEM",
      run: () => runBootSequence(true),
    },
    {
      label: "TOGGLE CRT SCANLINE OVERLAY",
      tag: "DISPLAY",
      run: () => toggleScanlines(),
    },
    {
      label: "OPEN SUZUYA4W GITHUB PROFILE",
      tag: "PROFILE",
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
