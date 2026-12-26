"use strict";

(() => {
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const dialog = document.querySelector(".inspector");
  const detailCanvas = dialog.querySelector("canvas");
  const detailContext = detailCanvas.getContext("2d");
  const languageLabel = dialog.querySelector("#language-label");
  const message = dialog.querySelector("#message");
  const selector = dialog.querySelector("#choose-language");
  const previous = dialog.querySelector(".previous-language");
  const next = dialog.querySelector(".next-language");
  const zoomOut = dialog.querySelector(".zoom-out");
  const zoomIn = dialog.querySelector(".zoom-in");
  const orbitButton = dialog.querySelector(".orbit-button");
  const readingPane = dialog.querySelector(".reading");
  const languageControls = dialog.querySelector(".language-controls");
  const inspectorContinue = dialog.querySelector(".inspector-continue");
  const scenes = [...document.querySelectorAll(".gift-scene")];
  const second = scenes[1];
  const scrollLink = document.querySelector(".continue");
  const navigation = document.querySelector(".gift-nav");
  const navLinks = [...navigation.querySelectorAll("a")];
  const renderer = [];
  const pointers = new Map();
  const view = { x: 0, y: 0, scale: 1, base: 1, width: 0, height: 0, index: 0, yaw: 0, pitch: 0, roll: 0, along: null };
  let activeScene = null;
  let activeTrigger = null;
  let activeBox = false;
  let orbiting = false;
  let emphasis = true;
  let cameraFrame = null;
  let detailRatio = 1;
  let sculptReady;

  function loadSculpt() {
    if (!volume.available()) return Promise.resolve();
    sculptReady ??= new Promise((done) => {
      const script = document.createElement("script");
      script.src = "./hand-shape.js?v=8";
      script.onload = script.onerror = () => done();
      document.head.append(script);
    });
    return sculptReady;
  }

  document.querySelector("[data-recipient]").textContent = card.recipient || "you";
  card.languages.forEach(({ language }, index) => selector.add(new Option(language, String(index))));

  function sizeCanvas(canvas, ctx) {
    const { width, height } = canvas.getBoundingClientRect();
    const ratio = Math.min(devicePixelRatio || 1, 2.5);
    canvas.width = Math.max(1, Math.round(width * ratio));
    canvas.height = Math.max(1, Math.round(height * ratio));
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    return { width, height, ratio };
  }

  function crystal(seed) {
    const rng = artwork.random(seed);
    const tile = document.createElement("canvas");
    tile.width = tile.height = 96;
    const ctx = tile.getContext("2d");
    ctx.translate(48, 48);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.strokeStyle = "#e4f6ff";
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    for (let j=0;j<=6;j++) ctx.lineTo(10*Math.cos(j*Math.PI/3),10*Math.sin(j*Math.PI/3));
    ctx.stroke();
    const reaches = [17, 25, 33].map((start) => [start + rng() * 2, 6 + rng() * 5]);
    for (let arm = 0; arm < 6; arm++) {
      ctx.rotate(Math.PI / 3);
      ctx.strokeStyle = "#b9d5ea";
      ctx.lineWidth = 3.1;
      ctx.beginPath();
      ctx.moveTo(0, -3);
      ctx.lineTo(0, -43);
      for (const [at, span] of reaches) {
        ctx.moveTo(-span, -at - span * .75);
        ctx.lineTo(0, -at);
        ctx.lineTo(span, -at - span * .75);
        ctx.moveTo(-span * .75, -at - span * .56);
        ctx.lineTo(-span * .94, -at - span * 1.22);
        ctx.moveTo(span * .75, -at - span * .56);
        ctx.lineTo(span * .94, -at - span * 1.22);
      }
      ctx.stroke();
      ctx.strokeStyle = "#f3fcff";
      ctx.lineWidth = 1.7;
      ctx.beginPath();
      ctx.moveTo(0, -10);
      ctx.lineTo(0, -40);
      ctx.stroke();
    }
    // Downsample the fine branches before the final CSS transform.
    const small = document.createElement("canvas");
    small.width = small.height = 32;
    const flake = small.getContext("2d");
    flake.imageSmoothingQuality = "high";
    flake.drawImage(tile,0,0,32,32);
    return small.toDataURL();
  }

  const snowShapes = [19, 33, 77, 121].map(crystal);
  function snow(scene, i) {
    const layer = scene.querySelector(".scene-snow");
    const rng = artwork.random(i + 307);
    const fragment = document.createDocumentFragment();
    for (let n = 0; n < 40; n++) {
      const flake = document.createElement("span");
      const drift = document.createElement("i");
      const duration = 21 + rng() * 27;
      const start = rng();
      const size = n % 6 === 0 ? 16 + rng() * 12 : 3 + rng() * 8;
      flake.style.backgroundImage = size<8
        ? "radial-gradient(circle,#edf7ff 4%, #d9eaff7a 23%, transparent 63%)"
        : `url(${snowShapes[n % snowShapes.length]})`;
      flake.style.width = flake.style.height = `${size}px`;
      flake.style.left = `${rng() * 100}%`;
      flake.style.setProperty("--snow-top", `${start * 100}%`);
      flake.style.opacity = .2 + rng() * .47;
      flake.style.setProperty("--fall", `${duration}s`);
      flake.style.setProperty("--fall-delay", `${-start * duration}s`);
      drift.style.setProperty("--sway", `${10 + rng() * 13}s`);
      drift.style.setProperty("--drift", `${(rng() - .5) * 52}px`);
      drift.append(flake);
      fragment.append(drift);
    }
    layer.append(fragment);
  }

  function unlockSecond() {
    if (!second.hidden) return;
    second.hidden = false;
    scrollLink.hidden = false;
    navigation.hidden = false;
    document.body.classList.add("gifts-unlocked");
    renderer[1].resize();
  }

  function advanceToSecond() {
    unlockSecond();
    second.scrollIntoView({ behavior: reducedMotion.matches ? "auto" : "smooth" });
    renderer[1].openButton.focus({ preventScroll: true });
  }

  navLinks.forEach((link, index) => link.addEventListener("click", (event) => {
    event.preventDefault();
    scenes[index].scrollIntoView({ behavior: reducedMotion.matches ? "auto" : "smooth" });
  }));
  const chapterVisibility = new IntersectionObserver(() => {
    const middle = innerHeight / 2;
    const current = scenes.find(scene => {
      const box = scene.getBoundingClientRect();
      return !scene.hidden && box.top <= middle && box.bottom > middle;
    });
    if (!current) return;
    navLinks.forEach(link => {
      if (link.hash === "#" + current.id) link.setAttribute("aria-current", "location");
      else link.removeAttribute("aria-current");
    });
  }, { threshold: [0, .25, .5, .75, 1] });
  scenes.forEach(scene => chapterVisibility.observe(scene));

  scenes.forEach((section, index) => {
    const canvas = section.querySelector("canvas");
    const ctx = canvas.getContext("2d");
    const openButton = section.querySelector(".open-gift");
    const hit = section.querySelector(".scene-hit");
    const unopened = section.querySelector(".unopened");
    const animationStatus = section.querySelector(".assembly-status");
    const revealed = section.querySelector(".revealed");
    const inspect = section.querySelector(".inspect-gift");
    const inspectBox = section.querySelector(".inspect-box");
    inspectBox.hidden = !volume.available();
    const art = artwork.scene(index === 1);
    let progress = 0;
    let frame = null;
    let metrics;
    let opening;
    snow(section, index);

    function render() {
      if (section.hidden || !metrics) return;
      ctx.setTransform(metrics.ratio, 0, 0, metrics.ratio, 0, 0);
      ctx.clearRect(0, 0, metrics.width, metrics.height);
      ctx.scale(metrics.width / artwork.width, metrics.height / artwork.height);
      art.draw(ctx, progress);
    }

    function resize() {
      if (section.hidden) return;
      metrics = sizeCanvas(canvas, ctx);
      render();
    }

    function reset() {
      cancelAnimationFrame(frame);
      frame = null;
      opening = null;
      progress = 0;
      section.dataset.state = "closed";
      revealed.hidden = animationStatus.hidden = true;
      unopened.hidden = hit.hidden = false;
      render();
    }

    function finish() {
      progress = 1;
      section.dataset.state = "open";
      animationStatus.hidden = true;
      revealed.hidden = false;
      render();
      if (index === 0) loadSculpt();
      if (document.activeElement === document.body) inspect.focus({ preventScroll: true });
    }

    async function open() {
      if (section.dataset.state !== "closed") return;
      section.dataset.state = "opening";
      unopened.hidden = hit.hidden = true;
      animationStatus.hidden = false;
      const attempt = opening = {};
      if (index === 1) await loadSculpt();
      if (attempt !== opening) return;
      if (reducedMotion.matches) {
        finish();
        return;
      }
      frame = requestAnimationFrame(() => {
        art.prepare();
        const duration = index === 0 ? 6500 : 4700;
        let start;
        const tick = (now) => {
          start ??= now;
          progress = artwork.clamp((now - start) / duration);
          if (progress === 1) {
            finish();
            return;
          }
          render();
          frame = requestAnimationFrame(tick);
        };
        frame = requestAnimationFrame(tick);
      });
    }

    openButton.addEventListener("click", open);
    hit.addEventListener("click", open);
    inspect.addEventListener("click", () => inspectArtwork(index, inspect));
    inspectBox.addEventListener("click", () => inspectArtwork(index, inspectBox, true));
    const record = { art, resize, reset, openButton };
    renderer.push(record);
    resize();
    section.dataset.state = "closed";
  });

  function currentLandmark() {
    return renderer[activeScene].art.landmarks[view.index];
  }

  function trackAngle() {
    if (orbiting || !emphasis) return 0;
    const { surface, u = .55, v } = currentLandmark();
    const position = view.along ?? u;
    const a = volume.rotate(surface(artwork.clamp(position - .095), v), view);
    const b = volume.rotate(surface(artwork.clamp(position + .095), v), view);
    const angle = -Math.atan2(b.y - a.y, b.x - a.x);
    return angle - 2*Math.PI*Math.round((angle-view.roll)/(2*Math.PI));
  }

  function paintCloseup() {
    if (activeScene === null || !view.width) return;
    const ctx = detailContext;
    ctx.setTransform(detailRatio, 0, 0, detailRatio, 0, 0);
    ctx.clearRect(0, 0, view.width, view.height);
    const { art } = renderer[activeScene];
    view.reading = !orbiting && emphasis;
    const camera = activeBox ? {...view, y:view.y+58*(Math.cos(view.pitch)-1)} : view;
    const drawn = volume.draw(ctx, activeBox ? art.box : art.object, camera, Math.min(detailRatio, 1.5));

    if (!drawn) {
      ctx.save();
      ctx.translate(view.width / 2, view.height / 2);
      ctx.rotate(view.roll);
      ctx.scale(view.scale, view.scale);
      ctx.translate(-view.x, -view.y);
      art.closeup(ctx, view.index, view.scale / view.base);
      ctx.restore();
    }

  }

  function setReading(index) {
    if (view.index === index && selector.value === String(index) && message.textContent) return;
    view.index = index;
    const { language, text, code } = card.languages[index];
    selector.value = String(index);
    languageLabel.textContent = `${language} · ${index + 1} of ${card.languages.length}`;
    message.lang = code;
    message.textContent = text;
  }

  function updateZoomButtons() {
    zoomOut.disabled = view.scale <= view.base * .86 + .01;
    zoomIn.disabled = view.scale >= view.base * 18 - .01;
  }

  function moveView(target, animate, duration = 620) {
    cancelAnimationFrame(cameraFrame);
    if (reducedMotion.matches || !animate) {
      Object.assign(view, target);
      view.roll = trackAngle();
      updateZoomButtons();
      paintCloseup();
      return;
    }
    const startView = { ...view };
    const start = performance.now();
    const draw = (time) => {
      const progress = artwork.clamp((time - start) / duration);
      const ease = progress*progress*(3-2*progress);
      for (const [key, value] of Object.entries(target)) {
        view[key] = startView[key] + (value - startView[key]) * ease;
      }
      const roll = trackAngle();
      const delta = roll - startView.roll;
      view.roll = startView.roll + Math.atan2(Math.sin(delta),Math.cos(delta))*ease;
      updateZoomButtons();
      paintCloseup();
      if (progress < 1) cameraFrame = requestAnimationFrame(draw);
    };
    cameraFrame = requestAnimationFrame(draw);
  }

  function focusLanguage(index, animate = true, duration = 620) {
    setReading((index + card.languages.length) % card.languages.length);
    orbiting = false;
    emphasis = true;
    view.along = null;
    updateMode();
    const { surface, u = .55, v } = currentLandmark();
    const yaw = 0, pitch = 0;
    const { x, y } = volume.rotate(surface(u, v), { yaw, pitch });
    const a = surface(.19,v), b = surface(.81,v);
    const length = Math.hypot(a.x-b.x,a.y-b.y);
    const scale = volume.available() ? Math.min(view.base*18,view.width*.80/length) : view.base*4.1;
    moveView({x,y,yaw,pitch,scale},animate,duration);
  }

  function nearestLanguage(x, y) {
    if (activeBox || orbiting) return;
    if (activeScene===1) {
      view.along = artwork.clamp(.5+(x-222)/40);
      return;
    }
    const landmarks = renderer[0].art.landmarks;
    let nearest = 0;
    let range = Infinity;
    for (let i = 0; i < landmarks.length; i++) {
      const mark = landmarks[i];
      const p = volume.rotate(mark, view);
      const distance = (p.x - x) ** 2 + (p.y - y) ** 2;
      if (distance < range) {
        nearest = i;
        range = distance;
      }
    }
    emphasis = range < 28 ** 2;
    if (emphasis) {
      setReading(nearest);
      const { surface, v } = currentLandmark();
      let best = Infinity;
      for (let i = 1; i < 12; i++) {
        const u = i / 12;
        const p = volume.rotate(surface(u, v), view);
        const distance = (p.x - x) ** 2 + (p.y - y) ** 2;
        if (distance < best) {
          best = distance;
          view.along = u;
        }
      }
    }
  }

  function updateMode() {
    const changed = dialog.dataset.orbit !== String(orbiting);
    dialog.dataset.orbit = String(orbiting);
    dialog.dataset.box = String(activeBox);
    if (changed && dialog.open) resizeDetail();
    orbitButton.hidden = !volume.available() || activeBox;
    orbitButton.setAttribute("aria-pressed", String(orbiting));
    orbitButton.textContent = orbiting ? "Read words" : "Rotate in 3D";
    dialog.querySelector("#zoom-help").textContent = orbiting
      ? "Drag to turn. Pinch to zoom."
      : "Drag to follow the words. Pinch to zoom.";
  }

  function resizeDetail() {
    if (activeScene === null) return;
    const { width, height, ratio } = sizeCanvas(detailCanvas, detailContext);
    const zoom = view.scale / view.base;
    view.width = width;
    view.height = height;
    view.base = Math.min(width / 420, height / 375);
    view.scale = view.base * zoom;
    detailRatio = ratio;
    updateZoomButtons();
    paintCloseup();
  }

  function inspectArtwork(index, trigger, box = false) {
    activeScene = index;
    activeTrigger = trigger;
    activeBox = box;
    orbiting = box;
    emphasis = !box;
    dialog.dataset.kind = index === 0 ? "flowers" : "hand";
    dialog.querySelector("#inspect-category").textContent = index === 0 ? "Your bouquet" : "Your second gift";
    if (box) dialog.querySelector("#inspect-category").textContent = "Your gift box";
    updateMode();
    readingPane.hidden = box;
    languageControls.hidden = index === 1;
    inspectorContinue.textContent = index === 0 && !box ? "Continue to your second gift" : "Back to your gift";
    message.textContent = "";
    if (index === 0 && !box) {
      setReading(0);
      unlockSecond();
    } else {
      view.index = 0;
      languageLabel.textContent = "English";
      message.lang = "en";
      message.textContent = card.joke;
    }

    document.body.classList.add("inspecting");
    if (dialog.showModal) {
      dialog.showModal();
    } else {
      dialog.setAttribute("open", "");
      dialog.setAttribute("role", "dialog");
      dialog.setAttribute("aria-modal", "true");
    }
    dialog.querySelector(".close-inspector").focus({ preventScroll: true });
    Object.assign(view, { yaw: 0, pitch: 0, roll: 0, along:null, x:240, y:box ? 268 : 210 });
    view.scale = view.base;
    resizeDetail();
    moveView({ x:240, y:activeBox ? 268 : 210, scale:view.base*(activeBox ? 1.35 : .96) },false);
    if (box) return;
    if (index === 0) {
      focusLanguage(0, true, 1580);
    } else {
      const { surface, u, v } = currentLandmark();
      const { x, y } = surface(u, v);
      moveView({ x, y, scale: volume.available() ? view.width*.81/40 : view.base*4.2 }, true, 1450);
    }
  }

  function cleanUpInspector() {
    if (activeScene === null) return;
    cancelAnimationFrame(cameraFrame);
    activeScene = null;
    pointers.clear();
    document.body.classList.remove("inspecting");
    activeTrigger?.focus({ preventScroll: true });
  }

  function closeInspector() {
    if (dialog.close) dialog.close();
    else dialog.removeAttribute("open");
    cleanUpInspector();
  }

  function positionInCanvas(event) {
    const rect = detailCanvas.getBoundingClientRect();
    return { x: event.clientX - rect.left, y: event.clientY - rect.top };
  }

  function unroll(x, y) {
    const c = Math.cos(view.roll), s = Math.sin(view.roll);
    return { x: x * c + y * s, y: y * c - x * s };
  }

  function inspectAt(x, y, scale, keepPoint = false) {
    const oldScale = view.scale;
    const newScale = artwork.clamp(scale, view.base*.86, view.base * 18);
    if (keepPoint) {
      const offset = unroll(x - view.width / 2, y - view.height / 2);
      view.x += offset.x * (1 / oldScale - 1 / newScale);
      view.y += offset.y * (1 / oldScale - 1 / newScale);
    }
    view.scale = newScale;
    view.x = artwork.clamp(view.x, 32, 448);
    view.y = artwork.clamp(view.y, 6, 401);
    nearestLanguage(view.x, view.y);
    if (!orbiting && !reducedMotion.matches) {
      const target = trackAngle();
      cancelAnimationFrame(cameraFrame);
      function align() {
        view.roll += (target - view.roll) * .21;
        paintCloseup();
        if (Math.abs(target - view.roll) > .012) cameraFrame = requestAnimationFrame(align);
      }
      cameraFrame = requestAnimationFrame(align);
    } else { view.roll = trackAngle(); paintCloseup(); }
    updateZoomButtons();
  }

  function gesture() {
    const [a, b] = pointers.values();
    if (!a) return null;
    return b ? {
      x: (a.x + b.x) / 2,
      y: (a.y + b.y) / 2,
      span: Math.hypot(a.x - b.x, a.y - b.y)
    } : { x: a.x, y: a.y, span: 0 };
  }

  detailCanvas.addEventListener("pointerdown", (event) => {
    if (pointers.size === 2) return;
    cancelAnimationFrame(cameraFrame);
    const point = positionInCanvas(event);
    pointers.set(event.pointerId, { ...point, origin: point, multiple: pointers.size > 0 });
    if (pointers.size === 2) {
      for (const entry of pointers.values()) entry.multiple = true;
    }
    detailCanvas.setPointerCapture(event.pointerId);
  });

  detailCanvas.addEventListener("pointermove", (event) => {
    const pointer = pointers.get(event.pointerId);
    if (!pointer) return;
    const before = gesture();
    Object.assign(pointer, positionInCanvas(event));
    const after = gesture();
    const scale = before.span > 1 ? view.scale * after.span / before.span : view.scale;
    if (orbiting && pointers.size === 1) {
      view.yaw += (after.x - before.x) * .012;
      view.pitch = artwork.clamp(view.pitch + (after.y - before.y) * .011, -1.42, 1.42);
    } else {
      const delta = unroll(after.x - before.x, after.y - before.y);
      view.x -= delta.x / view.scale;
      view.y -= delta.y / view.scale;
    }
    inspectAt(after.x, after.y, scale, true);
  });

  function releasePointer(event) {
    const pointer = pointers.get(event.pointerId);
    pointers.delete(event.pointerId);
    if (!pointer || pointer.multiple || orbiting || event.type !== "pointerup") return;
    const end = positionInCanvas(event);
    if (Math.hypot(end.x - pointer.origin.x, end.y - pointer.origin.y) > 6) return;
    const delta = unroll(end.x - view.width / 2, end.y - view.height / 2);
    const x = view.x + delta.x / view.scale;
    const y = view.y + delta.y / view.scale;
    nearestLanguage(x, y);
    if (activeScene === 0 && emphasis) focusLanguage(view.index);
  }

  ["pointerup", "pointercancel", "lostpointercapture"].forEach((event) =>
    detailCanvas.addEventListener(event, releasePointer));
  detailCanvas.addEventListener("wheel", (event) => {
    event.preventDefault();
    cancelAnimationFrame(cameraFrame);
    const { x, y } = positionInCanvas(event);
    inspectAt(x, y, view.scale * Math.exp(-event.deltaY * .002), true);
  }, { passive: false });

  zoomOut.addEventListener("click", () => {
    cancelAnimationFrame(cameraFrame);
    inspectAt(view.width / 2, view.height / 2, view.scale / 1.4);
  });
  zoomIn.addEventListener("click", () => {
    cancelAnimationFrame(cameraFrame);
    inspectAt(view.width / 2, view.height / 2, view.scale * 1.4);
  });
  orbitButton.addEventListener("click", () => {
    orbiting = !orbiting;
    emphasis = !orbiting;
    updateMode();
    if (orbiting) {
      moveView({ x: 240, y: 210, yaw: view.yaw + .46, pitch: .12, scale: view.base * .87 }, true);
    } else if (activeScene === 0) {
      focusLanguage(view.index);
    } else {
      const { surface, u, v } = currentLandmark();
      const { x, y } = surface(u, v);
      moveView({ x, y, yaw: 0, pitch: 0, scale: volume.available() ? view.width*.81/40 : view.base*4.2 }, true);
    }
  });
  previous.addEventListener("click", () => focusLanguage(view.index - 1));
  next.addEventListener("click", () => focusLanguage(view.index + 1));
  selector.addEventListener("change", () => focusLanguage(Number(selector.value)));
  dialog.querySelector(".close-inspector").addEventListener("click", closeInspector);
  dialog.addEventListener("close", cleanUpInspector);
  dialog.addEventListener("cancel", (event) => {
    event.preventDefault();
    closeInspector();
  });
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) {
      const bounds = dialog.getBoundingClientRect();
      if (event.clientX < bounds.left || event.clientX > bounds.right ||
          event.clientY < bounds.top || event.clientY > bounds.bottom) closeInspector();
    }
  });
  dialog.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !dialog.close) closeInspector();
    if (orbiting && ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(event.key)) {
      event.preventDefault();
      view.yaw += event.key === "ArrowLeft" ? -.27 : event.key === "ArrowRight" ? .27 : 0;
      view.pitch = artwork.clamp(view.pitch + (event.key === "ArrowUp" ? .18 : event.key === "ArrowDown" ? -.18 : 0), -1.42, 1.42);
      paintCloseup();
      return;
    }
    if (activeScene !== 0 || activeBox || event.target === selector) return;
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      event.preventDefault();
      focusLanguage(view.index + (event.key === "ArrowRight" ? 1 : -1));
    }
  });
  inspectorContinue.addEventListener("click", () => {
    const first = activeScene === 0 && !activeBox;
    closeInspector();
    if (first) advanceToSecond();
  });
  scrollLink.addEventListener("click", (event) => {
    // Do not replace the fragment that carries the card's personal messages.
    event.preventDefault();
    advanceToSecond();
  });
  document.querySelector("#replay").addEventListener("click", () => {
    renderer.forEach(({ reset }) => reset());
    scrollLink.hidden = true;
    second.hidden = true;
    navigation.hidden = true;
    document.body.classList.remove("gifts-unlocked");
    window.scrollTo({ top: 0, behavior: reducedMotion.matches ? "auto" : "smooth" });
    renderer[0].openButton.focus({ preventScroll: true });
  });

  window.addEventListener("resize", () => {
    renderer.forEach(({ resize }) => resize());
    resizeDetail();
  });
})();
