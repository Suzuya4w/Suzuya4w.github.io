# Suzuya4w.github.io

Personal Industrial Blueprint project archive for **Suzuya4w** (`SuzuDownloader` & `suzu-save-editor`), built with zero external build tools (pure HTML5, CSS Grid, and ES6 JavaScript).

## Features
- **Industrial Blueprint UI:** Monochrome tactical dark substrate (`#0A0B0D`) + Acid/Lime (`#C6FF00`) accents, strict 90-degree geometry, 1px hairline grid architecture, and optional CRT scanlines.
- **Interactive 3D Blueprint Viewport:** Zero-dependency HTML5 Canvas 3D wireframe engine with smooth cursor-following rotation/parallax, click-and-drag orbit, touch support, and 3 switchable schematic models (`CUBE_CORE`, `RADAR_OCTA`, `TORUS_ARRAY`).
- **Custom Game-Style Boot Sequence:** Tactical percentage counter, live diagnostic log, mechanical shutter-split reveal, `ESC` skip, `sessionStorage` repeat-visit bypass, and `REBOOT` replay trigger.
- **Live GitHub Telemetry:** Automatically syncs repository stats and latest `SuzuDownloader` APK release via the public GitHub REST API while keeping full static HTML fallback for Googlebot indexing.
- **Command Palette (`Ctrl+K`):** Keyboard-driven quick launcher for repos, releases, 3D model switching, and display toggles.

## Deploy to GitHub Pages
1. Create a **Public** repository on GitHub named **`Suzuya4w.github.io`**.
2. Push this folder:
   ```bash
   git remote add origin https://github.com/Suzuya4w/Suzuya4w.github.io.git
   git branch -M main
   git push -u origin main
   ```
3. Open **Repository Settings → Pages**, choose **Deploy from a branch** (`main` / `/root`), and save.
4. Your site will be live at `https://suzuya4w.github.io/`.

## Google Search Console Indexing (Optional)
1. Open [Google Search Console](https://search.google.com/search-console) and add URL prefix `https://suzuya4w.github.io/`.
2. Copy the HTML `<meta name="google-site-verification" ...>` tag into `index.html`, push, and verify.
3. Submit `https://suzuya4w.github.io/sitemap.xml` and click **Request Indexing** on the homepage URL.
