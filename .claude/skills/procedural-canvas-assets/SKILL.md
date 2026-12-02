---
name: procedural-canvas-assets
description: Draw game textures, sprites and skies in code on an HTML canvas instead of loading image files - seeded randomness, stone/moss/rock/wood/water recipes, glowing rune emissive maps, tiling textures, cloud sprites, sky backgrounds - and turn them into three.js textures and materials. Use when a single-file game needs a new texture, material or background, or art has to match a concept image without external files.
---

# Procedural canvas assets

Reference: `ASSETS` in `lyktbararen/index.html`.

## Basics

- Seeded RNG so a level looks the same every load (mulberry32):
  `a=(a+0x6d2b79f5)|0; t=Math.imul(a^(a>>>15),1|a); t=(t+Math.imul(t^(t>>>7),61|t))^t; return ((t^(t>>>14))>>>0)/4294967296`.
- `canvas(w, h, draw)` → `new THREE.CanvasTexture(c)`, `colorSpace = SRGBColorSpace` for colour maps (not for
  emissive/data masks you treat as linear), `anisotropy = 4`, `RepeatWrapping` only for scrolling textures.
- 256 px is enough for tiles seen from an isometric camera; 128 for small props; 1024 for the sky.

## Recipes

| Asset | How |
|---|---|
| Paving stone | split the square into 6–7 rectangles (always split the largest), fill each with a slightly different HSL, light top/left and dark bottom/right edges for a bevel, ~3500 speckles, 4–6 random-walk cracks |
| Moss | radial gradients in yellow-green (hue 70–95) with many 2 px dots inside; a mossy variant of every floor texture |
| Rock under islands | horizontal strata in warm browns (hue 18–32), dark smears, a few green drips |
| Rune carving | the same glyph path drawn twice: dark and wide on the colour map, white with `shadowBlur` on a black emissive map. Material: `emissiveMap` + `emissive` amber/cyan, raise `emissiveIntensity` to light it |
| Glyphs | square spiral (concept-art motif), circle with cross, or rune-like strokes on a 3×3 lattice with a vertical stem |
| Waterfall | transparent canvas, ~46 vertical streaks with gradient alpha, each drawn three times (y, y−h, y+h) so it tiles; scroll `offset.y` |
| Clouds / mist | ~70 soft white radial blobs kept inside the centre so edges fade to 0 alpha; large horizontal planes at several heights |
| Sky | vertical gradient (deep teal → misty teal), warm radial glow at the horizon, stars denser at the top, crescent moons (circle minus offset circle), faint ruin silhouettes and cloud bands |

## Matching a concept image

Read the image for: dominant ground colour, the one warm accent (lantern, fire), the glow colour (emissive
plants), fog colour and how much the far layers fade. Put those in `CONFIG.palette`, use the fog colour as the
mist tint, and keep surfaces matte (roughness 0.9) so only emissives and the hero light read as bright.
Check a screenshot against the image and adjust light directions: on an iso camera at (+,+,+) the visible
faces are top, +x and +z, so light those (warm from +x, cool from +z).
