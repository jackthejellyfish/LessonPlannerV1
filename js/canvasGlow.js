import { isLowQuality } from './quality.js';
/* =========================================================
   CACHED GLOW / BACKDROP LAYERS

   WHY THIS EXISTS — measured, not guessed. `tests/perf.spec.js` under
   6x CPU throttling found the two heaviest games were spending almost
   all of their frame budget on canvas BACKGROUNDS, not on gameplay:

     Ball Pop, idle, no balls, no particles ....... 50.0 ms/frame
     Ball Pop, same, with its 8 bokeh blobs cut ... 16.7 ms/frame
     Fruit Ninja, mid-round ....................... 50.0 ms/frame

   The cause is the same in both: filling a LARGE, alpha-blended
   gradient across a ~1544x784 canvas, every single frame. A radial
   gradient fill has to be rasterized and blended pixel by pixel; eight
   of them covering most of the canvas is several million blended
   pixels per frame, which a work laptop's software rasterizer cannot
   do 60 times a second.

   The fix in both cases is the same, and it's the oldest trick there
   is: rasterize once, then blit. `drawImage` of an already-rasterized
   bitmap is a fundamentally cheaper operation than re-evaluating a
   gradient per pixel — and it costs nothing visually, because the
   thing being drawn is identical every frame.

   Two helpers, because the two cases differ in what stays constant:
     - getGlowSprite(): one blob/glow, moves and pulses every frame,
       but its APPEARANCE is fixed -> cache the sprite, move the blit.
     - createBackdrop(): a whole background layer that is completely
       static until the canvas resizes -> cache the entire layer.

   Both caches are keyed so they survive across frames but rebuild on
   the things that actually change them (colour, size).

   GPU RESETS (2026-12-05: "the background went black when playing").
   A weak PC under strain, or a graphics driver hiccup, can make the
   browser drop and restore its canvases. A restored canvas comes back
   EMPTY, and nothing redraws a cache on its own, so the game went on
   copying an empty sky onto an opaque canvas: black, until the canvas
   changed size (which is why switching to lite mode cured it). Both
   caches now listen for the loss and rebuild.
========================================================= */

/* ---- Colour parsing ------------------------------------------------
   Callers pass ordinary CSS colours (the same hex strings already used
   everywhere else in this app); the sprite needs the raw channels so it
   can fade the SAME colour from opaque to transparent. Alpha in the
   input is ignored on purpose — opacity is applied at blit time via
   globalAlpha, so one cached sprite serves every opacity a caller wants
   instead of needing one sprite per (colour, alpha) pair. */
function parseColor(color){
  const c = String(color).trim();
  if(c[0] === '#'){
    const hex = c.slice(1);
    const full = hex.length === 3 ? hex.split('').map(ch => ch + ch).join('') : hex;
    const n = parseInt(full.slice(0, 6), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  const m = c.match(/-?\d+(\.\d+)?/g);
  return m ? [Number(m[0]) | 0, Number(m[1]) | 0, Number(m[2]) | 0] : [255, 255, 255];
}

/* ---- Radial glow sprites ----
   Rendered once per colour at a fixed resolution and then scaled at
   blit time. SPRITE_SIZE is a deliberate trade: big enough that a large
   background blob scaled up from it doesn't show banding, small enough
   that building one is cheap and a handful of them cost no real memory
   (256*256*4 bytes ~= 260KB each, and this app uses under a dozen
   distinct glow colours in total). */
const SPRITE_SIZE = 256;
const spriteCache = new Map();

// `falloff` shapes the fade: 1 is a plain linear ramp to transparent
// (what a soft background blob wants), higher values concentrate the
// brightness in the middle (what a tight entity glow wants).
export function getGlowSprite(color, falloff = 1){
  const key = color + '|' + falloff;
  let sprite = spriteCache.get(key);
  if(sprite) return sprite;

  const [r, g, b] = parseColor(color);
  sprite = document.createElement('canvas');
  // Wiped by a GPU reset: forget it, and the next draw makes it again.
  const forget = () => { if(spriteCache.get(key) === sprite) spriteCache.delete(key); };
  sprite.addEventListener('contextlost', forget);
  sprite.addEventListener('contextrestored', forget);
  sprite.width = sprite.height = SPRITE_SIZE;
  const sctx = sprite.getContext('2d');
  const mid = SPRITE_SIZE / 2;
  const grad = sctx.createRadialGradient(mid, mid, 0, mid, mid, mid);
  // Explicit intermediate stops rather than two endpoints: a 2-stop
  // radial ramp is visibly linear and reads as a flat disc with a hard
  // edge once scaled up to background-blob size.
  for(let i = 0; i <= 8; i++){
    const t = i / 8;
    grad.addColorStop(t, `rgba(${r},${g},${b},${Math.pow(1 - t, falloff + 1)})`);
  }
  sctx.fillStyle = grad;
  sctx.fillRect(0, 0, SPRITE_SIZE, SPRITE_SIZE);

  spriteCache.set(key, sprite);
  return sprite;
}

// Blits a cached glow centred on (x, y) at the given RADIUS in px.
// `alpha` is the peak opacity at the centre — apply the pulse/fade here
// rather than baking it into the sprite (see getGlowSprite above).
export function drawGlow(ctx, x, y, radius, color, alpha = 1, falloff = 1){
  // Lite mode (js/quality.js): glows are the biggest remaining fill cost
  // and pure decoration, so they are the first thing to go.
  if(alpha <= 0.004 || radius <= 0 || isLowQuality()) return;
  const sprite = getGlowSprite(color, falloff);
  const prev = ctx.globalAlpha;
  ctx.globalAlpha = prev * alpha;
  ctx.drawImage(sprite, x - radius, y - radius, radius * 2, radius * 2);
  ctx.globalAlpha = prev;
}

/* ---- Whole-backdrop caching ----
   For a background that is genuinely static between resizes (Fruit
   Ninja's vertical gradient, Neon Arena's starfield). `renderFn(ctx,
   w, h)` is called only when the size actually changes; every other
   frame is a single opaque blit.

   Returns a `draw(ctx, canvas)` matching the call shape the games'
   existing renderXBackground() functions already have, so adopting it
   is a one-line swap at each call site. */
export function createBackdrop(renderFn){
  let layer = null, lctx = null;
  let w = 0, h = 0;
  let stale = true;

  return function draw(ctx, canvas){
    if(canvas.width === 0 || canvas.height === 0) return;
    if(!layer){
      layer = document.createElement('canvas');
      // A GPU reset empties the layer (see the note at the top): paint
      // it again once the browser gives the canvas back.
      layer.addEventListener('contextlost', () => { stale = true; });
      layer.addEventListener('contextrestored', () => { stale = true; });
      lctx = layer.getContext('2d');
    }
    if(stale || w !== canvas.width || h !== canvas.height || (lctx.isContextLost && lctx.isContextLost())){
      stale = false;
      w = canvas.width;
      h = canvas.height;
      // Assigning the size also clears the layer and resets its state.
      layer.width = w;
      layer.height = h;
      renderFn(lctx, w, h);
    }
    // Backdrops are opaque and cover the full canvas, so this doubles as
    // the frame's clear — callers that used to clearRect first no longer
    // need to, and 'copy' skips blending the blit entirely.
    //
    // Under a screen shake the caller has already translated the
    // context, and a translated 'copy' blit leaves an uncovered strip
    // along one edge (transparent, or BLACK on an opaque canvas). So
    // while shaking: lay the backdrop down untranslated first, then the
    // shaken copy over it. Two blits, but only for the ~300ms of a shake.
    const t = ctx.getTransform();
    const shaken = t.e !== 0 || t.f !== 0;
    ctx.save();
    ctx.globalAlpha = 1;
    if(shaken){
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalCompositeOperation = 'copy';
      ctx.drawImage(layer, 0, 0);
      ctx.setTransform(t);
      ctx.globalCompositeOperation = 'source-over';
    } else {
      ctx.globalCompositeOperation = 'copy';
    }
    ctx.drawImage(layer, 0, 0);
    ctx.restore();
  };
}
