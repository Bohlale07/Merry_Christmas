"use strict";

const artwork = (() => {
  const width = 480;
  const height = 420;
  const love = card.languages.map(({ text }) => text);
  const quip = [card.joke];
  const golden = ["#825028", "#c89047", "#ffe3a0", "#ffeac2"];
  const merlot = ["#550e2b", "#8e2547", "#d24e6b", "#ff9da8"];
  const rose = ["#5d183b", "#ad4160", "#f7859c", "#ffd2cf"];
  const pearl = ["#7f7e5b", "#e7ddbb", "#fff8dc", "#fffbe9"];
  const moss = ["#183e33", "#43745a", "#7eaa7a", "#ccdaa0"];
  const mint = ["#173d38", "#367a6d", "#a4c5a2", "#c6ead1"];
  const silver = ["#576a61", "#869c88", "#dce3c8", "#f1f5d9"];
  const cacao = ["#432119", "#814f3c", "#b67e60", "#f5c69a"];
  const umber = ["#301612", "#64382b", "#915b45", "#e3b48c"];
  const tau = Math.PI * 2;
  const clamp = (n, min = 0, max = 1) => Math.max(min, Math.min(max, n));
  const mix = (a, b, n) => a + (b - a) * n;
  const ease = (n) => 1 - (1 - clamp(n)) ** 3;
  const smooth = (n) => {
    const t = clamp(n);
    return t * t * (3 - 2 * t);
  };

  function random(seed) {
    let number = seed;
    return () => {
      number = (1664525 * number + 1013904223) >>> 0;
      return number / 4294967296;
    };
  }

  function stencil(ctx, path, bounds, colors, words, settings = {}) {
    const [x, y, w, h] = bounds;
    const { size = 5.5, offset = 0, alpha = .76, light = false, base = true, rotate = 0 } = settings;
    const shape = new Path2D(path);
    const shade = ctx.createLinearGradient(x, y + h, x + w * .95, y);
    shade.addColorStop(0, colors[0]);
    shade.addColorStop(.56, colors[1]);
    shade.addColorStop(1, colors[2]);
    ctx.save();
    if (base) {
      ctx.fillStyle = shade;
      ctx.fill(shape);
    }
    ctx.clip(shape);
    ctx.translate(x + w * .5, y + h * .5);
    ctx.rotate(rotate);
    const span = rotate ? Math.hypot(w, h) : w;
    const rows = rotate ? span : h;
    ctx.font = `600 ${size}px Georgia, serif`;
    ctx.textBaseline = "middle";
    ctx.fillStyle = light ? colors[0] : colors[3];
    let word = offset;
    for (let line = -rows / 2 + 2; line < rows / 2 + size; line += size * 1.14) {
      let left = -span / 2 - (word % 7) * size;
      ctx.globalAlpha = alpha * (.7 + (word % 4) * .1);
      while (left < span / 2) {
        const phrase = words[word++ % words.length];
        ctx.fillText(phrase, left, line);
        left += ctx.measureText(phrase).width + size * .62;
      }
    }
    ctx.restore();
    ctx.strokeStyle = colors[2];
    ctx.lineWidth = .55;
    ctx.globalAlpha = .67;
    ctx.stroke(shape);
    ctx.globalAlpha = 1;
  }

  function shape(ctx, d, fill, stroke, thickness = 1) {
    const p = new Path2D(d);
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill(p);
    }
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = thickness;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.stroke(p);
    }
  }

  function textGrid(ctx, texts, x, y, w, h, columns, colors, fontSize, inkOnly = false) {
    const column = w / columns;
    const row = h / Math.ceil(texts.length / columns);
    if (!inkOnly) {
      ctx.fillStyle = colors[1];
      ctx.fillRect(x, y, w, h);
    }
    ctx.fillStyle = colors[3];
    ctx.font = `600 ${fontSize}px Georgia, serif`;
    ctx.textBaseline = "middle";
    ctx.textAlign = "center";
    texts.forEach((text, index) => {
      ctx.fillText(text, x + (index % columns + .5) * column,
        y + (Math.floor(index / columns) + .5) * row, column - .8);
    });
    ctx.textAlign = "start";
  }

  function putBox(ctx, second, top) {
    const paper = second ? silver : merlot;
    const trim = second ? mint : golden;
    const stamp = (path, bounds, colors, settings) => stencil(ctx, path, bounds, colors, love, settings);
    if (second) {
      if (!top) {
        stamp("M108 280 159 248 324 239 374 274 361 365 320 389 151 386 112 360Z", [108, 239, 270, 151], paper, { light: true });
        stamp("M108 280 153 310 151 386 112 360Z", [107, 280, 50, 108], mint, { size: 4.8, rotate: .5 });
        stamp("M153 310 322 310 320 389 151 386Z", [150, 310, 173, 80], paper, { light: true, size: 5.4 });
        stamp("M322 310 374 274 361 365 320 389Z", [321, 274, 54, 115], silver, { light: true, rotate: -.54 });
        const inscription = ["", "#a5b5a2", "", "#334945d8"];
        textGrid(ctx, love.slice(0, 75), 157, 313, 60, 59, 5, inscription, 3.6);
        textGrid(ctx, love.slice(75), 265, 313, 53, 62, 5, inscription, 3.6);
        stamp("M220 310 260 310 258 388 219 387Z", [218, 310, 44, 80], trim, { size: 5, rotate: -.15 });
        shape(ctx, "M116 348 151 373 320 376 362 351", null, "#d8dfc2", 1.2);
        shape(ctx, "M116 354 151 380 320 383 361 358", null, "#435e53", .8);
        return;
      }
      stamp("M100 268 153 226 320 224 382 263 325 301 151 299Z", [100, 224, 282, 80], paper, { light: true, rotate: -.13 });
      stamp("M100 268 151 299 325 301 382 263 379 287 326 321 150 319 102 292Z", [100, 263, 282, 59], silver, { light: true });
      stamp("M211 227 254 226 265 300 263 321 219 320 220 300Z", [210, 225, 56, 97], trim);
      stamp("M128 243 354 246 373 258 110 258Z", [110, 242, 266, 18], trim, { size: 3.5 });
    } else {
      if (!top) {
        stamp("M91 251 190 209 355 226 386 260 372 351 295 393 106 359Z", [90, 209, 296, 184], paper, { offset: 27 });
        stamp("M291 282 385 258 372 352 295 393Z", [291, 257, 95, 138], rose, { rotate: -.47, offset: 51 });
        stamp("M91 251 294 281 295 393 106 359Z", [91, 252, 206, 142], paper, { rotate: .15, offset: 0 });
        ctx.save();
        ctx.transform(1, .159, 0, 1, 0, -16);
        textGrid(ctx, love, 107, 272, 181, 79, 8, ["", "#761e3a", "", "#ffd0b3a6"], 3.8);
        ctx.restore();
        stamp("M169 262 198 267 202 376 173 371Z", [165, 262, 39, 114], trim, { size: 4.4, rotate: .18 });
        stamp("M335 272 358 265 352 362 330 374Z", [330, 264, 30, 111], trim, { size: 4, rotate: -.4 });
        shape(ctx, "M106 357 295 391 373 349", null, "#e46782", 1);
        return;
      }
      stamp("M77 240 166 191 376 219 400 249 298 281Z", [77, 190, 324, 92], rose, { rotate: .13, offset: 34 });
      stamp("M77 240 298 281 400 249 394 278 299 314 81 271Z", [77, 240, 325, 75], paper, { rotate: .14, offset: 73 });
      stamp("M159 254 262 204 292 208 194 261 195 293 165 288Z", [159, 204, 134, 90], trim, { rotate: -.25 });
      stamp("M130 212 354 244 375 257 351 267 113 226Z", [112, 210, 264, 57], trim, { size: 4.7, rotate: .1 });
      stamp("M337 270 362 262 358 292 333 301Z", [332, 262, 31, 40], trim, { size: 4.4 });
      shape(ctx, "M80 241 298 282 398 250", null, "#ffe3a099", 1);
    }

    const knot = second ? [237, 247] : [222, 230];
    ctx.save();
    ctx.translate(...knot);
    ctx.scale(second ? .81 : 1, second ? .82 : 1);
    stamp("M-8 -1 C-20 7 -42 16 -66 30 Q-34 28 -52 48 C-18 26 -4 24 6 4Z", [-67, -4, 75, 54], trim, { rotate: -.5 });
    stamp("M4 -3 C28 0 52 12 73 27 L57 25 61 46 C40 31 17 19 0 8Z", [0, -5, 75, 52], trim, { rotate: .5 });
    stamp("M-3 2 C-16 -18 -46 -61 -75 -60 C-95 -61 -100 -41 -89 -24 C-69 1 -36 10 -3 2Z", [-99, -65, 98, 75], trim, { rotate: .35 });
    stamp("M4 4 C16 -17 45 -61 79 -59 C101 -56 96 -36 84 -24 C58 4 33 7 4 4Z", [0, -62, 100, 73], trim, { rotate: -.34 });
    stamp("M-9 -1 C-35 -6 -74 -15 -80 -38 C-61 -28 -38 -18 -7 -3Z", [-83, -40, 78, 41], [trim[0], trim[0], trim[1], trim[2]], { size: 4.5 });
    stamp("M9 0 C31 -8 73 -13 81 -38 C58 -24 32 -20 8 -4Z", [7, -40, 77, 42], [trim[0], trim[0], trim[1], trim[2]], { size: 4.5 });
    stamp("M-17 -7 Q-14 -17 3 -15 Q19 -15 19 2 Q18 13 2 13 Q-12 12 -17 -7Z", [-19, -17, 39, 33], trim, { size: 4.7 });
    ctx.restore();
  }

  function sprite(bounds, paint, density = 3) {
    const [rawX, rawY, w, h] = bounds;
    const x = Math.floor(rawX) - 1;
    const y = Math.floor(rawY) - 1;
    const bitmap = document.createElement("canvas");
    bitmap.width = Math.ceil((w + 3) * density);
    bitmap.height = Math.ceil((h + 3) * density);
    const ctx = bitmap.getContext("2d");
    ctx.scale(density, density);
    ctx.translate(-x, -y);
    paint(ctx);
    return { x, y, w: bitmap.width / density, h: bitmap.height / density, bitmap };
  }

  function drawSprite(ctx, image) {
    ctx.drawImage(image.bitmap, image.x, image.y, image.w, image.h);
  }

  function makeBouquet() {
    const pieces = [];
    const landmarks = [];
    const add = (bounds, paint, start, span, cx, cy) =>
      pieces.push({ image: sprite(bounds, paint), start, span, cx, cy });
    const floral = (ctx, path, bounds, palette = moss, settings) =>
      stencil(ctx, path, bounds, palette, love, settings);
    const stemEnds = [[132, 132], [234, 68], [330, 111], [185, 178], [293, 186], [90, 91], [345, 57], [384, 157]];
    add([84, 47, 305, 320], (ctx) => {
      floral(ctx, "M245 352 Q197 289 131 150 Q111 100 86 91 Q109 143 139 189 Q199 307 239 354Z", [83, 88, 167, 270], moss, { rotate: .9 });
      stemEnds.forEach(([x, y], index) => {
        const near = 237 + (index - 4) * 2;
        const base = `M${near} 356 Q${(x + near) / 2} ${y + 87} ${x} ${y}`;
        shape(ctx, base, null, "#19372c", 6);
        shape(ctx, base, null, "#729a65", 2.6);
      });
    }, .13, .46, 237, 351);

    const foliage = [
      ["M125 172 Q70 167 54 115 Q118 116 131 169Z", [52, 114, 80, 60], .23, .46],
      ["M158 132 Q123 88 147 35 Q175 81 158 132Z", [130, 33, 39, 102], .28, -.65],
      ["M249 117 Q251 57 287 25 Q286 78 249 117Z", [246, 22, 45, 98], .25, -.63],
      ["M337 157 Q367 98 411 99 Q398 149 337 157Z", [334, 97, 80, 62], .27, -.27],
      ["M310 230 Q355 180 405 197 Q365 231 310 230Z", [306, 178, 103, 55], .34, -.28],
      ["M176 238 Q110 234 77 187 Q145 181 176 238Z", [75, 181, 104, 61], .32, .38],
      ["M221 201 Q189 172 207 129 Q246 157 221 201Z", [195, 126, 40, 77], .26, .31]
    ];
    foliage.forEach(([path, rect, start, rotate]) => {
      add(rect, (ctx) => floral(ctx, path, rect, moss, { rotate, size: 4.65 }), start, .3, rect[0] + rect[2] / 2, rect[1] + rect[3]);
    });

    // The folded outer paper is painted before the front flowers, like a florist's wrap.
    add([89, 164, 297, 221], (ctx) => {
      floral(ctx, "M91 173 169 198 252 202 369 167 352 244 Q306 310 250 349 258 383 Q235 387 211 377 L221 343 Q150 303 105 237Z",
        [89, 167, 284, 221], moss, { offset: 33, rotate: .32, size: 5.4 });
      floral(ctx, "M101 170 157 202 229 344 211 378 Q159 332 119 274Z",
        [101, 168, 131, 213], ["#113d31", "#3e6f53", "#91b781", "#c9db9e"], { rotate: .8, offset: 13 });
      floral(ctx, "M248 345 291 205 378 172 347 266 Q300 317 248 345Z",
        [246, 171, 134, 177], ["#244e3d", "#67936a", "#a7bc84", "#ebecb5"], { rotate: -.64, offset: 82 });
      floral(ctx, "M115 219 228 253 348 223 Q308 300 245 347 L254 378 Q233 384 214 376 L227 346 Q171 310 115 219Z",
        [113, 218, 237, 163], ["#16463b", "#528365", "#9bb67b", "#e5efad"], { rotate: .26, offset: 22 });
      shape(ctx, "M115 219 228 254 348 223 M228 253 240 336 M99 174 157 203 M291 206 375 173",
        null, "#d4e0ad9c", .95);
    }, .18, .42, 236, 369);

    function spider(x, y, scale, twist, start) {
      const rng = random(x);
      const petal = "M0 1 C10 -5 14 -12 21 -10 Q28 -6 33 -11 Q39 -15 48 -10 Q52 -5 60 -8 Q65 -14 73 -11 C65 -5 68 1 60 1 Q53 -4 47 2 Q42 8 35 5 Q26 -1 23 5 Q16 11 11 6 Q5 3 0 1Z";
      for (let i = 0; i < 7; i++) {
        const angle = twist + tau / 7 * i;
        const rect = [x - 76 * scale, y - 76 * scale, 152 * scale, 152 * scale];
        const offset = Math.floor(rng() * 150);
        add(rect, (ctx) => {
          ctx.translate(x, y);
          ctx.rotate(angle);
          ctx.scale(scale, scale);
          floral(ctx, petal, [0, -16, 75, 29], rose, { size: 4.5, offset, rotate: -.1 });
          shape(ctx, "M2 1 Q15 -4 23 -5 T45 -5 T72 -11", null, "#ffb9a9a6", .7);
        }, start + i * .013, .29, x, y);
      }
      add([x - 81 * scale, y - 84 * scale, 165 * scale, 164 * scale], (ctx) => {
        ctx.translate(x, y);
        ctx.scale(scale, scale);
        for (let i = 0; i < 10; i++) {
          ctx.save();
          ctx.rotate(twist + i * tau / 10 + .15);
          const end = 56 + rng() * 24;
          const bend = -17 - rng() * 24;
          shape(ctx, `M0 0 Q23 -4 38 -14 Q${end - 8} ${bend - 5} ${end} ${bend}`, null, "#ff9e9c", 1.05);
          shape(ctx, `M${end - 1} ${bend} l4 1`, null, "#ffe0a2", 1.8);
          ctx.restore();
        }
      }, start + .15, .26, x, y);
    }

    spider(108, 93, .84, .4, .42);
    spider(350, 69, .89, .95, .40);
    spider(370, 163, .70, .1, .52);

    const lilies = [
      // Front center is first in the reading order. It is painted last for clear petals.
      { x: 227, y: 179, scale: 1.07, twist: -.33, start: .58, group: 0 },
      { x: 241, y: 77, scale: .84, twist: .42, start: .43, group: 1 },
      { x: 147, y: 139, scale: .79, twist: -.15, start: .48, group: 2 },
      { x: 315, y: 122, scale: .79, twist: .39, start: .5, group: 3 },
      { x: 306, y: 210, scale: .66, twist: -.51, start: .61, group: 4 }
    ];

    function lily({ x, y, scale, twist, start, group }) {
      const rng = random(x + 21);
      const petal = "M0 0 C12 -7 22 -16 38 -17 Q57 -18 72 -5 Q64 -1 60 5 C51 17 33 16 25 14 Q10 10 0 0Z";
      const order = [1, 3, 5, 2, 4, 0];
      order.forEach((index, n) => {
        const angle = twist + tau / 6 * index;
        const first = group * 30 + index * 5;
        const stretch = .89 + rng() * .17;
        const rect = [x - 77 * scale, y - 77 * scale, 154 * scale, 154 * scale];
        add(rect, (ctx) => {
          ctx.translate(x, y);
          ctx.rotate(angle);
          ctx.scale(scale * stretch, scale);
          floral(ctx, petal, [0, -19, 74, 37],
            index % 2 ? pearl : ["#878466", "#eee3c3", "#fff8dc", "#fffdf3"],
            { light: true, offset: first + 6, size: 3.35, alpha: .56, rotate: -.08 });
          shape(ctx, "M4 0 Q38 -4 68 -5", null, "#fffdf2df", .9);
          const vein = ctx.createLinearGradient(0, 0, 35, 2);
          vein.addColorStop(0, "#819b5cb8");
          vein.addColorStop(1, "#c8c28400");
          shape(ctx, "M0 0 Q14 -7 38 -3 Q18 7 0 0Z", vein);
          textGrid(ctx, love.slice(first, first + 5), 21, -9.4, 39.5, 20, 1,
            ["", "", "", "#5a4d40b5"], 3.6, true);
          for (let spot = 0; spot < 11; spot++) {
            const r = random(first * 23 + spot);
            ctx.fillStyle = spot % 2 ? "#9d535673" : "#7866458a";
            ctx.beginPath();
            ctx.ellipse(6 + r() * 13, (r() - .5) * 14, .5 + r() * .65, .4, r(), 0, tau);
            ctx.fill();
          }
        }, start + n * .026, .24, x, y);
        for (let line = 0; line < 5; line++) {
          const u = 40.75 * scale * stretch;
          const v = (-9.4 + (line + .5) * 4) * scale;
          landmarks[first + line] = {
            x: x + u * Math.cos(angle) - v * Math.sin(angle),
            y: y + u * Math.sin(angle) + v * Math.cos(angle),
            radius: 43 * scale,
            angle
          };
        }
      });
      add([x - 33 * scale, y - 35 * scale, 69 * scale, 71 * scale], (ctx) => {
        ctx.translate(x, y);
        ctx.scale(scale, scale);
        for (let i = 0; i < 6; i++) {
          ctx.save();
          ctx.rotate(twist + i * tau / 6);
          const reach = 21 + rng() * 10;
          shape(ctx, `M0 0 Q${reach / 2} -2 ${reach} -6`, null, "#a7ac6b", 1.25);
          shape(ctx, `M${reach - 4} -8 q5 1 7 4`, null, "#a46533", 2.8);
          shape(ctx, `M${reach - 4} -8 q4 0 7 3`, null, "#e6ab5b", 1.15);
          ctx.restore();
        }
        shape(ctx, "M1 1 Q7 -10 11 -17", null, "#89975a", 1.65);
        shape(ctx, "M10 -17 q2 -2 4 0", null, "#d77d71", 2.6);
      }, start + .19, .2, x, y);
    }

    [1, 2, 3, 4, 0].forEach((i) => lily(lilies[i]));

    add([186, 322, 109, 51], (ctx) => {
      floral(ctx, "M222 337 Q242 330 252 337 L247 350 Q232 353 224 350Z", [220, 330, 34, 24], golden, { size: 4 });
      floral(ctx, "M236 339 C225 324 205 315 197 327 C193 341 221 347 233 342 L194 357 201 370 233 347Z",
        [191, 320, 47, 51], golden, { size: 4 });
      floral(ctx, "M240 339 C250 322 274 319 282 331 C281 343 260 347 243 343 L279 360 267 369 240 348Z",
        [239, 321, 45, 51], golden, { size: 4 });
      floral(ctx, "M232 336 Q238 330 245 335 L246 345 Q238 352 231 345Z", [230, 332, 18, 18], golden, { size: 3.7 });
    }, .65, .29, 239, 345);

    return { pieces, landmarks };
  }

  function makeHand() {
    const parts = [
      { name: "wrist", d: "M170 309 Q188 302 248 302 Q302 301 321 319 L309 368 Q261 385 180 363Z", rect: [168, 301, 155, 80], start: .17, color: umber },
      { name: "middle finger", d: "M215 248 Q210 220 218 193 L229 138 Q233 127 231 111 L235 52 Q236 26 254 21 Q277 18 281 43 L278 113 Q280 132 272 153 L264 209 Q264 239 253 252Z",
        rect: [210, 17, 76, 238], start: .29, color: cacao },
      { name: "palm", d: "M172 337 Q156 320 160 284 Q148 259 151 234 Q150 205 169 182 Q190 171 217 187 Q236 180 254 187 Q281 172 297 191 Q328 187 340 211 Q355 229 347 270 Q344 301 321 322 L308 354 Q242 367 172 337Z",
        rect: [146, 171, 210, 195], start: .26, color: cacao },
      { name: "index finger", d: "M163 228 Q151 207 167 176 Q179 154 196 154 Q216 156 219 174 Q214 188 202 192 Q192 198 189 220 Q190 236 163 228Z",
        rect: [151, 151, 70, 85], start: .43, color: cacao },
      { name: "ring finger", d: "M259 224 Q246 213 252 190 Q261 162 278 158 Q299 157 308 181 Q316 204 304 222 Q283 233 259 224Z",
        rect: [246, 156, 67, 78], start: .45, color: umber },
      { name: "little finger", d: "M303 225 Q295 211 306 190 Q319 173 334 181 Q352 190 355 209 Q357 226 343 235 Q321 241 303 225Z",
        rect: [295, 171, 63, 72], start: .48, color: cacao },
      { name: "thumb", d: "M158 274 Q148 265 145 249 Q130 221 143 205 Q151 195 163 204 Q176 214 182 237 Q187 244 205 243 L237 233 Q256 227 270 239 Q279 252 267 264 Q246 279 206 291 Q171 304 158 274Z",
        rect: [132, 199, 144, 105], start: .52, color: umber },
    ];
    const pieces = parts.map(({ d, rect, start, color, name }) => {
      const [x, y, w, h] = rect;
      const image = sprite(rect, (ctx) => {
        stencil(ctx, d, rect, color, quip, { rotate: name === "middle finger" ? -.16 : .12, size: 6.8 });
        if (name === "middle finger") {
          const nail = "M241 61 Q238 52 242 41 Q246 30 256 30 Q268 30 271 41 L269 60 Q256 65 241 61Z";
          stencil(ctx, nail, [238, 29, 35, 38], ["#805345", "#aa7e71", "#c49a8a", "#ffe2bd"], quip, { size: 3.4 });
          shape(ctx, "M235 105 Q252 101 272 109 M235 112 Q250 109 270 115 M232 147 Q247 143 271 151",
            null, "#eab8948c", 1);
        }
        if (name === "palm") {
          shape(ctx, "M169 306 Q198 319 242 314 Q279 316 310 295 M196 323 Q245 345 297 324",
            null, "#552c24ad", 2);
          const inscription = "#ffdfba";
          ctx.save();
          ctx.translate(207, 297);
          ctx.rotate(-.15);
          textGrid(ctx, quip, 0, 0, 114, 9.5, 1, ["", "", "", inscription], 8, true);
          ctx.restore();
        }
      });
      return { image, start, span: .34, cx: x + w / 2, cy: y + h * .67 };
    });
    return { pieces, landmarks: [{ x: 260, y: 292, radius: 58, angle: -.15 }] };
  }

  function glints(ctx, isSecond, progress) {
    const rng = random(isSecond ? 819 : 411);
    ctx.save();
    for (let i = 0; i < 23; i++) {
      const angle = rng() * tau;
      const rx = 129 + rng() * 77;
      const ry = 54 + rng() * 59;
      const size = .85 + rng() * 4;
      const x = 240 + Math.cos(angle) * rx;
      const y = mix(270, 188, progress) + Math.sin(angle) * ry;
      ctx.globalAlpha = .28 + rng() * .43;
      ctx.fillStyle = i % 3 ? "#ffe0a6" : "#f1c7d8";
      ctx.beginPath();
      ctx.moveTo(x, y - size);
      ctx.quadraticCurveTo(x + .2, y - .5, x + size, y);
      ctx.quadraticCurveTo(x + .2, y + .5, x, y + size);
      ctx.quadraticCurveTo(x - .2, y + .5, x - size, y);
      ctx.quadraticCurveTo(x - .2, y - .5, x, y - size);
      ctx.fill();
    }
    ctx.restore();
  }

  function wordStream(isSecond, landmarks) {
    const rng = random(isSecond ? 286 : 191);
    const source = isSecond ? quip : love;
    const colors = isSecond ? ["#f5c3a0", "#a77860", "#f5e6b6"] : ["#ffd1ab", "#e2869a", "#d0e1a1", "#fff6d8"];
    return Array.from({ length: isSecond ? 140 : 310 }, (_, i) => {
      const target = landmarks[i % landmarks.length];
      const angle = rng() * tau;
      const radius = 25 + rng() * 100;
      return {
        word: source[i % source.length],
        x: target.x + Math.cos(angle) * (isSecond ? 38 : 21) * rng(),
        y: target.y + Math.sin(angle) * (isSecond ? 126 : 32) * rng(),
        start: .10 + rng() * .44,
        duration: .19 + rng() * .24,
        angle,
        radius,
        size: 2.5 + rng() * 4.7,
        color: colors[i % colors.length]
      };
    });
  }

  function drawWords(ctx, stream, progress) {
    ctx.save();
    ctx.textBaseline = "middle";
    ctx.textAlign = "center";
    for (const p of stream) {
      const frac = (progress - p.start) / p.duration;
      if (frac <= 0 || frac >= 1) continue;
      const t = ease(frac);
      const swirl = Math.sin(frac * Math.PI) * p.radius;
      const x = mix(235, p.x, t) + Math.cos(p.angle + frac * 5) * swirl;
      const y = mix(272, p.y, t) + Math.sin(p.angle + frac * 5) * swirl * .63;
      ctx.font = `600 ${p.size}px Georgia, serif`;
      ctx.globalAlpha = Math.sin(Math.PI * frac) * .90;
      ctx.fillStyle = p.color;
      ctx.fillText(p.word, x, y, 115);
    }
    ctx.restore();
  }

  function scene(isSecond) {
    const base = sprite([71, 205, 333, 193], (ctx) => putBox(ctx, isSecond, false));
    const top = sprite([68, 156, 337, 165], (ctx) => putBox(ctx, isSecond, true));
    let reveal;
    let words;
    let detail;
    function prepare() {
      if (reveal) return;
      reveal = isSecond ? makeHand() : makeBouquet();
      words = wordStream(isSecond, reveal.landmarks);
    }
    function drawDetails(ctx, progress) {
      for (const { image, start, span, cx, cy } of reveal.pieces) {
        const t = (progress - start) / span;
        if (t <= 0) continue;
        if (t >= 1) {
          drawSprite(ctx, image);
          continue;
        }
        const travel = ease(t);
        const s = mix(.2, 1, travel);
        ctx.save();
        ctx.globalAlpha = smooth(t * 1.45);
        ctx.translate(mix(235, cx, travel), mix(286, cy, travel));
        ctx.rotate((1 - travel) * (cx < 235 ? -.31 : .31));
        ctx.scale(s, s);
        ctx.translate(-cx, -cy);
        drawSprite(ctx, image);
        ctx.restore();
      }
    }
    function draw(ctx, p) {
      const open = ease(p / .24);
      const recede = smooth((p - .28) / .43);
      glints(ctx, isSecond, recede);
      const shadow = ctx.createRadialGradient(241, 385, 5, 241, 385, 120);
      shadow.addColorStop(0, "#0c040bb8");
      shadow.addColorStop(1, "#0c040b00");
      ctx.save();
      ctx.translate(241, 385);
      ctx.scale(1, .16);
      ctx.translate(-241, -385);
      ctx.fillStyle = shadow;
      ctx.fillRect(112, 260, 258, 255);
      ctx.restore();

      if (p > 0) {
        prepare();
        drawDetails(ctx, p);
        drawWords(ctx, words, p);
      }
      ctx.save();
      const size = mix(1, .46, recede);
      ctx.translate(mix(241, 247, recede), 392);
      ctx.scale(size, size);
      ctx.translate(-241, -392);
      ctx.globalAlpha = 1 - .62 * recede;
      drawSprite(ctx, base);
      ctx.restore();

      if (open < 1) {
        ctx.save();
        ctx.translate(238 - 95 * open, 250 - 135 * open);
        ctx.rotate(-.64 * open);
        ctx.translate(-238, -250);
        ctx.globalAlpha = 1 - open * open;
        drawSprite(ctx, top);
        ctx.restore();
      }
    }
    function closeup(ctx) {
      prepare();
      detail ??= sprite([36, 10, 409, 378], (surface) => drawDetails(surface, 1), 4);
      drawSprite(ctx, detail);
    }
    return { draw, closeup, prepare, get landmarks() { return reveal.landmarks; } };
  }
  return { width, height, clamp, ease, scene, random };
})();
