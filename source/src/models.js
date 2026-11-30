import * as THREE from 'three';
import { skipCustomShaders } from './l20-fallback.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

import URLS from './model-urls.json';
const manager = new THREE.LoadingManager();
const loader = new GLTFLoader(manager).setMeshoptDecoder(MeshoptDecoder);
const BASE = import.meta.env.BASE_URL;
const cache = new Map(), ready = new Map();
/** Resolve a repo-relative asset against <base href> / document.baseURI so staging slugs do not fetch from /staging/l20x/. */
function assetURL(rel) {
  const path = String(rel || '');
  const base = (typeof document !== 'undefined' && document.baseURI) ? document.baseURI : (BASE || './');
  try { return new URL(path, base).href; } catch (e) { return path; }
}
const COLORMAP_RE = /(?:^|\/|\\)colormap\.png(?:\?|#|$)/i;
function colormapURL() {
  // Always an absolute URL so a TextureLoader with setPath(resourcePath) cannot prefix it.
  const rel = 'models/three-class/Textures/colormap.png';
  const href = assetURL((BASE || './') + rel);
  if (/^https?:\/\//i.test(href)) return href;
  try {
    const origin = (typeof location !== 'undefined' && location.origin) || (typeof document !== 'undefined' && document.baseURI) || '';
    return new URL(href, origin).href;
  } catch (e) { return href; }
}
function rewriteColormap(url) {
  // l20t/l20u (Squid): Kenney GLBs ask for relative Textures/colormap.png. The file lives at
  // models/three-class/Textures/colormap.png (do not edit root models/). Several kit GLBs under
  // models/x/animals|buildings|items/kenney-* use the same relative URI, so resolving against the
  // GLB folder 404s. The l20t modifier skipped any URL that already contained
  // models/three-class/Textures/colormap.png, which also skipped staging-prefixed misses, and it
  // was only installed on the shared manager — hook DefaultLoadingManager too in case a loader
  // is constructed without it.
  const s = String(url || '');
  if (!COLORMAP_RE.test(s)) return url;
  const ok = colormapURL();
  const strip = u => String(u).replace(/[?#].*$/, '');
  if (strip(s) === strip(ok)) return url;
  // Already the real repo file, and not under /staging/<slug>/.
  if (/\/models\/three-class\/Textures\/colormap\.png$/i.test(strip(s)) && !/\/staging\//i.test(s)) return url;
  return ok;
}
manager.setURLModifier(rewriteColormap);
if (THREE.DefaultLoadingManager && THREE.DefaultLoadingManager !== manager) {
  const older = THREE.DefaultLoadingManager.urlModifier;
  THREE.DefaultLoadingManager.setURLModifier((url) => rewriteColormap(older ? older(url) : url));
}
// l20y S1 (Squid l20x official tree): the High picnic assist-landscape console error
// "THREE.GLTFLoader: Couldn't load texture Textures/colormap.png" logs the GLB's
// unresolved sourceURI even when the fetch URL was rewritten — see GLTFLoader
// loadImageSource().catch. Official order still hit a real miss: a late GLTFParser
// (new ImageBitmapLoader + private path) can bypass a hook, and the l20x load()
// wrapper assigned mgr.resolveURL = (x)=>x around orig.load, which under overlapping
// loads could leave DefaultLoadingManager.resolveURL stuck as identity (so a later
// ImageBitmapLoader used the bare relative URI and 404'd on /staging/).
// Fix: URL modifier + prototype resolveURL on every LoadingManager, LoaderUtils
// resolveURL, and a load() rewrite that does not clobber resolveURL. The global
// fetch wrap is removed (Beans). Do not edit model files.
//
// l20z (Squid l20y official tree): URL resolution is fixed (no 404s), but a High
// startLevel from sunny_hollow-ground-bee-stone-landscape into creek_bend bells+tips
// still logged the same GLTFLoader message. The resolved colormap request was
// net::ERR_ABORTED (in-flight ImageBitmapLoader fetch cancelled on level-switch
// teardown — the loader is wired to manager.abortController) and then a 200 a few
// seconds later; GLTFLoader treats that abort as a texture load failure.
// Fix (a): prefetch the shared colormap once with a native, unabortable fetch,
// cache the ImageBitmap / Texture, and reuse it across level switches via a
// GLTFLoader plugin (loadTexture keyed on colormap.png) plus ImageBitmapLoader /
// TextureLoader / ImageLoader short-circuits. Teardown cannot abort the shared
// load, and later parses never start a new colormap fetch. Keep the l20y URL
// modifier; keep fetch native (no global wrap). Do not enable THREE.Cache globally
// and do not edit model files.
(function installColormapHooks() {
  const applyModifier = (mgr) => {
    if (!mgr || typeof mgr.setURLModifier !== 'function' || mgr.__l20yMod) return;
    const older = mgr.urlModifier;
    mgr.setURLModifier((url) => rewriteColormap(older ? older(url) : url));
    mgr.__l20yMod = true;
  };
  applyModifier(manager);
  applyModifier(THREE.DefaultLoadingManager);
  if (THREE.LoadingManager && THREE.LoadingManager.prototype && !THREE.LoadingManager.prototype.__l20yCm) {
    const _res = THREE.LoadingManager.prototype.resolveURL;
    THREE.LoadingManager.prototype.resolveURL = function (url) {
      const u = _res ? _res.call(this, url) : url;
      return rewriteColormap(u);
    };
    THREE.LoadingManager.prototype.__l20yCm = true;
    // Cannot replace THREE.LoadingManager (ESM import is immutable). The prototype
    // resolveURL hook covers every instance, including managers GLTFLoader already
    // constructed and any created later. applyModifier also stamps the shared
    // setURLModifier on the known managers below.
  }

  const FILTERS = {
    9728: THREE.NearestFilter,
    9729: THREE.LinearFilter,
    9984: THREE.NearestMipmapNearestFilter,
    9985: THREE.LinearMipmapNearestFilter,
    9986: THREE.NearestMipmapLinearFilter,
    9987: THREE.LinearMipmapLinearFilter
  };
  const WRAPS = {
    33071: THREE.ClampToEdgeWrapping,
    33648: THREE.MirroredRepeatWrapping,
    10497: THREE.RepeatWrapping
  };

  let colormapBlobP = null, colormapBitmapP = null, colormapTextureP = null;
  function loadColormapBlob() {
    if (colormapBlobP) return colormapBlobP;
    const url = colormapURL();
    // Native fetch, no AbortSignal — level teardown must not cancel this.
    colormapBlobP = fetch(url, { credentials: 'same-origin' }).then((res) => {
      if (!res.ok) throw new Error('colormap http ' + res.status);
      return res.blob();
    }).catch((e) => { colormapBlobP = null; throw e; });
    return colormapBlobP;
  }
  function loadColormapBitmap() {
    if (colormapBitmapP) return colormapBitmapP;
    colormapBitmapP = loadColormapBlob().then((blob) => {
      if (typeof createImageBitmap === 'function') {
        return createImageBitmap(blob, { colorSpaceConversion: 'none', premultiplyAlpha: 'none' });
      }
      return new Promise((resolve, reject) => {
        const img = new Image();
        const obj = URL.createObjectURL(blob);
        img.onload = () => { try { URL.revokeObjectURL(obj); } catch (e) {} resolve(img); };
        img.onerror = (err) => { try { URL.revokeObjectURL(obj); } catch (e) {} reject(err || new Error('colormap image')); };
        img.src = obj;
      });
    }).catch((e) => { colormapBitmapP = null; throw e; });
    return colormapBitmapP;
  }
  function loadColormapImageEl() {
    return loadColormapBlob().then((blob) => new Promise((resolve, reject) => {
      const img = new Image();
      const obj = URL.createObjectURL(blob);
      img.onload = () => resolve(img);
      img.onerror = (err) => { try { URL.revokeObjectURL(obj); } catch (e) {} reject(err || new Error('colormap image')); };
      img.src = obj;
    }));
  }
  function loadColormapTexture() {
    if (colormapTextureP) return colormapTextureP;
    colormapTextureP = loadColormapBitmap().then((bmp) => {
      const t = new THREE.Texture(bmp);
      t.needsUpdate = true;
      t.flipY = false;
      t.name = 'Textures/colormap.png';
      t.userData.mimeType = 'image/png';
      return t;
    }).catch((e) => { colormapTextureP = null; throw e; });
    return colormapTextureP;
  }
  // Kick the shared fetch immediately so a later startLevel cannot abort it mid-flight.
  try { loadColormapBitmap(); } catch (e) {}

  function isImageLikeLoader(loader, Ctor) {
    return !!(loader.isImageBitmapLoader || loader.isTextureLoader || loader.isImageLoader
      || Ctor === THREE.ImageBitmapLoader || Ctor === THREE.TextureLoader || Ctor === THREE.ImageLoader);
  }

  const patchLoad = (Ctor) => {
    if (!Ctor || !Ctor.prototype || Ctor.prototype.__l20yCm) return;
    const orig = Ctor.prototype.load;
    if (typeof orig !== 'function') return;
    Ctor.prototype.load = function (url, onLoad, onProgress, onError) {
      let u = url === undefined ? '' : url;
      if (this.path) u = this.path + u;
      if (this.manager && this.manager.resolveURL) u = this.manager.resolveURL(u);
      u = rewriteColormap(u);
      // Pass an already-absolute URL; do not clobber manager.resolveURL (l20x race).
      const savedPath = this.path;
      this.path = '';
      try {
        if (COLORMAP_RE.test(String(u)) && isImageLikeLoader(this, Ctor)) {
          const mgr = this.manager;
          const key = u;
          const isBitmap = this.isImageBitmapLoader || Ctor === THREE.ImageBitmapLoader;
          const isImage = this.isImageLoader || Ctor === THREE.ImageLoader;
          const p = isBitmap ? loadColormapBitmap()
            : isImage ? loadColormapImageEl()
            : loadColormapTexture().then((t) => t.clone());
          p.then((val) => {
            try { mgr && mgr.itemStart && mgr.itemStart(key); } catch (e) {}
            try { onLoad && onLoad(val); } catch (e) {}
            try { mgr && mgr.itemEnd && mgr.itemEnd(key); } catch (e) {}
          }, (err) => {
            // Prefetch miss: fall back to the original loader (native fetch).
            const sp = this.path;
            this.path = '';
            try { return orig.call(this, u, onLoad, onProgress, onError); }
            catch (e2) {
              try { onError && onError(err); } catch (e) {}
              try { mgr && mgr.itemError && mgr.itemError(key); mgr && mgr.itemEnd && mgr.itemEnd(key); } catch (e) {}
            }
            finally { this.path = sp; }
          });
          return;
        }
        return orig.call(this, u, onLoad, onProgress, onError);
      } finally { this.path = savedPath; }
    };
    Ctor.prototype.__l20yCm = true;
  };
  patchLoad(THREE.FileLoader);
  patchLoad(THREE.TextureLoader);
  patchLoad(THREE.ImageLoader);
  patchLoad(THREE.ImageBitmapLoader);
  if (THREE.LoaderUtils && THREE.LoaderUtils.resolveURL && !THREE.LoaderUtils.__l20yCm) {
    const _ru = THREE.LoaderUtils.resolveURL.bind(THREE.LoaderUtils);
    THREE.LoaderUtils.resolveURL = function (url, path) { return rewriteColormap(_ru(url, path)); };
    THREE.LoaderUtils.__l20yCm = true;
  }

  // Preferred path: GLTFLoader plugin so loadTexture never enters loadImageSource
  // (which console.error's the unresolved sourceURI on AbortError).
  if (loader && typeof loader.register === 'function' && !loader.__l20zCm) {
    loader.register(function l20zColormapPlugin(parser) {
      return {
        name: 'L20Z_colormap_cache',
        loadTexture(textureIndex) {
          const json = parser.json || {};
          const textureDef = json.textures && json.textures[textureIndex];
          if (!textureDef) return null;
          const sourceDef = json.images && json.images[textureDef.source];
          const uri = sourceDef && sourceDef.uri;
          if (!uri || !COLORMAP_RE.test(String(uri))) return null;
          const cacheKey = (sourceDef.uri || sourceDef.bufferView) + ':' + textureDef.sampler;
          if (parser.textureCache && parser.textureCache[cacheKey]) return parser.textureCache[cacheKey];
          const promise = loadColormapTexture().then((base) => {
            const texture = base.clone();
            texture.needsUpdate = true;
            texture.flipY = false;
            texture.name = textureDef.name || sourceDef.name || sourceDef.uri || '';
            const sampler = (json.samplers || {})[textureDef.sampler] || {};
            texture.magFilter = FILTERS[sampler.magFilter] || THREE.LinearFilter;
            texture.minFilter = FILTERS[sampler.minFilter] || THREE.LinearMipmapLinearFilter;
            texture.wrapS = WRAPS[sampler.wrapS] || THREE.RepeatWrapping;
            texture.wrapT = WRAPS[sampler.wrapT] || THREE.RepeatWrapping;
            texture.generateMipmaps = texture.minFilter !== THREE.NearestFilter && texture.minFilter !== THREE.LinearFilter;
            if (parser.associations && parser.associations.set) parser.associations.set(texture, { textures: textureIndex });
            return texture;
          }).catch(() => parser.loadTexture(textureIndex));
          if (parser.textureCache) parser.textureCache[cacheKey] = promise;
          return promise;
        }
      };
    });
    loader.__l20zCm = true;
  }
})();
function loadAsyncRetry(url, tries = 3) {
  return loader.loadAsync(url).catch(e => {
    const msg = String((e && e.message) || e);
    if (tries > 1 && /Failed to fetch|abort|AbortError|NetworkError|Load failed/i.test(msg)) {
      return new Promise(r => setTimeout(r, 180)).then(() => loadAsyncRetry(url, tries - 1));
    }
    return Promise.reject(e);
  });
}
export const getGLB = (key) => ready.get(key) || null;
export function loadGLB(key) {
  if (!cache.has(key)) {
    const raw = assetURL((BASE || './') + 'models/' + key + '.glb'), url = URLS[key] ? assetURL((BASE || './') + URLS[key]) : raw; // lod > blocky-opt > opt > raw (tools/lod-map.json)
    cache.set(key, loadAsyncRetry(url).catch(e => url !== raw ? (console.warn('model fallback to raw', key), loadAsyncRetry(raw)) : Promise.reject(e))
      .then(g => { ready.set(key, g); return g; }).catch(e => { console.warn('model failed', key, e); return null; }));
  }
  return cache.get(key);
}
const urlCache = new Map();
/** load a GLB by repo-relative path (phone LOD files); null on failure */
export function loadURL(path) {
  if (!urlCache.has(path)) urlCache.set(path, loadAsyncRetry(assetURL((BASE || './') + path)).catch(e => { console.warn('lod model failed', path, e); return null; }));
  return urlCache.get(path);
}
export async function loadMany(keys, onProgress) {
  let n = 0;
  await Promise.all(keys.map(k => loadGLB(k).then(() => onProgress && onProgress(++n / keys.length))));
}

export function toFloat(g) {
  for (const name of Object.keys(g.attributes)) {
    const a = g.attributes[name];
    if (a.array instanceof Float32Array && !a.isInterleavedBufferAttribute) continue;
    const arr = new Float32Array(a.count * a.itemSize);
    for (let i = 0; i < a.count; i++) for (let c = 0; c < a.itemSize; c++) arr[i * a.itemSize + c] = a.getComponent(i, c);
    g.setAttribute(name, new THREE.BufferAttribute(arr, a.itemSize));
  }
  return g;
}

// Lambert replacement keeps phones fast while preserving texture/vertex colour.
// Cache by look (color/map/opacity), not source uuid, so cave meshes can share and merge.
const matCache = new Map();
function lambertLookKey(m, extra = '') {
  const c = m.color ? m.color.getHexString() : 'ffffff';
  const e = m.emissive && m.emissive.getHex ? m.emissive.getHexString() : '000000';
  const ei = (m.emissiveIntensity || 0).toFixed(3);
  const map = m.map ? m.map.uuid : '';
  return [c, e, ei, map, +!!m.vertexColors, +!!m.transparent, (m.opacity ?? 1).toFixed(3), m.side || 0, m.blending || 1, m.depthWrite === false ? 0 : 1, m.alphaTest || 0, extra].join('|');
}
export function lambertFrom(m, { emissive, caveNight } = {}) {
  const key = lambertLookKey(m, (emissive || '') + (caveNight ? ':cn' : ''));
  if (matCache.has(key)) return matCache.get(key);
  const n = new THREE.MeshLambertMaterial({
    color: m.color ? m.color.clone() : 0xffffff, map: m.map || null, vertexColors: !!m.vertexColors,
    flatShading: true, transparent: m.transparent, opacity: m.opacity, alphaTest: m.alphaTest, side: m.side === THREE.BackSide ? THREE.BackSide : (m.transparent || m.alphaTest ? THREE.DoubleSide : m.side)
  });
  if (n.map) n.map.colorSpace = THREE.SRGBColorSpace;
  if (caveNight) { n.emissive = n.color.clone().multiplyScalar(0.18); n.emissiveIntensity = Math.max(n.emissiveIntensity || 0, 0.16); }
  else if (m.emissive && m.emissive.getHex() > 0) { n.emissive = m.emissive.clone(); n.emissiveMap = m.emissiveMap; }
  n.name = m.name;
  matCache.set(key, n);
  return n;
}

/**
 * Bake a GLB into normalised parts: [{geometry, material}], rotated by rot, scaled so that
 * mode ('height'|'max'|'length'|'span') == size, grounded (min y = 0, centred xz) or centred.
 */
export function bakeParts(gltf, { size = 1, mode = 'height', rot = [0, 0, 0], ground = true, M: M0 = null } = {}) { // M0: reuse another bake's normalisation (phone LODs share LOD0's)
  const root = gltf.scene; root.updateMatrixWorld(true);
  const R = new THREE.Matrix4();
  if (rot && rot.seq) { for (const [ax, an] of rot.seq) R.premultiply(new THREE.Matrix4()['makeRotation' + ax.toUpperCase()](an)); }
  else R.makeRotationFromEuler(new THREE.Euler(rot[0], rot[1], rot[2]));
  const parts = []; const box = new THREE.Box3();
  root.traverse(o => {
    if (!o.isMesh) return;
    const g = toFloat(o.geometry.clone());
    g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(R, o.matrixWorld));
    g.computeBoundingBox(); box.union(g.boundingBox);
    parts.push({ geometry: g, material: o.material });
  });
  let M = M0;
  if (!M) {
    const sz = box.getSize(new THREE.Vector3()), c = box.getCenter(new THREE.Vector3());
    const dim = mode === 'height' ? sz.y : mode === 'length' ? sz.z : mode === 'span' ? sz.x : Math.max(sz.x, sz.y, sz.z);
    const s = size / Math.max(dim, 1e-5);
    const T = new THREE.Matrix4().makeTranslation(-c.x * s, ground ? -box.min.y * s : -c.y * s, -c.z * s);
    M = T.multiply(new THREE.Matrix4().makeScale(s, s, s));
  }
  for (const p of parts) { p.geometry.applyMatrix4(M); p.geometry.computeBoundingSphere(); p.geometry.computeBoundingBox(); }
  const b2 = new THREE.Box3(); parts.forEach(p => b2.union(p.geometry.boundingBox));
  return { parts, box: b2, M };
}

// Wing-flap vertex shader: lateral verts beyond `body` beat. `style` picks a phone-readable flying look.
//   buzz     bee/bumblebee rapid shimmer
//   stroke   butterfly/moth slow asymmetric power-stroke
//   blur     hummingbird hover figure-8
//   paired   dragonfly fore/hind out of phase
//   leather  bat deep membrane flaps (fallback when no Flying clip)
//   beat     bird discrete wing beats
export const FLAP_STYLE = { sine: 0, buzz: 1, stroke: 2, blur: 3, paired: 4, leather: 5, beat: 6 };
const flapTimes = [];
export function updateFlaps(t) { for (const f of flapTimes) f.m.userData.uPh.value = t * f.freq; }
export function makeFlapMaterial(base, { amp = 0.5, body = 0.07, span = 1, tint, style = 'sine', freq = 20 } = {}) {
  const m = lambertFrom(base).clone();
  if (tint) m.color.multiply(tint);
  const uPh = { value: 0 }, uA = { value: amp };
  const styleId = FLAP_STYLE[style] ?? FLAP_STYLE.sine;
  m.userData.uPh = uPh; m.userData.uAmp = uA; m.userData.baseAmp = amp; m.userData.flapStyle = style;
  if (skipCustomShaders()) return m;
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uPh = uPh; sh.uniforms.uAmp = uA;
    sh.uniforms.uBody = { value: body * span }; sh.uniforms.uSpan = { value: span * 0.5 };
    sh.uniforms.uStyle = { value: styleId };
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aPhase;\nuniform float uPh,uAmp,uBody,uSpan,uStyle;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        float fax = abs(transformed.x);
        float fw = smoothstep(uBody, uSpan, fax);
        float ph = uPh + aPhase * 6.2831;
        float fs = sin(ph);
        float xFold = 0.14;
        if (uStyle > 0.5 && uStyle < 1.5) {
          fs = sin(ph) * 0.82 + sin(ph * 3.1) * 0.18;
          xFold = 0.10;
        } else if (uStyle > 1.5 && uStyle < 2.5) {
          float s = sin(ph);
          fs = s >= 0.0 ? pow(s, 0.45) : -pow(-s, 1.65);
          xFold = 0.22;
        } else if (uStyle > 2.5 && uStyle < 3.5) {
          fs = sin(ph);
          transformed.z += cos(ph * 2.0) * uAmp * fw * fax * 0.45;
          xFold = 0.08;
        } else if (uStyle > 3.5 && uStyle < 4.5) {
          float side = transformed.z >= 0.0 ? 0.0 : 3.14159;
          fs = sin(ph + side);
          xFold = 0.12;
        } else if (uStyle > 4.5 && uStyle < 5.5) {
          fs = sin(ph);
          xFold = 0.32;
          transformed.z += sin(ph) * uAmp * fw * fax * 0.12;
        } else if (uStyle > 5.5) {
          float s = sin(ph);
          fs = sign(s) * pow(abs(s) + 1e-4, 0.32);
          xFold = 0.18;
        }
        transformed.y += fs * uAmp * fw * fax;
        transformed.x *= 1.0 - xFold * abs(fs) * fw;`);
  };
  m.customProgramCacheKey = () => 'flap-' + styleId;
  flapTimes.push({ m, freq });
  return m;
}
