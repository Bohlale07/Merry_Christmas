"use strict";

const artwork = (() => {
  const width = 480;
  const height = 420;
  const love = card.languages.map(({ text }) => text);
  const tau = Math.PI * 2;
  const clamp = (n, min = 0, max = 1) => Math.max(min, Math.min(max, n));
  const mix = (a, b, n) => a + (b - a) * n;
  const ease = (n) => 1 - (1 - clamp(n)) ** 3;
  const smooth = (n) => {
    const t = clamp(n);
    return t * t * (3 - 2 * t);
  };
  const point = (x, y, z = 0) => ({ x, y, z });
  const blend = (a, b, t) => point(mix(a.x, b.x, t), mix(a.y, b.y, t), mix(a.z, b.z, t));
  const tone = (colors, t) => colors[Math.round(clamp(t) * (colors.length - 1))];
  const tones = new WeakMap();
  function shaded(colors, t) {
    let steps = tones.get(colors);
    if (!steps) {
      const rgb = colors.map(color => [1, 3, 5].map(start => parseInt(color.slice(start, start + 2), 16)));
      steps = Array.from({ length: 65 }, (_, index) => {
        const amount = index * (rgb.length - 1) / 64;
        const a = Math.min(rgb.length - 2, Math.floor(amount));
        return "#" + rgb[a].map((channel, c) =>
          Math.round(mix(channel, rgb[a + 1][c], amount - a)).toString(16).padStart(2, "0")).join("");
      });
      tones.set(colors, steps);
    }
    return steps[Math.round(clamp(t) * 64)];
  }
  const words = (start = 0) => (i) => love[(i + start) % love.length];
  const joke = () => card.joke;
  const scarlet = ["#580919", "#9c0c24", "#d91836", "#f1394e", "#ff5f6a", "#ff9e9e"];
  const auburn = ["#3f1a13", "#713326", "#a3523d", "#bd7555", "#dfa180", "#f8cba9"];
  const sepals = ["#133022", "#20543b", "#388459", "#65ad73", "#9bce90", "#d1e2a5"];
  const silver = ["#293f3b", "#526e68", "#8ba39b", "#b5d4c4", "#e4f6e1"];
  const gold = ["#614021", "#987042", "#c59354", "#edbe75", "#ffdf9f", "#fff1c7"];
  const ivory = ["#70764c", "#a3ae7a", "#d0d2aa", "#f2edd0", "#fff6dd", "#fffef5"];

  function random(seed) {
    let number = seed;
    return () => {
      number = (1664525 * number + 1013904223) >>> 0;
      return number / 4294967296;
    };
  }

  function bezier(a, b, c, d) {
    return (t) => {
      const s = 1 - t;
      const mix4 = (key) => s ** 3 * a[key] + 3 * s * s * t * b[key] + 3 * s * t * t * c[key] + t ** 3 * d[key];
      return point(mix4("x"), mix4("y"), mix4("z"));
    };
  }

  const curve = (...pairs) => bezier(...pairs.map(([x, y, z]) => point(x, y, z)));
  function strap(center, halfWidth, lift = () => 0) {
    return (u, v) => {
      const a = center(clamp(u - .002));
      const b = center(clamp(u + .002));
      const middle = center(u);
      const offset = (v * 2 - 1) * halfWidth(u);
      const angle = Math.atan2(b.y - a.y, b.x - a.x);
      return point(middle.x - offset * Math.sin(angle), middle.y + offset * Math.cos(angle) + lift(u, v), middle.z);
    };
  }

  function between(a, b, fold = 0, depth = 0) {
    return (u, v) => {
      const p = blend(a(u), b(u), v);
      p.y += fold * Math.sin(Math.PI * v) * Math.sin(Math.PI * u);
      p.x += fold * .28 * Math.sin(tau * v) * Math.sin(Math.PI * u);
      p.z += depth * (1 - u * .85) + fold * .8 * Math.sin(Math.PI * v);
      return p;
    };
  }

  function tubeSide(center, radius, direction) {
    return (u, v) => {
      const mid = center(u);
      const before = center(clamp(u - .003));
      const after = center(clamp(u + .003));
      const angle = Math.atan2(after.y - before.y, after.x - before.x);
      const section = (v - .5) * Math.PI + direction * .24 * Math.sin(Math.PI * u);
      const across = radius(u) * Math.sin(section);
      const depth = direction * radius(u) * Math.cos(section);
      return point(mid.x - across * Math.sin(angle) + depth * .19 * Math.cos(angle),
        mid.y + across * Math.cos(angle) + depth * .19 * Math.sin(angle), mid.z + depth);
    };
  }

  function traceFootprint(footprint, surface) {
    for (let edge = 0; edge < 2; edge++) {
      for (let i = 0; i <= 32; i++) {
        const { x, y } = surface(edge ? 1 - i / 32 : i / 32, edge);
        if (edge === 0 && i === 0) footprint.moveTo(x, y);
        else footprint.lineTo(x, y);
      }
    }
    footprint.closePath();
  }

  function mark(surface, rows, shade, texts = words(), columns = 1, spacing = 1.22) {
    return { surface, rows, shade, texts, columns, spacing };
  }

  function plantInk(surface, rows, shade, texts, columns, spacing, opacity, edge = null) {
    return { surface, rows, shade, texts, columns, spacing, opacity, edge, weight: 500 };
  }

  function bounds(patches) {
    let left = Infinity, top = Infinity, right = -Infinity, bottom = -Infinity;
    for (const { surface } of patches) {
      for (let u = 0; u <= 10; u++) {
        for (let v = 0; v <= 6; v++) {
          const { x, y } = surface(u / 10, v / 6);
          left = Math.min(x, left);
          top = Math.min(y, top);
          right = Math.max(x, right);
          bottom = Math.max(y, bottom);
        }
      }
    }
    const x = Math.floor(left) - 4;
    const y = Math.floor(top) - 4;
    return { x, y, w: Math.ceil(right) - x + 4, h: Math.ceil(bottom) - y + 4 };
  }

  function piece(patches, start = 0, span = .35, pivot = null, { occludes = true } = {}) {
    const box = bounds(patches);
    const footprint = occludes ? new Path2D() : null;
    if (footprint) {
      for (const patch of patches) {
        patch.footprint = new Path2D();
        traceFootprint(patch.footprint, patch.surface);
        footprint.addPath(patch.footprint);
      }
    }
    return {
      patches, start, span, box, footprint,
      pivot: pivot ?? point(box.x + box.w / 2, box.y + box.h / 2),
      image: null
    };
  }

  function hideRearInk(ctx, footprint) {
    if (!footprint) return;
    // Opaque objects knock out hidden ink. Botanical parts only contribute
    // their own lettering, including wherever the contours overlap.
    ctx.save();
    ctx.globalCompositeOperation = "destination-out";
    ctx.fill(footprint);
    ctx.restore();
  }

  function renderPieces(pieces, box, density) {
    const bitmap = document.createElement("canvas");
    bitmap.width = Math.ceil(box.w * density);
    bitmap.height = Math.ceil(box.h * density);
    const ctx = bitmap.getContext("2d");
    ctx.scale(density, density);
    ctx.translate(-box.x, -box.y);
    for (const { patches } of pieces) {
      for (const patch of patches) {
        hideRearInk(ctx, patch.footprint);
        wordInk.patch(ctx, patch);
      }
    }
    return bitmap;
  }

  function renderPiece(ctx, part) {
    part.image ??= renderPieces([part], part.box, 2.75);
    const { x, y, w, h } = part.box;
    hideRearInk(ctx, part.footprint);
    ctx.drawImage(part.image, x, y, w, h);
  }

  function bow(x, y, width, height, palette, seed, length) {
    const ink = (u, v) => tone(palette, .26 + .68 * Math.sin(Math.PI * v) - .17 * Math.sin(u * tau));
    const strips = [];
    for (const side of [-1, 1]) {
      const ratio = side < 0 ? 1 : .88;
      const tip = (u, v) => {
        const a = u * tau;
        const wide = Math.sin(Math.PI * u);
        const band = (v - .5) * width * .235 * (.48 + .52 * wide);
        return point(
          x + side * (width * ratio * wide + band * Math.sin(a) * .57),
          y - height * .89 * wide + side * height * .28 * Math.sin(a) + band * Math.cos(a)
        );
      };
      const tail = strap(curve([x, y + 2], [x + side * width * .4, y + height * .55],
        [x + side * width * 1.28, y + length * .56], [x + side * width * 1.23, y + length]),
        (u) => width * (.12 + .075 * u), (u, v) => 8 * smooth((u - .84) / .16) * (1 - Math.abs(v * 2 - 1)));
      strips.push(mark(tail, 10, ink, words(seed + side + 2), 2));
      strips.push(mark(tip, 10, ink, words(seed + side + 30), 3));
    }
    const knot = strap(curve([x - width * .18, y - 1], [x - width * .1, y - 4],
      [x + width * .12, y - 4], [x + width * .19, y]), (u) => 2 + width * .1 * Math.sin(Math.PI * u));
    strips.push(mark(knot, 6, ink, words(seed + 70)));
    return strips;
  }

  function cube(second) {
    const half = 76;
    const seam = 135;
    const full = 152;
    const yaw = second ? .92 : .59;
    const pitch = .365;
    const project = (x, y, z) => {
      const horizontal = x * Math.cos(yaw) - y * Math.sin(yaw);
      const forward = x * Math.sin(yaw) + y * Math.cos(yaw);
      const depth = forward * Math.cos(pitch) + z * Math.sin(pitch);
      const scale = 950 / (950 - depth);
      const vertical = forward * Math.sin(pitch) - z * Math.cos(pitch);
      return point(240 + horizontal * scale, 338 + vertical * scale, depth);
    };
    const tiling = (a, b, c, d) => (u, v) => {
      const x = mix(mix(a[0], b[0], u), mix(c[0], d[0], u), v);
      const y = mix(mix(a[1], b[1], u), mix(c[1], d[1], u), v);
      const z = mix(mix(a[2], b[2], u), mix(c[2], d[2], u), v);
      return project(x, y, z);
    };
    const front = (minX, maxX, y, z, low) => tiling(
      [minX, y, z], [maxX, y, z], [minX, y, low], [maxX, y, low]);
    const right = (minY, maxY, x, z, low) => tiling(
      [x, minY, z], [x, maxY, z], [x, minY, low], [x, maxY, low]);
    const top = (minX, maxX, minY, maxY, z) => tiling(
      [minX, minY, z], [maxX, minY, z], [minX, maxY, z], [maxX, maxY, z]);
    const paper = second ? ["#091b19","#16332f","#236157","#3ca890","#98d8bf"] :
      ["#4a0019","#79001f","#a5082c","#d41635","#f22c43"];
    const trim = second ? ["#53595b","#96a6ad","#b7c6cf","#deeff0","#ffffff"] : gold;
    const color = (pal, shade, slope) => (u, v) => tone(pal, shade + slope * v + .12 * (1 - u));
    const wide = 15;
    const frontFace = (z, low, h, n, shade, offset) => [
      mark(front(-h, -wide, h, z, low), n, color(paper, shade, -.20), words(offset), 2, 1.34),
      mark(front(-wide, wide, h, z, low), n, color(trim, .91, -.19), words(offset + n * 2), 1, 1.35),
      mark(front(wide, h, h, z, low), n, color(paper, shade, -.20), words(offset + n * 3), 2, 1.34)
    ];
    const rightFace = (z, low, h, n, shade, offset) => [
      mark(right(-h, -wide, h, z, low), n, color(paper, shade, -.18), words(offset), 2, 1.3),
      mark(right(-wide, wide, h, z, low), n, color(trim, .60, -.16), words(offset + n * 2), 1, 1.31),
      mark(right(wide, h, h, z, low), n, color(paper, shade, -.18), words(offset + n * 3), 2, 1.3)
    ];
    const base = piece([
      ...frontFace(seam, 0, half, 29, .78, 0),
      ...rightFace(seam, 0, half, 29, .53, 130),
    ]);
    const inside = piece([
      mark(front(-half + 4, half - 4, -half + 4, seam, seam - 28), 8, color(paper, .35, -.25), words(65), 4),
      mark(right(-half + 4, half - 4, -half + 4, seam, seam - 28), 8, color(paper, .37, -.23), words(80), 4),
      mark(top(-half, half, -half, -half + 4, seam), 1, color(paper, .75, 0), words(20), 4),
      mark(top(-half, -half + 4, -half, half, seam), 28, color(paper, .56, 0), words(10)),
      mark(top(-half, half, half - 4, half, seam), 1, color(paper, .68, 0), words(37), 4),
      mark(top(half - 4, half, -half, half, seam), 28, color(paper, .55, 0), words(22))
    ]);
    const cap = half + 2;
    const topPatches = [];
    const breaks = [-cap, -wide, wide, cap];
    for (let row = 0; row < 3; row++) {
      for (let column = 0; column < 3; column++) {
        const band = row === 1 || column === 1;
        const face = top(breaks[column], breaks[column + 1], breaks[row], breaks[row + 1], full);
        topPatches.push(mark(face, row === 1 ? 8 : 15,
          color(band ? trim : paper, band ? .92 : .81, -.10), words(26 + row * 36 + column * 15), column === 1 ? 1 : 2));
      }
    }
    const knot = project(0, 0, full);
    const lid = piece([
      ...topPatches,
      ...frontFace(full, seam + 1.6, cap, 5, .79, 28),
      ...rightFace(full, seam + 1.6, cap, 5, .56, 72),
      ...bow(knot.x, knot.y - 6, second ? 54 : 61, second ? 32 : 37, trim, 38, 22)
    ]);
    const mouth = project(0, 0, seam);
    const gift = [];
    function satin(u,v) {
      const edge = Math.abs(2*v-1);
      const sheen = .23*Math.cos(10*u+v*3) + .09*Math.sin(23*u-4*v);
      return shaded(trim, .67 + sheen + .13*Math.cos(4*v) + (edge>.96 ? .29 : 0));
    }
    function parcelTone(u,v,band) {
      if (band) return satin(v*.41,u);
      return shaded(paper, .64 + .23*v - .09*u + .055*Math.cos(u*6) - .4*smooth((v-.93)/.07));
    }
    const room = (x, y, z) => point(240 + x * Math.cos(yaw) - y * Math.sin(yaw),
      281 + (x * Math.sin(yaw) + y * Math.cos(yaw)) * Math.sin(pitch) - (z - half) * Math.cos(pitch),
      (x * Math.sin(yaw) + y * Math.cos(yaw)) * Math.cos(pitch) + (z - half) * Math.sin(pitch));
    for (let side = 0; side < 6; side++) {
      for (let segment = 0; segment < 3; segment++) {
        const face = (u, v) => {
          const along = mix(breaks[segment], breaks[segment + 1], u) * half / cap;
          const across = mix(-half, half, v);
          if (side < 2) return room(along, side ? -half : half, v * seam);
          if (side < 4) return room(side === 2 ? half : -half, along, v * seam);
          return side === 4 ? room(along * cap / half, across * cap / half, full) : room(along, across, 0);
        };
        const tint = (u,v) => parcelTone(u,v,segment===1 || (side===4 && v>=.4 && v<=.6));
        const skin = mark(face,34,tint,words(side*37+segment*14),segment===1 ? 1 : 3,1.42);
        skin.vSteps = side===4 ? 48 : 22;
        skin.cap = side===4;
        gift.push(skin);
        if (side < 4) {
          const capFace = (u, v) => {
            const along = mix(breaks[segment], breaks[segment + 1], u);
            const level = mix(seam - 1.2, full, v);
            return side < 2 ? room(along, side ? -cap : cap, level)
              : room(side === 2 ? cap : -cap, along, level);
          };
          gift.push(mark(capFace, 7, (u, v) => segment===1 ? satin(.48+v*.09,u) : shaded(paper, .53 + .37*v),
            words(79 + side * 14 + segment), segment === 1 ? 1 : 3));
          gift.at(-1).cap = true;
        }
      }
    }
    const ribbon = (surface,seed,count) => {
      gift.push({...mark(surface,12,satin,words(seed),count),cap:true,uSteps:48,vSteps:14});
    };
    for (const side of [-1,1]) {
      // Each satin loop has a high outward run, a rolled tip and a lower return.
      for (let i=0;i<3;i++) {
        const angle = (second ? .31 : -.38) + i*(second ? 1.04 : .78);
        const run = [62,44,50][i];
        ribbon((u,v) => {
          const spread = Math.sin(Math.PI*u);
          const lane = (v-.5)*(13+spread*17);
          const along = side*(4+run*spread);
          const across = lane+side*5*Math.sin(u*tau);
          const lift = 10 + spread*(16+6*(i===1)+15*Math.cos(u*Math.PI)+lane*.24*side)
            + 2*Math.sin(v*Math.PI) + 1.5*Math.sin(u*9);
          return room(along*Math.cos(angle)-across*Math.sin(angle),
            across*Math.cos(angle)+along*Math.sin(angle),full+lift);
        },52+side*12+i*30,4);
      }
      ribbon((u,v) => {
        const t = u - smooth((u-.82)/.18)*.12*(1-Math.abs(2*v-1));
        return room(side*(5+53*t)+(v-.5)*20, 3+t*62-side*(v-.5)*14,
          full+6+Math.sin(t*10)*3+2*Math.sin(v*Math.PI));
      },23+side*7,2);
    }
    ribbon((u,v) => room(14*Math.cos(u*tau)*Math.sin(v*Math.PI),
      11*Math.sin(u*tau)*Math.sin(v*Math.PI),full+15+11*Math.cos(v*Math.PI)),60,2);
    return { base,lid,inside,mouth,orbit:{patches:gift,solid:true,parcel:true} };
  }

  // A local tilted flower plane supplies both projected geometry and depth.
  function flowerPlane(x, y, bearing, tilt, roll, depth = 0) {
    const cos = Math.cos(bearing);
    const sin = Math.sin(bearing);
    return (a, b, z) => {
      const side = a * Math.cos(roll) - b * Math.sin(roll);
      const run = a * Math.sin(roll) + b * Math.cos(roll);
      const reach = run * Math.cos(tilt) - z * Math.sin(tilt);
      return point(x + side * cos - reach * sin, y + side * sin + reach * cos,
        depth + run * Math.sin(tilt) + z * Math.cos(tilt));
    };
  }

  function petal(plane, angle, size, seed, spider) {
    const rng = random(seed);
    const length = size * mix(.89, 1.10, rng());
    const breadth = size * (spider ? .147 : mix(.277, .344, rng()));
    const bend = (rng() - .48) * length * (spider ? .32 : .19);
    return (u, v) => {
      const side = v * 2 - 1;
      const tip = smooth((u - .64) / .36);
      const pulse = Math.sin(Math.PI * clamp(u));
      const edge = Math.sin(u * tau * (spider ? 3.65 : 2.78) + seed * .33);
      const profile = spider ? .08 + .92 * pulse ** .7 : .034 + pulse ** .72 * (.78 + .36 * u);
      const widthWave = 1 + edge * (spider ? .29 : .043) * Math.abs(side);
      const lateral = side * breadth * profile * widthWave + bend * u * u;
      const back = spider ? .32 * tip : .035 * tip;
      const along = length * (.035 + u - back + side * .055 * pulse);
      const rise = spider
        ? length * (.42 * Math.sin(Math.PI * u * .93) - .41 * tip + .065 * edge * u)
        : length * (.44 * Math.sin(Math.PI * u * .69) - .265 * tip + .095 * side * side * pulse +
          .023 * edge * side * pulse - .028 * Math.exp(-side * side * 38) * pulse + .007 * Math.cos(side*13) * pulse);
      return plane(along * Math.cos(angle) - lateral * Math.sin(angle),
        along * Math.sin(angle) + lateral * Math.cos(angle), rise);
    };
  }

  function stamen(plane, angle, length, red, seed) {
    const factor = red ? 1 : .52;
    const x = Math.cos(angle) * length * factor;
    const y = Math.sin(angle) * length * factor;
    const direction = red ? .42 : .14;
    const line = strap(bezier(plane(0, 0, 2), plane(x * .23, y * .27, length * .68),
      plane(x * .60 - y * direction, y * .60 + x * direction, length * (red ? .82 : .66)),
      plane(x, y, length * (red ? .71 : .65))), (u) => mix(red ? 1.21 : 1.7, red ? .79 : 1.08, u));
    const tip = line(1, .5);
    const start = line(.93, .5);
    const a = Math.atan2(tip.y - start.y, tip.x - start.x) + (red ? .32 : .67);
    const reach = red ? 5.3 : 7.6;
    const cap = strap(curve(
      [tip.x - Math.cos(a) * reach, tip.y - Math.sin(a) * reach],
      [tip.x - Math.cos(a) * reach * .35 + 2, tip.y - Math.sin(a) * reach * .25],
      [tip.x + Math.cos(a) * reach * .35 + 2, tip.y + Math.sin(a) * reach * .3],
      [tip.x + Math.cos(a) * reach, tip.y + Math.sin(a) * reach]),
    (u) => (.36 + .64 * Math.sin(Math.PI * u)) * (red ? 1.85 : 2.51));
    const anther = (u,v) => {
      const p = cap(u,v);
      p.z = tip.z+1.6*Math.sin(v*Math.PI) + (u-.5)*2;
      return p;
    };
    return [
      mark(line, 1, (u) => red ? shaded(scarlet, .55 + .24*u) : shaded(ivory, .35 + .55 * u), words(seed), red ? 2 : 1, 1),
      mark(anther, 3, (u, v) => red ? shaded(scarlet, .25 + .4*v) : shaded(["#42110d", "#84230c", "#b84819", "#f08823"], .11 + .65*v), words(seed + 42), 1, 1.32)
    ];
  }

  function bouquet() {
    const pieces = [];
    const landmarks = [];
    const tie = point(237, 329);
    function add(patches, start, span, pivot = tie) {
      pieces.push(piece(patches, start, span, pivot, { occludes: false }));
    }

    const paper = ["#021811", "#062c20", "#0c5035", "#19704e", "#459971", "#afdca7"];
    function fold(a, b, crease, light, offset) {
      const depth = Math.min(a[0][1], b[0][1]) < 156 ? -57 : 54;
      return plantInk(between(curve(...a), curve(...b), crease, depth), 21,
        (u, v) => shaded(paper, light + .32 * Math.sin(Math.PI * v) - .18 * u + .29 * (1 - smooth(v * 6)) + (u<.014 ? .27 : 0)),
        words(offset), 3, 1.18, .45, tone(paper, light + .26));
    }
    const pinch = [237, 327];
    const back = [
      fold([[51, 153], [74, 238], [177, 294], [231, 332]],
        [[108, 90], [125, 205], [201, 287], pinch], 13, .29, 19),
      fold([[105, 89], [124, 219], [209, 278], pinch],
        [[202, 41], [194, 187], [222, 279], [246, 326]], -19, .20, 56),
      fold([[198, 46], [185, 190], [224, 294], [240, 328]],
        [[324, 66], [330, 185], [286, 284], [244, 326]], -18, .25, 103),
      fold([[324, 63], [320, 181], [285, 288], [243, 326]],
        [[403, 120], [412, 200], [303, 291], [243, 331]], 19, .36, 48),
      fold([[394, 130], [392, 211], [284, 291], [246, 332]],
        [[441, 174], [412, 243], [307, 302], [245, 334]], 13, .46, 96)
    ];
    add(back, .17, .36);

    const lilyHeads = [
      { x: 205, y: 169, radius: 93, bearing: -.14, tilt: -.38, roll: .10, turn: -.50, delay: .48 },
      { x: 158, y: 86, radius: 70, bearing: .53, tilt: .35, roll: .34, turn: -.16, delay: .41 },
      { x: 250, y: 81, radius: 63, bearing: -.25, tilt: .41, roll: .28, turn: .34, delay: .45 },
      { x: 98, y: 159, radius: 52, bearing: .12, tilt: -.57, roll: .88, turn: -.2, delay: .47 },
      { x: 298, y: 222, radius: 67, bearing: -.61, tilt: -.38, roll: .25, turn: .22, delay: .53 }
    ];
    const spiders = [
      { x: 302, y: 86, radius: 46, bearing: -.37, tilt: .87, roll: .22, turn: .29, delay: .39 },
      { x: 351, y: 121, radius: 55, bearing: -.62, tilt: .74, roll: -.12, turn: .63, delay: .42 },
      { x: 373, y: 148, radius: 49, bearing: -.42, tilt: .62, roll: .28, turn: .15, delay: .45 },
      { x: 346, y: 176, radius: 56, bearing: .03, tilt: .67, roll: -.47, turn: .45, delay: .49 },
      { x: 94, y: 107, radius: 42, bearing: -.31, tilt: .78, roll: .22, turn: .33, delay: .42 },
      { x: 118, y: 214, radius: 45, bearing: .24, tilt: .49, roll: -.14, turn: -.26, delay: .52 }
    ];
    const leadingStem = curve([237, 352], [227, 300], [231, 232], [218, 173]);
    const stemColors = ["#295d49", "#44806a", "#5a9f80", "#82c2a1", "#b2d2a0"];
    const stemPatches = [...spiders, ...lilyHeads].flatMap(({ x, y }, i) => {
      const leading = i === spiders.length;
      const center = leading ? leadingStem : curve([236 + (i % 6 - 2) * 2, 341],
        [236 + (x - 237) * .31, 258], [x - (i % 3) * 9, y + 43], [x, y + 2]);
      const radius = (u) => leading ? mix(5.7, 3.55, u) : mix(2.8, 1.55, u);
      const columns = leading ? 10 : 7;
      return [
        plantInk(tubeSide(center, radius, -1), leading ? 5 : 3,
          (u, v) => tone(stemColors, .29 + .20 * Math.sin(Math.PI * v)), words(i * 7 + 43), columns, 1.16, leading ? .48 : .37),
        plantInk(tubeSide(center, radius, 1), leading ? 5 : 3,
          (u, v) => tone(stemColors, .49 + .44 * Math.sin(Math.PI * v) - .11 * u), words(i * 7), columns, 1.30, leading ? .84 : .70)
      ];
    });
    const node = leadingStem(.54);
    const foliage = [
      [[node.x, node.y], [172, 253], [88, 208], [51, 148], 16],
      [[node.x, node.y - 3], [254, 230], [290, 204], [307, 186], 15],
      [[168, 190], [130, 151], [93, 118], [78, 128], 12],
      [[196, 246], [178, 225], [100, 211], [65, 201], 15],
      [[215, 255], [173, 242], [142, 210], [144, 188], 10],
      [[279, 248], [307, 248], [355, 217], [390, 203], 15],
      [[274, 213], [284, 194], [314, 152], [324, 137], 13],
      [[289, 207], [321, 207], [370, 191], [412, 174], 12],
      [[230, 207], [233, 179], [250, 128], [249, 108], 13],
      [[211, 153], [217, 106], [249, 66], [250, 40], 9]
    ].flatMap(([a, b, c, d, width], i) => {
      const center = curve(a, b, c, d);
      const leaf = strap(center, (u) => .5 + width * Math.sin(Math.PI * u) ** 1.16,
        (u, v) => 8 * Math.sin(Math.PI * u) * (Math.abs(v * 2 - 1) - .24 * Math.sin(v * tau)));
      const surface = (u, v) => {
        const p = leaf(clamp(u + .18 * (v - .5) * Math.sin(Math.PI * u)), v);
        return point(p.x, p.y, Math.sin(Math.PI * u) * (i % 2 ? 28 : -21) + (v - .5) * width);
      };
      const shade = (u, v) => tone(stemColors, .44 + .26 * Math.sin(v * Math.PI) + .23 * u - .18 * Math.cos(v * tau));
      return [
        plantInk(surface, i < 2 ? 10 : 7, shade, words(i * 17 + 8), i < 2 ? 2 : 1, 1.15, i < 2 ? .86 : .64, "#659e80"),
        plantInk(strap(center, (u) => 1.25 - .9 * u), 1, "#9bba8c", words(i * 17 + 57), i === 0 ? 5 : 3, 1.02, .8)
      ];
    });
    add(stemPatches, .19, .43);
    add(foliage, .26, .41);

    const lowerWrap = [
      fold([[226, 322], [222, 349], [201, 374], [191, 400]],
        [[236, 326], [238, 354], [232, 387], [236, 412]], -12, .42, 24),
      fold([[235, 327], [238, 353], [232, 387], [235, 410]],
        [[244, 325], [260, 352], [278, 379], [284, 397]], 13, .47, 71),
      fold([[242, 330], [248, 360], [255, 377], [263, 405]],
        [[248, 329], [275, 349], [287, 374], [301, 388]], 6, .24, 16)
    ];
    const cuffs = [
      fold([[52, 175], [89, 240], [163, 273], [232, 337]],
        [[108, 211], [127, 252], [198, 301], [242, 332]], 11, .55, 10),
      fold([[109, 211], [142, 254], [196, 298], [240, 333]],
        [[192, 238], [194, 271], [229, 309], [241, 331]], -19, .41, 39),
      fold([[192, 238], [205, 282], [230, 303], [240, 331]],
        [[328, 224], [307, 265], [269, 300], [244, 334]], 14, .48, 89),
      fold([[327, 226], [311, 275], [268, 304], [240, 334]],
        [[436, 181], [412, 237], [313, 302], [246, 333]], -6, .49, 1)
    ];
    add(lowerWrap, .28, .38);
    add(cuffs, .28, .37);

    function bloom(flower, index, spider) {
      const { x, y, radius, bearing, tilt, roll, turn, delay } = flower;
      const depth = spider ? [27, 4, 25, 45, 6, 42][index] : [85, 12, -4, 20, 68][index];
      const plane = flowerPlane(x, y, bearing, tilt, roll, depth);
      const center = point(x, y);
      const petals = [];
      const rows = spider ? 7 : 17;
      for (let k = 0; k < 6; k++) {
        const angle = turn + tau / 6 * k;
        const seed = index * 13 + k * 17 + 16;
        const surface = petal(plane, angle, radius * (k % 2 ? .91 : 1.05), seed, spider);
        const first = index * 30 + k * 5;
        const depth = surface(.61, .5).z;
        const speckle = random(seed + 181);
        const freckles = Array.from({ length: 23 }, () => [mix(.16, .51, speckle()), mix(.14, .86, speckle())]);
        const whiteTepal = ["#638938", "#aac451", "#dde99c", "#fffbd8", "#fffff4", "#ffffff"];
        const shade = (u, v) => {
          const fold = Math.cos((v - .42) * Math.PI);
          const light = Math.cos(angle - .9) * .046 + (k % 2) * .04;
          if (spider) return shaded(scarlet, .29 + .25 * fold + light + .16 * u + .11 * Math.cos(u * tau * 2));
          if (freckles.some(([x, y]) => ((x-u)/.009)**2 + ((y-v)/.020)**2 < 1)) return "#822e21";
          return shaded(whiteTepal, .15 + .64 * smooth((u - .01)/.36) + .12 * fold + light - .10*Math.exp(-((v-.5)**2)/.0006));
        };
        const phrases = (row) => {
          if (spider) return love[(seed + row * 7) % love.length];
          if (row >= 4 && row <= 12 && row % 2 === 0) return love[first + (row - 4) / 2];
          return love[(first + row * 13 + 20) % love.length];
        };
        const spacing = spider ? 1.45 : 1.36;
        const edge = spider ? null : tone(ivory, .69 + .24 * Math.cos(angle - .3));
        const patch = plantInk(surface, rows, shade, phrases, 1, spacing, index === 0 && !spider ? .94 : .79, edge);
        // The five stops on a tepal are rows in its actual UV atlas.
        if (!spider) patch.reading = { first };
        patch.uSteps = spider ? 38 : 56;
        patch.vSteps = spider ? 8 : 26;
        petals.push({ depth, patch });
        if (!spider) {
          for (let row = 0; row < 5; row++) {
            const v = (2.5 + row*2) / 13;
            const location = surface(.5, v);
            landmarks[first + row] = {
              ...location, surface, u: .5, v, breadth: spacing / rows, text: love[first + row], weight: patch.weight
            };
          }
        }
      }
      petals.sort((a, b) => a.depth - b.depth);
      for (let i = 0; i < petals.length; i++) {
        add([petals[i].patch], delay + i * .018, .27, center);
      }

      const attachments = [];
      for (let k = 0; k < 6; k++) {
        const variation = 1 + .12 * Math.sin((index + 1) * (k + 1));
        const reach = radius * variation * (spider ? 1.37 : .87);
        attachments.push(...stamen(plane, turn + .23 + tau / 6 * k, reach, spider, index * 15 + k * 7));
      }
      attachments.push(...stamen(plane, turn + 1.1, radius * (spider ? 1.14 : .83), spider, index + 21));
      add(attachments.map((patch) => ({ ...patch, opacity: .86, weight: 500 })), delay + .12, .25, center);
    }

    spiders.forEach((flower, i) => bloom(flower, i, true));
    [1, 2, 3, 4, 0].forEach((index) => bloom(lilyHeads[index], index, false));
    // Bring the knot and both loops forward of the gathered paper.
    const tieBow = bow(239, 328, 42, 24, gold, 14, 58);
    add(tieBow.map(({surface,...patch},i) => ({...patch, surface(u,v) {
      const p = surface(u,v);
      const side = i<2 ? -1 : 1;
      if (i===0 || i===2) {
        p.x -= side*u*u*21;
        p.y += side*5*u;
      }
      if (i===1 || i===3) p.y += 6*Math.sin(u*tau)*side;
      p.z = 64 + 12*Math.sin(Math.PI*u) + i*3 + 2*Math.cos(tau*v);
      return p;
    }})), .60, .32);
    return { pieces, landmarks };
  }

  function hand() {
    const pieces = [];
    const skin = ["#49251b", "#713b2b", "#935338", "#b87551", "#d2956b", "#e4ae87"];
    const nailColors = ["#784836", "#a46c57", "#be8a71", "#d6a58d"];
    const joints = (u) => Math.exp(-((u - .47) ** 2) / .00038) + Math.exp(-((u - .72) ** 2) / .00046);
    function tube(path, radius, thickness = 1) {
      return (u, v) => {
        const p = path(u);
        const a = path(clamp(u - .002));
        const b = path(clamp(u + .002));
        const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z;
        const planar = Math.hypot(dx, dy) || 1;
        const length = Math.hypot(dx, dy, dz) || 1;
        const extent = radius(u);
        const sideways = extent * Math.sin(v * tau) / planar;
        const around = extent * thickness * Math.cos(v * tau) / length;
        return point(p.x - dy * sideways - dz * dx / planar * around,
          p.y + dx * sideways - dz * dy / planar * around,
          p.z + planar * around);
      };
    }
    function form(surface, tint, rows, columns, start, pivot) {
      const patches = [0, .25, .5, .75].map((shift) => ({
        ...mark((u, v) => surface(u, shift + v * .25), rows, (u, v) => tint(u, shift + v * .25), joke, columns, 1.32),
        vSteps: 9
      }));
      pieces.push(piece(patches, start, .38, pivot));
    }
    const palm = (u, v) => {
      const flare = smooth((u - .15) / .61);
      const taper = smooth((u - .84) / .16);
      const across = Math.sin(v * tau);
      const depth = Math.cos(v * tau);
      return point(237 + 5 * u + across * (47 + 37 * flare - 14 * taper),
        390 - 191 * u + across * (5 + 16 * u ** 4) - Math.sin(Math.PI * u) * Math.abs(depth) * 5,
        depth * (27 + 12 * flare - 16 * taper) + 7 * Math.sin(u * Math.PI));
    };
    const palmLight = (u, v) => {
      const back = Math.cos(tau * v);
      const tendon = Math.cos(v * tau * 8 + 2 * u) * .075 * Math.sin(Math.PI * u);
      const crease = back < 0 && (Math.abs(u - .65 - .11 * Math.sin(v * tau)) < .025 ||
        Math.abs(u - .82 + .08 * Math.sin(v * tau)) < .026);
      return tone(skin, .64 + .18 * back + tendon - (crease ? .23 : 0));
    };
    form(palm, palmLight, 23, 4, .14, point(240, 338));
    const caps = [0, 1].map((end) => {
      const center = point(237 + 5 * end, 390 - 191 * end);
      return mark((u, v) => blend(center, palm(end, v), u),
        18, (u) => tone(skin, .37 + u * .36), joke, 1, 1.36);
    });
    pieces.push(piece(caps, .20, .32, point(240, 338)));

    const middle = tube(curve([239, 224, 9], [247, 192, 24], [253, 87, 11], [252, 55, 9]),
      (u) => (18.7 - 4.8 * u + .9 * Math.sin(u * tau * 2)) * Math.sqrt(Math.max(0, 1 - smooth((u - .92) / .08))), .81);
    const fingerLight = (u, v) => tone(skin, .71 + .19 * Math.cos(tau * v) - .24 * joints(u));
    form(middle, fingerLight, 17, 4, .27, point(240, 217));

    const folded = [
      { path: [[192, 237, 14], [155, 157, 25], [181, 169, -38], [203, 237, -45]], radius: 23, delay: .38 },
      { path: [[283, 240, 11], [294, 164, 33], [297, 180, -43], [272, 242, -50]], radius: 21, delay: .42 },
      { path: [[317, 257, 4], [340, 198, 23], [337, 210, -39], [307, 259, -42]], radius: 18, delay: .46 },
      { path: [[166, 288, -9], [121, 228, -4], [151, 190, -42], [211, 226, -57]], radius: 21, delay: .49 }
    ];
    for (const { path, radius, delay } of folded) {
      const joint = tube(curve(...path), (u) => (radius - 5 * u) *
        Math.sqrt(Math.max(0, 1 - smooth((u - .79) / .21))), .86);
      form(joint, fingerLight, 12, 3, delay, point(...path[0]));
    }

    const nail = (u, v) => {
      const inset = .12 * Math.cos(Math.PI * u * 2);
      const p = middle(.79 + u * .165, (v - .5) * (.25 - inset));
      return point(p.x, p.y, p.z + 1.35);
    };
    pieces.push(piece([mark(nail, 8, (u, v) => tone(nailColors, .48 + .38 * Math.sin(Math.PI * v)), joke)],
      .48, .26, point(252, 73)));
    if (volume.available() && typeof handShape !== "undefined") {
      const surface = (u,v) => point(222 + (u-.5)*40,269 + 2*Math.sin((u-.5)*3.4) + (v-.5)*5,34);
      return {pieces,sculpt:handShape,landmarks:[{...surface(.5,.5),surface,u:.5,v:.5,text:card.joke}]};
    }
    const v = .075;
    const p = palm(.54, v);
    return { pieces, sculpt: null,
      landmarks: [{ ...p, surface: palm, u: .54, v, breadth: .08, text: card.joke }] };
  }

  function stream(isSecond, model) {
    const rng = random(isSecond ? 184 : 942);
    return Array.from({ length: isSecond ? 170 : 300 }, (_, i) => {
      const part = model.pieces[i % model.pieces.length];
      const patch = part.patches[i % part.patches.length];
      const target = patch.surface(.12 + rng() * .76, .16 + rng() * .68);
      const font = mix(2.2, 5.6, rng());
      const start = Math.max(.03, part.start + mix(-.09, .12, rng()));
      const color = isSecond
        ? tone(auburn, .45 + rng() * .55)
        : tone([sepals, ivory, scarlet][i % 3], .58 + rng() * .42);
      return {
        target, font, start, color, span: mix(.16, .35, rng()), angle: rng() * tau,
        radius: 31 + rng() * 105, phrase: isSecond ? card.joke : love[i % love.length]
      };
    });
  }

  function flyingWords(ctx, stream, progress, origin) {
    ctx.save();
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (const word of stream) {
      const t = (progress - word.start) / word.span;
      if (t <= 0 || t >= 1) continue;
      const travel = ease(t);
      const spread = Math.sin(Math.PI * t) * word.radius;
      const a = word.angle + t * 5;
      const x = mix(origin.x, word.target.x, travel) + spread * Math.cos(a);
      const y = mix(origin.y, word.target.y, travel) + spread * Math.sin(a) * .58;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(Math.sin(a) * .42 * (1 - travel));
      ctx.font = `700 ${word.font}px Georgia, serif`;
      ctx.fillStyle = word.color;
      ctx.globalAlpha = .57 * Math.sin(Math.PI * t) ** .69 * (1-smooth((progress-.7)/.21));
      ctx.fillText(word.phrase, 0, 0, 105);
      ctx.restore();
    }
    ctx.restore();
  }

  function scene(isSecond) {
    const box = cube(isSecond);
    const crop = { x: 10, y: 2, w: 459, h: 417 };
    let model;
    let particles;
    let detail;
    let object;
    const cached = {};
    function partImage(part, overview) {
      if (cached[part]) return cached[part];
      const layer = document.createElement("canvas");
      layer.width = width*2;
      layer.height = height*2;
      const layerCtx = layer.getContext("2d");
      layerCtx.scale(2,2);
      volume.draw(layerCtx,box.orbit,{...overview,y:272,scale:1.43,yaw:0,pitch:0,part},2);
      cached[part] = layer;
      return layer;
    }
    function prepare() {
      if (model) return;
      model = isSecond ? hand() : bouquet();
      particles = stream(isSecond, model);
      object = {
        patches: model.pieces.flatMap(({ patches, start, span, pivot }) =>
          patches.map(patch => ({ ...patch, phase: [start, span, pivot.x, pivot.y] }))),
        solid: isSecond,
        sculpt: model.sculpt
      };
    }
    function draw(ctx, progress) {
      const overview = { x: 240, y: 210, width, height, scale: 1, yaw: isSecond && progress > 0 ? -.09 : 0,
        pitch: isSecond && progress > 0 ? -.04 : 0, roll: 0 };
      if (progress === 0 && volume.draw(ctx, box.orbit, { ...overview, y: 272, scale: 1.43 }, 2.1)) return;
      const lidLift = ease(progress / .27);
      const settle = smooth((progress - .18) / .53);
      const boxScale = mix(1, .34, settle);
      const baseY = mix(394, 415, settle);
      const three = volume.available();
      const mouth = three ? point(240,baseY-250*boxScale) :
        point(240 + (box.mouth.x - 240) * boxScale,baseY + (box.mouth.y - 394)*boxScale);
      const drawBoxPart = (part) => {
        if (progress >= 1 || (three && part === box.inside)) return;
        ctx.save();
        ctx.globalAlpha *= 1 - smooth((progress - .82) / .18);
        ctx.translate(240, baseY);
        ctx.scale(boxScale, boxScale);
        ctx.translate(-240, -394);
        if (three) ctx.drawImage(partImage("base",overview),0,0,width,height);
        else renderPiece(ctx,part);
        ctx.restore();
      };
      if (progress > 0) {
        prepare();
        drawBoxPart(box.inside);
        if (three || settle > .84) drawBoxPart(box.base);
        const painted = progress > .14 && volume.draw(ctx, object, overview, progress === 1 ? 2.2 : 1.12, progress, mouth);
        for (const part of painted ? [] : model.pieces) {
          const t = (progress - part.start) / part.span;
          if (t <= 0) continue;
          if (t >= 1) {
            renderPiece(ctx, part);
          } else {
            const rise = ease(t);
            ctx.save();
            ctx.globalAlpha = smooth(t * 1.6);
            ctx.translate(mix(mouth.x, part.pivot.x, rise), mix(mouth.y, part.pivot.y, rise));
            ctx.rotate((1 - rise) * (part.pivot.x < 240 ? -.37 : .34));
            ctx.scale(mix(.12, 1, rise), mix(.16, 1, rise));
            ctx.translate(-part.pivot.x, -part.pivot.y);
            renderPiece(ctx, part);
            ctx.restore();
          }
        }
        flyingWords(ctx, particles, progress, mouth);
      }
      if (!three && settle <= .84) drawBoxPart(box.base);

      if (lidLift < 1) {
        ctx.save();
        const center = three ? point(240,144) : box.mouth;
        ctx.translate(center.x + 114 * lidLift, center.y - 138 * lidLift);
        ctx.rotate(.70 * lidLift);
        ctx.globalAlpha = 1 - lidLift ** 2;
        ctx.translate(-center.x,-center.y);
        if (three) ctx.drawImage(partImage("lid",overview),0,0,width,height);
        else renderPiece(ctx,box.lid);
        ctx.restore();
      }
    }
    function closeup(ctx, index, zoom) {
      prepare();
      detail ??= renderPieces(model.pieces, crop, isSecond ? 4.3 : 5.4);
      ctx.drawImage(detail, crop.x, crop.y, crop.w, crop.h);
      if (zoom < 1.85) return;
      const { surface, v, breadth, text, weight } = model.landmarks[index];
      wordInk.line(ctx, surface, v, breadth, text, isSecond ? "#ffe4c7" : "#ffd491", .025, .975, undefined, weight);
    }
    return { draw, closeup, prepare, box: box.orbit, get object() { prepare(); return object; }, get landmarks() { prepare(); return model.landmarks; } };
  }

  return { width, height, clamp, ease, scene, random };
})();
