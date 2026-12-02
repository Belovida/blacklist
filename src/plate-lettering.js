// Work on the original paint only. Each sample belongs to a rear-facing UV island
// just above the plate, and has an adjacent, darker paint sample on the same island.
export function erasePlateLettering(canvas, texture, points) {
  const ctx = canvas.getContext('2d');
  const { width, height } = canvas;
  const toPixel = (u, v) => [Math.floor(u * width), Math.floor((texture.flipY ? 1 - v : v) * height)];
  let changed = false;

  for (const [u, v, referenceU, referenceV] of points) {
    const [px, py] = toPixel(u, v);
    const [rx, ry] = toPixel(referenceU, referenceV);
    const distance = Math.hypot(rx - px, ry - py);
    const radius = Math.min(18, Math.max(2, Math.ceil(distance * .62)));
    const left = Math.max(0, px - radius), top = Math.max(0, py - radius);
    const w = Math.min(width - left, px + radius + 1 - left);
    const h = Math.min(height - top, py + radius + 1 - top);
    const paint = ctx.getImageData(rx, ry, 1, 1).data;
    const paintMax = Math.max(paint[0], paint[1], paint[2]);
    const sample = ctx.getImageData(left, top, w, h);
    const pixels = sample.data;
    let dirty = false;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        if ((left + x - px) ** 2 + (top + y - py) ** 2 > radius ** 2) continue;
        const i = (y * w + x) * 4;
        const hi = Math.max(pixels[i], pixels[i + 1], pixels[i + 2]);
        const lo = Math.min(pixels[i], pixels[i + 1], pixels[i + 2]);
        if (hi < Math.max(121, paintMax + 24) || hi - lo > hi * .29) continue;
        for (let c = 0; c < 3; c++) pixels[i + c] = paint[c];
        dirty = true;
      }
    }
    if (dirty) {
      ctx.putImageData(sample, left, top);
      changed = true;
    }
  }
  return changed;
}
