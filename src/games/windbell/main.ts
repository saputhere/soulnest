/* eslint-disable */
// @ts-nocheck
// Migrated from main.js. Same code as a TypeScript module; add types gradually and remove @ts-nocheck.
import * as T from "three";
import { Peer } from "peerjs";
const $ = (id) => document.getElementById(id),
  click = (id, f) => {
    const el = $(id);
    if (el) el.onclick = f;
    else console.error("Missing element: #" + id);
  };
const paths = {
  people:
    "M15 21v-2a6 6 0 00-12 0v2 M9 11a4 4 0 100-8 4 4 0 000 8 M16 5q6 3 0 6 M18 14q4 1 4 6",
  chat: "M4 18a9 9 0 113 2L2 22Z M8 10h8 M8 14h5",
  music:
    "M9 18V6l11-3v13 M9 18a3 3 0 11-6 0 3 3 0 016 0 M20 16a3 3 0 11-6 0 3 3 0 016 0",
  off: "M2 2l20 20 M9 9v3a3 3 0 004 3 M15 10V5a3 3 0 00-6-1 M5 11q0 9 11 7 M19 11v3 M12 19v3",
  mic: "M9 5a3 3 0 016 0v7a3 3 0 01-6 0Z M5 11a7 7 0 0014 0 M12 19v3",
  wing: "M3 19Q4 6 22 4Q19 11 13 11L17 12Q14 17 7 16Z",
};
function icon(b, i) {
  b.querySelector("svg")?.remove();
  b.insertAdjacentHTML(
    "afterbegin",
    '<svg viewBox="0 0 24 24"><path d="' + paths[i] + '"/></svg>',
  );
}
document.querySelectorAll("[data-i]").forEach((b) => icon(b, b.dataset.i));
let timeout;
function toast(s) {
  $("toast").textContent = s;
  clearTimeout(timeout);
  timeout = setTimeout(() => ($("toast").textContent = ""), 3400);
}
function panel(open, guide = false) {
  $("panel").hidden = !open;
  $("guide").hidden = !guide;
  $("social").hidden = guide;
}
click("close", () => panel(false));
click("help", () => panel(true, true));
click("invite", () => panel(true));
click("chat", () => {
  panel(true);
  $("message").focus();
});
const scene = new T.Scene(),
  cam = new T.PerspectiveCamera(59, 1, 0.1, 9000),
  renderer = new T.WebGLRenderer({
    canvas: $("world"),
    alpha: true,
    antialias: true,
  });
// Avoid excess fill on dense mobile displays. Auto uses sustained frame times, not single stalls.
let quality = "auto",
  autoScale = 1,
  sampleTime = 0,
  frames = 0,
  good = 0;
try {
  quality = localStorage.getItem("windbell.graphics") || "auto";
} catch {}
if (!["auto", "fine", "light"].includes(quality)) quality = "auto";
$("quality").value = quality;
function resize() {
  const w = Math.max(innerWidth, 1),
    h = Math.max(innerHeight, 1);
  cam.aspect = w / h;
  cam.fov = cam.aspect < 1 ? 72 : 59;
  cam.updateProjectionMatrix();
  const cap =
    quality === "fine" ? 4200000 : quality === "light" ? 980000 : 2700000;
  const density =
    quality === "fine"
      ? Math.min(2.25, Math.max(1.25, devicePixelRatio))
      : quality === "light"
        ? 1
        : Math.min(2, devicePixelRatio);
  const ratio =
    Math.min(density, Math.sqrt(cap / (w * h))) *
    (quality === "auto" ? autoScale : 1);
  renderer.setDrawingBufferSize(w, h, ratio);
  $("world").style.width = w + "px";
  $("world").style.height = h + "px";
  frames = sampleTime = good = 0;
}
function tune(dt) {
  if (quality !== "auto" || document.hidden || dt > 0.8 || dt <= 0) return;
  frames++;
  sampleTime += dt;
  if (sampleTime < 2.5) return;
  const fps = frames / sampleTime;
  frames = sampleTime = 0;
  good = fps >= 56 ? good + 1 : 0;
  if (fps < 34 && autoScale > 0.8) {
    autoScale = 0.8;
    resize();
  } else if (good >= 4 && autoScale < 1) {
    autoScale = 1;
    resize();
  }
}
$("quality").onchange = () => {
  quality = $("quality").value;
  autoScale = 1;
  try {
    localStorage.setItem("windbell.graphics", quality);
  } catch {}
  resize();
};
onresize = resize;
resize();
scene.fog = new T.FogExp2(0xffe7e2, 0.009);
scene.add(new T.HemisphereLight(0xfff6eb, 0x968ebd, 2));
let sun = new T.DirectionalLight(0xffe3b4, 2.1);

scene.add(sun);
const V = T.Vector3,
  pi = Math.PI,
  { sin, cos, random: r } = Math,
  ball = new T.SphereGeometry(1, 14, 10),
  smooth = new T.SphereGeometry(1, 32, 20),
  box = new T.BoxGeometry(),
  mats = {};
function add(parent, obj, x = 0, y = 0, z = 0) {
  parent.add(obj);
  obj.position.set(x, y, z);
  return obj;
}
function group(p, ...args) {
  return add(p, new T.Group(), ...args);
}
function shape(p, g, c, x, y, z, w = 1, h = 1, d = 1, lit = true) {
  let key = c + ":" + lit;
  let m = (mats[key] ??= lit
    ? new T.MeshLambertMaterial({ color: c })
    : new T.MeshBasicMaterial({ color: c }));
  let o = add(p, new T.Mesh(g, m), x, y, z);
  o.scale.set(w, h, d);
  return o;
}
const orb = (p, c, ...a) => shape(p, ball, c, ...a),
  egg = (p, c, ...a) => shape(p, smooth, c, ...a);
const blades = [],
  rings = [],
  islands = [],
  clouds = [],
  birds = [];
let seed = 124;
function rnd() {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
}
// Bake soft edges once. All billboards share the resulting GPU textures.
function paintTexture(w, h, paint) {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  paint(canvas.getContext("2d"));
  const tex = new T.CanvasTexture(canvas);
  tex.colorSpace = T.SRGBColorSpace;
  return tex;
}
// The sun and moon occupy a single, distant world-space location.
const skyDisc = paintTexture(512, 512, (c) => {
  const radial = c.createRadialGradient(256, 256, 0, 256, 256, 256);
  for (const [r, color] of [
    [0, "#fffffb"],
    [0.134, "#fffde3"],
    [0.14, "#fff8d4"],
    [0.145, "#fff1bbaa"],
    [0.24, "#ffe8b062"],
    [0.52, "#ffe7b022"],
    [1, "#ffde9900"],
  ])
    radial.addColorStop(r, color);
  c.fillStyle = radial;
  c.fillRect(0, 0, 512, 512);
});
const skyBody = new T.Sprite(
  new T.SpriteMaterial({
    map: skyDisc,
    fog: false,
    depthWrite: false,
    transparent: true,
  }),
);
skyBody.position.set(1550, 1030, -5800);
skyBody.scale.set(3090, 3090, 1);
skyBody.renderOrder = -20;
scene.add(skyBody);
sun.position.copy(skyBody.position).normalize().multiplyScalar(85);

const glow = paintTexture(128, 128, (ctx) => {
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 63);
  for (const [stop, a] of [
    [0, 1],
    [0.12, 0.86],
    [0.35, 0.4],
    [0.65, 0.09],
    [1, 0],
  ])
    g.addColorStop(stop, "rgba(255,255,255," + a + ")");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
});
const halo = paintTexture(512, 512, (ctx) => {
  const g = ctx.createRadialGradient(256, 256, 0, 256, 256, 256);
  for (const [stop, a] of [
    [0, 0],
    [0.55, 0],
    [0.7, 0.14],
    [0.745, 0.7],
    [0.75, 1],
    [0.78, 0.28],
    [0.92, 0],
    [1, 0],
  ])
    g.addColorStop(stop, "rgba(255,223,131," + a + ")");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 512);
});
const haloMat = new T.SpriteMaterial({
  map: halo,
  transparent: true,
  depthWrite: false,
  opacity: 0.85,
});
const shineMat = new T.SpriteMaterial({
  map: glow,
  color: 0xffcf73,
  transparent: true,
  depthWrite: false,
  blending: T.AdditiveBlending,
});
const shadeMat = new T.MeshBasicMaterial({
  map: glow,
  color: 0x263548,
  transparent: true,
  opacity: 0.55,
  depthWrite: false,
});
const shadePlane = new T.PlaneGeometry(1, 1);
function shadow(p, x, y, z, w, d) {
  const s = add(p, new T.Mesh(shadePlane, shadeMat), x, y, z);
  s.rotation.x = -pi / 2;
  s.scale.set(w, d, 1);
}
function cloudTexture(variant) {
  return paintTexture(768, 320, (ctx) => {
    function puff(x, y, rx, ry, alpha) {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(rx, ry);
      const gradient = ctx.createRadialGradient(0.12, -0.36, 0.03, 0, 0, 1);
      for (const [t, color] of [
        [0, "#fffefa"],
        [0.58, "#fff7f3"],
        [0.85, "#f5e7f2"],
        [0.965, "#e7dcefbc"],
        [1, "#e9def000"],
      ])
        gradient.addColorStop(t, color);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = gradient;
      ctx.fillRect(-1, -1, 2, 2);
      ctx.restore();
    }
    for (let j = 0; j < 3; j++) {
      for (let i = 0; i <= 12; i++) {
        const m = sin((pi * i) / 12),
          v = sin(i * 47.2 + variant * 33 + j * 22);
        const size = 34 + m * (55 + 21 * v) - j * 8;
        puff(
          64 + 53 * i,
          190 - m * (43 + v * 17) + j * 33,
          size * 1.33,
          size,
          j === 0 ? 0.96 : 0.73,
        );
      }
    }
    ctx.globalCompositeOperation = "source-atop";
    const tint = ctx.createLinearGradient(0, 52, 0, 290);
    tint.addColorStop(0, "#fff8df88");
    tint.addColorStop(0.43, "#fff3e34d");
    tint.addColorStop(1, "#b9a4dbdd");
    ctx.fillStyle = tint;
    ctx.fillRect(0, 0, 768, 320);
    ctx.globalCompositeOperation = "destination-in";
    const fade = ctx.createLinearGradient(0, 165, 0, 296);
    fade.addColorStop(0, "white");
    fade.addColorStop(1, "#ffffff00");
    ctx.fillStyle = fade;
    ctx.fillRect(0, 0, 768, 320);
  });
}
const cloudMats = [0, 1, 2].map(
  (n) =>
    new T.SpriteMaterial({
      map: cloudTexture(n),
      depthWrite: false,
      transparent: true,
    }),
);
const rim = new T.DirectionalLight(0xffd4c6, 1.65);
rim.position.set(12, 8, -20);
scene.add(rim);
const fill = new T.DirectionalLight(0xffeddc, 0.68);
fill.position.set(-16, 6, 12);
scene.add(fill);
// A shared top-down meadow texture keeps the shadows attached to the terrain.
let floraSeed = 703;
function flora() {
  floraSeed = (floraSeed * 16807) % 2147483647;
  return floraSeed / 2147483647;
}
const turf = paintTexture(768, 768, (c) => {
  c.fillStyle = "#f7f4ce";
  c.fillRect(0, 0, 768, 768);
  function wash(x, y, r, color) {
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color);
    g.addColorStop(1, color.slice(0, 7) + "00");
    c.fillStyle = g;
    c.fillRect(x - r, y - r, 2 * r, 2 * r);
  }
  for (let i = 0; i < 420; i++)
    wash(
      flora() * 768,
      flora() * 768,
      15 + flora() * 95,
      i % 3 ? "#52877448" : "#ffffdea0",
    );
  for (let i = 0; i < 24000; i++) {
    c.fillStyle = i % 3 ? "#fffbd34d" : "#16443833";
    c.fillRect(flora() * 768, flora() * 768, flora() * 3 + 1, 1.6);
  }
  for (let i = 0; i < 7; i++) {
    const x = 384 + 280 * cos(i * 2.4),
      z = 384 + 280 * sin(i * 2.4);
    wash(x - 21, z + 13, 84, "#174d4bc9");
    wash(x, z, 30, "#22374898");
  }
  const edge = c.createRadialGradient(384, 384, 195, 384, 384, 384);
  edge.addColorStop(0, "#24664800");
  edge.addColorStop(1, "#2156638a");
  c.fillStyle = edge;
  c.fillRect(0, 0, 768, 768);
});
const lawnGeo = new T.SphereGeometry(1, 64, 32);
const attr = lawnGeo.attributes;
for (let i = 0; i < attr.position.count; i++)
  attr.uv.setXY(
    i,
    0.5 + 0.5 * attr.position.getX(i),
    0.5 - 0.5 * attr.position.getZ(i),
  );
const grassPatches = [];
const grassMaterial = new T.MeshLambertMaterial({
  side: T.DoubleSide,
  vertexColors: true,
});
const windTime = { value: 0 };
grassMaterial.onBeforeCompile = (shader) => {
  shader.fragmentShader = shader.fragmentShader.replace(
    "#include <normal_fragment_begin>",
    "#include <normal_fragment_begin>\n normal=normalize(mat3(viewMatrix)*vec3(0.,1.,0.));",
  );
  shader.uniforms.windTime = windTime;
  shader.vertexShader =
    "uniform float windTime;\n" +
    shader.vertexShader.replace(
      "#include <begin_vertex>",
      "#include <begin_vertex>\n transformed.x += uv.y*(0.046*sin(windTime*1.7+position.z*1.3+position.x*.4)+.03*cos(position.x*2.+windTime));",
    );
};
function meadow(p, s, n) {
  const lawn = add(
    p,
    new T.Mesh(
      lawnGeo,
      new T.MeshLambertMaterial({
        map: turf,
        color:
          n < 8
            ? 0xadc980
            : [0xaed07f, 0x8acda4, 0x96ccbd, 0xcbd58a, 0xa2c4a8][n - 8],
      }),
    ),
    0,
    -s * 0.065,
    0,
  );
  lawn.scale.set(s, s * 0.13, s);
  const verts = [],
    colors = [],
    uv = [];
  for (let j = 0; j < Math.round(s * s * 2.8); j++) {
    const a = flora() * 2 * pi,
      r = s * 0.88 * Math.sqrt(flora()),
      x = r * cos(a),
      z = r * sin(a);
    if (n >= 8 && Math.abs(x) < 1.25 && Math.abs(z) < 12) continue;
    const y = s * (0.13 * Math.sqrt(1 - (r / s) ** 2) - 0.065) - 0.048;
    const h = 0.13 + flora() * 0.28;
    for (let k = 0; k < 5; k++) {
      const b = k * 2.4 + a,
        dx = cos(b),
        dz = sin(b),
        u = x + 0.08 * dx,
        v = z + 0.08 * dz;
      verts.push(
        u - 0.039 * dz,
        y,
        v + 0.039 * dx,
        u + 0.039 * dz,
        y,
        v - 0.039 * dx,
        u + 0.12 * dx,
        y + h * (0.68 + flora() * 0.55),
        v + 0.12 * dz,
      );
      uv.push(0, 0, 1, 0, 0.5, 1);
      colors.push(
        0.08,
        0.22,
        0.09,
        0.09,
        0.24,
        0.08,
        0.39 + flora() * 0.32,
        0.63 + flora() * 0.28,
        0.15 + flora() * 0.15,
      );
    }
  }
  const g = new T.BufferGeometry();
  for (const [key, data, size] of [
    ["position", verts, 3],
    ["color", colors, 3],
    ["uv", uv, 2],
  ])
    g.setAttribute(key, new T.Float32BufferAttribute(data, size));
  g.computeVertexNormals();
  grassPatches.push(add(p, new T.Mesh(g, grassMaterial)));
}
// Shared leaf clusters, with simpler silhouettes for distant trees.
const bark = new T.CylinderGeometry(0.57, 1, 1, 8);
const foliage = new T.MeshLambertMaterial({
  vertexColors: true,
  side: T.DoubleSide,
  emissive: 0x14101b,
});
foliage.onBeforeCompile = (shader) => {
  shader.uniforms.windTime = windTime;
  shader.vertexShader =
    "uniform float windTime;\n" +
    shader.vertexShader.replace(
      "#include <begin_vertex>",
      `#include <begin_vertex>
 vec3 center=instanceMatrix[3].xyz;
 transformed.x+=.052*sin(windTime*1.5+center.x*.77+center.z*.4+position.y*.9);
 transformed.y+=.025*sin(windTime*2.+center.z+position.x*2.);`,
    );
};
function canopyGeometry(count) {
  const g = new T.SphereGeometry(0.89, 10, 7);
  const points = Array.from(g.attributes.position.array),
    faces = Array.from(g.index.array),
    colors = [];
  for (let i = 0; i < points.length; i += 3) {
    const scale = 0.89 + 0.18 * flora();
    for (let j = 0; j < 3; j++) points[i + j] *= scale;
    const k = 0.67 + 0.22 * points[i + 1];
    colors.push(k, k, k);
  }
  // Leaf sprays break up the outline instead of adding a mesh per leaf.
  for (let i = 0; i < count; i++) {
    const a = 2.39996 * i,
      h = 1 - (2 * (i + 0.5)) / count,
      d = Math.sqrt(1 - h * h);
    const normal = new V(cos(a) * d, h, sin(a) * d);
    const center = normal.clone().multiplyScalar(0.78 + flora() * 0.13);
    const side = new V(-sin(a), 0, cos(a));
    const across = side.clone().cross(normal);
    for (let j = 0; j < 3; j++) {
      const angle = j * 2.095 + flora(),
        base = points.length / 3;
      const axis = side
        .clone()
        .multiplyScalar(cos(angle))
        .addScaledVector(across, sin(angle));
      const span = axis
        .clone()
        .cross(normal)
        .multiplyScalar(0.082 + flora() * 0.04);
      const mid = center
        .clone()
        .addScaledVector(normal, 0.13)
        .addScaledVector(axis, 0.11);
      const tip = center
        .clone()
        .addScaledVector(normal, 0.22 + flora() * 0.12)
        .addScaledVector(axis, 0.24);
      tip.y -= 0.09;
      const tint = 0.81 + 0.26 * h + flora() * 0.34;
      for (const [pt, k] of [
        [center, 0.68],
        [mid.clone().add(span), 0.97],
        [tip, 1.13],
        [mid.clone().sub(span), 0.94],
      ]) {
        points.push(pt.x, pt.y, pt.z);
        colors.push(k * tint, k * tint, k * tint);
      }
      faces.push(base, base + 1, base + 2, base, base + 2, base + 3);
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(points, 3));
  geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  geo.setIndex(faces);
  geo.computeVertexNormals();
  g.dispose();
  return geo;
}
const crown = canopyGeometry(85),
  midCrown = canopyGeometry(18);
function tree(p, x, y, z, s) {
  const t = group(p, x, y, z);
  t.scale.setScalar(s);
  const variety = flora();
  const tones =
    variety < 0.38
      ? [0xb75b75, 0xe88c9e, 0xffb1af, 0xffd9c1]
      : variety < 0.7
        ? [0x245a51, 0x367e62, 0x5aa473, 0x9ccc78]
        : [0x3b6d48, 0x739441, 0x9bbd55, 0xd3d879];
  const trunk = variety < 0.38 ? 0x754451 : 0x725139;
  function wood(a, b, width) {
    const v = b.clone().sub(a),
      m = a.clone().lerp(b, 0.5);
    const branch = shape(
      t,
      bark,
      trunk,
      m.x,
      m.y,
      m.z,
      width,
      v.length() + 0.06,
      width,
    );
    branch.quaternion.setFromUnitVectors(new V(0, 1, 0), v.normalize());
  }
  const base = new V(0, -0.32, 0),
    fork = new V(0.22 * flora(), 1.36, 0);
  wood(base, fork, 0.34);
  for (let i = 0; i < 5; i++) {
    const a = i * 2.4;
    wood(new V(0, 0.46, 0), new V(0.72 * cos(a), -0.14, 0.72 * sin(a)), 0.16);
  }
  const height = variety > 0.7 ? 1.24 : 1;
  for (let i = 0; i < 8; i++) {
    const angle = i * 2.4 + x,
      r = (1.62 - 0.15 * i) * (0.75 + 0.34 * flora());
    const elbow = new V(
      r * 0.65 * cos(angle),
      1.66 + i * 0.21 * height,
      r * 0.65 * sin(angle),
    );
    const end = new V(r * cos(angle), 2.34 + i * 0.32 * height, r * sin(angle));
    wood(fork, elbow, 0.135);
    wood(elbow, end, 0.097);
    const l = 0.87 + flora() * 0.29;
    for (let j = 0; j < 3; j++) {
      const a = j * 2.09 + angle;
      const leaf = shape(
        t,
        crown,
        tones[Math.min(3, Math.floor(i / 3) + (j % 2))],
        end.x + 0.59 * cos(a),
        end.y + j * 0.24,
        end.z + 0.59 * sin(a),
        l,
        l * (0.62 + 0.18 * flora()),
        l * 0.94,
      );
      leaf.rotation.y = a;
      leaf.rotation.z = 0.24 * sin(a);
    }
  }
}
// Preserve per-instance colors when switching to the distant canopy mesh.
const distantCrown = new T.SphereGeometry(1, 8, 6);
distantCrown.setAttribute(
  "color",
  new T.Float32BufferAttribute(
    new Float32Array(distantCrown.attributes.position.count * 3).fill(0.91),
    3,
  ),
);
const lantern = new T.MeshBasicMaterial({ color: 0xffd792 });
const lanternAura = new T.SpriteMaterial({
  map: glow,
  opacity: 0,
  transparent: true,
  depthWrite: false,
  blending: T.AdditiveBlending,
  color: 0xffac53,
});
function mill(p, x, z, s) {
  shadow(p, x, 0.56 * s, z, 9 * s, 7 * s);
  let t = group(p, x, 0, z);
  t.scale.setScalar(s);
  shape(t, new T.CylinderGeometry(1, 1.7, 5, 28), 0xffeac7, 0, 2.45, 0);
  shape(t, new T.ConeGeometry(1.65, 2.2, 28), 0xbd5252, 0, 6, 0);
  egg(t, 0x55415b, 0, 0.7, 1.56, 0.55, 1, 0.16);
  for (let i = 0; i < 8; i++) {
    const a = (i * pi) / 4;
    egg(t, 0x785775, 1.25 * sin(a), 3.18, 1.25 * cos(a), 0.215, 0.39, 0.215);
    const pane = egg(
      t,
      0xffd792,
      1.35 * sin(a),
      3.18,
      1.35 * cos(a),
      0.16,
      0.325,
      0.16,
    );
    pane.material = lantern;
    const lamp = add(
      t,
      new T.Sprite(lanternAura),
      1.53 * sin(a),
      3.18,
      1.53 * cos(a),
    );
    lamp.scale.set(2.7, 2.7, 1);
  }
  shape(t, new T.CylinderGeometry(1.39, 1.39, 0.15, 28), 0xb75c61, 0, 2.62, 0);
  shape(t, new T.CylinderGeometry(1.63, 1.63, 0.17, 28), 0x8d4659, 0, 5, 0);
  let b = group(t, 0, 4.65, 1.65);
  blades.push(b);
  orb(b, 0xd28b50, 0, 0, 0.1, 0.4, 0.4, 0.4);
  for (let i = 0; i < 4; i++) {
    let a = group(b);
    a.rotation.z = (i * pi) / 2;
    shape(a, box, 0x885c55, 0, 2, 0, 0.13, 4, 0.15);
    shape(a, box, 0xfff3d7, 0.4, 2.65, 0, 0.7, 2.65, 0.09);
  }
}
function island(x, y, z, s, n) {
  let p = group(scene, x, y, z);
  islands.push([x, y, z, s]);
  p.userData.island = true;
  for (let j = 0; j < 21; j++) {
    const a = j * 2.4,
      n = 3 + Math.floor(4 * (1 + sin(a * 4)));
    for (let k = 0; k < n; k++) {
      const rad = s * (1.014 - 0.006 * k),
        u = a + 0.018 * sin(k * 2);
      const size = ((0.54 - (0.24 * k) / n) * s) / 12;
      orb(
        p,
        [0x3e9881, 0x54b989, 0x88c989][(k + j) % 3],
        rad * cos(u),
        -0.68 - k * 0.31,
        rad * sin(u),
        size,
        size * 0.85,
        size,
      );
    }
  }
  shape(
    p,
    new T.CylinderGeometry(s * 0.96, 0.22 * s, s * 1.25, 28),
    0x626286,
    0,
    -s * 0.73,
    0,
  );
  for (let i = 0; i < 14; i++) {
    let a = i * 0.449;
    orb(
      p,
      i % 2 ? 0x777398 : 0x545d80,
      cos(a) * s * 0.73,
      -0.52 * s,
      sin(a) * s * 0.73,
      s * 0.27,
      s * (0.4 + rnd() * 0.14),
      s * 0.27,
    );
  }
  orb(p, 0x45816a, 0, -s * 0.14, 0, s * 1.04, s * 0.19, s * 1.04);
  meadow(p, s, n);
  for (let i = 0; i < 7; i++) {
    let a = i * 2.4;
    tree(
      p,
      cos(a) * s * 0.73,
      s * 0.021,
      sin(a) * s * 0.73,
      0.55 + rnd() * 0.85,
    );
  }
  for (let j = 0; j < 36; j++) {
    const a = j * 2.4,
      dist = s * (0.81 + 0.1 * sin(13 * j)),
      v = s * (0.05 + 0.018 * cos(j));
    orb(
      p,
      [0x56b489, 0x65c492, 0x87cd86][j % 3],
      dist * cos(a),
      0,
      dist * sin(a),
      v * 1.6,
      v,
      v * 1.6,
    );
  }
  if (n < 8 && n % 2 === 0) mill(p, -s * 0.22, -1, s * 0.13);
  for (let i = 0; i < 55; i++) {
    let a = rnd() * 6.28,
      d = rnd() * 0.92;
    if (i % 2 === 0) {
      for (let petal = 0; petal < 5; petal++) {
        const theta = petal * 1.257;
        orb(
          p,
          i % 4 ? 0xfff4ed : 0xff8dad,
          s * d * cos(a) + 0.19 * cos(theta),
          0.15 + s * (0.13 * Math.sqrt(1 - d * d) - 0.065),
          s * d * sin(a) + 0.19 * sin(theta),
          0.145,
          0.12,
          0.145,
        );
      }
    }
    orb(
      p,
      i % 2 ? [0xffe489, 0xfff3e8, 0xff8c98][i % 3] : 0xffc345,
      s * d * cos(a),
      0.12 + s * (0.13 * Math.sqrt(1 - d * d) - 0.065),
      s * d * sin(a),
      0.18,
      0.24,
      0.18,
    );
  }
}
[
  [-17, -4, -15, 11],
  [17, -6, -23, 12],
  [4, -3, -53, 14],
  [-40, 1, -64, 13],
  [48, 2, -61, 12],
  [42, -4, 6, 13],
  [-33, -6, 20, 16],
  [1, -8, 35, 10],
].forEach((a, i) => island(...a, i));
const inks = [0xd45356, 0x299787, 0x5465b7, 0xd44e8e, 0x75499b];
const outposts = [
  [0, 0, -112, 24],
  [78, 1, -122, 23],
  [116, -1, -42, 26],
  [85, 0, 39, 24],
  [12, 1, 99, 26],
];
outposts.forEach(([x, y, z, s], i) => {
  island(x, y, z, s, 8 + i);
  const park = group(scene, x, y, z);
  park.userData.island = true;
  const ground = (a, b) => floorAt(outposts[i], x + a, z + b) - y;
  for (let j = -12; j <= 12; j++) {
    const b = j * 0.93,
      a = 0.34 * sin(j * 1.12);
    orb(
      park,
      j % 2 ? 0xffdeb1 : 0xffebd1,
      a,
      ground(a, b),
      b,
      0.76,
      0.076,
      0.46,
    );
    for (const k of [-1, 1]) {
      const u = k * (2.8 + rnd() * 2);
      const h = ground(u, b);
      orb(park, 0x41936f, u, h, b, 0.44, 0.32, 0.39);
      for (let a = 0; a < 6; a++) {
        const angle = (a * pi) / 3;
        orb(
          park,
          j % 3 ? inks[i] : 0xfff2b9,
          u + 0.17 * cos(angle),
          h + 0.35,
          b + 0.17 * sin(angle),
          0.13,
          0.098,
          0.13,
        );
      }
      orb(park, 0xffca50, u, h + 0.405, b, 0.102, 0.1, 0.102);
    }
  }
  const tower = group(park, 8, ground(8, -3), -3);
  const h = [3, 5, 7, 4, 9][i];
  shape(tower, new T.CylinderGeometry(1.3, 2.25, h, 12), 0xffe3c3, 0, h / 2, 0);
  for (let j = 0; j < 8; j++) {
    const a = (j * pi) / 4;
    orb(
      tower,
      0x4e435e,
      1.56 * sin(a),
      h * 0.67,
      1.56 * cos(a),
      0.34,
      0.63,
      0.34,
    );
  }
  for (let j = 0; j <= i % 3; j++) {
    shape(
      tower,
      new T.ConeGeometry(3.2 - j * 0.5, 3.6, 12),
      inks[i],
      0,
      h + 1.3 + 1.2 * j,
      0,
    );
  }
  orb(tower, 0xffcd61, 0, h + 3.2 + 1.2 * (i % 3), 0, 0.31, 0.73, 0.31);
});
// Two overlapping layers of drifting cloud banks.
for (let i = 0; i < 46; i++) {
  const a = i * 2.39996,
    d = 54 + rnd() * 96,
    w = 36 + rnd() * 51;
  const c = add(
    scene,
    new T.Sprite(cloudMats[i % 3]),
    d * cos(a),
    -20 + rnd() * 6,
    d * sin(a),
  );
  c.scale.set(w, w * (0.27 + rnd() * 0.13), 1);
  c.userData.origin = c.position.x;
  clouds.push(c);
}
scene.updateMatrixWorld();
// Batch static scenery by island and geometry so the frustum can skip whole islands.
const smallBud = new T.SphereGeometry(1, 7, 4);
const tinyBud = new T.IcosahedronGeometry(1, 0);
tinyBud.setAttribute("normal", tinyBud.getAttribute("position").clone());
const mediumBall = new T.SphereGeometry(1, 10, 7);
const terrainLight = new T.SphereGeometry(1, 24, 10);
const scenery = [];
function detail(camera) {
  const light = quality === "light" || (quality === "auto" && autoScale < 1);
  for (const item of scenery) {
    const d = camera.distanceToSquared(item.center);
    const far = d > (light ? 32 : quality === "fine" ? 85 : 44) ** 2;
    const g = item.base;
    if (g === smallBud) item.mesh.visible = !far;
    if (g === shadePlane) item.mesh.visible = !far;
    if (g === crown)
      item.mesh.geometry = far
        ? distantCrown
        : light || d > 36 ** 2
          ? midCrown
          : crown;
    if (g === ball)
      item.mesh.geometry = far
        ? smallBud
        : light || d > 32 * 32
          ? mediumBall
          : ball;
    if (g === terrain)
      item.mesh.geometry = light || far ? terrainLight : terrain;
    if (g === smallBud)
      item.mesh.geometry = light || d > 19 * 19 ? tinyBud : smallBud;
  }
}
const terrain = new T.SphereGeometry(1, 40, 18);
const garden = new T.MeshLambertMaterial({ color: 0xffffff });

for (const groupRoot of scene.children.slice()) {
  if (!groupRoot.userData.island) continue;
  const buckets = new Map();
  groupRoot.traverse((o) => {
    if (blades.includes(o.parent)) return;
    let g = o.geometry;
    if (g === smooth && o.material !== lantern) g = smallBud;
    else if (o.material === lantern) g = lantern;
    else if (g === ball) {
      const size = Math.max(o.scale.x, o.scale.y, o.scale.z);
      g = size > 6 ? terrain : size < 0.9 ? smallBud : ball;
    } else if (g !== shadePlane && g !== bark && g !== crown) return;
    if (!buckets.has(g)) buckets.set(g, []);
    buckets.get(g).push(o);
  });
  for (const [g, objects] of buckets) {
    const mesh = new T.InstancedMesh(
      g === lantern ? smallBud : g,
      g === crown
        ? foliage
        : g === shadePlane
          ? shadeMat
          : g === lantern
            ? lantern
            : garden,
      objects.length,
    );
    objects.forEach((o, i) => {
      mesh.setMatrixAt(i, o.matrixWorld);
      if (g !== shadePlane && g !== lantern)
        mesh.setColorAt(i, o.material.color);
      o.removeFromParent();
    });
    mesh.computeBoundingSphere();
    scenery.push({ mesh, base: g, center: groupRoot.position });
    scene.add(mesh);
  }
}
// A flock shares one dynamic mesh. Each wing bends around its shoulder and tip.
const flockGeometry = new T.BufferGeometry();
const flockPositions = new T.BufferAttribute(
  new Float32Array(17 * 2 * 9 * 3),
  3,
).setUsage(T.DynamicDrawUsage);
flockGeometry.setAttribute("position", flockPositions);
const flock = new T.Mesh(
  flockGeometry,
  new T.MeshBasicMaterial({ color: 0xfffae8, side: T.DoubleSide }),
);
flock.frustumCulled = false;
scene.add(flock);
for (let i = 0; i < 17; i++)
  birds.push(new V(rnd() * 74 - 37, 9 + rnd() * 12, -30 - rnd() * 45));
function flyFlock(t, dt) {
  let n = 0;
  birds.forEach((b, i) => {
    b.x += dt * (1.1 + 0.4 * sin(i));
    if (b.x > 65) b.x = -65;
    const x = b.x,
      y = b.y + sin(0.56 * t + i) * 0.8,
      z = b.z + 2 * sin(t * 0.34 + i);
    const phase = 3.2 * t + i * 5,
      elbow = 0.19 + 0.15 * sin(phase),
      tip = 0.35 * sin(phase - 0.55);
    for (let k = -1; k <= 1; k += 2) {
      const u = 0.56 * k;
      flockPositions.setXYZ(n++, x, y, z + 0.18);
      flockPositions.setXYZ(n++, x + u, y + elbow, z);
      flockPositions.setXYZ(n++, x, y, z - 0.16);
      flockPositions.setXYZ(n++, x + u, y + elbow, z);
      flockPositions.setXYZ(n++, x, y, z - 0.16);
      flockPositions.setXYZ(n++, x + u, y + elbow, z - 0.22);
      flockPositions.setXYZ(n++, x + u, y + elbow, z);
      flockPositions.setXYZ(n++, x + u * 2, y + tip, z + 0.13);
      flockPositions.setXYZ(n++, x + u, y + elbow, z - 0.22);
    }
  });
  flockPositions.needsUpdate = true;
}

// Lathed fabric panels with scalloped trim, gold pinstripes and a small mail basket.
function balloonFabric(accent) {
  const map = paintTexture(512, 512, (c) => {
    c.fillStyle = "#fff2cf";
    c.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 16; i++) {
      if (i % 2 === 0) {
        c.fillStyle = accent;
        c.fillRect(i * 32, 0, 32, 512);
      }
      const edge = c.createLinearGradient(i * 32, 0, i * 32 + 32, 0);
      edge.addColorStop(0, "#6b22342f");
      edge.addColorStop(0.5, "#fff5d91c");
      edge.addColorStop(1, "#6b22342f");
      c.fillStyle = edge;
      c.fillRect(i * 32, 0, 32, 512);
      c.beginPath();
      c.arc(i * 32 + 16, 298, 16, 0, pi);
      c.strokeStyle = "#ffd37d";
      c.lineWidth = 4;
      c.stroke();
    }
    c.fillStyle = accent;
    c.fillRect(0, 0, 512, 82);
    c.fillRect(0, 413, 512, 99);
    c.fillStyle = "#ffce6f";
    for (const y of [79, 92, 292, 403, 415]) c.fillRect(0, y, 512, 5);
  });
  return new T.MeshLambertMaterial({
    map,
    emissive: 0x4f2010,
    emissiveIntensity: 0.28,
  });
}
const airbag = new T.LatheGeometry(
  [
    [0.36, -2.5],
    [0.41, -2.2],
    [0.64, -1.86],
    [1.16, -1.25],
    [1.63, -0.58],
    [1.87, 0.08],
    [1.91, 0.64],
    [1.78, 1.28],
    [1.42, 1.78],
    [0.91, 2.09],
    [0.34, 2.22],
    [0, 2.24],
  ].map(([r, y]) => new T.Vector2(r, y)),
  48,
);
const fabrics = ["#e96875", "#49b9b8", "#ac7fcd"].map(balloonFabric);
const basketGeo = new T.CylinderGeometry(0.45, 0.36, 0.52, 10);
const rig = paintTexture(64, 64, (c) => {
  c.lineWidth = 4;
  c.strokeStyle = "#704052";
  c.beginPath();
  c.moveTo(3, 0);
  c.lineTo(12, 64);
  c.moveTo(61, 0);
  c.lineTo(52, 64);
  c.stroke();
});
const cord = new T.SpriteMaterial({
  map: rig,
  transparent: true,
  depthWrite: false,
});
const aerostats = [
  [-22, 13, -35, 1.02],
  [31, 15, -58, 1.32],
  [-69, 17, -78, 1.45],
  [49, 11, 12, 1.18],
  [1, 16, 44, 1.06],
  [-48, 12, 24, 0.92],
].map(([x, y, z, size], i) => {
  const base = group(scene, x, y, z);
  base.scale.setScalar(size);
  add(base, new T.Mesh(airbag, fabrics[i % 3]));
  add(base, new T.Sprite(cord), 0, -2.9, 0).scale.set(0.9, 1, 1);
  shape(base, basketGeo, 0x995d43, 0, -3.61, 0);
  return base;
});
const chapterColors = [
  [0xff92ac, 0xffb9bb, 0xef7c9e, 0xffd4bf, 0x9cdc97],
  [0x62d8bb, 0xb4f2c9, 0x51beaa, 0xe2f5b5, 0x89d7c1],
  [0xff945a, 0xffce72, 0xe46151, 0xffe3a0, 0xe8bf78],
  [0x9889ed, 0xe5a9fa, 0x726fc1, 0x90d7f3, 0x73bdc7],
  [0xff8ebc, 0xf3bcfc, 0xda7da3, 0xffdab7, 0xb3dd91],
];
const coloredTrees = [];
for (const { mesh } of scenery) {
  if (!mesh.instanceColor) continue;
  const color = new T.Color();
  for (let i = 0; i < mesh.count; i++) {
    mesh.getColorAt(i, color);
    const channel = chapterColors[0].indexOf(color.getHex());
    if (channel !== -1) coloredTrees.push({ mesh, i, channel });
  }
}
function setSeason(n) {
  const colors = chapterColors[n].map((c) => new T.Color(c));
  for (const { mesh, i, channel } of coloredTrees)
    mesh.setColorAt(i, colors[channel]);
  for (const { mesh } of scenery)
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  for (const m of fabrics) m.emissiveIntensity = n === 3 ? 1.45 : 0.28;
  flock.material.color.set(n === 3 ? 0xe0ccfa : 0xfffae8);
  document.body.classList.toggle("polar", n === 3);
}
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const petalsGeo = new T.PlaneGeometry(0.2, 0.31);
const petalMap = paintTexture(64, 64, (c) => {
  c.fillStyle = "#fff";
  c.beginPath();
  c.moveTo(32, 62);
  c.bezierCurveTo(-8, 43, 2, -10, 32, 10);
  c.bezierCurveTo(67, -13, 69, 43, 32, 62);
  c.fill();
});
const petalMat = new T.MeshBasicMaterial({
  map: petalMap,
  alphaTest: 0.43,
  side: T.DoubleSide,
});
const petals = new T.InstancedMesh(petalsGeo, petalMat, 360);
petals.frustumCulled = false;
scene.add(petals);
const dummy = new T.Object3D();
const petalSeeds = Array.from({ length: 360 }, (_, i) => [
  12 * sin(i * 72),
  10 * cos(i * 45.54),
  i * 0.743,
]);
function breeze(t) {
  windTime.value = reduced.matches ? 0 : t;
  for (const patch of grassPatches)
    patch.visible =
      quality !== "light" &&
      patch.parent.position.distanceToSquared(pos) <
        (quality === "fine" ? 62 : 40) ** 2;
  const lite = quality === "light" || (quality === "auto" && autoScale < 1);
  petals.visible = !lite && !reduced.matches && !editing;
  aerostats.forEach((o, i) => {
    o.position.y = [13, 15, 17, 11, 16, 12][i] + sin(0.42 * t + i) * 0.65;
    o.rotation.z = sin(t * 0.59 + i) * 0.042;
    o.rotation.y = t * 0.038;
  });
  if (!petals.visible) return;
  petalMat.color.set([0xffb2ca, 0xe6ffcd, 0xffca75, 0xffdbf6, 0xffceda][level]);
  petalSeeds.forEach(([dx, dz, s], i) => {
    const [x, y, z, size] = islands[i % islands.length];
    const f = (t * 0.085 + s) % 1;
    dummy.position.set(
      x + (dx * size) / 12 + 4 * f + sin(t * 0.95 + s),
      y + 10 - 12 * f,
      z + (dz * size) / 12 + cos(s * 4 + t * 0.89),
    );
    dummy.scale.setScalar(sin(f * pi) * (0.88 + 0.28 * sin(s)));
    dummy.rotation.set(s + t * 1.8, t + s * 3, s - t * 0.74);
    dummy.updateMatrix();
    petals.setMatrixAt(i, dummy.matrix);
  });
  petals.instanceMatrix.needsUpdate = true;
}

// A continuous tapered scarf, shared by all couriers. Only two vertex buffers move.
const clothBands = [0, 1].map(() => {
  const g = new T.PlaneGeometry(1, 1, 2, 24);
  g.attributes.position.setUsage(T.DynamicDrawUsage);
  g.boundingSphere = new T.Sphere(new V(0, -0.15, 0.85), 1.5);
  return g;
});
function streamers(t) {
  clothBands.forEach((g, j) => {
    const buf = g.attributes.position;
    for (let row = 0; row <= 24; row++) {
      const u = row / 24,
        phase = 4.6 * t - 5 * u + j * 0.83;
      const x = 0.125 * u * sin(phase * 0.76),
        y = -0.36 * u + 0.117 * u * sin(phase),
        z = 1.72 * u;
      for (let i = 0; i < 3; i++) {
        const side = i - 1;
        buf.setXYZ(
          row * 3 + i,
          x + side * (0.115 - 0.028 * u),
          y + side * 0.045 * sin(phase + 0.8),
          z - (i === 1 ? 0.105 * u ** 10 : 0),
        );
      }
    }
    buf.needsUpdate = true;
  });
}
// Curved, tapered plumes share one mesh. Local +X always points out from the shoulder.
const plume = (() => {
  const vertices = [],
    indices = [],
    colors = [];
  for (let i = 0; i <= 20; i++) {
    const u = i / 20,
      width = Math.pow(Math.max(0.0001, sin(pi * u)), 0.72) * (1.24 - 0.55 * u);
    for (let j = 0; j < 12; j++) {
      const a = (j * pi) / 6;
      vertices.push(u, 0.16 * u * u + width * cos(a), width * sin(a));
      const light = 0.78 + 0.22 * u + 0.08 * cos(a);
      colors.push(light, light, Math.min(1, light + 0.06));
      const v = i * 12 + j,
        w = i * 12 + ((j + 1) % 12);
      if (i < 20) indices.push(v, w, v + 12, w, w + 12, v + 12);
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
  geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
})();
const vaneMaterials = [0xfff8ea, 0xffe5bf, 0xfffaf7, 0xffcf7e].map(
  (color) =>
    new T.MeshLambertMaterial({
      color,
      vertexColors: true,
      emissive: 0x59443e,
    }),
);
function makeWing(p, k) {
  const w = group(p, k * 0.34, 0.12, 0.38);
  w.name = "wing" + k;
  w.scale.x = k;
  const fan = group(w, 0.32, 0.08, 0.04);
  fan.name = "fan";
  for (let j = 0; j < 7; j++) {
    const f = add(
      fan,
      new T.Mesh(plume, vaneMaterials[j % 2]),
      0,
      -j * 0.02,
      j * 0.046,
    );
    f.scale.set(1.82 - j * 0.142, 0.21 - j * 0.008, 0.083);
    f.rotation.z = 0.39 - j * 0.166;
  }
  for (let j = 0; j < 5; j++) {
    const f = add(
      w,
      new T.Mesh(plume, vaneMaterials[j % 2 ? 0 : 2]),
      0.02,
      -0.035 * j,
      0.27 + j * 0.035,
    );
    f.scale.set(1.27 - j * 0.145, 0.177, 0.09);
    f.rotation.z = 0.47 - j * 0.217;
  }
  const edge = add(w, new T.Mesh(plume, vaneMaterials[3]), 0.03, 0.03, 0.35);
  edge.scale.set(1.19, 0.046, 0.04);
  edge.rotation.z = 0.51;
  egg(w, 0xffdf90, 0.14, 0.02, 0.36, 0.17, 0.18, 0.105);
  egg(w, 0xfff6e8, 0.14, 0.05, 0.44, 0.096, 0.1, 0.064);
  return w;
}

function flap(p, t) {
  const parts = (p.userData.flight ??= [-1, 1].map((k) =>
    p.getObjectByName("wing" + k),
  ));
  const power =
    p === player && !editing ? T.MathUtils.clamp(vel.y / 8, -1, 1) : 0;
  const beat =
    sin(t * 3.65) * (0.26 + 0.1 * power) +
    sin(t * 7.3 + 0.55) * 0.045 -
    0.07 * power;
  if (p === player)
    for (let j = 0; j < 2; j++) {
      const scarf = p.getObjectByName("tail" + j);
      scarf.rotation.y = -0.48 + j * 0.22 + (editing ? 0 : bank * 0.78);
      scarf.rotation.x = editing ? 0 : -power * 0.17;
    }
  parts.forEach((w, i) => {
    const k = i ? 1 : -1;
    const compact = p === player && editing && cam.aspect < 0.84;
    const stretch = compact ? Math.min(1, cam.aspect * 1.65) : 1;
    w.scale.set(k * stretch, stretch, stretch);
    w.rotation.set(
      0,
      -k * 0.12,
      k * (0.06 + (reduced.matches ? 0 : beat * 0.88)),
      "YXZ",
    );
    w.children[0].rotation.z = reduced.matches
      ? 0
      : 0.115 * sin(3.65 * t - 0.9);
  });
}
function flightRig(color) {
  const p = group(scene);
  for (const k of [-1, 1]) makeWing(p, k);
  for (let j = 0; j < 2; j++) {
    let tail = group(p, -0.38 + j * 0.23, 0.24, 0.39);
    tail.name = "tail" + j;
    tail.rotation.y = -0.48 + j * 0.22;
    const key = "ribbon" + color;
    const fabric = (mats[key] ??= new T.MeshBasicMaterial({
      color,
      side: T.DoubleSide,
    }));
    add(tail, new T.Mesh(clothBands[j], fabric));
  }
  return p;
}
const palette = [
  0xbf477a, 0x377f72, 0x7651ba, 0x315798, 0xda713a, 0x943945, 0xe3ac48,
];
const slot =
  "soulnest.sky.v2." +
  (document.querySelector('meta[name="courier"]')?.content || "guest");
let saved = {};
try {
  saved = JSON.parse(localStorage.getItem(slot)) || {};
} catch {}
function valid(a) {
  return [4, 4, 4, 4, 4, 7].map((n, i) =>
    Number.isInteger(a?.[i]) && a[i] >= 0 && a[i] < n ? a[i] : 0,
  );
}
let look = valid(saved.look),
  editing = false,
  front = true;
const skirt = new T.CylinderGeometry(0.38, 0.8, 0.88, 44),
  cap = new T.TorusGeometry(0.63, 0.045, 8, 36),
  ear = new T.ConeGeometry(0.3, 0.57, 10);
// Batch rigid avatar parts, leaving wings, mail and flowing cloth independent.
const characterMaterial = new T.MeshLambertMaterial();
function batchCourier(root) {
  for (const small of [true, false]) {
    const pieces = root.children.filter(
      (o) =>
        o.geometry === smooth &&
        Math.max(o.scale.x, o.scale.y, o.scale.z) < 0.38 === small,
    );
    if (!pieces.length) continue;
    const inst = new T.InstancedMesh(
      small ? ball : smooth,
      characterMaterial,
      pieces.length,
    );
    pieces.forEach((o, i) => {
      o.updateMatrix();
      inst.setMatrixAt(i, o.matrix);
      inst.setColorAt(i, o.material.color);
      root.remove(o);
    });
    root.add(inst);
  }
}
function removeCourier(p) {
  scene.remove(p);
  p.children.forEach((o) => {
    if (o.isInstancedMesh) o.dispose();
  });
}
function courier(style) {
  const [kind, gender, outfit, hat, tone, hue] = style,
    cloth = palette[hue],
    skin = [0xffceac, 0xe19d65, 0xa56141, 0x69402e][tone],
    hair = [0x432a3e, 0x382e39, 0x5e456e, 0x603f37][gender],
    cream = 0xfff7df,
    trim = 0xffcd70;
  const p = flightRig(cloth);
  let face = [skin, cream, 0xc68756, 0xb7b8ce][kind];
  egg(p, face, 0, 0.91, -0.08, 0.67, 0.65, 0.62);
  for (let k of [-1, 1]) {
    egg(p, 0x302338, k * 0.25, 0.93, -0.662, 0.059, 0.087, 0.047);
    egg(p, 0xffffff, k * 0.25, 0.964, -0.7, 0.019, 0.02, 0.015);
    egg(p, 0xf89294, k * 0.39, 0.8, -0.56, 0.083, 0.043, 0.036);
    egg(p, face, k * 0.62, 0.88, -0.09, 0.12, 0.16, 0.11);
    if (kind === 1)
      egg(p, face, k * 0.32, 1.75, 0.02, 0.16, 0.61, 0.16).rotation.z =
        -k * 0.25;
    if (kind === 2) egg(p, face, k * 0.51, 1.37, 0, 0.245, 0.245, 0.19);
    if (kind === 3)
      shape(p, ear, face, k * 0.45, 1.5, 0).rotation.z = -k * 0.25;
    if (!kind) {
      egg(p, hair, 0, 1.24, 0.035, 0.703, 0.45, 0.67);
      egg(p, hair, k * 0.31, 1.31, -0.5, 0.4, 0.16, 0.18).rotation.z = k * 0.36;
      egg(p, hair, k * 0.52, 1.04, 0.15, 0.18, 0.37, 0.42);
      if (gender === 0)
        for (let i = 0; i < 5; i++)
          egg(
            p,
            i === 3 ? trim : hair,
            k * (0.54 + 0.05 * sin(i)),
            0.86 - i * 0.18,
            0.33 + i * 0.065,
            0.155,
            0.16,
            0.16,
          );
      if (gender === 2) egg(p, hair, k * 0.52, 1.5, 0.16, 0.32, 0.32, 0.32);
    }
    egg(p, cloth, k * 0.52, 0.015, 0, 0.18, 0.39, 0.19).rotation.z = k * 0.87;
    egg(p, face, k * 0.81, -0.18, 0, 0.14, 0.14, 0.16);
    const leg = group(p, k * 0.21, -0.5, 0);
    leg.name = "leg" + k;
    egg(leg, 0x483356, 0, -0.31, 0.04, 0.165, 0.39, 0.18);
    egg(leg, 0x774342, 0, -0.58, -0.025, 0.18, 0.18, 0.26);
  }
  egg(
    p,
    hair,
    0,
    1.13,
    0.27,
    kind ? 0.001 : 0.68,
    kind ? 0.001 : 0.57,
    kind ? 0.001 : 0.46,
  );
  egg(p, kind ? 0x543549 : 0xb75758, 0, 0.755, -0.683, 0.069, 0.035, 0.031);
  egg(p, cloth, 0, -0.075, 0, 0.47, 0.55, 0.43);
  let w = [1, 0.76, 0.64, 1.29][outfit],
    h = [0.84, 0.74, 0.49, 1.2][outfit];
  shape(p, skirt, cloth, 0, -0.11 - h * 0.44, 0, w, h, w);
  egg(p, trim, 0, -0.11 - h * 0.86, 0, 0.81 * w, 0.064, 0.81 * w);
  egg(p, trim, 0, -0.12, 0, 0.5, 0.064, 0.5);
  if (outfit === 1) shape(p, box, cream, 0, -0.25, -0.462, 0.08, 0.84, 0.1);
  if (outfit === 2) egg(p, cream, 0, 0.06, -0.41, 0.2, 0.17, 0.05);
  if (outfit === 3)
    for (let k of [-1, 1]) egg(p, cream, k * 0.48, 0.1, 0, 0.24, 0.24, 0.24);
  egg(p, cream, 0, 0.326, 0, 0.55, 0.129, 0.52);
  if (hat === 0)
    for (let i = 0; i < 16; i++) {
      let x = 0.66 * sin((i * pi) / 8),
        z = 0.63 * cos((i * pi) / 8);
      egg(p, i % 2 ? trim : 0xffadc8, x, 1.405, z, 0.106, 0.106, 0.106);
    }
  if (hat === 1) {
    egg(p, cloth, 0, 1.52, 0, 0.76, 0.29, 0.74);
    egg(p, 0x503342, 0, 1.4, -0.57, 0.59, 0.064, 0.39);
    egg(p, trim, 0, 1.55, -0.706, 0.115, 0.105, 0.04);
  }
  if (hat === 2)
    shape(
      p,
      cap,
      trim,
      0,
      kind === 1 ? 2.5 : 1.98,
      0,
      1,
      1,
      1,
      false,
    ).rotation.x = pi / 2;
  shape(p, box, 0x944a35, 0, 0.01, 0.55, 0.78, 0.54, 0.17);
  envelope(p, 0, 0.05, 0.657, 0.56);
  batchCourier(p);
  return p;
}
function envelope(p, x, y, z, s) {
  let g = group(p, x, y, z);
  g.scale.setScalar(s);
  shape(g, box, 0xfffae6, 0, 0, 0, 1.18, 0.75, 0.09, false);
  for (let k of [-1, 1])
    shape(
      g,
      box,
      0xc28666,
      k * 0.287,
      0.15,
      0.057,
      0.7,
      0.035,
      0.02,
      false,
    ).rotation.z = 0.59 * k;
  egg(g, 0xc74064, 0, -0.018, 0.077, 0.112, 0.112, 0.042);
  return g;
}

let player = courier(look),
  pos = player.position,
  yaw = 0,
  bank = 0,
  turnRate = 0,
  pan = 0,
  followYaw = 0,
  cameraDistance = 8.95,
  portraitAngle = pi,
  vel = new V();
let grounded = -1,
  transit = null,
  trailActive = false,
  stride = 0,
  fold = 0;
function home() {
  grounded = -1;
  transit = null;
  fold = 0;
  pos.set(0, 3, 10);
  vel.set(0, 0, 0);
  yaw = bank = turnRate = followYaw = pan = 0;
  panel(false);
}
home();
click("home", () => {
  home();
  if (trailActive) approach();
});
const gold = 0xffc558;
for (let [x, y, z] of [
  [0, 4, -9],
  [12, 6, -31],
  [34, 9, -46],
  [31, 5, -4],
  [0, 4, 23],
  [-26, 6, 4],
  [-19, 8, -39],
]) {
  let g = group(scene, x, y, z);
  rings.push(g);
  for (let radius of [3, 3.28])
    shape(
      g,
      new T.TorusGeometry(radius, radius === 3 ? 0.105 : 0.025, 8, 72),
      radius === 3 ? gold : 0xfff7c4,
      0,
      0,
      0,
      1,
      1,
      1,
      false,
    );
  const aura = add(g, new T.Sprite(haloMat));
  aura.scale.set(8, 8, 1);
  g.userData.aura = aura;
  const light = add(g, new T.Sprite(shineMat), 0, 0, -0.24);
  light.scale.set(3.9, 3.9, 1);
  g.userData.light = light;
  for (let j = 0; j < 12; j++)
    orb(
      g,
      0xfff6b0,
      3.28 * sin((j * pi) / 6),
      3.28 * cos((j * pi) / 6),
      0,
      0.09,
      0.16,
      0.09,
      false,
    );
  const jewels = g.children.filter((a) => a.geometry === ball);
  const trim = new T.InstancedMesh(smallBud, jewels[0].material, jewels.length);
  jewels.forEach((o, i) => {
    o.updateMatrix();
    trim.setMatrixAt(i, o.matrix);
    g.remove(o);
  });
  g.add(trim);
  envelope(g, 0, 0, 0, 1.42);
}
const path = Array.from({ length: 12 }, () =>
  shape(scene, smallBud, 0xffee99, 0, 0, 0, 0.075, 0.075, 0.075, false),
);
let lit = new Set(),
  ac,
  music = false;
function unlock() {
  ac ??= new AudioContext();
  ac.resume();
}
function note(f, delay = 0) {
  if (!ac) return;
  let o = ac.createOscillator(),
    g = ac.createGain(),
    t = ac.currentTime + delay;
  o.frequency.value = f;
  o.connect(g);
  g.connect(ac.destination);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(0.07, t + 0.08);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 3);
  o.start(t);
  o.stop(t + 3);
}
click("sound", () => {
  unlock();
  music = !music;
  $("sound").classList.toggle("on", music);
  if (music) note(440);
});
setInterval(() => {
  if (music) note([220, 330, 440, 494, 554, 659][Math.floor(r() * 6)]);
}, 1550);
const chapters = [
  [
    "Petal Reach",
    "Collect 3 letters",
    "Three envelopes slipped out of the post bag. Follow the gold sparks to catch them.",
    "I pressed the first blossom of spring inside this letter. I hope it reaches you still pink.",
    "#608ac6,#a2daf2 34%,#ffd9cb 60%,#dca5c9",
    [
      [0, 4, -9],
      [14, 5, -24],
      [-2, 6, -43],
    ],
  ],
  [
    "Mint Crossing",
    "Follow the route",
    "Visit the gold seals in order. The next one lights up as you fly through each seal.",
    "On the bridge today, the wind turned every leaf over at once. I wished you could see it.",
    "#327c89,#96e2ce 36%,#fff3d4 62%,#b5cfda",
    [
      [0, 5, -12],
      [-20, 8, -21],
      [-23, 11, -46],
      [8, 7, -64],
    ],
  ],
  [
    "Apricot Tide",
    "Catch drifting mail",
    "The envelopes are drifting sideways. Aim just ahead of each one or wait for it to come closer.",
    "We saved you a seat by the window. There is still a little jam left for tomorrow.",
    "#a66baa,#ffb593 36%,#ffe0ab 56%,#da8b99",
    [
      [0, 4, -14],
      [21, 9, -34],
      [-4, 13, -57],
      [-28, 7, -36],
      [-21, 10, 2],
    ],
  ],
  [
    "Starlit Ridge",
    "Climb the beacons",
    "Climb through six beacons in order. Hold Glide to rise and release it to float down.",
    "I kept the porch light on until the sky filled with stars. From up there did you see our house?",
    "#221942,#544980 36%,#cc97ca 62%,#70538f",
    [
      [0, 7, -14],
      [20, 13, -26],
      [35, 18, -40],
      [14, 11, -53],
      [-10, 17, -58],
      [-24, 7, -30],
    ],
  ],
  [
    "Homeward Dawn",
    "Deliver the last letter",
    "Find six moving seals, then bring the last letter home to the golden envelope.",
    "Your letter arrived today. I read it twice, then sat down at the kitchen table to write back.",
    "#674e9c,#f49fbd 34%,#ffdcac 58%,#af96ce",
    [
      [0, 5, -14],
      [28, 12, -23],
      [33, 16, -51],
      [-9, 10, -63],
      [-34, 14, -36],
      [-24, 8, 2],
      [0, 5, 10],
    ],
  ],
];
let level = 0,
  epoch = String(r()),
  completed = new Set(Array.isArray(saved.completed) ? saved.completed : []),
  burst = 0,
  cool = 0;
function persist() {
  try {
    let data = { ...saved, look, name, high: best, completed: [...completed] };
    if (!peer || leader) {
      // Keep remote names and connection IDs out of browser storage.
      const masked = new Map();
      const mask = (a) => {
        if (a.id === "home") return { ...a, n: "Courier" };
        if (!masked.has(a.id)) masked.set(a.id, masked.size + 1);
        const k = masked.get(a.id);
        return { ...a, id: "previous-" + k, n: "Guest " + k };
      };
      Object.assign(data, {
        level,
        lit: [...lit],
        receipts: receipts.map(mask),
        results: historyRows.map((list) => (list || []).map(mask)),
      });
    }
    localStorage.setItem(slot, JSON.stringify(data));
    saved = data;
  } catch {}
}
function refresh() {
  setProgress();
  let c = chapters[level];
  $("progress").textContent = lit.size + " / " + c[5].length;
  $("goal").textContent = level + 1 + " · " + c[0];
  let seq = level === 1 || level === 3;
  rings.forEach((g, i) => {
    g.visible = i < c[5].length && !lit.has(i);
    let available = seq
      ? i === lit.size
      : level !== 4 || i !== 6 || lit.size === 6;
    g.userData.active = available;
    g.children[0].material = available ? activeMat : inactiveMat;
    g.children.at(-1).visible = available;
  });
}
const activeMat = rings[0].children[0].material,
  inactiveMat = new T.MeshBasicMaterial({ color: 0xd986ad });
function loadLevel(n, found = [], session, restoring = false) {
  lastDelivery = -Infinity;
  pending = -1;
  if (!restoring) {
    receipts = [];
    historyRows[n] = [];
  } else
    receipts = found
      .filter((i) => Number.isInteger(i) && chapters[n][5][i])
      .map(
        (i) =>
          receipts.find((x) => x.i === i) || { i, id: "home", n: name, b: 0 },
      );
  if (editing) $("done").click();
  if (!chapters[n]) return;
  level = n;
  setSeason(n);
  sparkAge = 2;
  epoch = session || String(r());
  lit.clear();
  let c = chapters[n];
  for (let i of found) if (Number.isInteger(i) && c[5][i]) lit.add(i);
  $("book").hidden = true;
  home();
  clear();
  burst = cool = 0;
  document.body.style.background = "linear-gradient(" + c[4] + ")";
  scene.fog.color.set([0xffe7e2, 0xc2ece5, 0xffc39c, 0x594579, 0xffc6d2][n]);
  scene.children.find((x) => x.isHemisphereLight).intensity =
    n === 3 ? 0.92 : 1.65;
  sun.intensity = [3.0, 2.7, 3.1, 0.8, 2.6][n];
  skyBody.material.color.set(
    n === 3 ? 0xcddaff : n === 2 ? 0xffd2a0 : 0xffffff,
  );
  $("sky").style.opacity = n === 3 ? 0.65 : 1;
  for (const m of cloudMats)
    m.color.set([0xfffaff, 0xe8fff9, 0xffc4af, 0x998ac7, 0xffdaef][n]);
  lanternAura.opacity = [0, 0.1, 0.48, 0.92, 0.32][n];
  lanternAura.visible = lanternAura.opacity > 0;
  lantern.color.set(n === 3 ? 0xffe995 : 0xffcd94);
  shineMat.opacity = n === 3 ? 0.9 : 0.35;
  rim.intensity = n === 3 ? 0.94 : 1.2;
  fill.intensity = n === 3 ? 0.42 : 0.59;
  $("sky").classList.toggle("night", n === 3);
  c[5].forEach((v, i) => rings[i].position.set(...v));
  refresh();
  if (lit.size === c[5].length) journal();
  else toast(c[1]);
}
// Daily delivery: the same route for everyone each day. One scored completion per day.
const DAILY_URL = "/api/play/windbell/daily";
let dailyActive = false;
let dailyInfo = null;
async function refreshDaily() {
  if (location.protocol === "file:") return;
  try {
    const response = await fetch(DAILY_URL, { cache: "no-store" });
    if (!response.ok) {
      $("daily").hidden = true;
      return;
    }
    dailyInfo = await response.json();
  } catch {
    $("daily").hidden = true;
    return;
  }
  $("daily").hidden = false;
  $("dailyText").textContent = dailyInfo.attemptedToday
    ? "Scored today: " +
      dailyInfo.todayScore +
      " points. Streak: " +
      dailyInfo.streak +
      " day(s)."
    : "Today's route: " +
      chapters[dailyInfo.level][0] +
      ". Everyone flies it today. Streak: " +
      dailyInfo.streak +
      " day(s). Reach " +
      dailyInfo.rewardDays +
      " days for a stamp.";
  $("dailyStart").disabled = dailyInfo.attemptedToday || !!peer;
  $("dailyStart").textContent = dailyInfo.attemptedToday
    ? "Scored today"
    : "Start today's delivery";
}
click("dailyStart", () => {
  if (!dailyInfo || dailyInfo.attemptedToday || peer) return;
  dailyActive = true;
  loadLevel(dailyInfo.level);
  persist();
});
async function submitDaily(points) {
  dailyActive = false;
  try {
    const response = await fetch(DAILY_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ level, score: points }),
      cache: "no-store",
    });
    const data = await response.json();
    if (!response.ok) return toast(data.error || "Daily delivery not saved.");
    if (data.alreadyScored)
      return toast("Today's delivery was already scored.");
    toast(
      "Daily delivery saved: " +
        points +
        " points. Streak " +
        data.streak +
        "." +
        (data.reward ? " Stamp earned!" : ""),
    );
  } catch {
    toast("Could not save today's delivery. Check your connection.");
  }
}
// Points: a finished solo level credits any improvement over its previous best.
const SCORE_URL = "/api/play/windbell/score";
async function submitLevelScore(points) {
  if (location.protocol === "file:" || peer) return;
  try {
    const response = await fetch(SCORE_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ level, score: points }),
      cache: "no-store",
    });
    const data = await response.json();
    if (response.ok && data.credited > 0)
      toast(
        "+" +
          data.credited +
          " points" +
          (data.firstTime ? " · first delivery bonus!" : ""),
      );
  } catch {}
}
async function finishRun(points) {
  const wasDaily = dailyActive;
  await submitLevelScore(points);
  refreshWallet();
  if (wasDaily) await submitDaily(points);
}
// Wallet: the member's points and coins, and converting points to coins from inside the game.
const WALLET_URL = "/api/play/windbell/points";
async function refreshWallet() {
  if (location.protocol === "file:") return;
  try {
    const response = await fetch(WALLET_URL, { cache: "no-store" });
    if (!response.ok) {
      $("walletHint").textContent = "Sign in to see your wallet.";
      return;
    }
    const w = await response.json();
    const max = Math.max(
      0,
      Math.min(
        Math.floor(w.points / w.pointsPerCoin),
        w.maxPerDay - w.convertedToday,
      ),
    );
    $("walletPoints").textContent = "Available points: " + w.points;
    $("walletCoins").textContent = "Coins: " + w.coins;
    $("walletHint").textContent =
      w.convertedToday >= w.maxPerDay
        ? "Daily limit reached. Coin balance: " +
          w.coins +
          ". Play to earn more points."
        : max > 0
          ? "You can convert up to " + max + " coin(s) now."
          : "You need " + w.pointsPerCoin + " points for one coin.";
    $("convertCoins").max = Math.max(1, max);
  } catch {
    $("walletHint").textContent = "Could not load your wallet.";
  }
}
click("convertBtn", async () => {
  const coins = Math.floor(Number($("convertCoins").value));
  if (!(coins >= 1)) return toast("Enter a whole number of coins");
  try {
    const response = await fetch(WALLET_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ coins }),
      cache: "no-store",
    });
    const data = await response.json();
    toast(response.ok ? data.message : data.error);
  } catch {
    toast("Could not convert. Check your connection.");
  }
  refreshWallet();
});
click("walletBtn", () => {
  panel(false);
  $("book").hidden = true;
  $("walletPanel").hidden = false;
  refreshWallet();
});
click("walletClose", () => ($("walletPanel").hidden = true));
// Adventures: Letter Rush (90 seconds) and Wind Race (six rings, fastest time). Solo only.
const ADVENTURE_URL = "/api/play/windbell/adventure";
const RUSH_SECONDS = 90;
const RACE_RINGS = 6;
const RACE_POSITIONS = chapters[3][5];
let adventure = null;
let adventureScore = 0;
let adventureLetters = 0;
let adventureEnd = 0;
let adventureStart = 0;
let raceIndex = 0;
function setHud(progress, goal, points) {
  if ($("progress").textContent !== progress)
    $("progress").textContent = progress;
  if ($("goal").textContent !== goal) $("goal").textContent = goal;
  const pts = formatPoints(points) + " pts";
  if ($("points").textContent !== pts) $("points").textContent = pts;
}
function setRingActive(i, on) {
  const g = rings[i];
  g.userData.active = on;
  g.children[0].material = on ? activeMat : inactiveMat;
  g.children.at(-1).visible = on;
}
function placeRushRing(i) {
  const a = yaw + (r() - 0.5) * 1.4;
  const dist = 16 + r() * 14;
  rings[i].position.set(
    T.MathUtils.clamp(pos.x + sin(a) * dist, -58, 58),
    T.MathUtils.clamp(pos.y + (r() - 0.5) * 8, 3, 18),
    T.MathUtils.clamp(pos.z - cos(a) * dist, -80, 48),
  );
  rings[i].visible = true;
  setRingActive(i, true);
}
function startAdventure(mode) {
  if (peer) return toast("Adventures are solo only. Leave the room first.");

  dailyActive = false;
  adventure = mode;
  document.body.classList.add("show-score");
  adventureScore = 0;
  adventureLetters = 0;
  raceIndex = 0;
  home();
  clear();
  lastDelivery = -Infinity;
  burst = cool = 0;
  rings.forEach((g) => (g.visible = false));
  if (mode === "rush") {
    adventureEnd = performance.now() + RUSH_SECONDS * 1000;
    for (let i = 0; i < 5; i++) placeRushRing(i);
    toast("Letter Rush: deliver as many letters as you can in 90 seconds");
  } else {
    adventureStart = performance.now();
    for (let i = 0; i < RACE_RINGS; i++) {
      rings[i].position.set(...RACE_POSITIONS[i]);
      rings[i].visible = true;
      setRingActive(i, i === 0);
    }
    toast("Wind Race: fly through the six rings as fast as you can");
  }
  tickAdventure(performance.now());
}
function tickAdventure(now) {
  if (!adventure) return;
  if (adventure === "rush") {
    const left = Math.max(0, Math.ceil((adventureEnd - now) / 1000));
    setHud(
      adventureLetters + (adventureLetters === 1 ? " letter" : " letters"),
      "Letter Rush · " + left + "s left",
      adventureScore,
    );
    if (now >= adventureEnd) endAdventure();
  } else {
    const secs = Math.floor((now - adventureStart) / 1000);
    setHud(raceIndex + " / " + RACE_RINGS, "Wind Race · " + secs + "s", 0);
  }
}
function adventureCollect(i) {
  if (!rings[i]?.visible || !rings[i].userData.active) return;
  if (adventure === "rush") {
    adventureLetters++;
    adventureScore += 50;
    note(880);
    toast("Letter delivered · +50 pts");
    placeRushRing(i);
    return;
  }
  if (i !== raceIndex) return;
  rings[i].visible = false;
  setRingActive(i, false);
  raceIndex++;
  note(784);
  if (raceIndex === RACE_RINGS) {
    const seconds = (performance.now() - adventureStart) / 1000;
    adventureScore = Math.round(Math.max(100, 1000 - 10 * seconds));
    endAdventure();
    return;
  }
  setRingActive(raceIndex, true);
  toast(RACE_RINGS - raceIndex + " to go");
}
const offline = location.protocol === "file:";
function showResult(title, points, detail) {
  resultId++;
  clear();
  vel.set(0, 0, 0);
  $("resultTitle").textContent = title;
  $("resultPoints").textContent = points + " pts";
  $("resultDetail").textContent = detail;
  $("credit").textContent = "";
  $("result").showModal();
}
click("dismissResult", () => $("result").close());
function restoreJourney() {
  adventure = null;
  document.body.classList.remove("show-score");
  home();
  clear();
  burst = cool = 0;
  chapters[level][5].forEach((v, i) => rings[i].position.set(...v));
  refresh();
}
function readBest(mode) {
  try {
    return Number(localStorage.getItem(slot + "." + mode)) || 0;
  } catch {
    return 0;
  }
}
let resultId = 0;
async function endAdventure() {
  const mode = adventure,
    points = adventureScore;
  const seconds = ((performance.now() - adventureStart) / 1000).toFixed(1);
  restoreJourney();
  showResult(
    mode === "rush" ? "Letter Rush" : "Wind Race",
    points,
    mode === "rush"
      ? adventureLetters +
          (adventureLetters === 1 ? " letter" : " letters") +
          " delivered in 90 seconds"
      : "Six rings in " + seconds + " s",
  );
  try {
    localStorage.setItem(
      slot + "." + mode,
      String(Math.max(points, readBest(mode))),
    );
  } catch {}
  const id = resultId;
  if (offline || !points) return;
  $("credit").textContent = "Saving score…";
  try {
    const response = await fetch(ADVENTURE_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mode, score: points }),
      cache: "no-store",
    });
    const data = await response.json();
    if (id !== resultId) return;
    $("credit").textContent = response.ok
      ? "Wallet +" +
        data.credited +
        " points" +
        (data.firstTime ? " · First adventure bonus" : "")
      : data.error || "Score saved on this device only.";
    if (response.ok) refreshWallet();
  } catch {
    if (id === resultId)
      $("credit").textContent = "Could not reach the wallet.";
  }
}
function showBests(bests = {}) {
  for (const mode of ["rush", "race"]) {
    const best = Math.max(readBest(mode), bests[mode] || 0);
    $(mode + "Best").textContent = best ? "Best · " + best + " pts" : "";
  }
  $("trailBest").textContent =
    stage === 5
      ? "Completed · 500 pts"
      : stage || carrying
        ? "Continue · " + stage + "/5 lit"
        : "";
}
function openGames() {
  panel(false);
  clear();
  const blocked = !!peer || dailyActive;
  $("availability").textContent = peer
    ? "Leave your team to play a solo adventure."
    : dailyActive
      ? "Finish today's delivery to start a solo adventure."
      : offline
        ? "Play offline. Scores stay on this device."
        : "Choose a game. Your journey is saved.";
  for (const id of ["rush", "race", "trailMap"]) $(id).disabled = blocked;
  showBests();
  $("games").showModal();
  if (!offline)
    fetch(ADVENTURE_URL, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : {}))
      .then((data) => showBests(data.bests))
      .catch(() => {});
}
for (const mode of ["rush", "race"])
  click(mode, () => {
    $("games").close();
    startAdventure(mode);
  });
click("closeGames", () => $("games").close());
click("journey", () => {
  $("games").close();
  journal(true);
});
click("advance", () => $("next").click());
// Adventures list, shown expanded in the journal (like the team lobby).
async function renderAdventures() {
  const box = $("adventures");
  if (!box || location.protocol === "file:") return;
  let bests = {};
  try {
    const res = await fetch(ADVENTURE_URL, { cache: "no-store" });
    if (res.ok) bests = (await res.json()).bests || {};
  } catch {}
  box.replaceChildren();
  const heading = document.createElement("small");
  heading.textContent = "Adventures";
  box.append(heading);
  const list = document.createElement("ul");
  list.className = "adventure-list";
  const items = [
    ["rush", "Letter Rush", "Deliver as many letters as you can in 90 seconds. 50 points per letter."],
    ["race", "Wind Race", "Fly through six rings in order. A faster time earns more points."],
  ];
  for (const [mode, name, detail] of items) {
    const li = document.createElement("li");
    li.className = "adventure-card";
    const head = document.createElement("div");
    head.className = "adventure-head";
    const title = document.createElement("strong");
    title.textContent = name;
    const best = document.createElement("span");
    best.className = "adventure-best";
    best.textContent = bests[mode] != null ? "Best " + bests[mode] : "Not played yet";
    head.append(title, best);
    const text = document.createElement("p");
    text.textContent = detail;
    const play = document.createElement("button");
    play.textContent = "Play " + name;
    play.disabled = !!peer;
    play.onclick = () => startAdventure(mode);
    li.append(head, text, play);
    list.append(li);
  }
  box.append(list);
}
function journal(map = false) {
  if (trailActive) return openTrail();
  if (adventure) return toast("Finish the adventure first");
  refreshDaily();
  renderAdventures();

  if (editing) $("done").click();
  panel(false);
  clear();
  $("book").hidden = false;
  burst = 0;
  vel.set(0, 0, 0);
  $("book").classList.remove("results");
  $("next").hidden = $("journalLink").hidden = false;
  $("book").scrollTop = 0;
  $("summary").hidden = true;
  $("routes").hidden = false;
  $("journalLink").textContent = "View scoreboard";
  $("heading").textContent = "SoulNest · Sky post";
  const c = chapters[level],
    done = lit.size === c[5].length,
    guest = peer && !leader;
  $("chapter").textContent = done ? "A letter for you" : c[0];
  $("story").textContent = done
    ? level === 4
      ? "The post has arrived. Your journey is complete."
      : "Delivery complete at " + c[0] + "."
    : c[2];
  $("letter").hidden = true;
  $("letter").textContent = c[3];
  if (done && !map) {
    tab = "people";
    displayResults();
  } else $("chapter").textContent = "Journey map";
  $("routes").replaceChildren();
  chapters.forEach(([title], i) => {
    const b = document.createElement("button");
    const locked = i > 0 && !completed.has(i - 1) && i !== level;
    b.disabled = !!guest || locked;
    b.className = i === level ? "active" : "";
    b.innerHTML =
      "0" +
      (i + 1) +
      "　" +
      title +
      "<i>" +
      (locked
        ? "Locked"
        : completed.has(i)
          ? "✓ Delivered"
          : i === level
            ? "In flight"
            : "Fly") +
      "</i>";
    b.onclick = () => {
      if (i === level && !done) $("book").hidden = true;
      else {
        dailyActive = false;
        loadLevel(i);
        persist();
      }
    };
    $("routes").append(b);
  });
  $("next").textContent = guest
    ? "Keep flying · Host chooses route"
    : !done
      ? "Continue flight"
      : level === 4
        ? "Fly again"
        : "Next level · " + chapters[level + 1][0];
  $("next").onclick = () => {
    if (guest || !done) $("book").hidden = true;
    else {
      if (level === 4) historyRows = [];
      dailyActive = false;
      loadLevel((level + 1) % 5);
      persist();
    }
  };
}
// Only the room host awards points. Each receipt corresponds to a unique seal.
let receipts = [],
  historyRows = [],
  lastDelivery = -Infinity,
  tab = "people",
  pending = -1;
let best = Array.from({ length: 5 }, (_, i) => Number(saved.high?.[i]) || 0);
const scoreOf = (list) => list.reduce((sum, item) => sum + 100 + item.b, 0);
const formatPoints = (n) => n.toLocaleString("en-US");
const label = (s) => String(s || "Courier").slice(0, 18);
function clean(list, n) {
  const ids = new Set(),
    rows = [];
  if (!Array.isArray(list)) return rows;
  for (const a of list.slice(0, 7)) {
    if (!Number.isInteger(a?.i) || !chapters[n]?.[5][a.i] || ids.has(a.i))
      continue;
    ids.add(a.i);
    rows.push({
      i: a.i,
      id: String(a.id || "home").slice(0, 80),
      n: label(a.n),
      b: a.b === 25 ? 25 : 0,
    });
  }
  return rows;
}
function restoreRun() {
  historyRows = chapters.map((_, i) => clean(saved.results?.[i], i));
  receipts = clean(saved.receipts, saved.level);
}
function setProgress() {
  $("points").textContent = formatPoints(scoreOf(receipts)) + " pts";
  $("score").title = "Open journal and scoreboard";
}
function summarize(done) {
  const final = done && level === 4;
  const sets = chapters.map((c, i) =>
    i === level ? receipts : historyRows[i] || [],
  );
  const all = sets.flat(),
    rows = final ? all : receipts;
  const total = scoreOf(rows);
  $("scope").textContent = final
    ? "Journey total"
    : "Level " + (level + 1) + " score";
  $("total").textContent = formatPoints(total);
  $("record").textContent = final
    ? sets.filter((s, i) => s.length === chapters[i][5].length).length +
      " of 5 levels delivered"
    : done
      ? "Journey · " + formatPoints(scoreOf(all)) + " pts"
      : "In flight";
  $("tally").replaceChildren();
  for (const [v, t] of [
    [rows.length, "Letters"],
    ["+" + rows.reduce((a, x) => a + x.b, 0), "Bonus"],
    [
      formatPoints(final ? best.reduce((a, b) => a + b, 0) : best[level]),
      final ? "Best total" : "Level best",
    ],
  ]) {
    const s = document.createElement("span"),
      b = document.createElement("b");
    b.textContent = v;
    s.append(b, t);
    $("tally").append(s);
  }
  const people = new Map();
  const self = peer && !leader ? peer.id : "home";
  const add = (id, n) => {
    if (!people.has(id)) people.set(id, { id, n, count: 0, pts: 0 });
  };
  add(self, name);
  for (let [id, p] of others)
    add(!leader && peers.has(id) ? "home" : id, p.nickname);
  for (const a of rows) {
    add(a.id, a.n);
    const p = people.get(a.id);
    p.count++;
    p.pts += 100 + a.b;
  }
  const ranked = [...people.values()].sort(
    (a, b) => b.pts - a.pts || a.id.localeCompare(b.id),
  );
  const levels = tab === "levels",
    letter = tab === "note";
  $("noteBox").hidden = !letter;
  $("tableBox").hidden = letter;
  $("noteTab").hidden = !done;
  $("letter").hidden = !letter;
  for (let key of ["people", "levels", "note"])
    $(key + "Tab").setAttribute("aria-pressed", String(tab === key));
  function row(host, values, me = false) {
    const tr = document.createElement("tr");
    tr.classList.toggle("me", me);
    values.forEach((value) => {
      const cell = document.createElement(host === "labels" ? "th" : "td");
      cell.textContent = value;
      tr.append(cell);
    });
    $(host).append(tr);
  }
  $("labels").replaceChildren();
  $("lines").replaceChildren();
  row("labels", [levels ? "Route" : "Courier", "Letters", "Points"]);
  if (levels)
    chapters.forEach((c, i) =>
      row(
        "lines",
        [
          i + 1 + " · " + c[0],
          sets[i].length + " / " + c[5].length,
          sets[i].length ? formatPoints(scoreOf(sets[i])) : "—",
        ],
        i === level,
      ),
    );
  else
    ranked.forEach((p) =>
      row(
        "lines",
        [
          1 +
            ranked.findIndex((x) => x.pts === p.pts) +
            "  " +
            label(p.n) +
            (p.id === self ? " (you)" : ""),
          p.count,
          formatPoints(p.pts),
        ],
        p.id === self,
      ),
    );
  $("scoring").textContent = final
    ? "Best total combines your highest score in each level on this device."
    : "100 pts per letter. Collect another within 12 seconds for +25 pts.";
}
function displayResults() {
  const done = lit.size === chapters[level][5].length;
  $("book").classList.add("results");
  $("journalLink").hidden = false;
  $("next").hidden = !done || !!(peer && !leader);
  if (!$("next").hidden)
    $("next").textContent =
      level === 4 ? "Fly again" : "Next level · " + chapters[level + 1][0];
  $("summary").hidden = false;
  $("routes").hidden = true;

  $("heading").textContent = done
    ? level === 4
      ? "SoulNest · Sky post"
      : "Level " + (level + 1) + " complete"
    : "SoulNest · Sky post";
  $("chapter").textContent =
    done && level === 4
      ? "Journey scoreboard"
      : chapters[level][0] + " results";
  summarize(done);
  $("book").scrollTop = 0;
}
for (const key of ["people", "levels", "note"])
  click(key + "Tab", () => {
    tab = key;
    displayResults();
  });
click("journalLink", () => {
  if ($("summary").hidden) {
    tab = "people";
    displayResults();
  } else journal(true);
});
function commitArrival(a, remote = false) {
  if (lit.has(a.i) || !rings[a.i]?.visible || !rings[a.i].userData.active)
    return;
  deliveryGlow(a.i);
  receipts.push(a);
  lit.add(a.i);
  pending = -1;
  if (remote) lastDelivery = performance.now();
  refresh();
  [523, 659, 784].forEach((f, j) => note(f, j * 0.14));
  if (lit.size === chapters[level][5].length) {
    completed.add(level);
    best[level] = Math.max(best[level], scoreOf(receipts));
    historyRows[level] = receipts.slice();
    finishRun(scoreOf(receipts));
    note(1046, 0.6);
    if (level === 4)
      [784, 988, 1175, 1568].forEach((f, i) => note(f, 1 + i * 0.18));
    journal();
  } else {
    toast(
      "✦  " +
        label(a.n) +
        "  +" +
        (100 + a.b) +
        " pts" +
        (a.b ? " · Quick delivery" : ""),
    );
    if (!$("book").hidden && !$("summary").hidden) displayResults();
  }
  persist();
  if (!remote && leader && peers.size) send({ ...state(), id: peer.id });
}
function light(i, id = "home", who = name) {
  if (adventure) return adventureCollect(i);
  if (lit.has(i) || !rings[i]?.visible || !rings[i].userData.active) return;
  if (peer && !leader) {
    if (epoch !== "waiting" && pending !== i && peers.size) {
      pending = i;
      send({ type: "collect", i, epoch, name });
    }
    return;
  }
  const now = performance.now(),
    bonus = now - lastDelivery <= 12000 ? 25 : 0;
  lastDelivery = now;
  commitArrival({ i, id, n: label(who), b: bonus });
}
const controls = ["kind", "gender", "outfit", "hat", "tone"];
function dress() {
  let old = player;
  player = courier(look);
  player.position.copy(old.position);
  pos = player.position;
  removeCourier(old);
  $("toneLabel").hidden = look[0] !== 0;
  Array.from($("swatches").children).forEach((b, i) =>
    b.classList.toggle("chosen", look[5] === i),
  );
}
controls.forEach((id, i) => {
  $(id).selectedIndex = look[i];
  $(id).onchange = () => {
    look[i] = $(id).selectedIndex;
    dress();
  };
});
palette.forEach((c, i) => {
  let b = document.createElement("button");
  b.style.background = "#" + c.toString(16).padStart(6, "0");
  b.title = ["Rose", "Mint", "Lilac", "Ocean", "Apricot", "Berry", "Honey"][i];
  b.onclick = () => {
    look[5] = i;
    dress();
  };
  $("swatches").append(b);
});
click("wardrobe", () => {
  editing = true;
  front = true;
  portraitAngle = pi;
  clear();
  panel(false);
  $("book").hidden = true;
  document.body.classList.add("editing");
  $("closet").hidden = false;
  dress();
});
click("turnAround", () => (front = !front));
click("done", () => {
  editing = false;
  document.body.classList.remove("editing");
  $("closet").hidden = true;
  cam.clearViewOffset();
  persist();
});
click("shutBook", () => ($("book").hidden = true));
click("score", () => {
  if (trailActive)
    return showResult(
      stage === 5 ? "Lantern Keeper" : "Lantern Trail",
      stage * 100,
      stage + " of 5 beacons lit",
    );
  if (adventure) return toast("Finish the adventure first");
  journal();
  tab = "people";
  displayResults();
});
click("brand", () => journal(true));
function speed() {
  if (cool <= 0 && !editing && $("book").hidden) {
    burst = 1.3;
    cool = 5;
    note(740);
  }
}
click("boost", speed);
const dust = new T.BufferGeometry(),
  coords = [];
for (let i = 0; i < 1050; i++)
  coords.push(r() * 160 - 80, r() * 70 - 5, r() * 170 - 95);
dust.setAttribute("position", new T.Float32BufferAttribute(coords, 3));
// The star field follows the camera, keeping the horizon still as the courier climbs.
const starPositions = [];
for (let i = 0; i < 950; i++) {
  const azimuth = i * 2.39996,
    altitude = rnd() * 0.95;
  starPositions.push(
    190 * cos(azimuth) * cos(altitude),
    190 * sin(altitude),
    190 * sin(azimuth) * cos(altitude),
  );
}
const stars = new T.Points(
  new T.BufferGeometry().setAttribute(
    "position",
    new T.Float32BufferAttribute(starPositions, 3),
  ),
  new T.PointsMaterial({
    map: glow,
    depthWrite: false,
    size: 1.35,
    transparent: true,
    fog: false,
    color: 0xfff5dd,
  }),
);
scene.add(stars);
const specks = new T.Points(
  dust,
  new T.PointsMaterial({
    map: glow,
    depthWrite: false,
    size: 0.29,
    color: 0xfff4bf,
    transparent: true,
    opacity: 0.86,
  }),
);
scene.add(specks);
const keys = {};
let shiftStart = null;
onkeydown = (e) => {
  if (document.querySelector("dialog[open]") || !$("walletPanel").hidden)
    return;
  if (e.key === "Escape") {
    if (editing) $("done").click();
    $("book").hidden = true;
    panel(false);
    document.activeElement.blur();
    return;
  }
  if (editing || !$("book").hidden || e.target.tagName === "INPUT") return;
  if (e.code === "ShiftLeft" || e.code === "ShiftRight") {
    if (!e.repeat && grounded < 0 && !transit && shiftStart === null)
      shiftStart = performance.now();
    return;
  }
  if (e.code === "KeyL" && !e.repeat) land();
  if (e.code === "KeyE") speed();
  if (e.key === "Enter" && e.target.tagName === "BUTTON") return;
  if (e.key === "Enter") {
    e.preventDefault();
    $("chat").click();
    return;
  }
  if (e.code === "Space") {
    e.preventDefault();
    if (grounded >= 0) takeOff();
  }
  keys[e.code] = 1;
};
onkeyup = (e) => {
  delete keys[e.code];
  if (
    (e.code === "ShiftLeft" || e.code === "ShiftRight") &&
    shiftStart !== null &&
    !e.shiftKey
  ) {
    const tap = performance.now() - shiftStart < 235;
    shiftStart = null;
    if (tap && grounded < 0 && !transit) land();
  }
};
let turn = 0,
  forward = 0,
  drag = null;
function clear() {
  shiftStart = null;
  turn = forward = 0;
  Object.keys(keys).forEach((k) => delete keys[k]);
  $("stick").style.transform = "";
  drag = null;
}
onblur = clear;
$("pad").onpointerdown = (e) => {
  $("pad").setPointerCapture(e.pointerId);
  joystick(e);
};
function joystick(e) {
  let m = $("pad").getBoundingClientRect(),
    x = e.clientX - m.left - 52,
    y = e.clientY - m.top - 52,
    d = Math.max(35, Math.hypot(x, y));
  turn = x / d;
  forward = -y / d;
  $("stick").style.transform =
    "translate(" + turn * 35 + "px," + -forward * 35 + "px)";
}
$("pad").onpointermove = (e) => {
  if ($("pad").hasPointerCapture(e.pointerId)) joystick(e);
};
$("pad").onlostpointercapture = () => {
  turn = forward = 0;
  $("stick").style.transform = "";
};
$("fly").onpointerdown = (e) => {
  $("fly").setPointerCapture(e.pointerId);
  if (grounded >= 0) takeOff();
  keys.glide = 1;
};
$("fly").onlostpointercapture = () => delete keys.glide;
$("world").onpointerdown = (e) => {
  panel(false);
  drag = e.clientX;
  $("world").setPointerCapture(e.pointerId);
};
$("world").onpointermove = (e) => {
  if (drag !== null) {
    pan -= (e.clientX - drag) * 0.006;
    drag = e.clientX;
  }
};
$("world").onlostpointercapture = () => (drag = null);
addEventListener("pointerdown", unlock, { once: true });
let peer,
  room = "",
  leader = false,
  stream,
  muted = false,
  joining = false;
let peers = new Map(),
  others = new Map(),
  out = new Map(),
  incoming = new Map();
const randomCode = () =>
  Array.from(
    crypto.getRandomValues(new Uint8Array(8)),
    (x) => "abcdefghjkmnpqrstuvwxyz23456789"[x % 31],
  ).join("");
let name = String(saved.name || "Courier " + Math.floor(r() * 900 + 100)).slice(
  0,
  18,
);
$("nick").value = name;
click("save", () => {
  name = $("nick").value.trim() || name;
  $("nick").value = name;
  persist();
  toast("Flying as " + name);
});
function log(text) {
  let line = document.createElement("div");
  line.textContent = text;
  $("log").append(line);
  if ($("log").children.length > 60) $("log").firstChild.remove();
  $("log").scrollTop = 1e6;
  if ($("panel").hidden) toast(text.slice(0, 40));
}
function status(s) {
  $("status").textContent =
    s || "Room " + room + " · " + (others.size + 1) + " / 4 flying";
  $("count").textContent = room ? String(others.size + 1) : "Invite";
  $("leave").hidden = !peer;
  $("join").hidden = !!peer;
  $("host").textContent = room ? "Copy code" : "Create room";
  $("host").disabled = joining;
}
function send(data, except) {
  for (let [id, c] of peers) if (c.open && id !== except) c.send(data);
}
function state() {
  return {
    type: "fly",
    onFoot: grounded >= 0,
    step: stride,
    pace: vel.length(),
    level,
    epoch,
    look,
    name,
    x: pos.x,
    y: pos.y,
    z: pos.z,
    a: yaw,
    ...(leader
      ? {
          receipts,
          results: historyRows,
          bonusLeft: Math.max(0, 12000 - performance.now() + lastDelivery),
        }
      : {}),
  };
}
function forget(id) {
  let p = others.get(id);
  if (p) {
    p.tag.remove();
    removeCourier(p.obj);
    others.delete(id);
  }
  out.get(id)?.close();
  out.delete(id);
  incoming.get(id)?.close();
  incoming.delete(id);
  status();
}
function receive(d) {
  let id = d.id;
  if (!peer || id === peer.id || typeof id !== "string") return;
  if (d.type === "gone") {
    forget(id);
    return;
  }
  if (d.type === "chat") {
    log(String(d.name).slice(0, 18) + " · " + String(d.text).slice(0, 200));
    return;
  }
  if (d.type !== "fly" || ![d.x, d.y, d.z, d.a].every(Number.isFinite)) return;
  if (
    !leader &&
    peers.has(id) &&
    epoch !== d.epoch &&
    Number.isInteger(d.level) &&
    chapters[d.level] &&
    typeof d.epoch === "string"
  ) {
    historyRows = chapters.map((_, n) => clean(d.results?.[n], n));
    loadLevel(d.level, [], d.epoch);
  }
  if (epoch !== d.epoch || level !== d.level) return;
  const style = valid(d.look),
    sig = style.join();
  let p = others.get(id);
  if (p && p.sig !== sig) {
    removeCourier(p.obj);
    p.obj = courier(style);
    p.sig = sig;
  }
  if (!p) {
    if (others.size >= 3) return;
    let tag = document.createElement("span");
    $("tags").append(tag);
    p = { tag, sig, obj: courier(style), target: new V() };
    others.set(id, p);
    status();
    p.readyAt = performance.now() + 800;
  }
  p.nickname = label(d.name);
  p.target.set(d.x, d.y, d.z);
  p.obj.userData.facing = -d.a;
  p.obj.userData.gait = [
    d.onFoot === true ? 1 : 0,
    Number.isFinite(d.step) ? d.step : 0,
    Number.isFinite(d.pace) ? Math.max(0, d.pace) : 0,
  ];
  p.tag.textContent =
    String(d.name).slice(0, 18) +
    [" · she/her", " · he/him", " · they/them", ""][style[1]];
  if (
    !leader &&
    peers.has(id) &&
    Array.isArray(d.receipts) &&
    d.receipts.length > lit.size
  ) {
    for (const a of clean(d.receipts, level)) commitArrival(a, true);
    lastDelivery =
      performance.now() -
      12000 +
      Math.max(0, Math.min(12000, Number(d.bonusLeft) || 0));
  }
}
function wire(c) {
  let current = peer;
  c.on("open", () => {
    if (current !== peer || (leader && peers.size >= 3)) {
      c.close();
      return;
    }
    if (!leader) epoch = "waiting";
    peers.set(c.peer, c);
    joining = false;
    status();
    send({ ...state(), id: peer.id });
  });
  c.on("data", (d) => {
    if (
      current === peer &&
      peers.get(c.peer) === c &&
      leader &&
      d?.type === "collect"
    ) {
      if (epoch === d.epoch && Number.isInteger(d.i))
        light(d.i, c.peer, d.name);
      return;
    }
    if (
      current !== peer ||
      !peers.has(c.peer) ||
      !d ||
      !["chat", "fly", "gone"].includes(d.type)
    )
      return;
    if (leader) {
      if (d.type === "gone") return;
      d.id = c.peer;
      send(d, c.peer);
    }
    receive(d);
  });
  c.on("close", () => {
    if (current !== peer) return;
    if (!leader) return leave("Room closed or full.");
    peers.delete(c.peer);
    forget(c.peer);
    send({ type: "gone", id: c.peer });
  });
  c.on("error", () => {
    if (current === peer && !leader) leave("Could not join this room.");
  });
}
function leave(s = "Solo flight") {
  let wasGuest = !leader;
  let old = peer;
  peer = null;
  room = "";
  joining = false;
  old?.destroy();
  peers.clear();
  for (let id of [...others.keys()]) forget(id);
  stopMic();
  $("log").replaceChildren();
  $("linkText").hidden = true;
  if (wasGuest) resumeSolo();
  status(s);
  if (location.hash) location.hash = "";
  heartbeat();
  toast(s);
}
click("leave", () => leave());
function start(code) {
  if (trailActive || adventure)
    return toast("Exit the adventure to join a room");
  if (peer) return;
  leader = !code;
  let key = code || randomCode();
  joining = true;
  let current = (peer = new Peer(
    leader ? "soulnest-sky-v2-" + key : undefined,
    {
      debug: 0,
    },
  ));
  status("Connecting…");
  setTimeout(() => {
    if (current === peer && joining) leave("Connection timed out. Try again.");
  }, 16000);
  current.on("open", () => {
    if (peer !== current) return;
    room = key;
    heartbeat();
    if (leader) {
      joining = false;
      status();
      toast("Room ready · Copy invite");
    } else wire(peer.connect("soulnest-sky-v2-" + key, { reliable: true }));
  });
  current.on("connection", (c) => {
    if (leader && current === peer) wire(c);
    else c.on("open", () => c.close());
  });
  current.on("error", (e) => {
    if (peer === current && (joining || current.destroyed))
      leave(
        e.type === "peer-unavailable"
          ? "Room unavailable. Check the code."
          : "Room service unavailable. Try again.",
      );
  });
  current.on("call", (c) => {
    if (current !== peer || !others.has(c.peer) || incoming.has(c.peer)) return;
    incoming.set(c.peer, c);
    let a = new Audio();
    a.muted = muted;
    c.audio = a;
    c.on("stream", (s) => {
      a.srcObject = s;
      a.play().catch(() => {
        toast("Tap to hear friends");
        addEventListener("pointerdown", () => a.play(), { once: true });
      });
    });
    c.on("close", () => {
      a.pause();
      a.srcObject = null;
      incoming.delete(c.peer);
    });
    c.answer();
  });
}
click("host", async () => {
  if (!room) return start();
  try {
    await navigator.clipboard.writeText(room);
    toast("Team code copied");
  } catch {
    $("linkText").hidden = false;
    $("linkText").style.cssText = "user-select:text;overflow-wrap:anywhere";
    $("linkText").textContent = room;
  }
});
// Team lobby: the server keeps a list of teams and players. A team is removed after 5 minutes without a heartbeat.
const LOBBY_URL = "/api/play/windbell/presence";
const liveLobby = location.protocol !== "file:";
async function heartbeat() {
  if (!liveLobby) return;
  try {
    await fetch(LOBBY_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        roomCode: room || null,
        isHost: !!room && leader,
      }),
      cache: "no-store",
    });
  } catch {}
}
function lobbyLine(text) {
  let li = document.createElement("li");
  li.textContent = text;
  return li;
}
async function refreshLobby() {
  if (!liveLobby) return;
  let data;
  try {
    let response = await fetch(LOBBY_URL, { cache: "no-store" });
    if (!response.ok) return;
    data = await response.json();
  } catch {
    return;
  }
  let teams = $("teams"),
    players = $("players");
  teams.replaceChildren();
  for (let team of data.teams) {
    let li = document.createElement("li"),
      label = document.createElement("span"),
      button = document.createElement("button");
    label.textContent = team.host + " · " + team.seats + "/" + data.teamSize;
    button.textContent = team.code === room ? "Yours" : "Join";
    button.disabled = !!room || team.seats >= data.teamSize;
    button.onclick = () => start(team.code);
    li.append(label, button);
    teams.append(li);
  }
  if (data.teams.length === 0)
    teams.append(lobbyLine("No teams right now. Create one."));
  players.replaceChildren();
  for (let p of data.players)
    players.append(
      lobbyLine(
        p.name +
          (p.isMe ? " (you)" : "") +
          (p.inTeam ? " · in a team" : " · solo"),
      ),
    );
  if (data.players.length === 0)
    players.append(lobbyLine("Nobody flying yet."));
}
heartbeat();
refreshLobby();
setInterval(heartbeat, 60000);
setInterval(refreshLobby, 15000);
$("join").onsubmit = (e) => {
  e.preventDefault();
  let k = $("code").value.toLowerCase().trim();
  if (/^[a-z0-9]{8}$/.test(k)) start(k);
  else toast("Enter an eight-character code");
};
if (/^#[a-z0-9]{8}$/.test(location.hash)) {
  $("code").value = location.hash.slice(1);
  panel(true);
  $("status").textContent = "You have an invite. Select Join to connect.";
}
$("send").onsubmit = (e) => {
  e.preventDefault();
  let text = $("message").value.trim();
  if (!text) return;
  if (!peers.size) return toast("Invite a friend to chat first");
  send({ type: "chat", text, name, id: peer.id });
  log("You · " + text);
  $("message").value = "";
};
function call(id) {
  if (!stream || out.has(id) || performance.now() < others.get(id).readyAt)
    return;
  let c = peer.call(id, stream);
  if (!c) return;
  out.set(id, c);
  c.on("close", () => out.delete(id));
}
function stopMic() {
  stream?.getTracks().forEach((t) => t.stop());
  stream = null;
  out.forEach((c) => c.close());
  out.clear();
  icon($("mic"), "off");
  $("mic").classList.remove("on");
  $("mic").title = "Microphone off";
}
click("mic", async () => {
  if (stream) return stopMic();
  if (!room || joining) {
    panel(true);
    return toast("Join or create a room first");
  }
  let current = peer;
  $("mic").disabled = true;
  try {
    let s = await navigator.mediaDevices.getUserMedia({ audio: true });
    if (current !== peer) {
      s.getTracks().forEach((t) => t.stop());
      return;
    }
    stream = s;
    icon($("mic"), "mic");
    $("mic").classList.add("on");
    $("mic").title = "Microphone live";
    toast("Microphone live");
    others.forEach((_, id) => call(id));
  } catch {
    toast("Microphone unavailable. Check permissions.");
  } finally {
    $("mic").disabled = false;
  }
});
click("mute", () => {
  muted = !muted;
  incoming.forEach((c) => (c.audio.muted = muted));
  $("mute").textContent = muted
    ? "Unmute incoming voice"
    : "Mute incoming voice";
});
setInterval(() => {
  if (peer && peers.size) {
    send({ ...state(), id: peer.id });
    for (let id of others.keys()) call(id);
  }
}, 100);
// Age-based samples prevent a high refresh rate from shortening the wing trails.
const wakeMat = new T.MeshBasicMaterial({
  vertexColors: true,
  side: T.DoubleSide,
  transparent: true,
  depthWrite: false,
  blending: T.AdditiveBlending,
});
const wakes = [-1, 1].map((k) => {
  const geometry = new T.PlaneGeometry(1, 1, 1, 22);
  const colors = [];
  for (let j = 0; j <= 22; j++) {
    const f = (1 - j / 22) ** 1.5;
    colors.push(f, f * 0.65, f * 0.23, f, f * 0.9, f * 0.53);
  }
  geometry.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  const mesh = add(scene, new T.Mesh(geometry, wakeMat));
  mesh.frustumCulled = false;
  return {
    mesh,
    k,
    tip: new V(),
    track: Array.from({ length: 23 }, () => new V()),
    position: geometry.attributes.position,
    age: 0,
    active: false,
  };
});
function wingWake(dt) {
  const speed = vel.length();
  wakeMat.opacity = burst > 0 ? 0.95 : 0.6;
  for (const w of wakes) {
    const show =
      !reduced.matches &&
      grounded < 0 &&
      speed > 3.5 &&
      quality !== "light" &&
      $("book").hidden;
    w.mesh.visible = show;
    if (!show) {
      w.active = false;
      continue;
    }
    const wing = player.getObjectByName("wing" + w.k);
    const outer = wing.children[0].children[0];
    w.tip.set(1, 0.16, 0);
    outer.localToWorld(w.tip);
    if (!w.active || w.track[0].distanceToSquared(w.tip) > 6) {
      w.track.forEach((v) => v.copy(w.tip));
      w.active = true;
    }
    w.age += dt;
    const step = burst > 0 ? 0.018 : 0.014;
    while (w.age >= step) {
      w.age -= step;
      w.track.unshift(
        w.track
          .pop()
          .copy(w.tip)
          .lerp(w.track[0], Math.min(1, w.age / Math.max(0.001, dt))),
      );
    }
    for (let j = 0; j <= 22; j++) {
      const p = j ? w.track[j - 1] : w.tip,
        half = (burst > 0 ? 0.082 : 0.047) * (1 - j / 23);
      w.position.setXYZ(2 * j, p.x, p.y - half, p.z);
      w.position.setXYZ(2 * j + 1, p.x, p.y + half, p.z);
    }
    w.position.needsUpdate = true;
  }
}
const sparkMap = paintTexture(64, 64, (c) => {
  c.fillStyle = "#fff";
  c.beginPath();
  c.moveTo(32, 0);
  for (let i = 0; i < 4; i++) {
    c.quadraticCurveTo(32, 32, 64, 32);
    c.translate(32, 32);
    c.rotate(pi / 2);
    c.translate(-32, -32);
  }
  c.fill();
});
const sparks = new T.Points(
  new T.BufferGeometry(),
  new T.PointsMaterial({
    map: sparkMap,
    color: 0xffe797,
    size: 0.49,
    transparent: true,
    depthWrite: false,
  }),
);
const sparkPos = new T.Float32BufferAttribute(new Float32Array(42 * 3), 3);
sparks.geometry.setAttribute("position", sparkPos);
sparks.frustumCulled = false;
sparks.visible = false;
scene.add(sparks);
let sparkAge = 2;
const origin = new V();
function deliveryGlow(i) {
  if (reduced.matches) return;
  sparkAge = 0;
  origin.copy(rings[i].position);
}
function shower(dt) {
  sparkAge += dt;
  sparks.visible = sparkAge < 1.22;
  if (!sparks.visible) return;
  const f = sparkAge / 1.22;
  sparks.material.opacity = (1 - f) ** 1.4;
  sparks.material.size = 0.4 + 0.17 * sin(f * pi);
  for (let j = 0; j < 42; j++) {
    const a = j * 2.4,
      d = 0.85 + (0.6 + 0.35 * sin(j * 19)) * (1 - (1 - f) ** 3) * 4;
    sparkPos.setXYZ(
      j,
      origin.x + d * cos(a),
      origin.y + d * sin(a) + f * (2 - f * 3),
      origin.z + sin(j * 17) * f * 3,
    );
  }
  sparkPos.needsUpdate = true;
}

// Lantern Trail saves independently of the timed challenges and coin ledger.
const trailKey = slot + ".trail1";
let stage = 0,
  carrying = false;
try {
  const data = JSON.parse(localStorage.getItem(trailKey));
  if (Number.isInteger(data?.stage) && data.stage >= 0 && data.stage <= 5) {
    stage = data.stage;
    carrying = stage < 5 && data.carrying === true;
  }
} catch {}
function saveTrail() {
  try {
    localStorage.setItem(trailKey, JSON.stringify({ stage, carrying }));
  } catch {
    toast("Progress lasts for this visit");
  }
}
const auraMat = new T.SpriteMaterial({
  map: glow,
  color: 0xffac35,
  blending: T.AdditiveBlending,
  transparent: true,
  depthWrite: false,
});
function wisp(p, x, y, z) {
  const fire = group(p, x, y, z);
  egg(fire, 0xffb22d, 0, 0, 0, 0.39, 0.58, 0.39, false);
  egg(fire, 0xfff6bc, 0, 0.14, 0.09, 0.32, 0.52, 0.34, false);
  add(fire, new T.Sprite(auraMat)).scale.set(4, 4, 1);
  return fire;
}
function floorAt([x, y, z, s], px, pz) {
  const q = ((px - x) ** 2 + (pz - z) ** 2) / (s * s);
  return y + s * (0.13 * Math.sqrt(Math.max(0, 1 - q)) - 0.065);
}
const shrines = outposts.map(([x, y, z, s], i) => {
  const p = group(scene, x, floorAt(outposts[i], x, z - 5), z - 5);
  const rim = inks[i];
  for (const [h, r, c] of [
    [0.12, 1.35, 0x786884],
    [0.36, 1.13, 0xffdec1],
    [0.65, 0.84, rim],
    [0.91, 0.93, gold],
    [3.35, 1.25, rim],
    [3.58, 1.05, gold],
  ]) {
    shape(p, new T.CylinderGeometry(r * 0.93, r, 0.26, 8), c, 0, h, 0);
  }
  for (const k of [-1, 1])
    for (const a of [-1, 1])
      orb(p, 0x754557, k * 0.52, 2.1, a * 0.52, 0.095, 1.24, 0.095);
  shape(p, new T.ConeGeometry(1.55, 1.52, 8), rim, 0, 4.38, 0);
  egg(p, gold, 0, 5.22, 0, 0.19, 0.41, 0.19);
  const light = wisp(p, 0, 2.05, 0);
  const seed = wisp(p, 0, 1, 9);
  const halo = shape(
    p,
    new T.TorusGeometry(0.87, 0.04, 6, 48),
    0xffe88b,
    0,
    1,
    9,
    1,
    1,
    1,
    false,
  );
  return { p, light, seed, halo };
});
const handFire = wisp(scene, 0, 0, 0);
handFire.scale.setScalar(0.61);
const footShade = group(scene, 0, 0, 0);
shadow(footShade, 0, 0, 0, 2.7, 1.6);
const routesNames = [
  "Poppy Hill",
  "Jade Haven",
  "Bluebell Bay",
  "Rosewood",
  "Moonspire",
];
const islandIndex = () => 8 + Math.min(4, stage);
function updateSigns() {
  const done = stage === 5;
  $("trailName").textContent = done ? "Lantern Keeper" : "Lantern Trail";
  $("trailText").textContent = done
    ? "All five beacons are shining. You earned the Lantern Keeper title on this device."
    : "Bring the light back to five islands. Land and walk through the golden flame, then carry it to the lantern. Your trail saves on this device.";
  $("stamps").replaceChildren(
    ...routesNames.map((name, i) => {
      const item = document.createElement("div");
      item.textContent = (i < stage ? "✦   " : "◇   ") + name;
      item.className = i < stage ? "lit" : i === stage ? "here" : "";
      return item;
    }),
  );
  $("trailPlay").textContent = done
    ? "Replay trail"
    : trailActive
      ? "Keep exploring"
      : stage || carrying
        ? "Continue trail"
        : "Begin trail";
  $("trailExit").hidden = !trailActive;
  $("trailResult").textContent =
    stage + " / 5 beacons  ·  " + stage * 100 + " trail points";
}
function openTrail() {
  if (adventure || dailyActive || peer)
    return toast("Open Lantern Trail in solo free flight");
  panel(false);
  clear();
  updateSigns();
  $("trailPanel").showModal();
}
click("trailBtn", () => {
  if (adventure) {
    restoreJourney();
    toast("Round ended");
    return;
  }
  if (trailActive) return openTrail();
  openGames();
});
click("trailMap", () => {
  $("games").close();
  openTrail();
});
click("trailClose", () => $("trailPanel").close());
function approach() {
  const [x, y, z] = islands[islandIndex()];
  pos.set(x, y + 8, z + 32);
  yaw = followYaw = 0;
}
click("trailPlay", () => {
  $("trailPanel").close();
  $("book").hidden = true;
  if (trailActive && stage < 5) return;
  burst = 0;
  if (stage === 5) {
    stage = 0;
    carrying = false;
    saveTrail();
  }
  trailActive = true;
  lastDelivery = -Infinity;
  rings.forEach((g) => (g.visible = false));
  home();
  approach();
});
click("trailExit", () => {
  $("trailPanel").close();
  trailActive = false;
  burst = 0;
  handFire.visible = false;
  home();
  refresh();
});
function takeOff() {
  grounded = -1;
  vel.set(0, 6, 0);
  pos.y += 0.25;
  burst = 0;
}
function travel(i, guide = false, descent = false) {
  const a = islands[i],
    [x, y, z, s] = a;
  const end = new V(x, y + 8, z + 32);
  if (!guide) {
    const d = Math.hypot(pos.x - x, pos.z - z);
    if (descent) {
      const k = Math.min(1, (0.84 * s) / Math.max(d, 0.001));
      end.set(x + (pos.x - x) * k, 0, z + (pos.z - z) * k);
    } else if (d < s * 0.64 && !(trailActive && i === islandIndex()))
      end.set(pos.x, 0, pos.z);
    else end.set(x, 0, z + (i >= 8 ? 10 : s * 0.34));
    end.y = floorAt(a, end.x, end.z) + 1.26;
  }
  transit = {
    i,
    guide,
    descent,
    start: pos.clone(),
    end,
    time: 0,
    duration: descent
      ? 0.52
      : Math.min(8, Math.max(0.85, pos.distanceTo(end) / (guide ? 22 : 15))),
  };
  clear();
  vel.set(0, 0, 0);
  burst = pan = turnRate = 0;
}
function land() {
  if (editing || !$("book").hidden || $("trailPanel").open) return;
  if (transit) {
    transit = null;
    return;
  }
  if (grounded >= 0) return takeOff();
  let closest = -1,
    best = Infinity;
  islands.forEach(([x, y, z, s], i) => {
    const distance = Math.hypot(x - pos.x, z - pos.z) - s;
    if (distance < best) {
      best = distance;
      closest = i;
    }
  });
  if (best > 22) return toast("Fly closer to an island to land");
  travel(closest);
}
click("land", land);
click("routeFly", () => {
  if (transit) return;
  if (grounded >= 0) takeOff();
  travel(islandIndex(), true);
});
function moveCourier(dir, f, rise, dt) {
  if (transit) {
    const m = transit;
    m.time += dt;
    const a = Math.min(1, m.time / m.duration),
      u = a * a * (3 - 2 * a);
    pos.lerpVectors(m.start, m.end, u);
    pos.y += sin(pi * u) * (m.guide ? 10 : m.descent ? 0 : 3);
    const heading = m.descent
      ? yaw
      : m.guide && a < 0.75
        ? Math.atan2(m.end.x - m.start.x, m.start.z - m.end.z)
        : 0;
    yaw +=
      Math.atan2(sin(heading - yaw), cos(heading - yaw)) *
      (1 - Math.exp(-dt * 7));
    if (a === 1) {
      if (!m.guide) {
        grounded = m.i;
        clear();
      }
      transit = null;
    }
    return;
  }
  if (grounded >= 0 && rise) takeOff();
  if (grounded >= 0) {
    const island = islands[grounded],
      [x, y, z, s] = island;
    vel.lerp(
      dir.multiplyScalar(f * (burst > 0 ? 8 : 4.8)),
      1 - Math.exp(-dt * 12),
    );
    pos.addScaledVector(vel, dt);
    function avoid(cx, cz, r) {
      const dx = pos.x - cx,
        dz = pos.z - cz,
        d = Math.hypot(dx, dz);
      if (d < r) {
        pos.x = cx + (d ? dx / d : 1) * r;
        pos.z = cz + (d ? dz / d : 0) * r;
      }
    }
    for (let k = 0; k < 7; k++)
      avoid(x + s * 0.73 * cos(k * 2.4), z + s * 0.73 * sin(k * 2.4), 0.85);
    if (grounded >= 8) {
      avoid(x, z - 5, 1.55);
      avoid(x + 8, z - 3, 2.6);
    } else if (grounded % 2 === 0) avoid(x - s * 0.22, z - 1, s * 0.19);
    pos.y = floorAt(island, pos.x, pos.z) + 1.26;
    stride += dt * vel.length() * 2.25;
    if (Math.hypot(pos.x - x, pos.z - z) > s * 0.88) takeOff();
    return;
  }
  const diving =
    shiftStart !== null && performance.now() - shiftStart >= 235 && !rise;
  vel.lerp(
    dir
      .multiplyScalar((burst > 0 ? 1 : f) * (burst > 0 ? 24 : 13))
      .setY(rise ? 7 : diving || keys.KeyQ ? -9 : pos.y > 4 ? -1.55 : 0),
    1 - Math.exp(-dt * 5),
  );
  const minHeight = Math.min(1.5, pos.y + dt * 5);
  pos.addScaledVector(vel, dt);
  pos.y = T.MathUtils.clamp(pos.y, minHeight, 24);
  for (const a of islands) {
    const d = Math.hypot(a[0] - pos.x, a[2] - pos.z);
    if (d < a[3]) {
      const ground = floorAt(a, pos.x, pos.z);
      if (diving && d < a[3] * 0.92 && pos.y <= Math.max(1.6, ground + 2.25)) {
        travel(islands.indexOf(a), false, true);
        return;
      }
      pos.y = Math.max(pos.y, ground + 1.75);
    }
  }
  pos.x = T.MathUtils.clamp(pos.x, -158, 158);
  pos.z = T.MathUtils.clamp(pos.z, -162, 150);
}
function gait(obj, amount, phase, speed) {
  for (const k of [-1, 1]) {
    obj.getObjectByName("leg" + k).rotation.x =
      k * sin(phase) * 0.66 * amount * Math.min(1, speed / 4);
    const wing = obj.getObjectByName("wing" + k);
    wing.rotation.z = wing.rotation.z * (1 - amount) - k * 0.76 * amount;
    wing.rotation.y = -k * (0.12 + 0.62 * amount);
    wing.scale.set(
      k * (1 - 0.44 * amount),
      1 - 0.34 * amount,
      1 - 0.25 * amount,
    );
    wing.children[0].rotation.z =
      wing.children[0].rotation.z * (1 - amount) - 0.18 * amount;
  }
}
// Raise the follow camera when the view crosses a tree or building.
function clearance(facing) {
  if (grounded < 0) return 0;
  const [x, y, z, s] = islands[grounded];
  let lift = 0;
  function check(cx, cz, r, h) {
    const dx = pos.x - cx,
      dz = pos.z - cz;
    const along = dx * facing.x + dz * facing.z;
    const side = Math.abs(dx * facing.z - dz * facing.x);
    if (along > 0 && along < 7 + r && side < r)
      lift = Math.max(
        lift,
        h * Math.min(1, (r - side) / 1.2, along, (7 + r - along) / 1.5),
      );
  }
  for (let k = 0; k < 7; k++)
    check(x + s * 0.73 * cos(k * 2.4), z + s * 0.73 * sin(k * 2.4), 3.8, 4);
  if (grounded >= 8) {
    check(x, z - 5, 1.8, 5);
    check(x + 8, z - 3, 3.5, 10);
  } else if (grounded % 2 === 0) check(x - s * 0.22, z - 1, s * 0.28, s * 0.72);
  return lift;
}
let cameraLift = 0;
function caption(id, text) {
  if ($(id).textContent !== text) $(id).textContent = text;
}
function trailFrame(t) {
  caption(
    "land",
    transit
      ? "Cancel"
      : grounded >= 0
        ? "Take off"
        : shiftStart !== null
          ? "Diving…"
          : "Land",
  );
  caption(
    "trailBtn",
    adventure ? "End round" : trailActive ? "✧  Trail map" : "✧  Adventures",
  );
  const canAdvance =
    !adventure &&
    !trailActive &&
    (!peer || leader) &&
    lit.size === chapters[level][5].length;
  $("advance").hidden = !canAdvance;
  if (canAdvance)
    caption("advance", level === 4 ? "Fly again" : "Next level ›");
  footShade.visible = grounded >= 0;
  footShade.position.copy(pos);
  footShade.position.y -= 1.2;
  shrines.forEach(({ p, light, seed, halo }, i) => {
    p.visible = p.position.distanceToSquared(pos) < 115 ** 2;
    light.visible = i < stage;
    seed.visible = halo.visible = trailActive && i === stage && !carrying;
    halo.position.y = seed.position.y = 1.4 + 0.18 * sin(2.3 * t);
    halo.rotation.y = t * 1.6;
    light.scale.setScalar(1.22 + 0.08 * sin(t * 4));
  });
  if (!trailActive) $("routeFly").hidden = true;
  handFire.visible = trailActive && carrying;
  handFire.position.set(
    pos.x + cos(yaw) * 1.04,
    pos.y + 0.46 + 0.1 * sin(t * 3),
    pos.z + sin(yaw) * 1.04,
  );
  if (!trailActive) return;
  const i = islandIndex(),
    [x, y, z, s] = islands[i];
  const here = grounded === i;
  const d = Math.hypot(pos.x - x, pos.z - z);
  const near = d < s + 16;
  const target = new V(x, y + 3, z + (here ? (carrying ? -5 : 4) : 10));
  $("routeFly").hidden = !!transit || here || near || stage === 5;
  let cue = transit
    ? transit.guide
      ? "Following the wind"
      : "Landing…"
    : here
      ? carrying
        ? "Carry light to beacon"
        : "Walk to the flame"
      : near
        ? grounded >= 0
          ? "Take off"
          : "Tap Land"
        : "Fly to " + routesNames[stage];
  setHud(
    stage + "/5",
    stage === 5 ? "Lantern Keeper" : routesNames[stage],
    stage * 100,
  );
  caption("task", stage === 5 ? "Five beacons lit" : cue);
  if (stage === 5) return;
  if (
    !$("trailPanel").open &&
    here &&
    Math.hypot(pos.x - x, pos.z - target.z) < (carrying ? 2.55 : 1.65)
  ) {
    if (carrying) {
      stage++;
      carrying = false;
      note(880);
      note(1108, 0.2);
      note(1320, 0.4);
    } else {
      carrying = true;
      note(660);
    }
    if (!reduced.matches) {
      sparkAge = 0;
      origin.copy(pos);
    }
    saveTrail();
    if (stage === 5) {
      setHud("5/5", "Lantern Keeper", 500);
      showResult("Lantern Keeper", 500, "All five beacons are shining.");
    }
  }
  return { position: target };
}

function resumeSolo() {
  restoreRun();
  loadLevel(
    Number.isInteger(saved.level) && chapters[saved.level] ? saved.level : 0,
    Array.isArray(saved.lit) ? saved.lit : [],
    undefined,
    true,
  );
}
resumeSolo();
if (/^#[a-z0-9]{8}$/.test(location.hash)) {
  $("book").hidden = true;
  panel(true);
}
let last = performance.now();
function frame(now) {
  let dt = Math.min(0.08, (now - last) / 1000),
    t = now / 1000;
  tune((now - last) / 1000);
  last = now;
  tickAdventure(now);
  streamers(t);
  breeze(t);
  detail(pos);
  for (const c of clouds)
    c.position.x = c.userData.origin + 2.3 * sin(t * 0.058 + c.position.z);

  stars.visible = level === 3;
  stars.position.copy(pos);
  stars.material.opacity = 0.84 + 0.13 * sin(t * 1.6);
  specks.position.y = sin(t * 0.24) * 2;
  specks.rotation.y = 0.015 * t;
  const remaining = 1 - (now - lastDelivery) / 12000;
  $("bonus").hidden = remaining <= 0 || lit.size === chapters[level][5].length;
  if (!$("bonus").hidden)
    $("bonus").firstElementChild.style.transform =
      "scaleX(" + Math.min(1, remaining) + ")";
  burst -= dt;
  cool -= dt;
  const boostLabel = cool > 0 ? Math.ceil(cool) + "s" : "Burst";
  if ($("boost").textContent !== boostLabel)
    $("boost").textContent = boostLabel;
  $("boost").disabled = cool > 0;
  if (editing) {
    handFire.visible = false;
    footShade.visible = false;
    gait(player, 0, 0, 0);
    for (const w of wakes) {
      w.mesh.visible = false;
      w.active = false;
    }
    sparks.visible = false;
    const portrait = innerWidth <= 740 && innerHeight > 510;
    const w = innerWidth,
      h = innerHeight;
    cam.setViewOffset(
      w,
      h,
      portrait ? 0 : Math.min(w * 0.25, 215),
      portrait ? h * 0.255 : 0,
      w,
      h,
    );
    cam.position.copy(pos).add(new V(0, 0.76, portrait ? 6.55 : 5.35));
    cam.lookAt(pos.clone().add(new V(0, 0.42, 0)));
    portraitAngle = T.MathUtils.damp(portraitAngle, front ? pi : 0, 8, dt);
    player.rotation.set(0, portraitAngle + 0.12 * sin(t), 0);
    flap(player, t);
    renderer.render(scene, cam);
    requestAnimationFrame(frame);
    return;
  }
  const paused =
    !$("book").hidden ||
    $("trailPanel").open ||
    $("games").open ||
    $("result").open;
  if (paused) {
    clear();
    vel.set(0, 0, 0);
  }
  let steering =
    turn +
    (keys.KeyD || keys.ArrowRight || 0) -
    (keys.KeyA || keys.ArrowLeft || 0);
  turnRate = T.MathUtils.damp(
    turnRate,
    T.MathUtils.clamp(steering, -1, 1),
    9,
    dt,
  );
  const delta = pan * (1 - Math.exp(-dt * 15));
  pan -= delta;
  yaw += turnRate * dt * 1.75 + delta;
  followYaw = T.MathUtils.damp(followYaw, yaw, 12, dt);
  bank = T.MathUtils.damp(
    bank,
    turnRate * 0.35 + T.MathUtils.clamp(pan * 0.28, -0.25, 0.25),
    8,
    dt,
  );
  let f =
      forward +
      (keys.KeyW || keys.ArrowUp || 0) -
      (keys.KeyS || keys.ArrowDown || 0),
    rise = keys.Space || keys.glide;
  let dir = new V(sin(yaw), 0, -cos(yaw));
  if (!paused) moveCourier(dir, f, rise, dt);
  fold = T.MathUtils.damp(fold, grounded >= 0 ? 1 : 0, 9, dt);
  player.rotation.set(vel.y * 0.019, -yaw, -bank * (1 - fold), "YXZ");
  flap(player, t);
  gait(player, fold, stride, vel.length());
  const facing = new V(sin(followYaw), 0, -cos(followYaw));
  cameraDistance = T.MathUtils.damp(
    cameraDistance,
    fold * 6.6 + (1 - fold) * (burst > 0 ? 10.15 : 8.95),
    4,
    dt,
  );
  cam.position.copy(pos).addScaledVector(facing, -cameraDistance);
  cameraLift = T.MathUtils.damp(cameraLift, clearance(facing), 8, dt);
  cam.position.y +=
    cameraLift +
    2.88 +
    fold * 1.24 +
    (reduced.matches ? 0 : 0.066 * sin(t * 2));
  cam.lookAt(
    pos
      .clone()
      .addScaledVector(facing, 5)
      .setY(pos.y + 1.68 - fold * 2.15),
  );
  if (!reduced.matches) cam.rotateZ(-bank * 0.076);
  cam.updateMatrixWorld();
  let target,
    dist = Infinity;
  rings.forEach((g, i) => {
    if (!g.visible) return;
    g.rotation.y = -followYaw;
    g.userData.aura.visible = g.userData.light.visible = g.userData.active;
    g.children.at(-1).position.y = 0.13 * sin(t * 1.7 + i);
    g.children.at(-1).rotation.z = 0.07 * sin(t * 1.8 + i);

    if (!g.userData.active) return;
    if (!adventure && (level === 2 || level === 4) && i !== 6)
      g.position.x = chapters[level][5][i][0] + sin(t * 0.65 + i) * 3;
    let d = g.position.distanceTo(pos);
    if (d < 3 && !paused && grounded < 0 && !transit) {
      light(i);
      return;
    }
    if (d < dist) {
      dist = d;
      target = g;
    }
  });
  $("task").hidden = !trailActive;
  const waypoint = trailFrame(t);
  if (trailActive) {
    target = waypoint;
    dist = target ? target.position.distanceTo(pos) : Infinity;
  }
  const height = target ? target.position.y - pos.y : 0;
  let cue =
    !trailActive && grounded < 0 && Math.abs(height) > 2.6 && dist < 20
      ? height > 0
        ? "↑  Hold Glide to rise"
        : "↓  Release Glide to descend"
      : "";
  if ($("climb").textContent !== cue) $("climb").textContent = cue;
  let bearing = target
    ? Math.atan2(target.position.x - pos.x, pos.z - target.position.z) - yaw
    : 0;
  let offset = Math.atan2(sin(bearing), cos(bearing));
  $("arrow").hidden = Math.abs(offset) < Math.min(0.72, cam.aspect * 0.55);
  $("arrow").style.left = offset > 0 ? "92%" : "8%";
  $("arrow").textContent = offset > 0 ? "›" : "‹";
  path.forEach((p, i) => {
    p.visible = !!target;
    if (target) {
      let a = ((i + t * 1.7) % 12) / 12;
      p.position.copy(pos).lerp(target.position, a * Math.min(1, 20 / dist));
      p.position.y += sin(a * pi) * 0.55;
      p.visible = a * Math.min(20, dist) > 2.5;
    }
  });
  for (let b of blades) b.rotation.z = t * 0.4 + 0.6;
  flyFlock(t, dt);
  wingWake(dt);
  shower(dt);
  others.forEach(({ obj, tag, target }) => {
    obj.position.lerp(target, 1 - Math.exp(-dt * 10));
    const angle = (obj.userData.facing ?? 0) - obj.rotation.y;
    obj.rotation.y +=
      Math.atan2(sin(angle), cos(angle)) * (1 - Math.exp(-dt * 10));
    flap(obj, t);
    gait(obj, ...(obj.userData.gait || [0, 0, 0]));
    let v = obj.position.clone();
    v.y += 2.3;
    v.project(cam);
    tag.hidden = v.z > 1 || v.z < 0;
    tag.style.left = (v.x + 1) * 50 + "%";
    tag.style.top = (1 - v.y) * 50 + "%";
  });
  renderer.render(scene, cam);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);