// 三個場景：營地、棲地步道、照護者碼頭
import * as THREE from 'three';
import { mat, glow, mesh, box, cyl, cone, ball, rock, torus, group } from './kit.js';

export const SPOTS = {
  thermo: { x: -6.5, z: 1.5 },
  chef:   { x: 5.5,  z: -3.5 },
  molt:   { x: -2.5, z: -8 }
};
export const REST = { x: 6.5, z: 6.5 };

function ground(p, r, color, y = 0) {
  cyl(p, r, r + 0.8, 0.6, color, 0, y - 0.3, 0, 28);
}
function sea(p) {
  const s = mesh(p, new THREE.CircleGeometry(90, 40), mat(0x3f7a9c), 0, -0.55, 0);
  s.rotation.x = -Math.PI / 2;
}
function tree(p, x, z, s = 1) {
  const g = group(p, x, 0, z);
  cyl(g, 0.18, 0.28, 1.6, 0x7a4f2e, 0, 0.8, 0, 6);
  rock(g, 0.95, 0x6fa64a, 0, 2.1, 0);
  rock(g, 0.65, 0x83b857, 0.55, 1.75, 0.2);
  g.scale.setScalar(s);
}
function lighthouse(p, x, z) {
  const g = group(p, x, 0, z);
  rock(g, 2.2, 0x7b808c, 0, -0.2, 0);
  cyl(g, 0.75, 1.05, 4.2, 0xf1e9dc, 0, 3, 0, 10);
  cyl(g, 0.86, 0.93, 0.9, 0xc4533f, 0, 3, 0, 10);
  cyl(g, 1, 1, 0.18, 0x5a3c34, 0, 5.2, 0, 10);
  const lamp = mesh(g, new THREE.CylinderGeometry(0.55, 0.55, 0.8, 8), glow(0xffe89a), 0, 5.7, 0);
  cone(g, 0.85, 0.8, 0xc4533f, 0, 6.5, 0);
  const beams = group(g, 0, 5.7, 0);
  for (const dir of [-1, 1]) {
    const b = mesh(beams, new THREE.ConeGeometry(1.3, 11, 12, 1, true), glow(0xfff1b8, 0.18), dir * 5.5, 0, 0);
    b.rotation.z = dir * Math.PI / 2;
  }
  return { g, lamp, beams };
}
function lantern(p, x, z) {
  cyl(p, 0.07, 0.09, 0.9, 0x6b4526, x, 0.45, z, 6);
  box(p, 0.28, 0.34, 0.28, glow(0xffd36b), x, 1.05, z);
  cone(p, 0.25, 0.18, 0x3b2f2a, x, 1.33, z, 4);
}

function makeCamp() {
  const g = group();
  sea(g);
  ground(g, 12, 0xb9a06a);
  for (let i = 0; i < 9; i++) box(g, 2.6, 0.12, 0.62, i % 2 ? 0x96653a : 0x8a5b33, 0, 0.05, 7.5 - i * 0.7);
  for (const z of [7.5, 5, 2.5]) for (const x of [-1.5, 1.5]) cyl(g, 0.14, 0.16, 0.9, 0x6b4526, x, 0.45, z, 7);
  // 營火
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * Math.PI * 2;
    rock(g, 0.24, 0x8d8d92, 2.6 + Math.cos(a) * 0.8, 0.12, -0.5 + Math.sin(a) * 0.8);
  }
  for (const a of [0, 1.05, 2.1]) cyl(g, 0.11, 0.11, 1.2, 0x5e3a1f, 2.6, 0.2, -0.5, 6).rotation.set(0, a, Math.PI / 2.2);
  const flames = [[0.38, 1.1, 0xff7a1f], [0.24, 0.85, 0xffb52e], [0.13, 0.55, 0xffee8a]]
    .map(([r, h, c], i) => cone(g, r, h, glow(c, 0.9), 2.6 + (i - 1) * 0.1, 0.25 + h / 2, -0.5 + i * 0.12, 6));
  const fire = new THREE.PointLight(0xff9a3c, 14, 12);
  fire.position.set(2.6, 1.4, -0.5);
  g.add(fire);
  // 任務看板
  for (const x of [-4.4, -2.8]) cyl(g, 0.1, 0.1, 1.6, 0x6b4526, x, 0.8, -1, 6);
  box(g, 2.2, 1.2, 0.14, 0xa9743f, -3.6, 1.6, -1);
  for (const [x, y] of [[-4.1, 1.75], [-3.6, 1.5], [-3.1, 1.72]]) box(g, 0.4, 0.5, 0.03, 0xfdf3dd, x, y, -0.91);
  const lh = lighthouse(g, 7, -13);
  lantern(g, -2.6, 2.8);
  lantern(g, 4.6, 1.8);
  [[-8, -4, 1.5], [9, 3, 1.2], [-9, 4, 1], [10.5, -3, 0.8]].forEach(([x, z, r]) => rock(g, r, 0x7e8591, x, 0.3, z));
  tree(g, -7, -7, 1.2); tree(g, -9, -1); tree(g, 8, 6, 0.9);
  return {
    g,
    update(dt, t) {
      flames.forEach((f, i) => f.scale.set(1, 1 + Math.sin(t * 9 + i * 2) * 0.18, 1));
      fire.intensity = 13 + Math.sin(t * 11) * 2;
      lh.beams.rotation.y = t * 0.5;
    }
  };
}

function makeTrail() {
  const g = group();
  sea(g);
  ground(g, 13.5, 0x83ad5a);
  const curve = new THREE.CatmullRomCurve3([
    [0, 8], [-5, 5], [-5, 0], [-3.5, -5.5], [0, -6.5], [4, -2], [5.5, 3], [3.5, 7]
  ].map(([x, z]) => new THREE.Vector3(x, 0, z)), true);
  const dots = [];
  for (let i = 0; i < 90; i++) {
    const u = i / 90, p = curve.getPointAt(u), tan = curve.getTangentAt(u);
    cyl(g, 0.82, 0.82, 0.08, i % 3 ? 0xc9bfa8 : 0xbcb29c, p.x, 0.01 + (i % 2) * 0.004, p.z, 7);
    for (const side of [-1, 1]) {
      const d = ball(g, 0.07, glow(0x8ff6e6), p.x - tan.z * side * 0.95, 0.09, p.z + tan.x * side * 0.95, 6, 4);
      d.userData.phase = i * 0.35;
      dots.push(d);
    }
  }
  [[-10, -5], [-9.5, 6], [-11, 1], [9.5, -7], [11, 0], [9, 8], [-7, -9], [3, -11], [-4, 11], [1, 0.5]]
    .forEach(([x, z], i) => tree(g, x, z, 0.85 + (i % 3) * 0.15));
  for (let i = 0; i < 40; i++) {
    const a = i * 2.4, r = 9.5 + (i % 5) * 0.75;
    const x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (i % 3) cone(g, 0.22, 0.6, 0x5c9240, x, 0.3, z, 5);
    else rock(g, 0.45, 0x8a909b, x, 0.2, z);
  }

  // 溫控博士：紅藍平台與溫濕度顯示柱
  const th = SPOTS.thermo;
  cyl(g, 1.3, 1.4, 0.14, 0xd9594c, th.x, 0.05, th.z, 20);
  mesh(g, new THREE.CylinderGeometry(1.31, 1.41, 0.15, 20, 1, false, 0, Math.PI), 0x4d86d1, th.x, 0.055, th.z);
  cyl(g, 0.06, 0.06, 1.5, 0x8b929c, th.x - 1.2, 0.75, th.z - 0.4);
  box(g, 0.45, 0.6, 0.12, 0xe8edf0, th.x - 1.2, 1.6, th.z - 0.4);
  // 餐盤主廚：木桌、飼料碗、鈣粉罐
  const ch = SPOTS.chef;
  box(g, 1.7, 0.14, 0.9, 0x8a5b33, ch.x + 1.65, 0.8, ch.z);
  for (const x of [-0.7, 0.7]) for (const z of [-0.3, 0.3]) box(g, 0.12, 0.75, 0.12, 0x6b4526, ch.x + 1.65 + x, 0.4, ch.z + z);
  cyl(g, 0.34, 0.24, 0.18, 0x7ab4d0, ch.x + 1.25, 0.96, ch.z);
  for (const x of [1.9, 2.25]) { cyl(g, 0.15, 0.15, 0.42, 0xf7f7f2, ch.x + x, 1.08, ch.z); cyl(g, 0.16, 0.16, 0.08, 0x8a5b33, ch.x + x, 1.33, ch.z); }
  // 換皮偵探：霧氣石窟
  const mo = SPOTS.molt;
  [[-2.6, 0.8, -1.2, 1.3], [-1.7, 2, -1.6, 1], [-0.6, 2.2, -1.9, 0.9], [-3.3, 0.4, 0.1, 0.9], [0.2, 0.9, -2.2, 1.1]]
    .forEach(([x, y, z, r]) => rock(g, r, 0x8c929e, mo.x + x, y, mo.z + z));
  mesh(g, new THREE.CircleGeometry(0.9, 16), 0x262b36, mo.x - 1.5, 0.8, mo.z - 0.55);
  const mist = [...Array(6)].map((_, i) => ball(g, 0.3, glow(0xe8f4f6, 0.22), mo.x - 1.5, 0.4, mo.z - 0.3, 8, 6));

  // 懸浮圖示
  const icons = {};
  for (const [id, pos] of Object.entries(SPOTS)) icons[id] = group(g, pos.x, 3.5, pos.z);
  cyl(icons.thermo, 0.1, 0.1, 0.6, 0xf5f8fa, 0, 0.15, 0);
  ball(icons.thermo, 0.19, 0xe0483c, 0, -0.2, 0);
  cyl(icons.thermo, 0.05, 0.05, 0.42, 0xe0483c, 0, 0.02, 0.09);
  cyl(icons.chef, 0.34, 0.22, 0.24, 0x5da9d6, 0, 0, 0);
  ball(icons.chef, 0.27, 0x9a6b35, 0, 0.1, 0).scale.y = 0.45;
  torus(icons.molt, 0.24, 0.06, 0x6f7c8e, -0.1, 0.08, 0);
  cyl(icons.molt, 0.05, 0.05, 0.36, 0x5d3a24, -0.33, -0.22, 0).rotation.z = -0.75;
  ball(icons.molt, 0.11, 0x4fc3f7, 0.33, -0.05, 0);
  cone(icons.molt, 0.1, 0.2, 0x4fc3f7, 0.33, 0.1, 0, 10);

  // 感應圈
  const rings = {};
  for (const [id, pos] of Object.entries(SPOTS)) {
    rings[id] = torus(g, 1.85, 0.05, glow(0xfff3a6, 0.8), pos.x, 0.12, pos.z);
    rings[id].rotation.x = Math.PI / 2;
  }
  // 小雪團休息區
  cyl(g, 0.9, 1, 0.25, 0x8a909b, REST.x, 0.12, REST.z, 9);
  // 認證拱門
  const archMat = mat(0x9a7b52, { emissive: 0x000000 });
  for (const x of [-1.5, 1.5]) box(g, 0.4, 2.8, 0.4, archMat, x, 1.4, -11.2);
  torus(g, 1.5, 0.22, archMat, 0, 2.8, -11.2, Math.PI);

  // 答題特效：綠色光柱、暖橘煙圈
  const beam = mesh(g, new THREE.CylinderGeometry(0.9, 0.9, 9, 20, 1, true), glow(0x5dff8a, 0.35), 0, 4.5, 0);
  const smoke = torus(g, 1, 0.16, glow(0xff9a3c, 0.7), 0, 0.3, 0);
  smoke.rotation.x = Math.PI / 2;
  beam.visible = smoke.visible = false;
  let beamT = 0, smokeT = 0;

  return {
    g,
    effect(id, ok) {
      const p = SPOTS[id];
      if (ok) { beam.position.set(p.x, 4.5, p.z); beamT = 1.6; }
      else { smoke.position.set(p.x, 0.3, p.z); smokeT = 1.2; }
    },
    lightArch(on) { archMat.emissive.setHex(on ? 0xffc21f : 0x000000); },
    setDone(id, done) { rings[id].visible = icons[id].visible = !done; },
    update(dt, t) {
      beamT = Math.max(0, beamT - dt);
      smokeT = Math.max(0, smokeT - dt);
      beam.visible = beamT > 0;
      beam.scale.set(beamT / 1.6, 1, beamT / 1.6);
      smoke.visible = smokeT > 0;
      smoke.scale.setScalar(1 + (1.2 - smokeT) * 1.6);
      smoke.position.y = 0.3 + (1.2 - smokeT) * 1.5;
      for (const d of dots) d.scale.setScalar(0.8 + Math.sin(t * 3 - d.userData.phase) * 0.35);
      Object.values(icons).forEach((ic, i) => { ic.rotation.y = t * 1.4; ic.position.y = 3.5 + Math.sin(t * 2 + i) * 0.15; });
      mist.forEach((m, i) => {
        const k = (t * 0.25 + i / 6) % 1;
        m.position.set(mo.x - 1.5 + Math.sin(i * 7) * 0.7, 0.3 + k * 1.9, mo.z - 0.2);
        m.scale.setScalar(0.5 + k);
      });
    }
  };
}

function makeDock() {
  const g = group();
  sea(g);
  for (let i = 0; i < 24; i++) box(g, 13, 0.25, 0.68, i % 2 ? 0x9b6a3e : 0x8d5f36, 0, -0.13, 8 - i * 0.7);
  for (let x = -6.3; x <= 6.4; x += 2.1) { cyl(g, 0.14, 0.14, 1.1, 0x6b4526, x, 0.5, -8.2, 7); ball(g, 0.11, glow(0xffdf8a), x, 1.15, -8.2); }
  box(g, 12.8, 0.1, 0.1, 0x6b4526, 0, 0.9, -8.2);
  for (const x of [-6.3, 6.3]) {
    for (let z = -6; z <= 6; z += 3) cyl(g, 0.14, 0.14, 1.1, 0x6b4526, x, 0.5, z, 7);
    box(g, 0.1, 0.1, 14, 0x6b4526, x, 0.9, -1.2);
  }
  const lh = lighthouse(g, -8, -14);
  const sky = mesh(g, new THREE.CylinderGeometry(0.4, 1.6, 30, 16, 1, true), glow(0xffe58a, 0.3), -8, 20, -14);
  const badges = [-2.4, 0, 2.4].map((x, i) =>
    mesh(g, new THREE.OctahedronGeometry(0.45), glow([0xff8a65, 0xffd54f, 0x81d4fa][i]), x, 3.6, -6));
  const fog = [...Array(16)].map((_, i) => ball(g, 1.3, glow(0xaab6c6, 0.2), ((i * 37) % 19) - 9, 0.4, -((i * 23) % 11) - 3, 8, 6));
  let win = true;
  return {
    g,
    setResult(ok) {
      win = ok;
      sky.visible = ok;
      badges.forEach(b => b.visible = ok);
      fog.forEach(f => f.visible = !ok);
      lh.beams.visible = ok;
    },
    update(dt, t) {
      lh.beams.rotation.y = t * 0.6;
      badges.forEach((b, i) => { b.rotation.y = t * 1.5 + i; b.position.y = 3.6 + Math.sin(t * 2 + i) * 0.2; });
      lh.lamp.material.color.setHex(win ? 0xffe89a : (Math.sin(t * 2.2) > 0 ? 0xff3b30 : 0x55302f));
      fog.forEach((f, i) => f.position.x += Math.sin(t * 0.4 + i) * dt * 0.4);
    }
  };
}

export function makeWorld(scene) {
  const camp = makeCamp(), trail = makeTrail(), dock = makeDock();
  scene.add(camp.g, trail.g, dock.g);
  const hemi = new THREE.HemisphereLight(0xffffff, 0x6a5a48, 2);
  const sun = new THREE.DirectionalLight(0xffffff, 2);
  sun.position.set(6, 12, 8);
  scene.add(hemi, sun);
  scene.background = new THREE.Color();
  scene.fog = new THREE.Fog(0xffffff, 26, 70);
  const MOODS = {
    camp:  { bg: 0x66598c, hemi: 1.5, sun: 0xffb27a, power: 1.6 },
    trail: { bg: 0xbfe3ef, hemi: 2.1, sun: 0xfff2d6, power: 2 },
    win:   { bg: 0xffd9a8, hemi: 2,   sun: 0xffd27a, power: 2.4 },
    fail:  { bg: 0x75839a, hemi: 1.5, sun: 0xb9c8dd, power: 0.9 }
  };
  let active = camp;
  return {
    trail, dock,
    show(name, mood = name) {
      active = { camp, trail, dock }[name];
      for (const s of [camp, trail, dock]) s.g.visible = s === active;
      const m = MOODS[mood];
      scene.background.setHex(m.bg);
      scene.fog.color.setHex(m.bg);
      hemi.intensity = m.hemi;
      sun.color.setHex(m.sun);
      sun.intensity = m.power;
    },
    update(dt, t) { active.update(dt, t); }
  };
}
