// Rendering resolution. The game world is always 384x216 "art pixels"; the
// canvas is rendered Z times larger so text can use a real vector font at
// full sharpness while pixel art stays nearest-neighbour crisp.
export const VW = 384, VH = 216;

function pickZ() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const fit = Math.min(window.innerWidth / VW, window.innerHeight / VH) * dpr;
  return Math.max(3, Math.min(5, Math.round(fit)));
}

export const Z = pickZ();
