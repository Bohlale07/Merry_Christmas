"use strict";

// Each source strip contains glyphs on transparent pixels. The strip is sampled
// along the projected surface, so curves can pass through individual letters.
const wordInk = (() => {
  const sourceHeight = 34;
  const cache = new Map();
  const metrics = new Map();
  const measure = document.createElement("canvas").getContext("2d");
  const font = (weight) => `${weight} 27px Georgia, serif`;

  function wordWidth(text, weight) {
    const key = weight + "\u0000" + text;
    if (!metrics.has(key)) {
      measure.font = font(weight);
      metrics.set(key, Math.ceil(measure.measureText(text).width) + 5);
    }
    return metrics.get(key);
  }

  function stamp(text, color, weight) {
    const key = weight + "\u0000" + color + "\u0000" + text;
    let image = cache.get(key);
    if (image) return image;
    if (cache.size >= 420) cache.delete(cache.keys().next().value);
    image = document.createElement("canvas");
    image.width = wordWidth(text, weight);
    image.height = sourceHeight;
    const ctx = image.getContext("2d");
    ctx.font = font(weight);
    ctx.fillStyle = color;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, image.width / 2, sourceHeight * .48);
    cache.set(key, image);
    return image;
  }

  function pathFor(surface, v) {
    const samples = 20;
    const lengths = [0];
    const start = surface(0, v);
    const end = surface(1, v);
    const flip = end.x < start.x - 2;
    let previous = flip ? end : start;
    for (let i = 1; i <= samples; i++) {
      const at = surface(flip ? 1 - i / samples : i / samples, v);
      lengths.push(lengths[i - 1] + Math.hypot(at.x - previous.x, at.y - previous.y));
      previous = at;
    }

    function parameter(fraction) {
      const distance = fraction * lengths[samples];
      let lower = 0;
      let upper = samples;
      while (upper > lower + 1) {
        const mid = (upper + lower) >> 1;
        if (lengths[mid] < distance) lower = mid;
        else upper = mid;
      }
      const local = (distance - lengths[lower]) / Math.max(.001, lengths[upper] - lengths[lower]);
      const t = (lower + local) / samples;
      return flip ? 1 - t : t;
    }

    const u = parameter(.5);
    const center = surface(u, v);
    const forward = surface(parameter(.55), v);
    const across = surface(u, v + .04);
    const upsideDown = (forward.x - center.x) * (across.y - center.y) -
      (forward.y - center.y) * (across.x - center.x) < 0;
    return { length: lengths[samples], parameter, upsideDown };
  }

  function line(ctx, surface, v, breadth, text, shade, start = 0, end = 1, track = pathFor(surface, v), weight = 700) {
    const length = track.length * (end - start);
    if (length < 1) return;
    const slices = Math.max(1, Math.ceil(length / 5.5));
    const polarity = track.upsideDown ? -.5 : .5;
    const upper = v - breadth * polarity;
    const lower = v + breadth * polarity;
    const sourceWidth = wordWidth(text, weight);

    for (let i = 0; i < slices; i++) {
      const step = (end - start) / slices;
      const a = track.parameter(start + i * step);
      const b = track.parameter(start + (i + 1) * step);
      const mid = (a + b) / 2;
      const left = surface(a, upper);
      const right = surface(b, upper);
      const top = surface(mid, upper);
      const bottom = surface(mid, lower);
      const ink = stamp(text, typeof shade === "string" ? shade : shade(mid, v), weight);
      const x = i * sourceWidth / slices;
      const width = sourceWidth / slices;
      ctx.save();
      ctx.transform(right.x - left.x, right.y - left.y, bottom.x - top.x, bottom.y - top.y, left.x, left.y);
      ctx.drawImage(ink, x, 0, width, sourceHeight, 0, 0, 1.035, 1);
      ctx.restore();
    }
  }

  function patch(ctx, { surface, rows, texts, shade, spacing = 1, columns = 1, padding = .025, edge, opacity = 1, weight = 700 }) {
    ctx.save();
    ctx.globalAlpha *= opacity;
    for (let row = 0; row < rows; row++) {
      const v = (row + .5) / rows;
      const track = pathFor(surface, v);
      for (let column = 0; column < columns; column++) {
        const phrase = texts((row * columns) + column);
        line(ctx, surface, v, spacing / rows, phrase, shade,
          (column + padding) / columns, (column + 1 - padding) / columns, track, weight);
      }
    }
    if (edge) {
      line(ctx, surface, .032, .065, texts(0), edge, .02, .98, undefined, weight);
      line(ctx, surface, .966, .063, texts(rows * columns - 1), edge, .02, .98, undefined, weight);
    }
    ctx.restore();
  }

  return { line, patch };
})();
