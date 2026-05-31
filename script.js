const revealItems = document.querySelectorAll(".reveal, .bar-chart, .score-list, .rule-lane");
const countItems = document.querySelectorAll("[data-count]");
const donut = document.querySelector(".donut");
let radarDrawn = false;
const drawnCharts = new Set();

const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);

const observer = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add("is-visible");

      if (entry.target.hasAttribute("data-count")) {
        animateCount(entry.target);
      }

      if (entry.target === donut) {
        donut.classList.add("is-drawn");
      }

      if (entry.target.id === "radar") {
        drawRadar(entry.target);
      }

      if (entry.target.matches("canvas[data-chart]")) {
        drawCanvasChart(entry.target);
      }
    });
  },
  { threshold: 0.28 }
);

revealItems.forEach((item) => observer.observe(item));
countItems.forEach((item) => observer.observe(item));
if (donut) observer.observe(donut);

const radarCanvas = document.getElementById("radar");
if (radarCanvas) observer.observe(radarCanvas);
document.querySelectorAll("canvas[data-chart]").forEach((canvas) => observer.observe(canvas));

function animateCount(el) {
  if (el.dataset.done) return;
  el.dataset.done = "true";
  const target = Number(el.dataset.count);
  const suffix = el.dataset.suffix || "";
  const isFloat = !Number.isInteger(target);
  const start = performance.now();
  const duration = 1000;

  function frame(now) {
    const progress = Math.min((now - start) / duration, 1);
    const value = target * easeOutCubic(progress);
    el.textContent = `${isFloat ? value.toFixed(1) : Math.round(value)}${suffix}`;
    if (progress < 1) requestAnimationFrame(frame);
  }

  requestAnimationFrame(frame);
}

function drawCanvasChart(canvas) {
  if (drawnCharts.has(canvas.id)) return;
  drawnCharts.add(canvas.id);

  if (canvas.id === "clusterChart") {
    drawBubbleChart(canvas, [
      { label: "噪音\nNoise", value: 1, color: "#2479df" },
      { label: "卫生\nHygiene", value: 1, color: "#6aa17b" },
      { label: "访客边界\nGuests", value: 1, color: "#ffceda" },
      { label: "作息\nRoutine", value: 1, color: "#f3c95f" }
    ]);
  }

  if (canvas.id === "labourChart") {
    drawSplitDonut(canvas, [
      { label: "付费\nPay", value: 4, color: "#416e73" },
      { label: "劳动\nLabour", value: 2, color: "#c3a48a" }
    ]);
  }

  if (canvas.id === "commChart") {
    drawColumnChart(canvas, [
      { label: "直接对质\nDirect", value: 4, color: "#2479df" },
      { label: "先忍耐\nTolerate", value: 1, color: "#6aa17b" },
      { label: "避免对质\nAvoid", value: 1, color: "#f3c95f" },
      { label: "提醒后升级\nEscalate", value: 3, color: "#ffceda" }
    ]);
  }
}

function setupCanvas(canvas) {
  const ctx = canvas.getContext("2d");
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.font = '12px "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.textBaseline = "middle";
  return ctx;
}

function drawMultiline(ctx, text, x, y, align = "center", gap = 15) {
  ctx.textAlign = align;
  text.split("\n").forEach((line, index) => {
    ctx.fillText(line, x, y + index * gap);
  });
}

function drawBubbleChart(canvas, data) {
  const ctx = setupCanvas(canvas);
  const positions = [
    { x: 160, y: 146 },
    { x: 318, y: 116 },
    { x: 360, y: 226 },
    { x: 178, y: 238 }
  ];
  let progress = 0;

  function frame() {
    progress = Math.min(progress + 0.026, 1);
    const eased = easeOutCubic(progress);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    data.forEach((item, index) => {
      const p = positions[index];
      const r = (34 + item.value * 15) * eased;
      ctx.beginPath();
      ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
      ctx.fillStyle = item.color;
      ctx.globalAlpha = 0.82;
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.fillStyle = "#fffdf7";
      ctx.font = '700 12px "PingFang SC", "Microsoft YaHei", sans-serif';
      drawMultiline(ctx, item.label, p.x, p.y - 8);
      ctx.font = '760 18px "Inter", sans-serif';
      ctx.fillText(item.value, p.x, p.y + 24);
    });
    if (progress < 1) requestAnimationFrame(frame);
  }

  frame();
}

function drawSplitDonut(canvas, data) {
  const ctx = setupCanvas(canvas);
  const total = data.reduce((sum, item) => sum + item.value, 0);
  let progress = 0;

  function frame() {
    progress = Math.min(progress + 0.024, 1);
    const eased = easeOutCubic(progress);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    let start = -Math.PI / 2;
    data.forEach((item) => {
      const arc = (Math.PI * 2 * item.value * eased) / total;
      ctx.beginPath();
      ctx.arc(178, 162, 88, start, start + arc);
      ctx.lineWidth = 34;
      ctx.strokeStyle = item.color;
      ctx.stroke();
      start += (Math.PI * 2 * item.value) / total;
    });
    ctx.fillStyle = "#202421";
    ctx.font = '760 28px "Inter", sans-serif';
    ctx.textAlign = "center";
    ctx.fillText("4 / 6", 178, 156);
    ctx.fillStyle = "#6e716c";
    ctx.font = '12px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText("prefer paying", 178, 184);

    data.forEach((item, index) => {
      const y = 132 + index * 54;
      ctx.fillStyle = item.color;
      ctx.fillRect(320, y - 8, 18, 18);
      ctx.fillStyle = "#202421";
      ctx.textAlign = "left";
      ctx.font = '700 13px "PingFang SC", "Microsoft YaHei", sans-serif';
      drawMultiline(ctx, item.label, 350, y - 2, "left", 16);
      ctx.fillStyle = "#8a4f56";
      ctx.font = '760 18px "Inter", sans-serif';
      ctx.fillText(String(item.value), 450, y + 6);
    });
    if (progress < 1) requestAnimationFrame(frame);
  }

  frame();
}

function drawColumnChart(canvas, data) {
  const ctx = setupCanvas(canvas);
  const max = Math.max(...data.map((item) => item.value));
  let progress = 0;

  function frame() {
    progress = Math.min(progress + 0.028, 1);
    const eased = easeOutCubic(progress);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const base = 258;
    const width = 58;
    data.forEach((item, index) => {
      const x = 52 + index * 98;
      const height = (item.value / max) * 150 * eased;
      ctx.fillStyle = "rgba(32,36,33,0.08)";
      ctx.fillRect(x, 90, width, 168);
      ctx.fillStyle = item.color;
      ctx.fillRect(x, base - height, width, height);
      ctx.fillStyle = "#202421";
      ctx.font = '760 18px "Inter", sans-serif';
      ctx.textAlign = "center";
      ctx.fillText(item.value, x + width / 2, base - height - 14);
      ctx.fillStyle = "#6e716c";
      ctx.font = '12px "PingFang SC", "Microsoft YaHei", sans-serif';
      drawMultiline(ctx, item.label, x + width / 2, 284, "center", 15);
    });
    if (progress < 1) requestAnimationFrame(frame);
  }

  frame();
}

function drawRadar(canvas) {
  if (radarDrawn) return;
  radarDrawn = true;

  const ctx = canvas.getContext("2d");
  const labels = ["自在", "易跟随", "清晰", "真实", "价值", "可行", "使用", "推荐"];
  const scores = [3.7, 3.7, 4.0, 4.7, 4.3, 3.3, 3.5, 3.5];
  const cx = canvas.width / 2;
  const cy = canvas.height / 2 + 4;
  const radius = 132;
  const max = 5;
  let progress = 0;

  function point(index, value, scale = 1) {
    const angle = -Math.PI / 2 + (Math.PI * 2 * index) / labels.length;
    const r = (radius * value * scale) / max;
    return {
      x: cx + Math.cos(angle) * r,
      y: cy + Math.sin(angle) * r,
      lx: cx + Math.cos(angle) * (radius + 34),
      ly: cy + Math.sin(angle) * (radius + 34)
    };
  }

  function polygon(values, scale) {
    ctx.beginPath();
    values.forEach((value, index) => {
      const p = point(index, value, scale);
      if (index === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    });
    ctx.closePath();
  }

  function render() {
    progress = Math.min(progress + 0.025, 1);
    const eased = easeOutCubic(progress);
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    ctx.lineWidth = 1;
    ctx.strokeStyle = "rgba(32,36,33,0.12)";
    for (let ring = 1; ring <= 5; ring += 1) {
      polygon(new Array(labels.length).fill(ring), 1);
      ctx.stroke();
    }

    labels.forEach((label, index) => {
      const edge = point(index, max, 1);
      const labelPos = point(index, max, 1);
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(edge.x, edge.y);
      ctx.strokeStyle = "rgba(32,36,33,0.10)";
      ctx.stroke();
      ctx.fillStyle = "#5f635d";
      ctx.font = '12px "PingFang SC", "Microsoft YaHei", sans-serif';
      ctx.textAlign = labelPos.lx < cx - 10 ? "right" : labelPos.lx > cx + 10 ? "left" : "center";
      ctx.textBaseline = "middle";
      ctx.fillText(label, labelPos.lx, labelPos.ly);
    });

    polygon(scores, eased);
    const gradient = ctx.createLinearGradient(cx - radius, cy - radius, cx + radius, cy + radius);
    gradient.addColorStop(0, "rgba(89,108,88,0.38)");
    gradient.addColorStop(0.58, "rgba(65,110,115,0.32)");
    gradient.addColorStop(1, "rgba(138,79,86,0.24)");
    ctx.fillStyle = gradient;
    ctx.fill();
    ctx.strokeStyle = "#416e73";
    ctx.lineWidth = 2;
    ctx.stroke();

    scores.forEach((score, index) => {
      const p = point(index, score, eased);
      ctx.beginPath();
      ctx.arc(p.x, p.y, 4, 0, Math.PI * 2);
      ctx.fillStyle = "#202421";
      ctx.fill();
      ctx.beginPath();
      ctx.arc(p.x, p.y, 2, 0, Math.PI * 2);
      ctx.fillStyle = "#fffdf7";
      ctx.fill();
    });

    if (progress < 1) requestAnimationFrame(render);
  }

  render();
}
