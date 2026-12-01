# Open Meadow models (ow-p2)

Copied from the pollinator-ow pack by Beans (CC0-1.0). See CREDITS.md.

The pack's per-folder `Textures/colormap.png` copies were **not** installed.
GLBs still reference `Textures/colormap.png`; the game's models.js colormap
hooks (l20y URL modifier + l20z cache) rewrite those to the shared palette at
`models/three-class/Textures/colormap.png`. Do not add a new colormap here.

Sign faces live at `ui/openworld/signs/` (Squid's PNGs, placed on the
signpost-board blank panel at y 2.35). Talk sprites live at `ui/openworld/`.
