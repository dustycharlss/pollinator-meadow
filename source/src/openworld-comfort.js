/** Motion-comfort rules for Pollinator Meadow (hard rules).
 *  Slow camera, no zoom, no shake, no flashing, no pixel brighter than 246,
 *  bloom off by default.
 */
export const COMFORT_MAX_RGB8 = 246;
export const COMFORT_MAX_RGB = 246 / 255;
export const COMFORT_FOLLOW = 4.0;      // was ~12 in the campaign follow
export const COMFORT_SWOOP_FOLLOW = 1.6;
export const COMFORT_TITLE_FOLLOW = 0.7;
export const COMFORT_HEX = '#f6f6f6';

/** Camera step under comfort: lock zoom, skip swoop/shake/FOV punch, slower follow. */
export function comfortCamFlags() {
  return {
    zoomLock: 1,
    noShake: true,
    noSwoop: true,
    noFovPunch: true,
    noOcclusionPull: true,
    followK: COMFORT_FOLLOW,
    swoopK: COMFORT_SWOOP_FOLLOW,
    titleK: COMFORT_TITLE_FOLLOW,
    maxRgb: COMFORT_MAX_RGB,
  };
}

export function hexComfort(hex) {
  const n = String(hex || '').replace('#', '');
  if (n.length !== 6) return COMFORT_HEX;
  const c = v => Math.min(COMFORT_MAX_RGB8, parseInt(v, 16));
  const r = c(n.slice(0, 2)), g = c(n.slice(2, 4)), b = c(n.slice(4, 6));
  const h = x => x.toString(16).padStart(2, '0');
  return '#' + h(r) + h(g) + h(b);
}
