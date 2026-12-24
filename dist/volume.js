"use strict";

const volume = (() => {
  const size = 2048;
  const canvas = document.createElement("canvas");
  const gl = canvas.getContext("webgl", { alpha: true, antialias: true, depth: true });
  const models = new WeakMap();

  function rotate({ x, y, z = 0 }, view) {
    x -= 240;
    y -= 210;
    const { yaw, pitch } = view;
    const horizontal = x * Math.cos(yaw) + z * Math.sin(yaw);
    const depth = z * Math.cos(yaw) - x * Math.sin(yaw);
    return {
      x: horizontal + 240,
      y: y * Math.cos(pitch) - depth * Math.sin(pitch) + 210,
      z: depth * Math.cos(pitch) + y * Math.sin(pitch)
    };
  }

  function screen(p, view) {
    const q = rotate(p, view);
    const x = (q.x - view.x) * view.scale;
    const y = (q.y - view.y) * view.scale;
    const c = Math.cos(view.roll);
    const s = Math.sin(view.roll);
    return { x: x * c - y * s + view.width / 2, y: x * s + y * c + view.height / 2 };
  }

  function program() {
    const shader = (kind, code) => {
      const result = gl.createShader(kind);
      gl.shaderSource(result, code);
      gl.compileShader(result);
      if (!gl.getShaderParameter(result, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(result));
      return result;
    };
    const vertex = shader(gl.VERTEX_SHADER, `
      attribute vec3 position;
      attribute vec3 normal;
      attribute vec2 uv;
      attribute vec4 phase;
      attribute vec3 pigment;
      uniform vec3 rotation;
      uniform vec2 center;
      uniform vec2 viewport;
      uniform float zoom;
      uniform vec3 motion;
      varying vec2 letters;
      varying vec3 normalAtPixel;
      varying vec3 tint;
      varying float reveal;
      vec3 orbit(vec3 p) {
        float c = cos(rotation.x), s = sin(rotation.x);
        vec3 q = vec3(p.x*c+p.z*s, p.y, p.z*c-p.x*s);
        c = cos(rotation.y); s = sin(rotation.y);
        return vec3(q.x, q.y*c-q.z*s, q.z*c+q.y*s);
      }
      void main() {
        float t = clamp((motion.x-phase.x)/max(.001,phase.y),0.,1.);
        float rise = 1.-pow(1.-t,3.);
        vec3 shape = position;
        if (motion.x < 1.) {
          shape.xy = mix(motion.yz,phase.zw,rise) + (shape.xy-phase.zw)*mix(.09,1.,rise);
          shape.z *= rise;
        }
        reveal = smoothstep(0.,.71,t);
        vec3 q = orbit(shape - vec3(240.,210.,0.)) + vec3(240.,210.,0.);
        vec2 p = (q.xy-center)*zoom;
        float c = cos(rotation.z), s = sin(rotation.z);
        vec2 r = vec2(p.x*c-p.y*s,p.x*s+p.y*c);
        gl_Position = vec4(r.x*2./viewport.x,-r.y*2./viewport.y,-q.z/625.,1.);
        normalAtPixel = orbit(normal);
        tint = pigment;
        letters = uv;
      }`);
    const fragment = shader(gl.FRAGMENT_SHADER, `
      precision mediump float;
      varying vec2 letters;
      varying vec3 normalAtPixel;
      varying vec3 tint;
      varying float reveal;
      uniform sampler2D ink;
      uniform bool depthOnly;
      uniform bool sculpt;
      uniform float distanceInk;
      void main() {
        if (depthOnly) { if (reveal < .5) discard; gl_FragColor=vec4(0.); return; }
        // The wide shot averages the same letterforms over the pixel footprint.
        // Close in, the individual strokes resolve as the sampling bias falls.
        vec4 glyph = texture2D(ink,letters,2.65*distanceInk);
        float coverage = mix(glyph.a, 1. - pow(1. - glyph.a, 15.), distanceInk);
        if (coverage * reveal < .022) discard;
        vec3 n = normalize(normalAtPixel);
        if (!sculpt && n.z < 0.) n = -n;
        vec3 key = normalize(vec3(-.48,-.62,.77));
        vec3 halfVector = normalize(key + vec3(0.,0.,1.));
        float diffuse = max(0., dot(n,key));
        float bounce = max(0., dot(n,normalize(vec3(.7,.3,.5))));
        float highlight = pow(max(0., dot(n,halfVector)), 23.);
        float rim = pow(1. - abs(n.z), 3.);
        vec3 material = tint * glyph.rgb / max(.001, glyph.a);
        vec3 color = material * (.42 + diffuse*.57 + bounce*.16 + rim*.10) + highlight*.17;
        gl_FragColor=vec4(color*coverage,coverage)*reveal;
      }`);
    const value = gl.createProgram();
    gl.attachShader(value, vertex);
    gl.attachShader(value, fragment);
    gl.linkProgram(value);
    if (!gl.getProgramParameter(value, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(value));
    gl.deleteShader(vertex);
    gl.deleteShader(fragment);
    return {
      value,
      attributes: ["position", "normal", "uv", "phase", "pigment"].map(name => gl.getAttribLocation(value, name)),
      uniforms: Object.fromEntries(["rotation", "center", "viewport", "zoom", "depthOnly", "motion", "sculpt", "distanceInk"].map(name => [name, gl.getUniformLocation(value, name)]))
    };
  }

  function section() {
    const sheet = document.createElement("canvas");
    sheet.width = sheet.height = size;
    return { sheet, ctx: sheet.getContext("2d"), data: [], x: 0, y: 0, row: 0 };
  }

  function compile(patches) {
    const batches = [section()];
    for (const patch of patches) {
      const { surface, texts, shade, phase = [0, 0, 240, 210] } = patch;
      const rows = patch.orbitRows || Math.ceil(patch.rows * 2.15);
      const columns = patch.orbitColumns || Math.max(1, Math.ceil(patch.columns * 1.45));
      const w = Math.min(640, columns * 108);
      const h = Math.min(640, rows * 10);
      let buffer = batches.at(-1);
      if (buffer.x + w + 12 > size) {
        buffer.x = 0;
        buffer.y += buffer.row + 12;
        buffer.row = 0;
      }
      if (buffer.y + h + 12 > size) {
        buffer = section();
        batches.push(buffer);
      }
      const { ctx, x, y } = buffer;
      const step = h / rows;
      ctx.font = `700 ${step * 1.41}px Georgia, serif`;
      ctx.globalAlpha = patch.volumeOpacity ?? Math.max(.82, patch.opacity ?? 1);
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      for (let row = 0; row < rows; row++) {
        const v = (row + .5) / rows;
        for (let col = 0; col < columns; col++) {
          const u = (col + .5) / columns;
          ctx.fillStyle = typeof shade === "string" ? shade : shade(u, v);
          const stagger = Math.sin(row * 2.38) * w / columns * .024;
          ctx.fillText(texts(row * columns + col), x + u * w + stagger, y + v * h, w / columns * .945);
        }
      }

      function vertex(u, v) {
        const p = surface(u, v);
        const left = surface(Math.max(0, u - .003), v);
        const right = surface(Math.min(1, u + .003), v);
        const above = surface(u, Math.max(0, v - .003));
        const below = surface(u, Math.min(1, v + .003));
        const a = { x: right.x - left.x, y: right.y - left.y, z: right.z - left.z };
        const b = { x: below.x - above.x, y: below.y - above.y, z: below.z - above.z };
        const nx = a.y*b.z - a.z*b.y, ny = a.z*b.x - a.x*b.z, nz = a.x*b.y - a.y*b.x;
        const length = Math.hypot(nx, ny, nz) || 1;
        return [p.x, p.y, p.z, nx/length, ny/length, nz/length, (x + u*w)/size, (y + v*h)/size, ...phase, 1, 1, 1];
      }

      const us = patch.uSteps || 20;
      const vs = patch.vSteps || 8;
      const vertices = [];
      for (let j = 0; j <= vs; j++) {
        vertices[j] = [];
        for (let i = 0; i <= us; i++) vertices[j][i] = vertex(i / us, j / vs);
      }
      for (let j = 0; j < vs; j++) {
        for (let i = 0; i < us; i++) {
          const a = vertices[j][i], b = vertices[j][i+1], c = vertices[j+1][i], d = vertices[j+1][i+1];
          buffer.data.push(...a, ...b, ...c, ...b, ...d, ...c);
        }
      }
      buffer.x += w + 12;
      buffer.row = Math.max(buffer.row, h);
    }
    return batches.map(({ sheet, data }) => upload(sheet, new Float32Array(data)));
  }

  function upload(sheet, data) {
    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, sheet);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.generateMipmap(gl.TEXTURE_2D);
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    return { texture, buffer, count: data.length / 15 };
  }

  function compileSculpt(mesh) {
    const decode = (key) => Uint8Array.from(atob(mesh[key]), ch => ch.charCodeAt(0)).buffer;
    const position = new Int16Array(decode("positions"));
    const normal = new Int8Array(decode("normals"));
    const color = new Uint8Array(decode("colors"));
    const index = new Uint16Array(decode("triangles"));
    const sheet = document.createElement("canvas");
    sheet.width = 512;
    sheet.height = 256;
    const ctx = sheet.getContext("2d");
    ctx.fillStyle = "#fff";
    ctx.font = "bold 19px Georgia, serif";
    ctx.textBaseline = "middle";
    ctx.textAlign = "center";
    for (let row = 0; row < 16; row++) {
      const shift = row % 2 === 0 ? 0 : 64;
      for (let col = -1; col <= 4; col++) ctx.fillText(card.joke, col * 128 + 64 + shift, 8 + row * 16, 118);
    }
    const data = new Float32Array(index.length * 15);
    let offset = 0;
    for (let face = 0; face < index.length; face += 3) {
      const a = index[face] * 3, b = index[face + 1] * 3, c = index[face + 2] * 3;
      const side = Math.abs(normal[a] + normal[b] + normal[c]) > Math.abs(normal[a+2] + normal[b+2] + normal[c+2]);
      for (const i of [a, b, c]) {
        const x = position[i] / 32, y = position[i+1] / 32, z = position[i+2] / 32;
        data.set([x, y, z, normal[i]/126, normal[i+1]/126, normal[i+2]/126,
          (side ? z : x) / 106, y / 57, .19 + (387-y)*.00075, .38, 232, 285,
          color[i]/255, color[i+1]/255, color[i+2]/255], offset);
        offset += 15;
      }
    }
    return [upload(sheet, data)];
  }

  let shader;
  const available = () => !!gl && !gl.isContextLost();

  function draw(ctx, model, view, ratio, progress = 1, origin = { x: 240, y: 380 }) {
    if (!available() || !view.width || !view.height) return false;
    shader ??= program();
    let batches = models.get(model);
    if (!batches) {
      batches = model.sculpt ? compileSculpt(model.sculpt) : compile(model.patches);
      models.set(model, batches);
    }

    const w = Math.ceil(view.width * ratio);
    const h = Math.ceil(view.height * ratio);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    gl.viewport(0, 0, w, h);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.useProgram(shader.value);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.uniform3f(shader.uniforms.rotation, view.yaw, view.pitch, view.roll);
    gl.uniform2f(shader.uniforms.center, view.x, view.y);
    gl.uniform2f(shader.uniforms.viewport, view.width, view.height);
    gl.uniform1f(shader.uniforms.zoom, view.scale);
    gl.uniform1i(shader.uniforms.sculpt, Number(!!model.sculpt));
    gl.uniform1f(shader.uniforms.distanceInk, 1 - artwork.clamp((view.scale - 1.12) / 2.35));
    gl.uniform3f(shader.uniforms.motion, progress, origin.x, origin.y);
    const drawBatches = () => {
      for (const { texture, buffer, count } of batches) {
        gl.bindTexture(gl.TEXTURE_2D, texture);
        gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
        shader.attributes.forEach((attribute, i) => {
          gl.enableVertexAttribArray(attribute);
          gl.vertexAttribPointer(attribute, [3, 3, 2, 4, 3][i], gl.FLOAT, false, 60, [0, 12, 24, 32, 48][i]);
        });
        gl.drawArrays(gl.TRIANGLES, 0, count);
      }
    };
    if (model.solid || view.scale < 1.4) {
      // Depth only. The color buffer still consists exclusively of glyphs.
      gl.colorMask(false, false, false, false);
      gl.uniform1i(shader.uniforms.depthOnly, 1);
      drawBatches();
      gl.colorMask(true, true, true, true);
    }
    gl.uniform1i(shader.uniforms.depthOnly, 0);
    drawBatches();
    ctx.drawImage(canvas, 0, 0, view.width, view.height);
    return true;
  }

  return { available, draw, rotate, screen };
})();
