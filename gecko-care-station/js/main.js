// 遊戲流程：cover → transition → explore ⇄ quiz → ending
import * as THREE from 'three';
import { loadBank, drawRound, NPCS, PER_NPC } from './quiz.js';
import { startAudio, toggleMute, sfx } from './audio.js';
import { makeWorld, SPOTS, REST } from './world.js';
import { makePlayer, makeThermo, makeChef, makeMolt, makeGecko } from './characters.js';
import { glow, cone, group } from './kit.js';
import { initInput, moveVector, resetInput } from './input.js';

const $ = id => document.getElementById(id);
const PASS = 4, MAX_HEARTS = 5, ASK_DIST = 2.1, LEAVE_DIST = 3;

const INFO = {
  thermo: {
    name: '溫控博士', badge: '🌡️',
    greet: '你來得正好！守宮不會自己流汗發抖調體溫，牠靠「換位置」。幫我判斷一下。',
    next: '溫度這件事，量過才算數。再來一題！',
    bye: '溫度關卡完成，記得先量再判斷。',
    tip: '溫控博士在紅藍平台上，他關心熱區、冷區和安全控溫。'
  },
  chef: {
    name: '餐盤主廚', badge: '🥣',
    greet: '歡迎光臨守宮餐桌！吃得對，比吃得多重要。考考你。',
    next: '別急著收盤子，還有第二道題目。',
    bye: '營養關卡完成！均衡又安全，才是好菜單。',
    tip: '餐盤主廚在木桌旁，他關心昆蟲、鈣粉和食慾。'
  },
  molt: {
    name: '換皮偵探', badge: '🔍',
    greet: '噓……有隻守宮的皮色變得霧霧的。仔細觀察，再告訴我你的判斷。',
    next: '線索還沒查完，接著看下一個。',
    bye: '觀察關卡完成。好偵探從不急著下結論。',
    tip: '換皮偵探在石窟旁，他關心脫皮和身體異常訊號。'
  }
};

const renderer = new THREE.WebGLRenderer({ canvas: $('scene'), antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(48, 1, 0.1, 200);
const world = makeWorld(scene);
const player = makePlayer();
const gecko = makeGecko();
const npcs = { thermo: makeThermo(), chef: makeChef(), molt: makeMolt() };
scene.add(player.root, gecko.root, ...NPCS.map(id => npcs[id].root));

const arrow = group(scene);
cone(arrow, 0.22, 0.55, glow(0xffe066), 0, 0, 1.35, 6).rotation.x = Math.PI / 2;

const labels = {};
for (const [id, text] of [...NPCS.map(id => [id, INFO[id].name]), ['gecko', '小雪團']]) {
  const el = document.createElement('div');
  el.className = 'tag';
  el.textContent = text;
  $('labels').appendChild(el);
  labels[id] = el;
}

let bank = [], S = null, state = 'loading', tapTarget = null, toastTimer = 0, hintTimer = 0, timers = [];
const later = (fn, ms) => timers.push(setTimeout(fn, ms));

function newRound() {
  timers.forEach(clearTimeout);
  timers = [];
  S = {
    round: drawRound(bank), score: 0, hearts: MAX_HEARTS, correct: 0, answered: 0,
    done: { thermo: 0, chef: 0, molt: 0 }, wrong: [], badges: [], armed: true, npc: null, q: null, tries: 0, locked: false
  };
  world.trail.lightArch(false);
  NPCS.forEach(id => world.trail.setDone(id, false));
  updateHud();
}

function show(name) {
  for (const id of ['cover', 'hud', 'quiz', 'ending']) $(id).classList.toggle('hidden', id !== name && !(name === 'quiz' && id === 'hud'));
  $('labels').classList.toggle('hidden', name === 'cover');
  $('hud').style.visibility = name === 'quiz' ? 'hidden' : '';
}

function toCover() {
  newRound();
  state = 'cover';
  world.show('camp');
  player.root.position.set(0, 0.1, 4);
  player.root.rotation.y = Math.PI;
  gecko.root.position.set(-1.3, 0.1, 3.2);
  gecko.root.rotation.y = 0.6;
  NPCS.forEach(id => npcs[id].root.visible = false);
  show('cover');
}

function toTrail() {
  state = 'explore';
  world.show('trail');
  player.root.position.set(0, 0, 8);
  player.root.rotation.y = Math.PI;
  gecko.root.position.set(REST.x, 0.25, REST.z);
  gecko.root.rotation.y = -0.8;
  NPCS.forEach(id => {
    const n = npcs[id].root;
    n.visible = true;
    n.position.set(SPOTS[id].x, 0.12, SPOTS[id].z);
    n.rotation.y = 0;
  });
  tapTarget = null;
  resetInput();
  snapCamera = true;
  show('hud');
  toast('靠近照護員就能開始挑戰！先觀察，再判斷。', 4);
}

function transition(fn) {
  state = 'transition';
  $('vignette').classList.add('on');
  sfx('bell');
  later(() => { fn(); $('vignette').classList.remove('on'); }, 750);
}

function toast(text, seconds = 3) {
  $('toast').textContent = text;
  $('toast').classList.remove('hidden');
  toastTimer = seconds;
}

function effect(cls) {
  const f = $('flash');
  f.className = '';
  void f.offsetWidth;   // 重新觸發 CSS 動畫
  f.className = cls;
}

function updateHud() {
  $('score').textContent = S.score;
  $('hearts').textContent = '❤'.repeat(S.hearts) + '♡'.repeat(MAX_HEARTS - S.hearts);
  $('progress').textContent = S.answered;
  $('badges').textContent = S.badges.join(' ');
}

const dist = id => Math.hypot(player.root.position.x - SPOTS[id].x, player.root.position.z - SPOTS[id].z);
const pending = () => NPCS.filter(id => S.done[id] < PER_NPC);
const nearest = () => pending().sort((a, b) => dist(a) - dist(b))[0];

// ---------- 題目 ----------
function openQuiz(id) {
  state = 'quiz';
  S.npc = id;
  S.armed = false;
  tapTarget = null;
  resetInput();
  const n = npcs[id].root;
  n.rotation.y = Math.atan2(player.root.position.x - n.position.x, player.root.position.z - n.position.z);
  player.root.rotation.y = Math.atan2(n.position.x - player.root.position.x, n.position.z - player.root.position.z);
  show('quiz');
  ask();
}

function ask() {
  const id = S.npc, q = S.round[id][S.done[id]];
  S.q = q; S.tries = 0; S.locked = false;
  $('qWho').textContent = `${INFO[id].badge} ${INFO[id].name}`;
  $('qNo').textContent = `第 ${S.done[id] + 1} / ${PER_NPC} 題`;
  $('qLine').textContent = S.done[id] ? INFO[id].next : INFO[id].greet;
  $('qText').textContent = q.question;
  $('hintBox').classList.add('hidden');
  $('qFeedback').classList.add('hidden');
  $('qNext').classList.add('hidden');
  $('qHint').classList.remove('hidden');
  $('qOptions').replaceChildren(...q.options.map((opt, i) => {
    const b = document.createElement('button');
    b.className = 'opt';
    b.textContent = `${'ABCD'[i]}. ${opt.text}`;
    b.onclick = () => answer(opt, b);
    return b;
  }));
  document.querySelector('#quiz .sheet').scrollTop = 0;
}

function showHint(lead) {
  $('hintText').textContent = `小雪團：${lead}${S.q.hint}`;
  $('hintBox').classList.remove('hidden');
  // 3D 小雪團跑到阿芽身邊
  hintTimer = 6;
  sfx('hint');
}

function feedback(text, ok) {
  const f = $('qFeedback');
  f.textContent = text;
  f.className = 'feedback' + (ok ? '' : ' bad');
}

function answer(opt, button) {
  if (state !== 'quiz' || S.locked) return;
  const id = S.npc, q = S.q;
  S.tries++;
  button.disabled = true;
  npcs[id].react(opt.correct);
  world.trail.effect(id, opt.correct);

  if (opt.correct) {
    button.classList.add('right');
    S.score += S.tries === 1 ? 100 : 50;
    S.correct++;
    player.cheer();
    sfx('right');
    effect('good');
    feedback(q.correct_feedback, true);
    finishQuestion();
    return;
  }

  button.classList.add('wrong');
  S.hearts = Math.max(0, S.hearts - 1);
  sfx('wrong');
  effect('bad');
  document.body.classList.add('shake');
  later(() => document.body.classList.remove('shake'), 500);
  if (S.tries === 1) S.wrong.push({ q, picked: opt.text });

  if (S.tries === 1 && S.hearts > 0) {
    showHint('別急，給你一個線索。');
    feedback(q.wrong_feedback + ' 再試一次！', false);
    updateHud();
    $('hintBox').scrollIntoView({ block: 'nearest' });
  } else {
    // 第二次答錯或愛心歸零：公布答案
    const right = q.options.findIndex(o => o.correct);
    $('qOptions').children[right].classList.add('right');
    feedback(`${q.wrong_feedback} 正確答案是「${q.options[right].text}」`, false);
    finishQuestion();
  }
}

function finishQuestion() {
  const id = S.npc;
  S.locked = true;
  S.done[id]++;
  S.answered++;
  if (S.done[id] === PER_NPC) {
    S.badges.push(INFO[id].badge);
    world.trail.setDone(id, true);
    $('qLine').textContent = INFO[id].bye;
  }
  [...$('qOptions').children].forEach(b => b.disabled = true);
  $('qFeedback').classList.remove('hidden');
  $('qHint').classList.add('hidden');
  const more = S.hearts > 0 && S.done[id] < PER_NPC;
  $('qNext').textContent = more ? '下一題' : (S.hearts === 0 || S.answered === NPCS.length * PER_NPC) ? '看結果' : '繼續巡邏';
  $('qNext').classList.remove('hidden');
  updateHud();
  $('qNext').scrollIntoView({ block: 'nearest' });
}

function next() {
  if (state !== 'quiz' || !S.locked) return;
  if (S.hearts === 0) return transition(toEnding);
  if (S.done[S.npc] < PER_NPC) return ask();
  show('hud');
  if (S.answered === NPCS.length * PER_NPC) {
    state = 'transition';
    world.trail.lightArch(true);
    effect('gold');
    sfx('bell');
    toast('六項判斷完成！認證拱門亮起來了。', 3);
    later(() => transition(toEnding), 2200);
  } else {
    state = 'explore';
    toast(`${INFO[S.npc].name}：${INFO[S.npc].bye}`, 3.5);
  }
}

// ---------- 結局 ----------
function toEnding() {
  const ok = S.hearts > 0 && S.correct >= PASS;
  state = 'ending';
  world.show('dock', ok ? 'win' : 'fail');
  world.dock.setResult(ok);
  player.root.position.set(0, 0, 0);
  player.root.rotation.y = 0;
  gecko.root.position.set(1.1, 0, 0.6);
  gecko.root.rotation.y = -0.3;
  [['thermo', -2.5], ['chef', -1.3], ['molt', 2.3]].forEach(([id, x]) => {
    npcs[id].root.position.set(x, 0, -1.2);
    npcs[id].root.rotation.y = 0;
    npcs[id].root.visible = true;
  });
  show('ending');
  $('endTitle').textContent = ok ? '🏅 任務成功！正式照護員認證' : '🌫️ 見習重修：再觀察一次';
  $('endStats').textContent = `照護得分 ${S.score}｜答對 ${S.correct} / 6 題｜信任度 ${S.hearts * 20}%`;
  $('endLine').textContent = ok
    ? '阿芽，你學會了聽懂守宮的訊號，棲地燈塔重新亮起來了！'
    : S.hearts === 0
      ? '信任度用完了。沒關係，照護員都是從反覆觀察學起的，看看回顧再出發。'
      : '燈塔還差一點能量。答對 4 題就能通過，看看回顧再挑戰一次！';
  $('review').classList.add('hidden');
  $('review').replaceChildren(...(S.wrong.length ? S.wrong.map(({ q, picked }) => {
    const d = document.createElement('div');
    for (const line of [q.question, `你第一次選：${picked}`, `正確答案：${q['option_' + q.answer.toLowerCase()]}`, `提示：${q.hint}`]) {
      const p = document.createElement('p');
      p.textContent = line;
      d.appendChild(p);
    }
    return d;
  }) : [Object.assign(document.createElement('p'), { textContent: '這一輪沒有錯題，太棒了！' })]));
  $('reviewBtn').textContent = '查看錯題回顧';
  sfx(ok ? 'win' : 'lose');
}

// ---------- 操作 ----------
function act() {
  if (state !== 'explore') return;
  const id = nearest();
  if (id && dist(id) < LEAVE_DIST) openQuiz(id);
  else toast('再靠近一點照護員，才能互動喔。', 2);
}
function help() {
  if (state === 'quiz' && !S.locked) showHint('');
  else if (state === 'explore') {
    const id = nearest();
    hintTimer = 4;
    sfx('hint');
    toast(`小雪團：${id ? INFO[id].tip : '都完成了！'}`, 4);
  }
}

const ray = new THREE.Raycaster(), floor = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
function tap(cx, cy) {
  if (state !== 'explore') return;
  ray.setFromCamera(new THREE.Vector2(cx / innerWidth * 2 - 1, -(cy / innerHeight) * 2 + 1), camera);
  const hit = ray.ray.intersectPlane(floor, new THREE.Vector3());
  if (hit) tapTarget = hit;
}

function walk(dt) {
  const p = player.root.position;
  let { x, z } = moveVector();
  if (x || z) tapTarget = null;
  else if (tapTarget) {
    const dx = tapTarget.x - p.x, dz = tapTarget.z - p.z, d = Math.hypot(dx, dz);
    if (d < 0.2) tapTarget = null;
    else { x = dx / d; z = dz / d; }
  }
  if (!x && !z) return false;
  p.x += x * 5 * dt;
  p.z += z * 5 * dt;
  // 不穿過照護員，也不走出島外
  for (const id of NPCS) {
    const dx = p.x - SPOTS[id].x, dz = p.z - SPOTS[id].z, d = Math.hypot(dx, dz);
    if (d < 1.1 && d > 0) { p.x = SPOTS[id].x + dx / d * 1.1; p.z = SPOTS[id].z + dz / d * 1.1; }
  }
  const r = Math.hypot(p.x, p.z);
  if (r > 12.5) { p.x *= 12.5 / r; p.z *= 12.5 / r; tapTarget = null; }
  player.root.rotation.y = Math.atan2(x, z);
  return true;
}

function drawMap() {
  const c = $('minimap').getContext('2d');
  const at = (x, z) => [70 + x * 5, 70 + z * 5];
  const dot = (x, z, color, r) => { c.fillStyle = color; c.beginPath(); c.arc(...at(x, z), r, 0, Math.PI * 2); c.fill(); };
  c.clearRect(0, 0, 140, 140);
  const colors = { thermo: '#d9453f', chef: '#f08a35', molt: '#3d7f8c' };
  NPCS.forEach(id => dot(SPOTS[id].x, SPOTS[id].z, S.done[id] < PER_NPC ? colors[id] : '#999', 9));
  dot(player.root.position.x, player.root.position.z, '#fff', 8);
  dot(player.root.position.x, player.root.position.z, '#2f6b45', 5);
}

// ---------- 鏡頭與迴圈 ----------
let snapCamera = true, portrait = false;
const camPos = new THREE.Vector3(), camLook = new THREE.Vector3(), look = new THREE.Vector3(), v = new THREE.Vector3();

function updateCamera(dt, t) {
  const p = player.root.position, k = portrait ? 1.35 : 1;
  if (state === 'cover' || (state === 'transition' && !$('cover').classList.contains('hidden'))) {
    const push = state === 'transition' ? 2.5 : 0;   // 出發時推進鏡頭
    camPos.set(portrait ? 0 : 1.6, 3.6, 4 + 6.5 * k - push);
    camLook.set(portrait ? 0 : 1.2, portrait ? -1 : 1.3, 0);
  } else if (state === 'ending') {
    // 寬螢幕把畫面往右移，讓角色露在結算卡左側
    const side = portrait ? 0 : 2.6;
    camPos.set(side + Math.sin(t * 0.2) * 0.6, 4.5 * k, 10 * k);
    camLook.set(side, portrait ? -1.8 : 1.6, -3);
  } else {
    camPos.set(p.x, 8 * k, p.z + 9 * k);
    camLook.set(p.x, portrait && state === 'quiz' ? -2.5 : 0.8, p.z - 1);
  }
  const a = snapCamera ? 1 : 1 - Math.exp(-dt * 4);
  camera.position.lerp(camPos, a);
  look.lerp(camLook, a);
  camera.lookAt(look);
  snapCamera = false;
}

function placeLabel(el, obj, height) {
  v.copy(obj.position);
  v.y += height;
  v.project(camera);
  el.style.display = obj.visible && v.z < 1 ? '' : 'none';
  el.style.left = `${(v.x + 1) / 2 * innerWidth}px`;
  el.style.top = `${(1 - v.y) / 2 * innerHeight}px`;
}

function resize() {
  renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / innerHeight;
  portrait = camera.aspect < 0.85;
  camera.updateProjectionMatrix();
}

const clock = new THREE.Clock();
function frame() {
  const dt = Math.min(clock.getDelta(), 0.05), t = clock.elapsedTime;
  let moving = false;
  if (state === 'explore') {
    moving = walk(dt);
    const id = nearest();
    if (!S.armed && (!S.npc || dist(S.npc) > LEAVE_DIST)) S.armed = true;
    if (id && S.armed && dist(id) < ASK_DIST) openQuiz(id);
    drawMap();
  }
  const target = (state === 'explore') && nearest();
  arrow.visible = !!target && dist(target) > LEAVE_DIST;
  if (arrow.visible) {
    arrow.position.set(player.root.position.x, 0.35, player.root.position.z);
    arrow.rotation.y = Math.atan2(SPOTS[target].x - arrow.position.x, SPOTS[target].z - arrow.position.z);
  }

  // 小雪團：呼叫時滑到阿芽旁邊，之後回休息區
  if (state === 'explore' || state === 'quiz') {
    hintTimer = Math.max(0, hintTimer - dt);
    const p = player.root.position;
    v.set(hintTimer ? p.x + 1.2 : REST.x, hintTimer ? 0 : 0.25, hintTimer ? p.z + 0.4 : REST.z);
    gecko.root.position.lerp(v, 1 - Math.exp(-dt * 5));
  }
  if (toastTimer > 0 && (toastTimer -= dt) <= 0) $('toast').classList.add('hidden');

  player.update(dt, t, moving);
  gecko.update(dt, t);
  NPCS.forEach(id => npcs[id].update(dt, t));
  world.update(dt, t);
  updateCamera(dt, t);
  camera.updateMatrixWorld();
  NPCS.forEach(id => placeLabel(labels[id], npcs[id].root, 3));
  placeLabel(labels.gecko, gecko.root, 0.95);
  renderer.render(scene, camera);
}

function bindUI() {
  $('start').onclick = () => {
    if (state !== 'cover') return;
    startAudio();
    transition(toTrail);
  };
  $('mute').onclick = e => {
    startAudio();
    e.currentTarget.textContent = toggleMute() ? '🔇' : '🔊';
    e.currentTarget.blur();
  };
  document.querySelectorAll('.tabs button').forEach(b => b.onclick = () => {
    document.querySelectorAll('.tabs button').forEach(x => x.classList.toggle('on', x === b));
    document.querySelectorAll('.card').forEach((c, i) => c.classList.toggle('on', i === Number(b.dataset.tab)));
  });
  $('act').onclick = e => { e.currentTarget.blur(); act(); };
  $('help').onclick = e => { e.currentTarget.blur(); help(); };
  $('qHint').onclick = help;
  $('qNext').onclick = next;
  $('reviewBtn').onclick = () => {
    const hidden = $('review').classList.toggle('hidden');
    $('reviewBtn').textContent = hidden ? '查看錯題回顧' : '收起回顧';
  };
  $('again').onclick = () => { startAudio(); transition(() => { toCover(); snapCamera = true; }); };
  initInput({ canvas: $('scene'), joystick: $('joystick'), knob: $('knob'), onAct: act, onHint: help, onTap: tap });
  addEventListener('resize', resize);
}

async function boot() {
  window.__booted = true;
  try {
    bank = await loadBank();
    bindUI();
    resize();
    toCover();
    renderer.setAnimationLoop(frame);
    $('loading').classList.add('hidden');
  } catch (err) {
    $('loading').textContent = `啟動失敗：${err.message}`;
    console.error(err);
  }
}
boot();
