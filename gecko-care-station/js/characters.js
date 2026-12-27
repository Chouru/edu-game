// 五個角色與動畫。所有角色正面朝 +Z
import * as THREE from 'three';
import { mat, glow, box, cyl, cone, ball, torus, group } from './kit.js';

function shadow(g, r) {
  const s = new THREE.Mesh(new THREE.CircleGeometry(r, 16), glow(0x000000, 0.22));
  s.rotation.x = -Math.PI / 2;
  s.position.y = 0.03;
  g.add(s);
}

// 可擺動的手腳：樞紐在上端
function limb(parent, x, y, len, r, color, endColor) {
  const pivot = group(parent, x, y, 0);
  cyl(pivot, r, r * 0.85, len, color, 0, -len / 2, 0, 6);
  ball(pivot, r * 1.25, endColor, 0, -len, 0, 6, 5);
  return pivot;
}

function face(head, r, happy) {
  for (const x of [-0.36, 0.36]) {
    if (happy) torus(head, r * 0.14, r * 0.04, 0x33231a, x * r, r * 0.05, r * 0.93, Math.PI);
    else ball(head, r * 0.11, 0x2b1c14, x * r, r * 0.03, r * 0.93, 6, 5);
    ball(head, r * 0.1, 0xf29b8b, x * r * 1.45, -r * 0.25, r * 0.82, 6, 5).scale.z = 0.3;
  }
}

export function makePlayer() {
  const root = group(), body = group(root);
  shadow(root, 0.55);
  const legL = limb(body, -0.18, 0.62, 0.45, 0.12, 0xf0c9a0, 0x7a4a28);
  const legR = limb(body, 0.18, 0.62, 0.45, 0.12, 0xf0c9a0, 0x7a4a28);
  box(body, 0.6, 0.24, 0.4, 0xc7a675, 0, 0.66, 0);
  box(body, 0.58, 0.48, 0.38, 0xf3ead2, 0, 1.0, 0);
  for (const x of [-0.22, 0.22]) box(body, 0.2, 0.5, 0.42, 0x2f6b45, x, 1.0, 0);
  const armL = limb(body, -0.39, 1.18, 0.42, 0.09, 0xf3ead2, 0xf0c9a0);
  const armR = limb(body, 0.39, 1.18, 0.42, 0.09, 0xf3ead2, 0xf0c9a0);
  // 淡藍紀錄本
  const bookMat = mat(0x9fd3ea, { emissive: 0x000000 });
  box(armL, 0.09, 0.34, 0.27, bookMat, -0.06, -0.45, 0.1);
  // 手電筒
  cyl(armR, 0.07, 0.07, 0.3, 0x39424e, 0, -0.45, 0.14).rotation.x = Math.PI / 2;
  ball(armR, 0.07, glow(0xfff3b0), 0, -0.45, 0.3);
  // 大背包
  const pack = group(body, 0, 1.0, -0.36);
  box(pack, 0.62, 0.66, 0.34, 0xa98d54, 0, 0, 0);
  box(pack, 0.42, 0.26, 0.1, 0x8d7240, 0, -0.14, -0.2);
  cyl(pack, 0.11, 0.11, 0.66, 0x6f8f5a, 0, 0.42, 0).rotation.z = Math.PI / 2;
  // 頭、探險帽、護目鏡、頭燈
  const head = group(body, 0, 1.72, 0);
  ball(head, 0.5, 0xf0c9a0, 0, 0, 0, 14, 10);
  face(head, 0.5);
  ball(head, 0.52, 0x5a3720, 0, 0.07, -0.09, 10, 8);
  cyl(head, 0.6, 0.66, 0.07, 0xf2c230, 0, 0.34, 0, 14);
  ball(head, 0.43, 0xf2c230, 0, 0.36, 0, 12, 8).scale.y = 0.75;
  for (const x of [-0.14, 0.14]) torus(head, 0.1, 0.035, 0x5c4630, x, 0.47, 0.43);
  ball(head, 0.06, glow(0xfff8c4), 0, 0.62, 0.34);
  // 地面扇形光
  const fan = new THREE.Mesh(new THREE.CircleGeometry(2.6, 16, -Math.PI / 2 - 0.4, 0.8), glow(0xffefaa, 0.2));
  fan.rotation.x = -Math.PI / 2;
  fan.position.set(0.3, 0.09, 0.2);
  root.add(fan);

  let phase = 0, cheerT = 0;
  return {
    root,
    cheer() { cheerT = 1.6; },
    update(dt, t, moving) {
      phase += dt * (moving ? 11 : 0);
      const swing = moving ? Math.sin(phase) * 0.7 : 0;
      legL.rotation.x = swing;
      legR.rotation.x = -swing;
      armL.rotation.x = -swing * 0.6 - 0.2;
      armR.rotation.x = swing * 0.4 - 0.5;
      pack.rotation.z = moving ? Math.sin(phase) * 0.09 : 0;
      body.position.y = moving ? Math.abs(Math.sin(phase)) * 0.08 : Math.sin(t * 2.2) * 0.02;
      cheerT = Math.max(0, cheerT - dt);
      bookMat.emissive.setHex(cheerT > 0 ? 0x2fd65c : 0x000000);
      if (cheerT > 0) body.position.y += Math.abs(Math.sin(cheerT * 8)) * 0.3;
    }
  };
}

function person({ coat, pants, skin = 0xf0c9a0, width = 0.6, height = 0.85, legLen = 0.7, headR = 0.36, happy = false }) {
  const root = group(), body = group(root);
  shadow(root, width);
  for (const x of [-width * 0.25, width * 0.25]) limb(body, x, legLen + 0.08, legLen, 0.13, pants, 0x3a2a20);
  const torsoY = legLen + height / 2;
  cyl(body, width * 0.42, width * 0.55, height, coat, 0, torsoY, 0, 10);
  const shoulder = torsoY + height * 0.35;
  const armL = limb(body, -width * 0.56, shoulder, 0.6, 0.1, coat, skin);
  const armR = limb(body, width * 0.56, shoulder, 0.6, 0.1, coat, skin);
  const head = group(body, 0, legLen + height + headR * 0.85, 0);
  ball(head, headR, skin, 0, 0, 0, 14, 10);
  face(head, headR, happy);
  return { root, body, head, armL, armR, torsoY, headR };
}

// 共用反應動畫：答對跳躍、答錯搖頭
function actor(p, idle) {
  let happy = 0, sad = 0;
  return {
    root: p.root,
    react(ok) { if (ok) happy = 1.4; else sad = 1.2; },
    update(dt, t) {
      happy = Math.max(0, happy - dt);
      sad = Math.max(0, sad - dt);
      p.body.position.y = Math.sin(t * 2) * 0.025 + Math.abs(Math.sin(happy * 9)) * 0.35;
      p.head.rotation.y = sad > 0 ? Math.sin(sad * 16) * 0.45 : 0;
      idle(t);
    }
  };
}

export function makeThermo() {
  const p = person({ coat: 0xfafafa, pants: 0x4a4f58, width: 0.52, height: 0.95, legLen: 0.95, headR: 0.34 });
  box(p.body, 0.09, 0.45, 0.04, 0xd9453f, -0.05, p.torsoY + 0.2, 0.27);
  box(p.body, 0.09, 0.45, 0.04, 0x3d7fd9, 0.05, p.torsoY + 0.2, 0.27);
  ball(p.head, 0.36, 0x4b2f22, 0, 0.1, -0.07);
  for (const x of [-0.13, 0.13]) torus(p.head, 0.105, 0.028, 0xe8a12c, x, 0.02, 0.35);
  const tips = [];
  for (const [x, c] of [[-0.14, 0xff5b4d], [0.14, 0x4da3ff]]) {
    cyl(p.head, 0.012, 0.012, 0.3, 0x777777, x, 0.52, 0);
    tips.push(ball(p.head, 0.06, glow(c), x, 0.69, 0));
  }
  // 紅外線測溫槍與溫濕度計
  box(p.armR, 0.12, 0.12, 0.34, 0xe9eef2, 0, -0.6, 0.15);
  box(p.armR, 0.1, 0.1, 0.06, 0xd9453f, 0, -0.6, 0.34);
  box(p.body, 0.18, 0.22, 0.08, 0x2e3a46, 0.3, p.torsoY - 0.35, 0.22);
  return actor(p, t => {
    p.armR.rotation.x = -0.9 + Math.sin(t * 1.3) * 0.2;
    tips.forEach((m, i) => m.scale.setScalar(1 + Math.sin(t * 4 + i * Math.PI) * 0.3));
  });
}

export function makeChef() {
  const p = person({ coat: 0xfff6e3, pants: 0x55433a, width: 0.95, height: 0.9, legLen: 0.5, headR: 0.39, happy: true });
  box(p.body, 0.55, 0.65, 0.08, 0x5d3a24, 0, p.torsoY - 0.15, 0.48);
  cyl(p.body, 0.09, 0.09, 0.2, 0xffffff, 0.13, p.torsoY - 0.02, 0.55);
  cone(p.body, 0.2, 0.3, 0xf08a35, 0, p.torsoY + 0.38, 0.4, 4).rotation.x = Math.PI;
  for (const x of [-0.11, 0.11]) ball(p.head, 0.09, 0x4a2e1c, x, -0.15, 0.36).scale.set(1.3, 0.55, 0.6);
  const hat = group(p.head, 0, 0.35, 0);
  cyl(hat, 0.27, 0.27, 0.34, 0xffffff, 0, 0.1, 0, 12);
  ball(hat, 0.35, 0xffffff, 0, 0.34, 0).scale.y = 0.65;
  hat.rotation.z = 0.12;
  // 大金屬量匙
  cyl(p.armL, 0.035, 0.035, 0.75, 0xaeb8c2, 0, -0.62, 0.22).rotation.x = 1.1;
  ball(p.armL, 0.17, 0xc6d0da, 0, -0.42, 0.6).scale.y = 0.4;
  return actor(p, t => {
    p.armR.rotation.z = 2.3 + Math.sin(t * 5) * 0.3;   // 揮手
    p.armL.rotation.x = -0.35;
  });
}

export function makeMolt() {
  const p = person({ coat: 0x4f8f9a, pants: 0x3f4a5c, width: 0.62, height: 0.88, legLen: 0.72 });
  cone(p.body, 0.62, 0.55, 0x8fa8ae, 0, p.torsoY + 0.2, 0, 10);
  torus(p.body, 0.24, 0.1, 0xb9a3dc, 0, p.torsoY + 0.48, 0).rotation.x = Math.PI / 2;
  ball(p.head, 0.37, 0x3c2a22, 0, 0.08, -0.08);
  ball(p.head, 0.4, 0x24345f, 0.06, 0.3, 0).scale.y = 0.4;
  ball(p.head, 0.05, 0x24345f, 0.06, 0.49, 0);
  // 放大鏡與噴霧瓶
  cyl(p.armR, 0.03, 0.03, 0.22, 0x5d3a24, 0, -0.68, 0.06);
  torus(p.armR, 0.17, 0.035, 0x8a6a3a, 0, -0.94, 0.06);
  mesh2(p.armR, 0, -0.94, 0.06);
  cyl(p.armL, 0.1, 0.1, 0.26, 0x9fd8e8, 0, -0.72, 0.08);
  box(p.armL, 0.09, 0.09, 0.2, 0x2f5f86, 0, -0.54, 0.12);
  p.body.rotation.x = 0.14;
  return actor(p, t => {
    p.armR.rotation.x = -1.9 + Math.sin(t * 1.6) * 0.25;
    p.armL.rotation.x = -0.25;
  });
}
function mesh2(parent, x, y, z) {
  const lens = new THREE.Mesh(new THREE.CircleGeometry(0.15, 16), glow(0xcdefff, 0.45));
  lens.position.set(x, y, z);
  parent.add(lens);
}

// 小雪團：超級雪花豹紋守宮（白底、深色斑點、全黑眼睛、圓胖尾巴）
export function makeGecko() {
  const root = group(), body = group(root);
  shadow(root, 0.5);
  const skin = 0xf6f2e8, dot = 0x3a3a3e;
  ball(body, 0.28, skin, 0, 0.27, 0).scale.set(0.95, 0.75, 1.55);
  const head = group(body, 0, 0.38, 0.52);
  ball(head, 0.24, skin, 0, 0, 0, 14, 10).scale.set(1.1, 0.75, 1.15);
  for (const x of [-0.17, 0.17]) {
    ball(head, 0.082, 0x0e0e10, x, 0.075, 0.13);
    ball(head, 0.022, glow(0xffffff), x * 1.1, 0.11, 0.2);
  }
  for (const [x, z] of [[-1, 0.25], [1, 0.25], [-1, -0.25], [1, -0.25]]) {
    const leg = cyl(body, 0.055, 0.055, 0.32, skin, x * 0.31, 0.16, z);
    leg.rotation.z = x * 0.95;
    ball(body, 0.075, skin, x * 0.44, 0.07, z + 0.03).scale.y = 0.45;
  }
  const tail = group(body, 0, 0.25, -0.38);
  ball(tail, 0.17, skin, 0, 0, -0.14).scale.set(1, 0.85, 1.45);
  ball(tail, 0.11, skin, 0, 0, -0.39).scale.z = 1.3;
  cone(tail, 0.06, 0.2, skin, 0, 0, -0.58).rotation.x = -Math.PI / 2;
  const spots = [[0.1, 0.47, 0.18], [-0.13, 0.46, 0.02], [0.04, 0.48, -0.14], [0.17, 0.42, -0.22], [-0.07, 0.45, -0.28], [-0.19, 0.4, 0.19]];
  spots.forEach(([x, y, z], i) => ball(body, i % 2 ? 0.045 : 0.032, dot, x, y, z, 6, 4).scale.y = 0.4);
  for (const [x, z] of [[0.08, -0.1], [-0.07, -0.22], [0.02, -0.38]]) ball(tail, 0.035, dot, x, 0.13, z, 6, 4).scale.y = 0.4;
  for (const [x, z] of [[0.07, -0.08], [-0.1, 0.02]]) ball(head, 0.03, dot, x, 0.17, z, 6, 4).scale.y = 0.4;
  return {
    root,
    update(dt, t) {
      tail.rotation.y = Math.sin(t * 2.4) * 0.35;
      head.rotation.y = Math.sin(t * 0.9) * 0.2;
      body.position.y = Math.abs(Math.sin(t * 2)) * 0.03;
    }
  };
}
