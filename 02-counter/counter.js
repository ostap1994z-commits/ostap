const minimum = -10,
  maximum = 10;
const result = byId("result"),
  plus = byId("plus"),
  minus = byId("minus"),
  meter = byId("meter");
for (let i = minimum; i <= maximum; i++)
  meter.append(document.createElement("b"));
let count = 0;
const trail = [0];
function counterState(next) {
  const value = Math.min(maximum, Math.max(minimum, next));
  return {
    value,
    sign: value < 0 ? "negative" : value > 0 ? "positive" : "zero",
    atMax: value === maximum,
    atMin: value === minimum,
  };
}
function drawTrace() {
  const c = byId("signal-trace").getContext("2d");
  if (!c) return;
  const w = c.canvas.width,
    h = c.canvas.height;
  c.clearRect(0, 0, w, h);
  c.strokeStyle = "#d9d2de";
  c.setLineDash([5, 6]);
  c.beginPath();
  c.moveTo(6, h / 2);
  c.lineTo(w - 6, h / 2);
  c.stroke();
  c.setLineDash([]);
  const shown = trail.slice(-48);
  let x, y;
  c.beginPath();
  shown.forEach((v, i) => {
    x = 8 + (i * (w - 16)) / Math.max(1, shown.length - 1);
    y = h / 2 - (v * (h - 12)) / 20;
    if (i === 0) c.moveTo(x, y);
    else c.lineTo(x, y);
  });
  c.lineWidth = 3;
  c.strokeStyle = "#84669a";
  c.stroke();
  c.beginPath();
  c.arc(x, y, 4, 0, Math.PI * 2);
  c.fillStyle = "#684483";
  c.fill();
  byId("signal-trace").setAttribute(
    "aria-label",
    "История сигнала: " + shown.join(", "),
  );
}
function setCount(next, record = true) {
  const s = counterState(next);
  if (record && s.value !== count) {
    trail.push(s.value);
    if (trail.length > 100) trail.shift();
  }
  count = s.value;
  result.textContent = String(count);
  result.dataset.sign = s.sign;
  plus.disabled = s.atMax;
  minus.disabled = s.atMin;
  byId("notice").textContent =
    s.atMax || s.atMin ? "вы достигли экстремального значения" : "";
  Array.from(meter.children).forEach((tick, i) => {
    const n = i + minimum;
    tick.classList.toggle(
      "active",
      n >= Math.min(0, count) && n <= Math.max(0, count),
    );
  });
  byId("undo-count").disabled = trail.length < 2;
  drawTrace();
}
byId("undo-count").onclick = () => {
  if (trail.length > 1) {
    trail.pop();
    setCount(trail.at(-1), false);
  }
};
plus.addEventListener("click", () => setCount(count + 1));
minus.addEventListener("click", () => setCount(count - 1));
byId("reset-count").addEventListener("click", () => setCount(0));
document.addEventListener("keydown", (event) => {
  if (
    selected !== "counter" ||
    byId("guide").open ||
    event.altKey ||
    event.ctrlKey ||
    event.metaKey
  )
    return;
  if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
    event.preventDefault();
    setCount(count + (event.key === "ArrowRight" ? 1 : -1));
  }
});
setCount(0);

function setCounterFocus(active) {
  const stage = byId("counter-stage");
  if (active) {
    for (
      let parent = stage;
      parent !== document.body;
      parent = parent.parentElement
    ) {
      for (const node of parent.parentElement.children) {
        if (node !== parent && node instanceof HTMLElement && !node.inert) {
          node.inert = true;
          node.dataset.focusInert = "true";
        }
      }
    }
    byId("focus-counter").focus({ preventScroll: true });
  } else {
    for (const node of document.querySelectorAll("[data-focus-inert]")) {
      node.inert = false;
      delete node.dataset.focusInert;
    }
  }
  document.body.classList.toggle("counter-focus", active);
  byId("focus-counter").textContent = active
    ? "Вернуться в студию"
    : "Развернуть пульт";
}
byId("focus-counter").onclick = () =>
  setCounterFocus(!document.body.classList.contains("counter-focus"));
document.addEventListener("keydown", (event) => {
  if (
    event.key === "Escape" &&
    document.body.classList.contains("counter-focus")
  )
    setCounterFocus(false);
});
if (document.body.dataset.default === "counter" && !location.hash)
  setCounterFocus(true);
