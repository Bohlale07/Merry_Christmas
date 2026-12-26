"use strict";

const volume = (() => {
  const size = 2048;
  const canvas = document.createElement("canvas");
  const gl = canvas.getContext("webgl", { alpha: true, antialias: true, depth: true });
  let models = new WeakMap();
  canvas.addEventListener("webglcontextlost",event=>event.preventDefault());
  canvas.addEventListener("webglcontextrestored",()=>{
    models = new WeakMap();
    shader = shadow = null;
    window.dispatchEvent(new Event("resize"));
  });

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
      uniform vec4 focus;

      varying highp vec3 lightSpace;
      uniform bool fromLight;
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
        if (focus.w>0. && abs(uv.x-focus.x)<focus.z*.86 && abs(uv.y-focus.y)<focus.w*7.) {
          gl_Position.z -= .61;
        }
        vec3 light = normalize(vec3(-.58,-.77,.78));
        vec3 right = normalize(cross(vec3(0.,1.,0.),light));
        vec3 local = q - vec3(240.,210.,0.);
        lightSpace = vec3(dot(local,right),dot(local,cross(light,right)),dot(local,light))/520. + .5;
        if (fromLight) gl_Position = vec4(lightSpace.xy*2.-1.,1.-lightSpace.z*2.,1.);
        normalAtPixel = orbit(normal);
        tint = pigment;
        letters = uv;
      }`);
    const fragment = shader(gl.FRAGMENT_SHADER, `
      precision highp float;
      uniform vec4 focus;

      varying highp vec3 lightSpace;
      uniform bool fromLight;
      varying vec2 letters;
      varying vec3 normalAtPixel;
      varying vec3 tint;
      varying float reveal;
      uniform sampler2D ink;
      uniform bool depthOnly;
      uniform bool sculpt;
      uniform float distanceInk;
      uniform sampler2D shadowMap;
      uniform bool parcel;
      uniform bool lit;
      float shadeAt(vec2 offset) {
        vec2 depth = texture2D(shadowMap,lightSpace.xy+offset).rg;
        return smoothstep(.002,.012,depth.r+depth.g/255.-lightSpace.z);
      }
      void main() {
        if (fromLight) {
          if (reveal < .45) discard;
          float z = lightSpace.z*255.;
          gl_FragColor=vec4(floor(z)/255.,fract(z),0.,1.);
          return;
        }
        if (depthOnly) { if (reveal < .5) discard; gl_FragColor=vec4(0.); return; }
        // The wide shot averages the same letterforms over the pixel footprint.
        // Close in, the individual strokes resolve as the sampling bias falls.
        vec4 glyph = texture2D(ink,letters,3.1*distanceInk);
        float coverage = mix(glyph.a, 1. - pow(1. - glyph.a, 29.), distanceInk);
        if (coverage * reveal < .022) discard;
        vec3 n = normalize(normalAtPixel);
        if (!sculpt && n.z < 0.) n = -n;
        vec3 key = normalize(vec3(-.58,-.77,.78));
        vec3 halfVector = normalize(key + vec3(0.,0.,1.));
        float diffuse = max(0.,dot(n,key));
        float bounce = max(0.,dot(n,normalize(vec3(.72,.31,.45))));
        float rim = pow(1.-abs(n.z),3.);
        float spec = max(0.,dot(n,halfVector));
        float occlusion = 0.;
        if (distanceInk > 0. && lit) {
          for (int i=0; i<12; ++i) {
            float t = float(i)*2.4;
            occlusion += shadeAt(vec2(cos(t),sin(t))*.0023*sqrt(float(i)+.1));
          }
          occlusion *= distanceInk/12.;
        }
        float grain = fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))))-.5;
        vec3 color;
        if (sculpt) {
          vec3 warm = vec3(1.,.85,.74);
          float sheen = pow(spec,32.)*.14 + pow(spec,6.)*.067;
          float cool = pow(max(0.,dot(n,normalize(vec3(.9,-.3,.2)))),5.);
          color = tint*(vec3(.37,.32,.31)+diffuse*.79+bounce*.19)+
                  warm*(sheen+rim*.065)+vec3(.16,.14,.14)*cool;
          color *= 1.-occlusion*.49;
          color += grain*.044;
        } else {
          color = tint*(.35+diffuse*.68+bounce*.17+rim*.19)+pow(spec,27.)*.105;
          if (parcel) color = tint*(.32+diffuse*.77+bounce*.19)+pow(spec,38.)*.21;
          float bloom = !parcel && tint.g>.58 ? 1. : 0.;
          color = (color+tint*.12*bloom)*(1.-occlusion*(.50-.24*bloom))+grain*.028;
        }
        color = mix(tint*1.13,color,distanceInk);
        // At reading distance keep the selected row in focus. The same
        // texture supplies its neighbours and the full-size object.
        if (focus.w>0. && !parcel) {
          vec2 d = abs(letters-focus.xy)/focus.zw;
          float selected = 1.-smoothstep(.45,.51,max(d.x,d.y));
          float adjacent = 1.-smoothstep(.5,5.,d.y);
          float amount = 1.-distanceInk;
          color = mix(color,mix(color*(.29+.29*adjacent),vec3(1.,.91,.69),selected),amount);
          coverage *= mix(1.,.66+.34*selected,amount);
        }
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
      uniforms: Object.fromEntries(["rotation", "center", "viewport", "zoom", "depthOnly", "motion", "sculpt", "distanceInk", "shadowMap", "fromLight", "parcel", "focus", "lit"].map(name => [name, gl.getUniformLocation(value, name)]))
    };
  }

  function section() {
    const sheet = document.createElement("canvas");
    sheet.width = sheet.height = size;
    return { sheet, stops: [], index: [], ctx: sheet.getContext("2d"), data: [], x: 0, y: 0, row: 0 };
  }

  function compile(patches) {
    const batches = [section()];
    const ordered = [...patches].sort((a,b)=>Number(!!b.reading)-Number(!!a.reading) || Number(!!a.cap)-Number(!!b.cap));
    for (const patch of ordered) {
      const { surface, texts, shade, phase = [0, 0, 240, 210] } = patch;
      const rows = patch.reading ? 13 : patch.orbitRows || Math.ceil(patch.rows * 2.15);
      const columns = patch.orbitColumns || Math.max(1, Math.ceil(patch.columns * 1.45));
      const w = patch.reading ? 640 : Math.min(640, columns * 108);
      const h = patch.reading ? rows*24 : Math.min(640, rows * 10);
      let buffer = batches.at(-1);
      if (buffer.x + w + 12 > size) {
        buffer.x = 0;
        buffer.y += buffer.row + 12;
        buffer.row = 0;
      }
      const us = patch.uSteps || 20;
      const vs = patch.vSteps || 8;
      if (buffer.y+h+12 > size || buffer.data.length/15+(us+1)*(vs+1)>65535) {
        buffer = section();
        batches.push(buffer);
      }
      if (patch.cap && buffer.lidStart === undefined) buffer.lidStart = buffer.index.length;
      const { ctx, x, y } = buffer;
      const step = h / rows;
      ctx.font = `700 ${step * 1.41}px Georgia, serif`;
      ctx.globalAlpha = patch.volumeOpacity ?? Math.max(.82, patch.opacity ?? 1);
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      if (patch.reading) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(x,y,w,h);
        ctx.clip();
        ctx.font = "600 21px Georgia, serif";
        ctx.globalAlpha = 1;
        ctx.fillStyle = "#fff";
        for (let row=0;row<rows;row++) {
          const cy = y+(row+.5)*step;
          const first = patch.reading.first;
          const stop = row>=2 && row<=10 && row%2===0;
          const id = stop ? first+(row-2)/2 : (first+row*17+53)%150;
          const span = w*.62;
          if (stop) buffer.stops[id] = [(x+w*.5)/size,cy/size,span/size,step/size];
          for (let i=-1;i<=1;i++) {
            const value = card.languages[(id+i+150)%150].text;
            ctx.save();
            ctx.translate(x+w*.5+i*span,cy);
            ctx.scale(span*.94/Math.max(1,ctx.measureText(value).width),1);
            ctx.fillText(value,0,0);
            ctx.restore();
          }
        }
        ctx.restore();
      } else for (let row = 0; row < rows; row++) {
        const v = (row + .5) / rows;
        for (let col = 0; col < columns; col++) {
          const u = (col + .5) / columns;
          ctx.fillStyle = "#fff";
          const stagger = Math.sin(row * 2.38) * w / columns * .024;
          ctx.fillText(texts(row * columns + col), x + u * w + stagger, y + v * h, w / columns * .945);
        }
      }

      const grid = Array.from({ length: vs+1 }, (_,j) =>
        Array.from({ length: us+1 }, (_,i) => surface(i/us,j/vs)));
      function vertex(i,j) {
        const u = i/us, v = j/vs;
        const p = grid[j][i];
        const left = grid[j][Math.max(0,i-1)];
        const right = grid[j][Math.min(us,i+1)];
        const above = grid[Math.max(0,j-1)][i];
        const below = grid[Math.min(vs,j+1)][i];
        const a = { x: right.x - left.x, y: right.y - left.y, z: right.z - left.z };
        const b = { x: below.x - above.x, y: below.y - above.y, z: below.z - above.z };
        const nx = a.y*b.z - a.z*b.y, ny = a.z*b.x - a.x*b.z, nz = a.x*b.y - a.y*b.x;
        const length = Math.hypot(nx, ny, nz) || 1;
        const hex = typeof shade === "string" ? shade : shade(u,v);
        const rgb = [1,3,5].map(i => parseInt(hex.slice(i,i+2),16)/255);
        return [p.x, p.y, p.z, nx/length, ny/length, nz/length, (x + u*w)/size, (y + v*h)/size, ...phase, ...rgb];
      }

      const vertices = [];
      for (let j = 0; j <= vs; j++) {
        vertices[j] = [];
        for (let i=0; i<=us; i++) {
          vertices[j][i] = buffer.data.length/15;
          buffer.data.push(...vertex(i,j));
        }
      }
      for (let j = 0; j < vs; j++) {
        for (let i = 0; i < us; i++) {
          const a = vertices[j][i], b = vertices[j][i+1], c = vertices[j+1][i], d = vertices[j+1][i+1];
          buffer.index.push(a,b,c,b,d,c);
        }
      }
      buffer.x += w + 12;
      buffer.row = Math.max(buffer.row, h);
    }
    return batches.map(({ sheet, data, index, stops, lidStart }) => ({
      ...upload(sheet,new Float32Array(data),new Uint16Array(index)), stops, lidStart
    }));
  }

  function upload(sheet, data, indices) {
    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    // Coverage is the only texture channel. Vertex colour follows the folds.
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.ALPHA, gl.ALPHA, gl.UNSIGNED_BYTE, sheet);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.generateMipmap(gl.TEXTURE_2D);
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    const elements = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,elements);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,indices,gl.STATIC_DRAW);
    sheet.width = sheet.height = 1;
    return { texture, buffer, elements, count: indices.length };
  }

  function compileSculpt(mesh) {
    const decode = (key) => Uint8Array.from(atob(mesh[key]), ch => ch.charCodeAt(0)).buffer;
    const position = new Int16Array(decode("positions"));
    const normal = new Int8Array(decode("normals"));
    const color = new Uint8Array(decode("colors"));
    const index = new Uint16Array(decode("triangles"));
    const sheet = document.createElement("canvas");
    sheet.width = 1024;
    sheet.height = 512;
    const ctx = sheet.getContext("2d");
    ctx.fillStyle = "#fff";
    ctx.font = "bold 28px Georgia, serif";
    ctx.textBaseline = "middle";
    ctx.textAlign = "center";
    for (let row = 0; row < 16; row++) {
      const shift = row % 2 === 0 ? 0 : 128;
      for (let col = -1; col <= 4; col++) ctx.fillText(card.joke, col*256 + 128 + shift,16 + row*32,241);
    }
    // A vertex can be shared unless adjacent faces use different UV axes.
    const data = new Float32Array(65535*15);
    const lookup = new Int32Array(position.length/3*2).fill(-1);
    let offset = 0;
    for (let face = 0; face < index.length; face += 3) {
      const a = index[face] * 3, b = index[face + 1] * 3, c = index[face + 2] * 3;
      const side = Math.abs(normal[a] + normal[b] + normal[c]) > Math.abs(normal[a+2] + normal[b+2] + normal[c+2]);
      for (let corner=0;corner<3;corner++) {
        const i = index[face+corner]*3;
        const key = i/3*2 + Number(side);
        if (lookup[key] !== -1) {
          index[face+corner] = lookup[key];
          continue;
        }
        if (offset >= data.length) throw new Error("Sculpt exceeds the 16-bit vertex budget");
        index[face+corner] = lookup[key] = offset/15;
        const x = position[i] / 32, y = position[i+1] / 32, z = position[i+2] / 32;
        data.set([x, y, z, normal[i]/126, normal[i+1]/126, normal[i+2]/126,
          (side ? z/160 : (x-222)/160+.375), (y-269-2*Math.sin((x-222)*.085))/80+.53125, .19 + (387-y)*.00075, .38, 232, 285,
          color[i]/255, color[i+1]/255, color[i+2]/255], offset);
        offset += 15;
      }
    }
    return [{...upload(sheet,data.subarray(0,offset),index), stops:[[.375,.53125,.25,.0625]]}];
  }

  // An offscreen light pass records depth only, never surface colour.
  function createShadow() {
    const framebuffer = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
    const depth = gl.createRenderbuffer();
    gl.bindRenderbuffer(gl.RENDERBUFFER, depth);
    gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, 768, 768);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, depth);
    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,768,768,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,texture,0);
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);
    return {framebuffer, texture};
  }
  let shader, shadow;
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
    gl.uniform1f(shader.uniforms.distanceInk, 1 - artwork.clamp((view.scale - 1.6) / 1.88));
    gl.uniform3f(shader.uniforms.motion, progress, origin.x, origin.y);
    const drawBatches = () => {
      for (const { texture, buffer, elements, count, stops, lidStart=count } of batches) {
        const reading = view.reading && view.scale>1.6;
        gl.uniform4fv(shader.uniforms.focus, reading ? (stops[view.index] || [-2,-2,.001,.001]) : [0,0,0,0]);
        gl.bindTexture(gl.TEXTURE_2D, texture);
        gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
        shader.attributes.forEach((attribute, i) => {
          gl.enableVertexAttribArray(attribute);
          gl.vertexAttribPointer(attribute, [3, 3, 2, 4, 3][i], gl.FLOAT, false, 60, [0, 12, 24, 32, 48][i]);
        });
        const start = view.part === "lid" ? lidStart : 0;
        const end = view.part === "base" ? lidStart : count;
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,elements);
        if (end>start) gl.drawElements(gl.TRIANGLES,end-start,gl.UNSIGNED_SHORT,start*2);
      }
    };
    shadow ??= createShadow();
    gl.uniform1i(shader.uniforms.parcel, Number(!!model.parcel));
    gl.uniform1i(shader.uniforms.shadowMap,1);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D,null);
    gl.activeTexture(gl.TEXTURE0);
    gl.uniform1i(shader.uniforms.lit,Number(progress===1));
    if (view.scale < 3.5 && progress === 1) {
      gl.bindFramebuffer(gl.FRAMEBUFFER,shadow.framebuffer);
      gl.viewport(0,0,768,768);
      gl.disable(gl.BLEND);
      gl.uniform1i(shader.uniforms.fromLight,1);
      gl.uniform1i(shader.uniforms.depthOnly,0);
      gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      drawBatches();
      gl.bindFramebuffer(gl.FRAMEBUFFER,null);
      gl.viewport(0,0,w,h);
      gl.enable(gl.BLEND);
    }
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D,shadow.texture);
    gl.activeTexture(gl.TEXTURE0);
    gl.uniform1i(shader.uniforms.fromLight,0);
    if (model.solid || view.scale < 1.4 || view.reading) {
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

  return { available, draw, rotate };
})();
