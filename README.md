# Jeet Totla: portfolio

Live at https://jeet-totla.github.io

A scroll-driven 3D portfolio. A glowing tree stands on a field of light-trail rings. You fly into the trunk, then climb it: one ring per year, one branch per experience.

## Edit it

| File | What it holds |
| --- | --- |
| `data.js` | All experiences, countries and themes. Start here to add or change an entry. |
| `index.html` | Hero, intro and contact text |
| `style.css` | Type, colour and layout |
| `main.js` | Builds the page from `data.js`, with a plain version for reduced motion or no WebGL |
| `scene.js` | The 3D world (Three.js, loaded from a CDN) |

There is no build step. Push to `main` and GitHub Pages updates the site.

## Run it locally

```sh
python3 -m http.server 8000
```

Then open http://localhost:8000. Opening `index.html` directly won't work, because browsers block JavaScript modules on `file://`.
