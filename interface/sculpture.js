// Свет на рёбрах вычисляется из нормали к параметрической поверхности.
function drawSculpture(mode, phase = 0) {
  if (mode === "studio") {
    drawStudioSurface();
    return;
  }
  const canvas = document.getElementById("sculpture");
  const w = canvas.clientWidth,
    h = canvas.clientHeight;
  if (!w || !h) return;
  const ratio = Math.min(devicePixelRatio || 1, 2);
  canvas.width = Math.round(w * ratio);
  canvas.height = Math.round(h * ratio);
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.scale(ratio, ratio);
  const tau = Math.PI * 2;
  const unit = (a) => {
    const len = Math.hypot(...a);
    return a.map((x) => x / len);
  };
  const cross = (a, b) => [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
  const angle =
    { date: 0.23, counter: 0.95, hello: 1.75, calc: 2.5, review: 0.65 }[mode] +
    phase;
  const rotate = ([x, y, z]) => {
    const a = angle,
      b = -0.48,
      c = -0.23;
    const u = x * Math.cos(a) - y * Math.sin(a),
      v = x * Math.sin(a) + y * Math.cos(a);
    const yy = v * Math.cos(b) - z * Math.sin(b),
      zz = v * Math.sin(b) + z * Math.cos(b);
    return [
      u * Math.cos(c) - yy * Math.sin(c),
      u * Math.sin(c) + yy * Math.cos(c),
      zz,
    ];
  };
  const palette = {
    date: [
      [171, 119, 233],
      [239, 138, 117],
    ],
    counter: [
      [98, 190, 170],
      [244, 198, 115],
    ],
    hello: [
      [203, 140, 217],
      [250, 179, 128],
    ],
    calc: [
      [101, 169, 224],
      [176, 143, 239],
    ],
    review: [
      [191, 157, 229],
      [211, 190, 150],
    ],
  }[mode];
  function path(t) {
    if (mode === "counter" || mode === "hello") {
      const pulses = mode === "counter" ? 6 : 4;
      const radius = 1.65 + 0.25 * Math.cos(pulses * t);
      return [
        radius * Math.cos(t),
        radius * Math.sin(t),
        0.53 * Math.sin(pulses * t),
      ];
    }
    if (mode === "calc") {
      const bend = (n) => Math.sign(n) * Math.pow(Math.abs(n), 0.58);
      return [
        1.68 * bend(Math.cos(t)),
        1.68 * bend(Math.sin(t)),
        0.67 * Math.sin(2 * t),
      ];
    }
    const radius = 1.48 + 0.58 * Math.cos(3 * t);
    return [
      radius * Math.cos(2 * t),
      radius * Math.sin(2 * t),
      0.77 * Math.sin(3 * t),
    ];
  }
  ctx.strokeStyle = "#bba5d512";
  ctx.lineWidth = 0.65;
  for (let x = 14; x < w; x += 25) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  for (let y = 14; y < h; y += 25) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }
  const points = [],
    faces = [],
    rings = 145,
    sides = 18;
  for (let i = 0; i < rings; i++) {
    const t = (tau * i) / rings,
      p = path(t),
      after = path(t + 0.0001);
    const tangent = unit(after.map((v, k) => v - p[k])),
      a = unit(cross(tangent, [0, 0, 1])),
      b = cross(tangent, a);
    const row = [];
    for (let j = 0; j < sides; j++) {
      const s = (tau * j) / sides,
        normal = a.map((v, k) => v * Math.cos(s) + b[k] * Math.sin(s));
      const pos = rotate(p.map((v, k) => v + 0.36 * normal[k]));
      row.push({ pos, n: rotate(normal) });
    }
    points.push(row);
  }
  let xmin = Infinity,
    xmax = -Infinity,
    ymin = Infinity,
    ymax = -Infinity;
  for (const row of points)
    for (const {
      pos: [x, y],
    } of row) {
      xmin = Math.min(xmin, x);
      xmax = Math.max(xmax, x);
      ymin = Math.min(ymin, y);
      ymax = Math.max(ymax, y);
    }
  const scale = Math.min((w * 0.83) / (xmax - xmin), (h * 0.9) / (ymax - ymin));
  const ox = w * 0.49 - ((xmin + xmax) * scale) / 2,
    oy = h * 0.5 + ((ymin + ymax) * scale) / 2;
  for (let i = 0; i < rings; i++)
    for (let j = 0; j < sides; j++) {
      const next = (i + 1) % rings,
        k = (j + 1) % sides;
      const q = [points[i][j], points[next][j], points[next][k], points[i][k]];
      const n = unit(q[0].n.map((_, k) => q.reduce((a, p) => a + p.n[k], 0)));
      if (n[2] < -0.08) continue;
      const z = q.reduce((a, v) => a + v.pos[2], 0) / 4;
      const lit = Math.max(0, -0.38 * n[0] + 0.67 * n[1] + 0.63 * n[2]);
      const shine = Math.pow(
        Math.max(0, -0.18 * n[0] + 0.5 * n[1] + 0.847 * n[2]),
        9,
      );
      const t = (1 + Math.sin((i / rings) * tau * 2 + angle + 0.25)) / 2;
      const rgb = palette[0]
        .map((v, k) => v + (palette[1][k] - v) * t)
        .map((c, k) =>
          Math.min(
            255,
            Math.round(c * (0.31 + 0.64 * lit) + (75 - k * 6) * shine),
          ),
        );
      faces.push({
        q,
        z,
        fill: "rgb(" + rgb.join(",") + ")",
        rib: i % 2 === 0,
      });
    }
  faces.sort((a, b) => a.z - b.z);
  for (const { q, fill, rib } of faces) {
    const xy = q.map((p) => [ox + p.pos[0] * scale, oy - p.pos[1] * scale]);
    ctx.beginPath();
    ctx.moveTo(...xy[0]);
    for (const pt of xy.slice(1)) ctx.lineTo(...pt);
    ctx.closePath();
    ctx.strokeStyle = fill;
    ctx.lineWidth = 0.85;
    ctx.stroke();
    ctx.fillStyle = fill;
    ctx.fill();
    if (rib) {
      ctx.beginPath();
      ctx.moveTo(...xy[0]);
      ctx.lineTo(...xy[3]);
      ctx.lineWidth = 0.82;
      ctx.strokeStyle = "#ffe5ff68";
      ctx.stroke();
    }
  }
}

// Поверхность из перекошенных колец, проекция в координаты экрана.
function drawStudioSurface() {
  const canvas = document.getElementById("sculpture"),
    w = canvas.clientWidth,
    h = canvas.clientHeight;
  if (!w || !h) return;
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(w * ratio);
  canvas.height = Math.round(h * ratio);
  const c = canvas.getContext("2d");
  if (!c) return;
  c.scale(ratio, ratio);
  const glow = c.createRadialGradient(
    w * 0.5,
    h * 0.46,
    0,
    w * 0.5,
    h * 0.48,
    w * 0.52,
  );
  glow.addColorStop(0, "#915fa742");
  glow.addColorStop(1, "#41245400");
  c.fillStyle = glow;
  c.fillRect(0, 0, w, h);
  const tau = Math.PI * 2;
  const norm = (a) => {
    const l = Math.hypot(...a);
    return a.map((v) => v / l);
  };
  const cross = (a, b) => [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
  const sub = (a, b) => a.map((v, k) => v - b[k]);
  function surface(t, u) {
    const phi = tau * t,
      theta = tau * u,
      twist = phi + 0.65;
    const tube = 0.37 * Math.cos(theta),
      edge = 0.115 * Math.sin(theta);
    const radial = tube * Math.cos(twist) - edge * Math.sin(twist);
    const axial = tube * Math.sin(twist) + edge * Math.cos(twist);
    const radius = 1.03 + 0.14 * Math.cos(3 * phi) + radial;
    const x = radius * Math.cos(phi),
      y = radius * Math.sin(phi),
      z = 0.34 * Math.sin(2 * phi + 0.28) + axial;
    const yy = y * 0.7 + z * 0.714,
      zz = -y * 0.714 + z * 0.7;
    return [x * 0.935 + yy * 0.355, yy * 0.935 - x * 0.355, zz];
  }
  const rings = 176,
    segs = 36,
    pts = [],
    faces = [];
  let xmin = Infinity,
    xmax = -Infinity,
    ymin = Infinity,
    ymax = -Infinity;
  for (let i = 0; i < rings; i++) {
    let row = [];
    for (let j = 0; j < segs; j++) {
      const p = surface(i / rings, j / segs);
      row.push(p);
      xmin = Math.min(xmin, p[0]);
      ymin = Math.min(ymin, p[1]);
      xmax = Math.max(xmax, p[0]);
      ymax = Math.max(ymax, p[1]);
    }
    pts.push(row);
  }
  const scale = Math.min((w * 0.9) / (xmax - xmin), (h * 0.92) / (ymax - ymin));
  const ox = w * 0.5 - ((xmax + xmin) * scale) / 2,
    oy = h * 0.5 + ((ymin + ymax) * scale) / 2;
  const ramp = [
    [114, 138, 237],
    [166, 137, 231],
    [223, 155, 216],
    [255, 188, 144],
    [236, 162, 183],
    [153, 131, 231],
  ];
  for (let i = 0; i < rings; i++)
    for (let j = 0; j < segs; j++) {
      const a = pts[i][j],
        b = pts[(i + 1) % rings][j],
        e = pts[i][(j + 1) % segs],
        d = pts[(i + 1) % rings][(j + 1) % segs];
      const n = norm(cross(sub(b, a), sub(e, a)));
      if (n[2] < 0) continue;
      const light = Math.max(0, -0.45 * n[0] + 0.73 * n[1] + 0.51 * n[2]);
      const shine = Math.pow(
        Math.max(0, -0.24 * n[0] + 0.39 * n[1] + 0.89 * n[2]),
        12,
      );
      const pos = (i / rings) * ramp.length,
        k = Math.floor(pos),
        f = pos - k;
      const rgb = ramp[k].map((v, ch) => {
        const pigment = v * (1 - f) + ramp[(k + 1) % ramp.length][ch] * f;
        return Math.min(
          255,
          Math.round(pigment * (0.39 + 0.61 * light) + 90 * shine),
        );
      });
      faces.push({
        q: [a, b, d, e],
        z: (a[2] + d[2]) / 2,
        col: "rgb(" + rgb.join(",") + ")",
        rib: i % 2 === 0,
      });
    }
  faces.sort((a, b) => a.z - b.z);
  for (const f of faces) {
    const xy = f.q.map((p) => [ox + p[0] * scale, oy - p[1] * scale]);
    c.beginPath();
    c.moveTo(...xy[0]);
    for (const p of xy.slice(1)) c.lineTo(...p);
    c.closePath();
    c.fillStyle = c.strokeStyle = f.col;
    c.lineWidth = 0.85;
    c.fill();
    c.stroke();
    if (f.rib) {
      c.beginPath();
      c.moveTo(...xy[0]);
      c.lineTo(...xy[3]);
      c.strokeStyle = "#ffeafd52";
      c.lineWidth = 0.8;
      c.stroke();
    }
  }
}
