# Open Meadow ground albedo (ow-p3)

From Squid's meadow-openworld 06-meadow-albedo pack.

Used as the Open Meadow ground `map` (home + valley), 1 tile = 4 m.
These replace the campaign grass map only while Open Meadow is active;
Trials still use `img/grass.webp`.

Shipped as PNG (max channel 246, no pure white). The game's tex.js policy
leaves the Basis transcoder off unless a KTX2 clearly pays for it, so these
are not ETC1S-encoded. Re-check a canvas readback of a flat patch (~#9fd49a)
and a full-page max ≤ 246 after lighting/grade.
