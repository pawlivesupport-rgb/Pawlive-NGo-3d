# Pawlive Smart NGO: 3D exhibition model viewer

A static web page with an interactive 3D model of the planned Pawlive Smart NGO exhibition board (120 × 80 cm plywood), plus the explanations, plans and build notes below it.

No build step, no npm install. three.js r170 (MIT) is bundled in `vendor/`.

> The viewer is a **preview of a planned model**. Injury detection is simulated, the toy dog is a toy, smart features are planned (not built), sizes are proposals, and no partner organisation is shown as having agreed to anything.

## Run locally
ES modules need a web server (not file://):

    python3 -m http.server 8000
    # open http://localhost:8000

## Deploy on Vercel
1. Push this folder to a GitHub repository (files at the repo root).
2. vercel.com → Add New → Project → import the repository.
3. Framework Preset: **Other**. Build command: empty. Output directory: empty (root).
4. Deploy. `vercel.json` already sets clean URLs and caching.

## Deploy on GitHub Pages
Settings → Pages → Deploy from branch → `main` / root. `.nojekyll` is included.

## Push to GitHub
    git init && git add . && git commit -m "Pawlive 3D viewer"
    git branch -M main
    git remote add origin https://github.com/<you>/<repo>.git
    git push -u origin main

## URL options
`?view=top|front|inside|road|roofdetail` · `night=1` · `roof=lift` · `cut=1` · `labels=1` · `dims=1` · `demo=<seconds>` (add `play=1` to autoplay)

## Structure
    index.html        page and information sections
    assets/           style.css, favicon, plan SVGs
    js/               main (scene, camera, demo), world, ngo, props, fence,
                      compound, van, animals, textures, helpers
    vendor/           three.js + OrbitControls (MIT)

## Licence
No licence has been chosen for the project code; add one before making the repository public. three.js is MIT-licensed.
