// Material 3 Expressive shapes as SVG paths.
// A port of the construction in androidx MaterialShapes.kt / graphics-shapes (Apache-2.0):
// star + customPolygon (repeat/mirror around the centre) + per-vertex corner rounding.
// Smoothing is ignored (0 for every shape used here), corners are circular arcs.

const rad = (d) => (d / 180) * Math.PI;
const UNROUNDED = { radius: 0 };
const P = (x, y, r = UNROUNDED) => ({ x, y, r });

const rotate = (p, deg, c = { x: 0, y: 0 }) => {
  const a = rad(deg);
  const dx = p.x - c.x;
  const dy = p.y - c.y;
  return { ...p, x: dx * Math.cos(a) - dy * Math.sin(a) + c.x, y: dx * Math.sin(a) + dy * Math.cos(a) + c.y };
};

/** RoundedPolygon.star(): outer/inner vertices alternating, both rounded. */
function star(n, innerRadius, radius) {
  const pts = [];
  for (let i = 0; i < n; i++) {
    const o = (Math.PI * 2 * i) / n;
    const inn = (Math.PI * (2 * i + 1)) / n;
    pts.push(P(Math.cos(o), Math.sin(o), { radius }));
    pts.push(P(Math.cos(inn) * innerRadius, Math.sin(inn) * innerRadius, { radius }));
  }
  return pts.map((p) => rotate(p, -90)); // transformed(rotateNeg90)
}

/** MaterialShapes.doRepeat(): repeat (optionally mirrored) a point list around the centre. */
function repeat(points, reps, mirroring, center = { x: 0.5, y: 0.5 }) {
  if (!mirroring) {
    const np = points.length;
    return Array.from({ length: np * reps }, (_, k) => {
      const p = points[k % np];
      return rotate(p, (Math.floor(k / np) * 360) / reps, center);
    });
  }
  const angles = points.map((p) => (Math.atan2(p.y - center.y, p.x - center.x) * 180) / Math.PI);
  const dists = points.map((p) => Math.hypot(p.x - center.x, p.y - center.y));
  const actualReps = reps * 2;
  const section = 360 / actualReps;
  const out = [];
  for (let it = 0; it < actualReps; it++) {
    for (let index = 0; index < points.length; index++) {
      const i = it % 2 === 0 ? index : points.length - 1 - index;
      if (i > 0 || it % 2 === 0) {
        const a = rad(section * it + (it % 2 === 0 ? angles[i] : section - angles[i] + 2 * angles[0]));
        out.push(P(Math.cos(a) * dists[i] + center.x, Math.sin(a) * dists[i] + center.y, points[i].r));
      }
    }
  }
  return out;
}

const R = (radius) => ({ radius });

// Definitions copied from MaterialShapes.kt
export const SHAPES = {
  cookie9: () => star(9, 0.8, 0.5),
  clover4: () => repeat([P(0.5, 0.074), P(0.725, -0.099, R(0.476))], 4, true),
  softBurst: () => repeat([P(0.193, 0.277, R(0.053)), P(0.176, 0.055, R(0.053))], 10, false),
  square: () => [P(0, 0, R(0.3)), P(1, 0, R(0.3)), P(1, 1, R(0.3)), P(0, 1, R(0.3))],
  pentagon: () => repeat([P(0.5, -0.009, R(0.172)), P(1.03, 0.365, R(0.164)), P(0.828, 0.97, R(0.169))], 1, true),
  heart: () =>
    repeat([P(0.5, 0.268, R(0.016)), P(0.792, -0.066, R(0.958)), P(1.064, 0.276, R(1.0)), P(0.501, 0.946, R(0.129))], 1, true),
  cookie12: () => star(12, 0.8, 0.5),
  pill: () => repeat([P(0.961, 0.039, R(0.426)), P(1.001, 0.428), P(1.0, 0.609, R(1.0))], 2, true),
  bun: () => repeat([P(0.796, 0.5), P(0.853, 0.518, R(1)), P(0.992, 0.631, R(1)), P(0.968, 1.0, R(1))], 2, true),
  cookie4: () => repeat([P(1.237, 1.236, R(0.258)), P(0.5, 0.918, R(0.233))], 4, false),
  puffyDiamond: () => repeat([P(0.87, 0.13, R(0.146)), P(0.818, 0.357), P(1.0, 0.332, R(0.853))], 4, true),
};

/** Rounds every corner and returns an SVG path, scaled to fit a size x size box at (x, y). */
/** MaterialShapes.Pill is a capsule tilted 45 degrees; drawn exactly (no corner smoothing artefacts). */
function capsulePath(x, y, size, scale) {
  const L = 1;
  const W = 0.78;
  const k = (size * scale) / ((L + W) / Math.SQRT2); // fit rotated bbox to size
  const c = { x: x + size / 2, y: y + size / 2 };
  const u = { x: Math.SQRT1_2, y: -Math.SQRT1_2 }; // long axis, up-right
  const n = { x: Math.SQRT1_2, y: Math.SQRT1_2 }; // perpendicular
  const h = ((L - W) / 2) * k;
  const r = (W / 2) * k;
  const pt = (base, along, side) => `${(base.x + u.x * along + n.x * side).toFixed(2)} ${(base.y + u.y * along + n.y * side).toFixed(2)}`;
  return (
    `M${pt(c, -h, r)}L${pt(c, h, r)}A${r.toFixed(2)} ${r.toFixed(2)} 0 0 0 ${pt(c, h, -r)}` +
    `L${pt(c, -h, -r)}A${r.toFixed(2)} ${r.toFixed(2)} 0 0 0 ${pt(c, -h, r)}Z`
  );
}

export function shapePath(name, x, y, size, scale = 1) {
  if (name === "pill") return capsulePath(x, y, size, scale);
  if (name === "arch") {
    // MaterialShapes.Arch: semicircle top, straight sides, soft bottom corners with a shallow notch.
    const u = (px, py) => `${(x + size / 2 + (px - 0.5) * size * scale).toFixed(2)} ${(y + size / 2 + (py - 0.5) * size * scale).toFixed(2)}`;
    return `M${u(0, 0.5)}A${(0.5 * size * scale).toFixed(2)} ${(0.5 * size * scale).toFixed(2)} 0 0 1 ${u(1, 0.5)}L${u(1, 0.76)}Q${u(1, 0.98)} ${u(0.8, 0.98)}Q${u(0.65, 0.98)} ${u(0.5, 0.9)}Q${u(0.35, 0.98)} ${u(0.2, 0.98)}Q${u(0, 0.98)} ${u(0, 0.76)}Z`;
  }
  const v = SHAPES[name]();
  const n = v.length;
  const unit = (a, b) => {
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const l = Math.hypot(dx, dy);
    return { x: dx / l, y: dy / l, l };
  };

  // Corner geometry
  const corners = v.map((p, i) => {
    const prev = v[(i - 1 + n) % n];
    const next = v[(i + 1) % n];
    const d1 = unit(p, prev);
    const d2 = unit(p, next);
    const cos = d1.x * d2.x + d1.y * d2.y;
    const sin = Math.sqrt(Math.max(0, 1 - cos * cos));
    const expected = sin > 1e-3 ? (p.r.radius * (cos + 1)) / sin : 0;
    return { p, d1, d2, cos, sin, expected };
  });

  // Edge i joins vertex i and i+1; shrink cuts that don't fit on the edge.
  const ratio = v.map((p, i) => {
    const len = unit(p, v[(i + 1) % n]).l;
    const total = corners[i].expected + corners[(i + 1) % n].expected;
    return total > len && total > 0 ? len / total : 1;
  });
  corners.forEach((c, i) => {
    c.cut = c.expected * Math.min(ratio[i], ratio[(i - 1 + n) % n]);
    c.r = c.sin > 1e-3 ? (c.cut * c.sin) / (c.cos + 1) : 0;
  });

  // Build path (in shape units)
  const seg = [];
  const bounds = { minX: Infinity, minY: Infinity, maxX: -Infinity, maxY: -Infinity };
  const touch = (q) => {
    bounds.minX = Math.min(bounds.minX, q.x);
    bounds.maxX = Math.max(bounds.maxX, q.x);
    bounds.minY = Math.min(bounds.minY, q.y);
    bounds.maxY = Math.max(bounds.maxY, q.y);
  };
  corners.forEach((c, i) => {
    const a = { x: c.p.x + c.d1.x * c.cut, y: c.p.y + c.d1.y * c.cut };
    const b = { x: c.p.x + c.d2.x * c.cut, y: c.p.y + c.d2.y * c.cut };
    touch(a);
    touch(b);
    seg.push(i === 0 ? { t: "M", pts: [a] } : { t: "L", pts: [a] });
    if (c.cut > 1e-6) {
      const turn = Math.PI - Math.acos(Math.max(-1, Math.min(1, c.cos)));
      const k = (4 / 3) * Math.tan(turn / 4) * c.r;
      const c1 = { x: a.x - c.d1.x * k, y: a.y - c.d1.y * k };
      const c2 = { x: b.x - c.d2.x * k, y: b.y - c.d2.y * k };
      // Control points can poke slightly past the curve; include for a safe fit
      seg.push({ t: "C", pts: [c1, c2, b] });
    }
  });

  const w = bounds.maxX - bounds.minX;
  const h = bounds.maxY - bounds.minY;
  const s = (size * scale) / Math.max(w, h);
  const ox = x + (size - w * s) / 2 - bounds.minX * s;
  const oy = y + (size - h * s) / 2 - bounds.minY * s;
  const f = (q) => `${(q.x * s + ox).toFixed(2)} ${(q.y * s + oy).toFixed(2)}`;
  return seg.map((g) => g.t + g.pts.map(f).join(" ")).join("") + "Z";
}
