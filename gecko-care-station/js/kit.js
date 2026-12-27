// 低多邊形小工具
import * as THREE from 'three';

const cache = new Map();
export function mat(color, opt) {
  if (opt) return new THREE.MeshLambertMaterial({ color, flatShading: true, ...opt });
  if (!cache.has(color)) cache.set(color, new THREE.MeshLambertMaterial({ color, flatShading: true }));
  return cache.get(color);
}
export const glow = (color, opacity = 1) =>
  new THREE.MeshBasicMaterial({ color, transparent: opacity < 1, opacity, side: THREE.DoubleSide, depthWrite: opacity >= 1 });

export function mesh(parent, geo, material, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geo, typeof material === 'number' ? mat(material) : material);
  m.position.set(x, y, z);
  parent.add(m);
  return m;
}
export const box = (p, w, h, d, c, x, y, z) => mesh(p, new THREE.BoxGeometry(w, h, d), c, x, y, z);
export const cyl = (p, rt, rb, h, c, x, y, z, seg = 8) => mesh(p, new THREE.CylinderGeometry(rt, rb, h, seg), c, x, y, z);
export const cone = (p, r, h, c, x, y, z, seg = 8) => mesh(p, new THREE.ConeGeometry(r, h, seg), c, x, y, z);
export const ball = (p, r, c, x, y, z, w = 10, h = 8) => mesh(p, new THREE.SphereGeometry(r, w, h), c, x, y, z);
export const rock = (p, r, c, x, y, z) => mesh(p, new THREE.DodecahedronGeometry(r, 0), c, x, y, z);
export const torus = (p, r, t, c, x, y, z, arc = Math.PI * 2) => mesh(p, new THREE.TorusGeometry(r, t, 6, 24, arc), c, x, y, z);
export function group(parent, x = 0, y = 0, z = 0) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  if (parent) parent.add(g);
  return g;
}
