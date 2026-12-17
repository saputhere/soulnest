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
  cam = new T.PerspectiveCamera(59, 1, 0.1, 350),
  renderer = new T.WebGLRenderer({
    canvas: $("world"),
    alpha: true,
    antialias: true,
  });
function resize() {
  cam.aspect = innerWidth / innerHeight;
  cam.fov = cam.aspect < 1 ? 72 : 59;
  cam.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.6));
  renderer.setSize(innerWidth, innerHeight);
}
onresize = resize;
resize();
scene.fog = new T.FogExp2(0xffe7e2, 0.009);
scene.add(new T.HemisphereLight(0xfff6eb, 0xb3a3de, 2));
let sun = new T.DirectionalLight(0xffe3b4, 2.1);
sun.position.set(40, 65, -25);
scene.add(sun);
const V = T.Vector3,
  pi = Math.PI,
  { sin, cos, random: r } = Math,
  ball = new T.IcosahedronGeometry(1, 1),
  smooth = new T.SphereGeometry(1, 22, 16),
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
    ? new T.MeshStandardMaterial({ color: c, flatShading: g !== smooth })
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
function tree(p, x, y, z, s) {
  let t = group(p, x, y, z);
  t.scale.setScalar(s);
  orb(t, 0x72506a, 0, 1, 0, 0.24, 1.55, 0.25).rotation.z = 0.14;
  for (let i = 0; i < 8; i++) {
    let a = i * 2.4;
    orb(
      t,
      [0xff92ac, 0xffb9bb, 0xef7c9e, 0xffd4bf][i % 4],
      cos(a) * 1.22,
      2.2 + i * 0.24,
      sin(a) * 1.12,
      1.65,
      1.2,
      1.55,
    );
  }
}
function mill(p, x, z, s) {
  let t = group(p, x, 0, z);
  t.scale.setScalar(s);
  shape(t, new T.CylinderGeometry(1, 1.7, 5, 12), 0xffeac7, 0, 2.45, 0);
  shape(t, new T.ConeGeometry(1.65, 2.2, 12), 0xbd5252, 0, 6, 0);
  egg(t, 0x55415b, 0, 0.7, 1.56, 0.55, 1, 0.16);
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
  shape(
    p,
    new T.CylinderGeometry(s * 0.96, 0.22 * s, s * 1.25, 11),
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
      -0.4 * s,
      sin(a) * s * 0.73,
      s * 0.27,
      s * (0.32 + rnd() * 0.5),
      s * 0.27,
    );
  }
  orb(p, 0x40978b, 0, -s * 0.14, 0, s * 1.04, s * 0.19, s * 1.04);
  orb(p, 0x91cd80, 0, -s * 0.065, 0, s, s * 0.13, s);
  for (let i = 0; i < 7; i++) {
    let a = i * 2.4;
    tree(p, cos(a) * s * 0.73, 0, sin(a) * s * 0.73, 0.55 + rnd() * 0.85);
  }
  if (n % 2 === 0) mill(p, -s * 0.22, -1, s * 0.13);
  for (let i = 0; i < 55; i++) {
    let a = rnd() * 6.28,
      d = rnd() * 0.92;
    orb(
      p,
      [0xffe489, 0xfff3e8, 0xff8c98][i % 3],
      s * d * cos(a),
      0.2 + s * 0.065 * (1 - d * d),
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
for (let i = 0; i < 95; i++) {
  let a = i * 2.4,
    d = 42 + rnd() * 115,
    g = group(
      scene,
      d * cos(a),
      -15 + rnd() * 13 + (d > 98 ? rnd() * 20 : 0),
      d * sin(a),
    );
  clouds.push(g);
  for (let j = -3; j <= 3; j++)
    orb(g, 0xfff5fa, j * 4, -Math.abs(j) * 1.6, rnd() * 4, 8, 4 + rnd() * 5, 7);
}
scene.updateMatrixWorld();
const buckets = new Map();
scene.traverse((o) => {
  if (o.geometry === ball) {
    if (!buckets.has(o.material)) buckets.set(o.material, []);
    buckets.get(o.material).push(o);
  }
});
for (let [mat, objects] of buckets) {
  let mesh = new T.InstancedMesh(ball, mat, objects.length);
  objects.forEach((o, i) => {
    mesh.setMatrixAt(i, o.matrixWorld);
    o.removeFromParent();
  });
  scene.add(mesh);
}
for (let i = 0; i < 17; i++) {
  let b = group(scene, rnd() * 74 - 37, 9 + rnd() * 12, -30 - rnd() * 45);
  birds.push(b);
  for (let k of [-1, 1]) egg(b, 0xfffdf0, k * 0.55, 0, 0, 0.68, 0.09, 0.22);
}
function bunny(color) {
  let p = group(scene),
    white = 0xfff9e9;
  egg(p, white, 0, 0, 0, 0.49, 0.58, 0.6);
  egg(p, white, 0, 0.66, -0.22, 0.7, 0.63, 0.63);
  for (let k of [-1, 1]) {
    egg(p, white, k * 0.32, 1.39, -0.13, 0.18, 0.65, 0.16).rotation.z =
      -0.23 * k;
    egg(p, 0xfda59c, k * 0.34, 1.44, 0.0, 0.09, 0.46, 0.06).rotation.z =
      -0.23 * k;
    egg(p, 0x43364e, k * 0.31, 0.67, -0.78, 0.062, 0.087, 0.06);
    egg(p, white, k * 0.28, -0.33, 0.39, 0.17, 0.19, 0.32);
    let wing = group(p, k * 0.37, 0.08, 0);
    wing.name = "wing" + k;
    for (let j = 0; j < 4; j++)
      egg(
        wing,
        j % 2 ? 0xffefd2 : 0xfffdf5,
        k * (0.84 - j * 0.12),
        0.17 - j * 0.14,
        j * 0.23,
        0.99 - j * 0.11,
        0.14,
        0.28,
      ).rotation.z = k * (0.33 - j * 0.08);
  }
  egg(p, white, 0, -0.05, 0.6, 0.25, 0.25, 0.25);
  egg(p, color, 0, 0.28, 0, 0.64, 0.22, 0.64);
  for (let j = 0; j < 2; j++) {
    let tail = group(p, -0.38 + j * 0.23, 0.24, 0.39);
    tail.name = "tail" + j;
    tail.rotation.y = -0.48 + j * 0.22;
    for (let i = 0; i < 10; i++)
      shape(tail, box, color, 0, 0, i * 0.17, 0.21, 0.13, 0.23);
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
const skirt = new T.CylinderGeometry(0.38, 0.8, 0.88, 20),
  cap = new T.TorusGeometry(0.63, 0.045, 8, 36),
  ear = new T.ConeGeometry(0.3, 0.57, 10);
function courier(style) {
  const [kind, gender, outfit, hat, tone, hue] = style,
    cloth = palette[hue],
    skin = [0xffceac, 0xe19d65, 0xa56141, 0x69402e][tone],
    hair = [0x432a3e, 0x382e39, 0x5e456e, 0x603f37][gender],
    cream = 0xfff7df,
    trim = 0xffcd70;
  let p = bunny(cloth);
  let base = p.children.slice();
  for (let o of base) if (!o.name) p.remove(o);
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
    egg(p, 0x483356, k * 0.21, -0.81, 0.04, 0.165, 0.39, 0.18);
    egg(p, 0x774342, k * 0.21, -1.08, -0.025, 0.18, 0.18, 0.26);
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
  vel = new V();
function home() {
  pos.set(0, 3, 10);
  vel.set(0, 0, 0);
  yaw = 0;
  panel(false);
}
home();
click("home", home);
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
  envelope(g, 0, 0, 0, 1.42);
}
const path = Array.from({ length: 12 }, () =>
  orb(scene, 0xffee99, 0, 0, 0, 0.085, 0.085, 0.085, false),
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
    n === 3 ? 0.92 : 2;
  sun.intensity = [2.1, 1.9, 2.3, 0.63, 1.8][n];
  $("sky").style.opacity = n === 3 ? 0.45 : 1;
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
    ? "Scored today: " + dailyInfo.todayScore + " points. Streak: " + dailyInfo.streak + " day(s)."
    : "Today's route: " + chapters[dailyInfo.level][0] + ". Everyone flies it today. Streak: " +
      dailyInfo.streak + " day(s). Reach " + dailyInfo.rewardDays + " days for a stamp.";
  $("dailyStart").disabled = dailyInfo.attemptedToday || !!peer;
  $("dailyStart").textContent = dailyInfo.attemptedToday ? "Scored today" : "Start today's delivery";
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
    if (data.alreadyScored) return toast("Today's delivery was already scored.");
    toast(
      "Daily delivery saved: " + points + " points. Streak " + data.streak + "." +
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
      toast("+" + data.credited + " points" + (data.firstTime ? " · first delivery bonus!" : ""));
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
      Math.min(Math.floor(w.points / w.pointsPerCoin), w.maxPerDay - w.convertedToday),
    );
    $("walletPoints").textContent = "Available points: " + w.points;
    $("walletCoins").textContent = "Coins: " + w.coins;
    $("walletHint").textContent =
      w.convertedToday >= w.maxPerDay
        ? "Daily limit reached. Coin balance: " + w.coins + ". Play to earn more points."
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
  if ($("progress").textContent !== progress) $("progress").textContent = progress;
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
  if (location.protocol === "file:") return toast("Play adventures on the SoulNest site.");
  dailyActive = false;
  adventure = mode;
  adventureScore = 0;
  adventureLetters = 0;
  raceIndex = 0;
  loadLevel(level, [], undefined, true);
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
    setHud(adventureLetters + " letters", "Letter Rush · " + left + "s left", adventureScore);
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
async function endAdventure() {
  const mode = adventure;
  const points = adventureScore;
  adventure = null;
  loadLevel(level, [], undefined, true);
  journal();
  if (points <= 0) return toast("No letters this round. Try again.");
  try {
    const response = await fetch(ADVENTURE_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mode, score: points }),
      cache: "no-store",
    });
    const data = await response.json();
    if (!response.ok) return toast(data.error || "Adventure not saved.");
    toast("+" + data.credited + " points" + (data.firstTime ? " · first adventure bonus!" : ""));
    refreshWallet();
    renderAdventures();
  } catch {
    toast("Could not save the adventure. Check your connection.");
  }
}
async function renderAdventures() {
  const box = $("adventures");
  if (!box || location.protocol === "file:") return;
  let bests = {};
  try {
    const res = await fetch(ADVENTURE_URL, { cache: "no-store" });
    if (res.ok) bests = (await res.json()).bests || {};
  } catch {}
  box.replaceChildren();
  const title = document.createElement("small");
  title.textContent = "Adventures";
  box.append(title);
  const items = [
    ["rush", "Letter Rush", "90 seconds · 50 pts per letter"],
    ["race", "Wind Race", "Six rings · fastest time wins"],
  ];
  for (const [mode, name, detail] of items) {
    const b = document.createElement("button");
    b.className = "adventure";
    const best = bests[mode];
    b.textContent = name + " · " + detail + (best != null ? " · best " + best : "");
    b.disabled = !!peer;
    b.onclick = () => startAdventure(mode);
    box.append(b);
  }
}
function journal(map = false) {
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
  $("summary").hidden = false;
  $("routes").hidden = true;
  $("journalLink").textContent = "View journey map";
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
  scene.remove(old);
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
const specks = new T.Points(
  dust,
  new T.PointsMaterial({
    size: 0.13,
    color: 0xfff4bf,
    transparent: true,
    opacity: 0.86,
  }),
);
scene.add(specks);
const keys = {};
onkeydown = (e) => {
  if (e.key === "Escape") {
    if (editing) $("done").click();
    $("book").hidden = true;
    panel(false);
    document.activeElement.blur();
    return;
  }
  if (editing || !$("book").hidden || e.target.tagName === "INPUT") return;
  if (e.code === "KeyE") speed();
  if (e.key === "Enter") {
    e.preventDefault();
    $("chat").click();
    return;
  }
  if (e.code === "Space") e.preventDefault();
  keys[e.code] = 1;
};
onkeyup = (e) => delete keys[e.code];
let turn = 0,
  forward = 0,
  drag = null;
function clear() {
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
    yaw -= (e.clientX - drag) * 0.006;
    drag = e.clientX;
  }
};
$("world").onlostpointercapture = () => (drag = null);
addEventListener("pointerdown", unlock, { once: true });
function flap(p, t) {
  for (let k of [-1, 1])
    p.getObjectByName("wing" + k).rotation.z = k * 0.32 * sin(t * 4);
  for (let j = 0; j < 2; j++)
    p.getObjectByName("tail" + j).children.forEach(
      (m, i) => (m.position.y = 0.065 * sin(t * 5 - i * 0.44 + j) - i * 0.036),
    );
}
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
    scene.remove(p.obj);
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
    scene.remove(p.obj);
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
  p.obj.rotation.y = -d.a;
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
      body: JSON.stringify({ roomCode: room || null, isHost: !!room && leader }),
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
  if (data.teams.length === 0) teams.append(lobbyLine("No teams right now. Create one."));
  players.replaceChildren();
  for (let p of data.players)
    players.append(
      lobbyLine(p.name + (p.isMe ? " (you)" : "") + (p.inTeam ? " · in a team" : " · solo")),
    );
  if (data.players.length === 0) players.append(lobbyLine("Nobody flying yet."));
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
  last = now;
  tickAdventure(now);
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
    player.rotation.set(0, (front ? pi : 0) + 0.2 * sin(t), 0);
    flap(player, t);
    renderer.render(scene, cam);
    requestAnimationFrame(frame);
    return;
  }
  if (!$("book").hidden) {
    clear();
    vel.set(0, 0, 0);
  }
  let steering =
    turn +
    (keys.KeyD || keys.ArrowRight || 0) -
    (keys.KeyA || keys.ArrowLeft || 0);
  yaw += steering * dt * 1.75;
  let f =
      forward +
      (keys.KeyW || keys.ArrowUp || 0) -
      (keys.KeyS || keys.ArrowDown || 0),
    rise = keys.Space || keys.glide;
  let dir = new V(sin(yaw), 0, -cos(yaw));
  vel.lerp(
    dir
      .clone()
      .multiplyScalar((burst > 0 ? 1 : f) * (burst > 0 ? 24 : 13))
      .setY(rise ? 7 : keys.ShiftLeft ? -9 : pos.y > 4 ? -1.55 : 0),
    1 - Math.exp(-dt * 5),
  );
  pos.addScaledVector(vel, dt);
  pos.y = T.MathUtils.clamp(pos.y, 1.5, 22);
  for (let [x, y, z, s] of islands)
    if (Math.hypot(x - pos.x, z - pos.z) < s)
      pos.y = Math.max(pos.y, y + s * 0.1 + 1);
  pos.x = T.MathUtils.clamp(pos.x, -61, 61);
  pos.z = T.MathUtils.clamp(pos.z, -83, 50);
  player.rotation.set(0, -yaw, -steering * 0.28, "YXZ");
  flap(player, t);
  cam.position.copy(pos).addScaledVector(dir, -8.6);
  cam.position.y += 2.7 + 0.12 * sin(2 * t);
  cam.lookAt(
    pos
      .clone()
      .addScaledVector(dir, 5)
      .setY(pos.y + 1.7),
  );
  cam.updateMatrixWorld();
  let target,
    dist = Infinity;
  rings.forEach((g, i) => {
    if (!g.visible) return;
    g.rotation.y = -yaw;
    if (!g.userData.active) return;
    if ((level === 2 || level === 4) && i !== 6)
      g.position.x = chapters[level][5][i][0] + sin(t * 0.65 + i) * 3;
    let d = g.position.distanceTo(pos);
    if (d < 3 && $("book").hidden) {
      light(i);
      return;
    }
    if (d < dist) {
      dist = d;
      target = g;
    }
  });
  const height = target ? target.position.y - pos.y : 0;
  let cue =
    Math.abs(height) > 2.6 && dist < 20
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
  birds.forEach((b, i) => {
    b.position.x += dt * 1.6;
    if (b.position.x > 50) b.position.x = -50;
    b.children[0].rotation.z = sin(t * 3 + i) * 0.44;
    b.children[1].rotation.z = -b.children[0].rotation.z;
  });
  others.forEach(({ obj, tag, target }) => {
    obj.position.lerp(target, 1 - Math.exp(-dt * 10));
    flap(obj, t);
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