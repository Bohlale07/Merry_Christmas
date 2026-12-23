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
  const languageControls = dialog.querySelector(".language-controls");
  const inspectorContinue = dialog.querySelector(".inspector-continue");
  const scenes = [...document.querySelectorAll(".gift-scene")];
  const second = scenes[1];
  const scrollLink = document.querySelector(".continue");
  const renderer = [];
  const pointers = new Map();
  const view = { x: 0, y: 0, scale: 1, base: 1, width: 0, height: 0, index: 0 };
  let activeScene = null;
  let activeTrigger = null;
  let cameraFrame = null;
  let detailRatio = 1;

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

  function snow(scene, i) {
    const layer = scene.querySelector(".scene-snow");
    const rng = artwork.random(i + 307);
    const fragment = document.createDocumentFragment();
    for (let n = 0; n < 100; n++) {
      const speck = document.createElement("i");
      const size = n < 20 ? 4 + rng() * 8 : 1 + rng() * 2.25;
      speck.className = n < 20 ? "sparkle" : "";
      speck.style.left = `${rng() * 100}%`;
      speck.style.top = `${rng() * 100}%`;
      speck.style.width = speck.style.height = `${size}px`;
      speck.style.opacity = .11 + rng() * .5;
      fragment.append(speck);
    }
    layer.append(fragment);
  }

  function advanceToSecond() {
    second.hidden = false;
    scrollLink.hidden = false;
    renderer[1].resize();
    second.scrollIntoView({ behavior: reducedMotion.matches ? "auto" : "smooth" });
    renderer[1].openButton.focus({ preventScroll: true });
  }

  scenes.forEach((section, index) => {
    const canvas = section.querySelector("canvas");
    const ctx = canvas.getContext("2d");
    const openButton = section.querySelector(".open-gift");
    const hit = section.querySelector(".scene-hit");
    const unopened = section.querySelector(".unopened");
    const animationStatus = section.querySelector(".assembly-status");
    const revealed = section.querySelector(".revealed");
    const inspect = section.querySelector(".inspect-gift");
    const art = artwork.scene(index === 1);
    let progress = 0;
    let frame = null;
    let metrics;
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
      if (document.activeElement === document.body) inspect.focus({ preventScroll: true });
    }

    function open() {
      if (section.dataset.state !== "closed") return;
      section.dataset.state = "opening";
      unopened.hidden = hit.hidden = true;
      animationStatus.hidden = false;
      if (reducedMotion.matches) {
        finish();
        return;
      }
      frame = requestAnimationFrame((start) => {
        art.prepare();
        const duration = index === 0 ? 6500 : 4700;
        const tick = (now) => {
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
    const record = { art, resize, reset, openButton };
    renderer.push(record);
    resize();
    reset();
  });

  function currentLandmark() {
    return renderer[activeScene].art.landmarks[view.index];
  }

  function paintCloseup() {
    if (activeScene === null) return;
    const ctx = detailContext;
    ctx.setTransform(detailRatio, 0, 0, detailRatio, 0, 0);
    ctx.clearRect(0, 0, view.width, view.height);
    ctx.save();
    ctx.translate(view.width / 2, view.height / 2);
    ctx.scale(view.scale, view.scale);
    ctx.translate(-view.x, -view.y);
    renderer[activeScene].art.closeup(ctx);
    const marker = currentLandmark();
    const zoomed = view.scale > view.base * 1.4;
    ctx.translate(marker.x, marker.y);
    ctx.rotate(marker.angle);
    if (zoomed) {
      ctx.font = `600 ${activeScene === 0 ? 5.6 : 9}px Georgia, serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const text = activeScene === 0 ? card.languages[view.index].text : card.joke;
      const width = Math.min(marker.radius * 1.8, ctx.measureText(text).width + 3);
      ctx.fillStyle = activeScene === 0 ? "#4f302c" : "#382018";
      ctx.fillRect(-width / 2 - 1, -5, width + 2, 10);
      ctx.strokeStyle = "#f7dea5";
      ctx.lineWidth = .35;
      ctx.strokeRect(-width / 2 - 1, -5, width + 2, 10);
      ctx.fillStyle = "#fff2d4";
      ctx.fillText(text, 0, 0, width);
    } else {
      ctx.strokeStyle = "#ffebbb";
      ctx.lineWidth = 1.7 / view.scale;
      ctx.beginPath();
      ctx.ellipse(0, 0, marker.radius * .57, marker.radius * .22, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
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
    zoomOut.disabled = view.scale <= view.base + .01;
    zoomIn.disabled = view.scale >= view.base * 13 - .01;
  }

  function moveView(target, animate) {
    cancelAnimationFrame(cameraFrame);
    if (reducedMotion.matches || !animate) {
      Object.assign(view, target);
      updateZoomButtons();
      paintCloseup();
      return;
    }
    const { x, y, scale } = view;
    const start = performance.now();
    const draw = (time) => {
      const progress = artwork.clamp((time - start) / 320);
      const ease = artwork.ease(progress);
      view.x = x + (target.x - x) * ease;
      view.y = y + (target.y - y) * ease;
      view.scale = scale + (target.scale - scale) * ease;
      updateZoomButtons();
      paintCloseup();
      if (progress < 1) cameraFrame = requestAnimationFrame(draw);
    };
    cameraFrame = requestAnimationFrame(draw);
  }

  function focusLanguage(index, animate = true) {
    setReading((index + card.languages.length) % card.languages.length);
    const { x, y } = currentLandmark();
    moveView({ x, y, scale: Math.max(view.scale, view.base * 5.3) }, animate);
  }

  function nearestLanguage(x, y) {
    if (activeScene !== 0) return;
    const landmarks = renderer[0].art.landmarks;
    let nearest = 0;
    let range = Infinity;
    for (let i = 0; i < landmarks.length; i++) {
      const distance = (landmarks[i].x - x) ** 2 + (landmarks[i].y - y) ** 2;
      if (distance < range) {
        nearest = i;
        range = distance;
      }
    }
    if (range < 34 ** 2) setReading(nearest);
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

  function inspectArtwork(index, trigger) {
    activeScene = index;
    activeTrigger = trigger;
    dialog.dataset.kind = index === 0 ? "flowers" : "hand";
    dialog.querySelector("#inspect-category").textContent = index === 0 ? "Your bouquet" : "Your second gift";
    dialog.querySelector("#zoom-help").textContent = index === 0
      ? "Pinch to zoom. Drag across the petals to find another language."
      : "Pinch to zoom and drag to read the words in the hand.";
    languageControls.hidden = index === 1;
    inspectorContinue.textContent = index === 0 ? "Continue to your second gift" : "Back to your gift";
    message.textContent = "";
    if (index === 0) {
      setReading(0);
      second.hidden = false;
      scrollLink.hidden = false;
      renderer[1].resize();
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
    resizeDetail();
    const { x, y } = currentLandmark();
    moveView({ x: 240, y: 194, scale: view.base }, false);
    moveView({ x, y, scale: view.base * (index === 0 ? 5.3 : 3.4) }, true);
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

  function inspectAt(x, y, scale, keepPoint = false) {
    const oldScale = view.scale;
    const newScale = artwork.clamp(scale, view.base, view.base * 13);
    if (keepPoint) {
      view.x += (x - view.width / 2) * (1 / oldScale - 1 / newScale);
      view.y += (y - view.height / 2) * (1 / oldScale - 1 / newScale);
    }
    view.scale = newScale;
    view.x = artwork.clamp(view.x, 48, 428);
    view.y = artwork.clamp(view.y, 18, 366);
    nearestLanguage(view.x, view.y);
    updateZoomButtons();
    paintCloseup();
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
    view.x -= (after.x - before.x) / view.scale;
    view.y -= (after.y - before.y) / view.scale;
    inspectAt(after.x, after.y, scale, true);
  });

  function releasePointer(event) {
    const pointer = pointers.get(event.pointerId);
    pointers.delete(event.pointerId);
    if (!pointer || pointer.multiple || event.type !== "pointerup") return;
    const end = positionInCanvas(event);
    if (Math.hypot(end.x - pointer.origin.x, end.y - pointer.origin.y) > 6) return;
    const x = view.x + (end.x - view.width / 2) / view.scale;
    const y = view.y + (end.y - view.height / 2) / view.scale;
    nearestLanguage(x, y);
    if (activeScene === 0) focusLanguage(view.index);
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
    if (activeScene !== 0 || event.target === selector) return;
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      event.preventDefault();
      focusLanguage(view.index + (event.key === "ArrowRight" ? 1 : -1));
    }
  });
  inspectorContinue.addEventListener("click", () => {
    const first = activeScene === 0;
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
    window.scrollTo({ top: 0, behavior: reducedMotion.matches ? "auto" : "smooth" });
    renderer[0].openButton.focus({ preventScroll: true });
  });

  window.addEventListener("resize", () => {
    renderer.forEach(({ resize }) => resize());
    resizeDetail();
  });
})();
