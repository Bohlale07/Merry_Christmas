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

  function between(a, b, fold = 0) {
    return (u, v) => {
      const p = blend(a(u), b(u), v);
      p.y += fold * Math.sin(Math.PI * v) * Math.sin(Math.PI * u);
      p.x += fold * .28 * Math.sin(tau * v) * Math.sin(Math.PI * u);
      return p;
    };
  }

  function mark(surface, rows, shade, texts = words(), columns = 1, spacing = 1.22) {
    const footprint = new Path2D();
    for (let edge = 0; edge < 2; edge++) {
      for (let i = 0; i <= 32; i++) {
        const { x, y } = surface(edge ? 1 - i / 32 : i / 32, edge);
        if (edge === 0 && i === 0) footprint.moveTo(x, y);
        else footprint.lineTo(x, y);
      }
    }
    footprint.closePath();
    return { surface, rows, shade, texts, columns, spacing, footprint };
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

  function piece(patches, start = 0, span = .35, pivot = null) {
    const box = bounds(patches);
    const footprint = new Path2D();
    for (const patch of patches) footprint.addPath(patch.footprint);
    return {
      patches, start, span, box, footprint,
      pivot: pivot ?? point(box.x + box.w / 2, box.y + box.h / 2),
      image: null
    };
  }

  function hideRearInk(ctx, footprint) {
    // Erase only ink that would be behind this part. Spaces between its
    // letterforms still have zero alpha and show the actual page background.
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
    const pitch = .44;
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
    const paper = second ? silver : scarlet;
    const trim = second ? sepals : gold;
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
    return { base, lid, inside, mouth };
  }

  // A local tilted flower plane supplies both projected geometry and depth.
  function flowerPlane(x, y, bearing, tilt, roll) {
    const cos = Math.cos(bearing);
    const sin = Math.sin(bearing);
    return (a, b, z) => {
      const side = a * Math.cos(roll) - b * Math.sin(roll);
      const run = a * Math.sin(roll) + b * Math.cos(roll);
      const reach = run * Math.cos(tilt) - z * Math.sin(tilt);
      return point(x + side * cos - reach * sin, y + side * sin + reach * cos,
        run * Math.sin(tilt) + z * Math.cos(tilt));
    };
  }

  function petal(plane, angle, size, seed, spider) {
    const rng = random(seed);
    const length = size * mix(.89, 1.10, rng());
    const breadth = size * (spider ? .103 : mix(.265, .348, rng()));
    const bend = (rng() - .48) * length * (spider ? .32 : .19);
    return (u, v) => {
      const side = v * 2 - 1;
      const tip = smooth((u - .64) / .36);
      const pulse = Math.sin(Math.PI * clamp(u));
      const edge = Math.sin(u * tau * (spider ? 3.3 : 1.75) + seed * .33);
      const profile = spider ? .17 + .79 * pulse : .045 + pulse ** .87 * (.76 + .25 * u);
      const widthWave = 1 + edge * (spider ? .41 : .105) * Math.abs(side);
      const lateral = side * breadth * profile * widthWave + bend * u * u;
      const back = spider ? .23 * tip : .10 * tip;
      const along = length * (.035 + u - back + side * .07 * u * u);
      const rise = spider
        ? length * (.27 * Math.sin(Math.PI * u * .89) - .73 * tip + .10 * edge * u)
        : length * (.39 * Math.sin(Math.PI * u * .73) - .59 * tip + .13 * side * side * pulse + .035 * edge * side);
      return plane(along * Math.cos(angle) - lateral * Math.sin(angle),
        along * Math.sin(angle) + lateral * Math.cos(angle), rise);
    };
  }

  function stamen(plane, angle, length, red, seed) {
    const factor = red ? 1 : .62;
    const x = Math.cos(angle) * length * factor;
    const y = Math.sin(angle) * length * factor;
    const direction = red ? .39 : .31;
    const line = strap(bezier(plane(0, 0, 2), plane(x * .23, y * .27, length * .68),
      plane(x * .60 - y * direction, y * .60 + x * direction, length * (red ? .82 : .66)),
      plane(x, y, length * (red ? .71 : .65))), (u) => mix(red ? 1.68 : 1.9, red ? .97 : 1.06, u));
    const tip = line(1, .5);
    const start = line(.93, .5);
    const a = Math.atan2(tip.y - start.y, tip.x - start.x) + (red ? .32 : .67);
    const reach = red ? 4.5 : 6.8;
    const anther = strap(curve(
      [tip.x - Math.cos(a) * reach, tip.y - Math.sin(a) * reach],
      [tip.x - Math.cos(a) * reach * .35 + 2, tip.y - Math.sin(a) * reach * .25],
      [tip.x + Math.cos(a) * reach * .35 + 2, tip.y + Math.sin(a) * reach * .3],
      [tip.x + Math.cos(a) * reach, tip.y + Math.sin(a) * reach]),
    (u) => (.36 + .64 * Math.sin(Math.PI * u)) * (red ? 2.03 : 2.85));
    return [
      mark(line, 1, (u) => red ? tone(scarlet, .74 + .24 * u) : tone(sepals, .67 + .32 * u), words(seed), red ? 2 : 1, 1),
      mark(anther, 3, (u, v) => red ? tone(scarlet, .54 + .39 * v) : tone(["#a85235", "#d37740", "#ef9855", "#ffd184"], .31 + .67 * v), words(seed + 42), 1, 1.32)
    ];
  }

  function bouquet() {
    const pieces = [];
    const landmarks = [];
    const tie = point(237, 329);
    const paper = ["#153528", "#296048", "#448362", "#64a878", "#90c88c", "#b7d5a7"];
    function fold(a, b, crease, light, offset) {
      return {
        ...mark(between(curve(...a), curve(...b), crease), 18,
          (u, v) => tone(paper, light + .32 * Math.sin(Math.PI * v) - .18 * u + .29 * (1 - smooth(v * 6))),
          words(offset), 3, 1.5),
        edge: tone(paper, light + .26)
      };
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
    pieces.push(piece(back, .17, .36, tie));

    const lilyHeads = [
      { x: 218, y: 171, radius: 92, bearing: -.14, tilt: .28, roll: .10, turn: -.50, delay: .48 },
      { x: 156, y: 80, radius: 60, bearing: .53, tilt: .68, roll: .34, turn: -.16, delay: .41 },
      { x: 279, y: 81, radius: 44, bearing: -.25, tilt: .72, roll: .28, turn: .34, delay: .45 },
      { x: 108, y: 151, radius: 43, bearing: .12, tilt: 1.02, roll: .88, turn: -.2, delay: .47 },
      { x: 298, y: 219, radius: 53, bearing: -.61, tilt: .65, roll: .25, turn: .22, delay: .53 }
    ];
    const spiders = [
      { x: 276, y: 80, radius: 41, bearing: -.37, tilt: .87, roll: .22, turn: .29, delay: .39 },
      { x: 348, y: 107, radius: 47, bearing: -.62, tilt: .74, roll: -.12, turn: .63, delay: .42 },
      { x: 373, y: 148, radius: 49, bearing: -.42, tilt: .62, roll: .28, turn: .15, delay: .45 },
      { x: 346, y: 176, radius: 56, bearing: .03, tilt: .67, roll: -.47, turn: .45, delay: .49 },
      { x: 110, y: 105, radius: 37, bearing: -.31, tilt: .78, roll: .22, turn: .33, delay: .42 },
      { x: 129, y: 200, radius: 39, bearing: .24, tilt: .49, roll: -.14, turn: -.26, delay: .52 }
    ];
    const stemPatches = [...spiders, ...lilyHeads].map(({ x, y }, i) => {
      const stem = strap(curve([236 + (i % 6 - 2) * 2, 341], [236 + (x - 237) * .31, 258],
        [x - (i % 3) * 9, y + 43], [x, y + 2]), (u) => 2.4 - u * .75);
      return mark(stem, 3, (u, v) => tone(sepals, mix(.44, .8, v) - .25 * u), words(i * 7), 5);
    });
    const foliage = [
      [[168, 190], [130, 151], [93, 118], [78, 128], 12],
      [[196, 246], [178, 225], [100, 211], [65, 201], 15],
      [[215, 255], [173, 242], [142, 210], [144, 188], 10],
      [[279, 248], [307, 248], [355, 217], [390, 203], 15],
      [[274, 213], [284, 194], [314, 152], [324, 137], 13],
      [[289, 207], [321, 207], [370, 191], [412, 174], 12],
      [[230, 207], [233, 179], [250, 128], [249, 108], 13],
      [[211, 153], [217, 106], [249, 66], [250, 40], 9]
    ].map(([a, b, c, d, w], i) => mark(
      strap(curve(a, b, c, d), (u) => .7 + w * Math.sin(Math.PI * u) ** 1.2,
        (u, v) => 5 * Math.sin(Math.PI * u) * Math.abs(v * 2 - 1)),
      8, (u, v) => tone(sepals, .45 + (v > .5 ? .25 : 0) + .23 * u), words(i * 13), 2));
    pieces.push(piece(stemPatches, .19, .43, tie));
    pieces.push(piece(foliage, .26, .41, tie));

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
    pieces.push(piece(lowerWrap, .28, .38, tie));
    pieces.push(piece(cuffs, .28, .37, tie));

    function bloom(flower, index, spider) {
      const { x, y, radius, bearing, tilt, roll, turn, delay } = flower;
      const plane = flowerPlane(x, y, bearing, tilt, roll);
      const center = point(x, y);
      const petals = [];
      const rows = spider ? 5 : 13;
      for (let k = 0; k < 6; k++) {
        const angle = turn + tau / 6 * k;
        const seed = index * 13 + k * 17 + 16;
        const surface = petal(plane, angle, radius * (k % 2 ? .91 : 1.05), seed, spider);
        const first = index * 30 + k * 5;
        const depth = surface(.61, .5).z;
        const shade = (u, v) => {
          const fold = Math.cos((v - .42) * Math.PI);
          const light = Math.cos(angle - .9) * .15 + (k % 2) * .08;
          if (spider) return tone(scarlet, .54 + .26 * fold + light + .13 * u + .14 * Math.cos(u * tau * 2));
          if (u < .18) return tone(sepals, .55 + u * 1.7 + .1 * fold);
          if (u < .42 && (Math.round(u * 48 + k * 9 + v * 22) % 8 === 0)) return "#b7756c";
          return tone(ivory, .65 + .35 * fold + light + .18 * u);
        };
        const phrases = (row) => {
          if (spider) return love[(seed + row * 7) % love.length];
          if (row >= 2 && row <= 10 && row % 2 === 0) return love[first + (row - 2) / 2];
          return love[(first + row * 13 + 20) % love.length];
        };
        const spacing = spider ? 1.55 : 1.58;
        const patch = mark(surface, rows, shade, phrases, 1, spacing);
        if (!spider) patch.edge = tone(ivory, .69 + .24 * Math.cos(angle - .3));
        petals.push({ depth, patch });
        if (!spider) {
          for (let row = 0; row < 5; row++) {
            const v = (2.5 + 2 * row) / rows;
            const location = surface(.56, v);
            landmarks[first + row] = {
              x: location.x, y: location.y, surface, v, breadth: spacing / rows, text: love[first + row]
            };
          }
        }
      }
      petals.sort((a, b) => a.depth - b.depth);
      for (let i = 0; i < petals.length; i++) {
        pieces.push(piece([petals[i].patch], delay + i * .018, .27, center));
      }

      const attachments = [];
      for (let k = 0; k < 6; k++) {
        const variation = 1 + .12 * Math.sin((index + 1) * (k + 1));
        const reach = radius * variation * (spider ? 1.53 : .70);
        attachments.push(...stamen(plane, turn + .23 + tau / 6 * k, reach, spider, index * 15 + k * 7));
      }
      attachments.push(...stamen(plane, turn + 1.1, radius * (spider ? 1.16 : .77), spider, index + 21));
      pieces.push(piece(attachments, delay + .12, .25, center));
    }

    spiders.forEach((flower, i) => bloom(flower, i, true));
    [1, 2, 3, 4, 0].forEach((index) => bloom(lilyHeads[index], index, false));
    pieces.push(piece(bow(239, 331, 36, 20, gold, 14, 61), .64, .30, tie));
    return { pieces, landmarks };
  }

  function hand() {
    const pieces = [];
    const caramel = ["#51251c", "#723e2f", "#9f5e47", "#bb7d60", "#dda285", "#edb596"];
    const handTint = (u, v) => tone(auburn, .19 + .56 * Math.sin(Math.PI * v) + .14 * (1 - u));
    const litTint = (u, v) => tone(caramel, .23 + .58 * Math.sin(Math.PI * v) + .12 * u);
    const wrist = strap(curve([234, 377], [237, 354], [233, 304], [247, 284]),
      (u) => mix(54, 68, u));
    const finger = strap(curve([242, 238], [245, 177], [259, 100], [254, 39]),
      (u) => 14 + 11 * (1 - u) + 4 * Math.sin(u * tau * 2) -
        10 * smooth((u - .89) / .11), (u, v) => Math.sin(Math.PI * v) * 3);
    const nail = strap(curve([254, 62], [258, 59], [258, 46], [254, 39]),
      (u) => 1 + 10 * Math.sin(Math.PI * u) ** .58);
    const creaseTint = (u, v) => {
      const crease = Math.abs(u - .47) < .045 || Math.abs(u - .68) < .043;
      return handTint(u, v * (crease ? .68 : 1));
    };
    const left = curve([178, 192], [133, 232], [155, 307], [183, 343]);
    const right = curve([324, 187], [361, 223], [343, 307], [298, 347]);
    const palm = (u, v) => {
      const p = blend(left(v), right(v), u);
      return point(p.x, p.y - 9 * Math.sin(Math.PI * u) * Math.sin(Math.PI * v));
    };
    const palmShade = (u, v) => tone(auburn, .24 + .57 * Math.sin(Math.PI * u) + .10 * Math.sin(v * Math.PI * 4));
    pieces.push(piece([mark(wrist, 30, handTint, joke, 3)], .16, .4, point(235, 354)));
    pieces.push(piece([mark(finger, 14, creaseTint, joke, 5)], .28, .43, point(241, 229)));
    pieces.push(piece([mark(nail, 6, litTint, joke)], .46, .24, point(254, 52)));
    pieces.push(piece([mark(palm, 37, palmShade, joke, 3)], .27, .40, point(243, 261)));

    const knuckles = [
      { p: [[177, 229], [163, 214], [172, 172], [192, 160]], w: [22, 24], f: .35 },
      { p: [[272, 239], [278, 217], [269, 187], [284, 170]], w: [24, 23], f: .41 },
      { p: [[312, 256], [324, 234], [322, 208], [333, 195]], w: [25, 21], f: .45 },
      { p: [[161, 237], [164, 291], [205, 267], [256, 247]], w: [22, 23], f: .51 }
    ];
    for (const { p, w, f } of knuckles) {
      const contour = strap(curve(...p), (u) => mix(...w, u) * (1 - .86 * smooth((u - .79) / .21)));
      pieces.push(piece([mark(contour, 13, litTint, joke, 2)], f, .31, point(...p[0])));
    }
    const v = .73;
    const location = palm(.53, v);
    return { pieces, landmarks: [{ x: location.x, y: location.y, surface: palm, v, breadth: .072, text: card.joke }] };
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
      ctx.globalAlpha = .84 * Math.sin(Math.PI * t) ** .69;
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
    function prepare() {
      if (model) return;
      model = isSecond ? hand() : bouquet();
      particles = stream(isSecond, model);
    }
    function draw(ctx, progress) {
      const lidLift = ease(progress / .27);
      const settle = smooth((progress - .18) / .53);
      const boxScale = mix(1, .34, settle);
      const baseY = mix(394, 415, settle);
      const mouth = point(240 + (box.mouth.x - 240) * boxScale, baseY + (box.mouth.y - 394) * boxScale);
      const drawBoxPart = (part) => {
        ctx.save();
        ctx.translate(240, baseY);
        ctx.scale(boxScale, boxScale);
        ctx.translate(-240, -394);
        renderPiece(ctx, part);
        ctx.restore();
      };
      if (progress > 0) {
        prepare();
        drawBoxPart(box.inside);
        if (settle > .84) drawBoxPart(box.base);
        for (const part of model.pieces) {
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
      if (settle <= .84) drawBoxPart(box.base);

      if (lidLift < 1) {
        ctx.save();
        ctx.translate(box.mouth.x + 114 * lidLift, box.mouth.y - 138 * lidLift);
        ctx.rotate(.70 * lidLift);
        ctx.globalAlpha = 1 - lidLift ** 2;
        ctx.translate(-box.mouth.x, -box.mouth.y);
        renderPiece(ctx, box.lid);
        ctx.restore();
      }
    }
    function closeup(ctx, index, zoom) {
      prepare();
      detail ??= renderPieces(model.pieces, crop, 4.3);
      ctx.drawImage(detail, crop.x, crop.y, crop.w, crop.h);
      if (zoom < 1.85) return;
      const { surface, v, breadth, text } = model.landmarks[index];
      wordInk.line(ctx, surface, v, breadth, text, isSecond ? "#ffe4c7" : "#ffd491", .025, .975);
    }
    return { draw, closeup, prepare, get landmarks() { return model.landmarks; } };
  }

  return { width, height, clamp, ease, scene, random };
})();
