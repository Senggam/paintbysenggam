const canvas = document.querySelector("#paintCanvas");
const ctx = canvas.getContext("2d", { willReadFrequently: true });
const frame = document.querySelector("#canvasFrame");
const textEntry = document.querySelector("#textEntry");

const toolButtons = Array.from(document.querySelectorAll("[data-tool]"));
const shapeModeButtons = Array.from(document.querySelectorAll("[data-shape-mode]"));
const swatchButtons = Array.from(document.querySelectorAll("[data-color]"));
const colorPicker = document.querySelector("#colorPicker");
const colorValue = document.querySelector("#colorValue");
const sizeRange = document.querySelector("#sizeRange");
const sizeOutput = document.querySelector("#sizeOutput");
const undoButtons = Array.from(document.querySelectorAll('[data-history="undo"]'));
const redoButtons = Array.from(document.querySelectorAll('[data-history="redo"]'));
const clearBtn = document.querySelector("#clearBtn");
const saveBtn = document.querySelector("#saveBtn");
const resizeBtn = document.querySelector("#resizeBtn");
const canvasWidthInput = document.querySelector("#canvasWidth");
const canvasHeightInput = document.querySelector("#canvasHeight");
const statusTool = document.querySelector("#statusTool");
const canvasSize = document.querySelector("#canvasSize");
const pointerPos = document.querySelector("#pointerPos");

const state = {
  tool: "pencil",
  color: "#111111",
  size: 8,
  shapeMode: "outline",
  isDrawing: false,
  start: null,
  last: null,
  baseImage: null,
  textPoint: null,
  history: [],
  historyIndex: -1,
  maxHistory: 45
};

const toolNames = {
  pencil: "Pencil",
  brush: "Brush",
  eraser: "Eraser",
  fill: "Fill",
  eyedropper: "Color picker",
  line: "Line",
  rectangle: "Rectangle",
  ellipse: "Ellipse",
  text: "Text"
};

function setCanvasCssSize() {
  canvas.style.maxWidth = `${canvas.width}px`;
  canvasSize.textContent = `${canvas.width} x ${canvas.height}`;
  canvasWidthInput.value = canvas.width;
  canvasHeightInput.value = canvas.height;
}

function fillCanvasWhite() {
  ctx.save();
  ctx.globalCompositeOperation = "source-over";
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.restore();
}

function pushHistory() {
  if (state.historyIndex < state.history.length - 1) {
    state.history.splice(state.historyIndex + 1);
  }

  state.history.push({
    url: canvas.toDataURL("image/png"),
    width: canvas.width,
    height: canvas.height
  });

  if (state.history.length > state.maxHistory) {
    state.history.shift();
  }

  state.historyIndex = state.history.length - 1;
  updateHistoryButtons();
}

function updateHistoryButtons() {
  undoButtons.forEach((button) => {
    button.disabled = state.historyIndex <= 0;
  });
  redoButtons.forEach((button) => {
    button.disabled = state.historyIndex >= state.history.length - 1;
  });
}

function restoreHistory(index) {
  if (index < 0 || index >= state.history.length) return;

  const entry = state.history[index];
  const image = new Image();
  image.onload = () => {
    canvas.width = entry.width;
    canvas.height = entry.height;
    setCanvasCssSize();
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(image, 0, 0);
    state.historyIndex = index;
    updateHistoryButtons();
  };
  image.src = entry.url;
}

function getPoint(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: Math.round((event.clientX - rect.left) * (canvas.width / rect.width)),
    y: Math.round((event.clientY - rect.top) * (canvas.height / rect.height))
  };
}

function setPointerStatus(point) {
  pointerPos.textContent = `${Math.max(0, point.x)}, ${Math.max(0, point.y)}`;
}

function setTool(tool) {
  commitText();
  state.tool = tool;

  toolButtons.forEach((button) => {
    button.classList.toggle("is-active", button.dataset.tool === tool);
  });

  statusTool.textContent = toolNames[tool];
  canvas.style.cursor = tool === "text" ? "text" : tool === "eyedropper" ? "copy" : "crosshair";
}

function setShapeMode(mode) {
  state.shapeMode = mode;
  shapeModeButtons.forEach((button) => {
    button.classList.toggle("is-selected", button.dataset.shapeMode === mode);
  });
}

function setColor(color) {
  state.color = color.toLowerCase();
  colorPicker.value = state.color;
  colorValue.textContent = state.color;

  swatchButtons.forEach((button) => {
    button.classList.toggle("is-selected", button.dataset.color.toLowerCase() === state.color);
  });
}

function setSize(size) {
  state.size = Number(size);
  sizeRange.value = String(state.size);
  sizeOutput.value = `${state.size} px`;
  sizeOutput.textContent = `${state.size} px`;
}

function drawStroke(from, to) {
  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.lineWidth = state.size;
  ctx.strokeStyle = state.tool === "eraser" ? "#ffffff" : state.color;
  ctx.fillStyle = ctx.strokeStyle;

  ctx.beginPath();
  ctx.moveTo(from.x, from.y);
  ctx.lineTo(to.x, to.y);
  ctx.stroke();

  if (from.x === to.x && from.y === to.y) {
    ctx.beginPath();
    ctx.arc(from.x, from.y, state.size / 2, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function drawShape(from, to) {
  const left = Math.min(from.x, to.x);
  const top = Math.min(from.y, to.y);
  const width = Math.abs(to.x - from.x);
  const height = Math.abs(to.y - from.y);
  const mode = state.tool === "line" ? "outline" : state.shapeMode;

  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.lineWidth = state.size;
  ctx.strokeStyle = state.color;
  ctx.fillStyle = state.color;

  if (state.tool === "line") {
    ctx.beginPath();
    ctx.moveTo(from.x, from.y);
    ctx.lineTo(to.x, to.y);
    ctx.stroke();
  }

  if (state.tool === "rectangle") {
    if (mode === "fill" || mode === "both") ctx.fillRect(left, top, width, height);
    if (mode === "outline" || mode === "both") ctx.strokeRect(left, top, width, height);
  }

  if (state.tool === "ellipse") {
    ctx.beginPath();
    ctx.ellipse(left + width / 2, top + height / 2, width / 2, height / 2, 0, 0, Math.PI * 2);
    if (mode === "fill" || mode === "both") ctx.fill();
    if (mode === "outline" || mode === "both") ctx.stroke();
  }

  ctx.restore();
}

function hexToRgba(hex) {
  const normalized = hex.replace("#", "");
  return [
    parseInt(normalized.slice(0, 2), 16),
    parseInt(normalized.slice(2, 4), 16),
    parseInt(normalized.slice(4, 6), 16),
    255
  ];
}

function rgbToHex(r, g, b) {
  return `#${[r, g, b].map((value) => value.toString(16).padStart(2, "0")).join("")}`;
}

function colorsMatch(data, index, target, tolerance = 6) {
  return (
    Math.abs(data[index] - target[0]) <= tolerance &&
    Math.abs(data[index + 1] - target[1]) <= tolerance &&
    Math.abs(data[index + 2] - target[2]) <= tolerance &&
    Math.abs(data[index + 3] - target[3]) <= tolerance
  );
}

function setPixel(data, index, color) {
  data[index] = color[0];
  data[index + 1] = color[1];
  data[index + 2] = color[2];
  data[index + 3] = color[3];
}

function floodFill(point) {
  const image = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const data = image.data;
  const startX = Math.max(0, Math.min(canvas.width - 1, point.x));
  const startY = Math.max(0, Math.min(canvas.height - 1, point.y));
  const startIndex = (startY * canvas.width + startX) * 4;
  const target = [
    data[startIndex],
    data[startIndex + 1],
    data[startIndex + 2],
    data[startIndex + 3]
  ];
  const replacement = hexToRgba(state.color);

  if (colorsMatch(replacement, 0, target, 0)) return false;

  const stack = [[startX, startY]];
  const visited = new Uint8Array(canvas.width * canvas.height);

  while (stack.length) {
    const [x, y] = stack.pop();
    if (x < 0 || y < 0 || x >= canvas.width || y >= canvas.height) continue;

    const pixel = y * canvas.width + x;
    if (visited[pixel]) continue;

    const index = pixel * 4;
    if (!colorsMatch(data, index, target)) continue;

    visited[pixel] = 1;
    setPixel(data, index, replacement);

    stack.push([x + 1, y]);
    stack.push([x - 1, y]);
    stack.push([x, y + 1]);
    stack.push([x, y - 1]);
  }

  ctx.putImageData(image, 0, 0);
  return true;
}

function pickColor(point) {
  const x = Math.max(0, Math.min(canvas.width - 1, point.x));
  const y = Math.max(0, Math.min(canvas.height - 1, point.y));
  const pixel = ctx.getImageData(x, y, 1, 1).data;
  setColor(rgbToHex(pixel[0], pixel[1], pixel[2]));
}

function isShapeTool() {
  return ["line", "rectangle", "ellipse"].includes(state.tool);
}

function openTextEntry(point) {
  const canvasRect = canvas.getBoundingClientRect();
  const frameRect = frame.getBoundingClientRect();
  const scaleX = canvasRect.width / canvas.width;
  const scaleY = canvasRect.height / canvas.height;
  const inputSize = Math.max(16, Math.min(46, state.size * 2.6));

  state.textPoint = point;
  textEntry.value = "";
  textEntry.style.left = `${canvasRect.left - frameRect.left + point.x * scaleX}px`;
  textEntry.style.top = `${canvasRect.top - frameRect.top + point.y * scaleY}px`;
  textEntry.style.fontSize = `${inputSize}px`;
  textEntry.classList.add("is-open");
  textEntry.focus();
}

function commitText() {
  if (!textEntry.classList.contains("is-open")) return;

  const text = textEntry.value.trim();
  const point = state.textPoint;
  const fontSize = Math.max(18, Math.min(72, state.size * 3));

  textEntry.classList.remove("is-open");
  textEntry.value = "";
  state.textPoint = null;

  if (!text || !point) return;

  ctx.save();
  ctx.fillStyle = state.color;
  ctx.font = `700 ${fontSize}px Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`;
  ctx.textBaseline = "top";
  ctx.fillText(text, point.x, point.y);
  ctx.restore();
  pushHistory();
}

function handlePointerDown(event) {
  if (event.button !== 0) return;

  const point = getPoint(event);
  setPointerStatus(point);

  if (state.tool !== "text") {
    commitText();
  }

  if (state.tool === "text") {
    openTextEntry(point);
    return;
  }

  if (state.tool === "fill") {
    if (floodFill(point)) pushHistory();
    return;
  }

  if (state.tool === "eyedropper") {
    pickColor(point);
    return;
  }

  state.isDrawing = true;
  state.start = point;
  state.last = point;

  canvas.setPointerCapture(event.pointerId);

  if (isShapeTool()) {
    state.baseImage = ctx.getImageData(0, 0, canvas.width, canvas.height);
  } else {
    drawStroke(point, point);
  }
}

function handlePointerMove(event) {
  const point = getPoint(event);
  setPointerStatus(point);

  if (!state.isDrawing) return;

  if (isShapeTool()) {
    ctx.putImageData(state.baseImage, 0, 0);
    drawShape(state.start, point);
    return;
  }

  drawStroke(state.last, point);
  state.last = point;
}

function handlePointerUp(event) {
  if (!state.isDrawing) return;

  const point = getPoint(event);

  if (isShapeTool()) {
    ctx.putImageData(state.baseImage, 0, 0);
    drawShape(state.start, point);
    state.baseImage = null;
  }

  state.isDrawing = false;
  state.start = null;
  state.last = null;
  pushHistory();

  if (canvas.hasPointerCapture(event.pointerId)) {
    canvas.releasePointerCapture(event.pointerId);
  }
}

function resizeCanvas() {
  commitText();

  const nextWidth = Math.max(320, Math.min(2400, Number(canvasWidthInput.value) || canvas.width));
  const nextHeight = Math.max(240, Math.min(1800, Number(canvasHeightInput.value) || canvas.height));

  if (nextWidth === canvas.width && nextHeight === canvas.height) return;

  const snapshot = document.createElement("canvas");
  snapshot.width = canvas.width;
  snapshot.height = canvas.height;
  snapshot.getContext("2d").drawImage(canvas, 0, 0);

  canvas.width = nextWidth;
  canvas.height = nextHeight;
  fillCanvasWhite();
  ctx.drawImage(snapshot, 0, 0);
  setCanvasCssSize();
  pushHistory();
}

function savePng() {
  commitText();
  canvas.toBlob((blob) => {
    if (!blob) return;

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `paint-${new Date().toISOString().slice(0, 10)}.png`;
    link.click();
    URL.revokeObjectURL(url);
  }, "image/png");
}

toolButtons.forEach((button) => {
  button.addEventListener("click", () => setTool(button.dataset.tool));
});

shapeModeButtons.forEach((button) => {
  button.addEventListener("click", () => setShapeMode(button.dataset.shapeMode));
});

swatchButtons.forEach((button) => {
  button.addEventListener("click", () => setColor(button.dataset.color));
});

colorPicker.addEventListener("input", (event) => setColor(event.target.value));
sizeRange.addEventListener("input", (event) => setSize(event.target.value));

undoButtons.forEach((button) => {
  button.addEventListener("click", () => {
    commitText();
    restoreHistory(state.historyIndex - 1);
  });
});

redoButtons.forEach((button) => {
  button.addEventListener("click", () => {
    commitText();
    restoreHistory(state.historyIndex + 1);
  });
});

clearBtn.addEventListener("click", () => {
  commitText();
  fillCanvasWhite();
  pushHistory();
});

saveBtn.addEventListener("click", savePng);
resizeBtn.addEventListener("click", resizeCanvas);

textEntry.addEventListener("keydown", (event) => {
  if (event.key === "Enter") {
    event.preventDefault();
    commitText();
  }

  if (event.key === "Escape") {
    event.preventDefault();
    textEntry.value = "";
    textEntry.classList.remove("is-open");
    state.textPoint = null;
  }
});

textEntry.addEventListener("blur", () => {
  window.setTimeout(commitText, 80);
});

canvas.addEventListener("pointerdown", handlePointerDown);
canvas.addEventListener("pointermove", handlePointerMove);
canvas.addEventListener("pointerup", handlePointerUp);
canvas.addEventListener("pointercancel", handlePointerUp);

window.addEventListener("keydown", (event) => {
  const key = event.key.toLowerCase();
  const target = event.target;
  const isTyping = target instanceof HTMLInputElement && target !== sizeRange;

  if (isTyping) return;

  if ((event.metaKey || event.ctrlKey) && key === "z") {
    event.preventDefault();
    restoreHistory(state.historyIndex - 1);
  }

  if ((event.metaKey || event.ctrlKey) && (key === "y" || (event.shiftKey && key === "z"))) {
    event.preventDefault();
    restoreHistory(state.historyIndex + 1);
  }
});

fillCanvasWhite();
setCanvasCssSize();
setColor(state.color);
setSize(state.size);
setTool(state.tool);
setShapeMode(state.shapeMode);
pushHistory();
