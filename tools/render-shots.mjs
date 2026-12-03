// Renders screenshots/ from the game's own code without a browser:
// runs game/index.html's script against a recording 2D context, then
// rasterises the recorded draw ops with tools/rasterise.py (Pillow).
// Usage: node tools/render-shots.mjs   (then: python3 tools/rasterise.py)
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const html = readFileSync(join(root, "game/index.html"), "utf8");
const script = html.match(/<script>([\s\S]*)<\/script>/)[1];

function renderShot(shot) {
  const ops = [];
  let m = [1, 0, 0, 1, 0, 0];
  const stack = [];
  const pt = (x, y) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];
  let path = [];
  const ctx = {
    fillStyle: "#000", strokeStyle: "#000", lineWidth: 1, font: "10px sans-serif",
    textAlign: "left", lineJoin: "miter", _dash: [],
    createLinearGradient(x0, y0, x1, y1) {
      const stops = [];
      return { __grad: [x0, y0, x1, y1], stops, addColorStop(t, c) { stops.push([t, c]); } };
    },
    save() { stack.push({ m: [...m], f: this.fillStyle, s: this.strokeStyle, w: this.lineWidth, font: this.font, ta: this.textAlign }); },
    restore() { const s = stack.pop(); if (s) { m = s.m; this.fillStyle = s.f; this.strokeStyle = s.s; this.lineWidth = s.w; this.font = s.font; this.textAlign = s.ta; } },
    translate(x, y) { m = [m[0], m[1], m[2], m[3], m[4] + m[0] * x + m[2] * y, m[5] + m[1] * x + m[3] * y]; },
    rotate(a) { const c = Math.cos(a), s = Math.sin(a); m = [m[0] * c + m[2] * s, m[1] * c + m[3] * s, -m[0] * s + m[2] * c, -m[1] * s + m[3] * c, m[4], m[5]]; },
    setLineDash(d) { this._dash = d; },
    beginPath() { path = []; },
    moveTo(x, y) { path.push([pt(x, y)]); },
    lineTo(x, y) { if (!path.length) path.push([]); path[path.length - 1].push(pt(x, y)); },
    quadraticCurveTo(cx, cy, x, y) {
      const sub = path[path.length - 1], [sx, sy] = sub[sub.length - 1];
      const c = pt(cx, cy), e = pt(x, y);
      for (let i = 1; i <= 16; i++) { const t = i / 16, u = 1 - t;
        sub.push([u * u * sx + 2 * u * t * c[0] + t * t * e[0], u * u * sy + 2 * u * t * c[1] + t * t * e[1]]); }
    },
    arc(x, y, r, a0, a1) {
      const sub = []; const steps = 40;
      for (let i = 0; i <= steps; i++) { const a = a0 + (a1 - a0) * i / steps; sub.push(pt(x + r * Math.cos(a), y + r * Math.sin(a))); }
      path.push(sub);
    },
    ellipse(x, y, rx, ry) {
      const sub = [];
      for (let i = 0; i <= 40; i++) { const a = i / 40 * Math.PI * 2; sub.push(pt(x + rx * Math.cos(a), y + ry * Math.sin(a))); }
      path.push(sub);
    },
    roundRect(x, y, w, h, r) {
      const sub = []; const corners = [[x + w - r, y + r, -Math.PI / 2], [x + w - r, y + h - r, 0], [x + r, y + h - r, Math.PI / 2], [x + r, y + r, Math.PI]];
      for (const [cx, cy, a0] of corners)
        for (let i = 0; i <= 6; i++) { const a = a0 + i / 6 * Math.PI / 2; sub.push(pt(cx + r * Math.cos(a), cy + r * Math.sin(a))); }
      path.push(sub);
    },
    closePath() { const sub = path[path.length - 1]; if (sub?.length) sub.push(sub[0]); },
    fill() { ops.push({ t: "fill", path, color: this.fillStyle }); },
    stroke() { ops.push({ t: "stroke", path, color: this.strokeStyle, width: this.lineWidth, dash: this._dash }); },
    fillRect(x, y, w, h) {
      const poly = [pt(x, y), pt(x + w, y), pt(x + w, y + h), pt(x, y + h)];
      ops.push({ t: "fill", path: [poly], color: this.fillStyle });
    },
    fillText(text, x, y) {
      const size = parseFloat(this.font.match(/(\d+)px/)[1]);
      ops.push({ t: "text", text: String(text), at: pt(x, y), size, bold: this.font.includes("bold"), align: this.textAlign, color: this.fillStyle });
    },
  };
  const canvas = { getContext: () => ctx, addEventListener() {}, width: 1280, height: 800 };
  const sandbox = {
    document: { getElementById: () => canvas },
    addEventListener() {}, performance: { now: () => 0 },
    requestAnimationFrame() {},
    location: { search: `?shot=${shot}` },
    URLSearchParams, console,
  };
  const fn = new Function(...Object.keys(sandbox), script);
  fn(...Object.values(sandbox));
  return ops;
}

mkdirSync(join(root, "tools/.ops"), { recursive: true });
for (const shot of ["title", "grid", "race", "finish"]) {
  const ops = renderShot(shot);
  writeFileSync(join(root, "tools/.ops", shot + ".json"), JSON.stringify(ops));
  console.log(shot, ops.length, "draw ops");
}
