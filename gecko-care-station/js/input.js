// 鍵盤、虛擬搖桿、點地移動
const keys = new Set();
const stick = { x: 0, z: 0, id: null };
const KEYMAP = { KeyW: 'u', ArrowUp: 'u', KeyS: 'd', ArrowDown: 'd', KeyA: 'l', ArrowLeft: 'l', KeyD: 'r', ArrowRight: 'r' };

export function initInput({ canvas, joystick, knob, onAct, onHint, onTap }) {
  addEventListener('keydown', e => {
    if (KEYMAP[e.code]) { keys.add(KEYMAP[e.code]); e.preventDefault(); }
    if (e.repeat) return;
    // 焦點在按鈕上時，空白鍵交給按鈕本身
    if (e.code === 'Space' && e.target.closest?.('button')) return;
    if (e.code === 'KeyE' || e.code === 'Space') onAct();
    if (e.code === 'KeyH') onHint();
  });
  addEventListener('keyup', e => keys.delete(KEYMAP[e.code]));
  addEventListener('blur', resetInput);

  const move = e => {
    const r = joystick.getBoundingClientRect();
    let x = (e.clientX - r.left - r.width / 2) / (r.width / 2);
    let z = (e.clientY - r.top - r.height / 2) / (r.height / 2);
    const len = Math.hypot(x, z);
    if (len > 1) { x /= len; z /= len; }
    stick.x = x; stick.z = z;
    knob.style.transform = `translate(${x * 36}px,${z * 36}px)`;
  };
  joystick.addEventListener('pointerdown', e => {
    if (stick.id !== null) return;
    stick.id = e.pointerId;
    joystick.setPointerCapture(e.pointerId);
    move(e);
  });
  joystick.addEventListener('pointermove', e => { if (e.pointerId === stick.id) move(e); });
  const end = e => { if (e.pointerId === stick.id) resetStick(knob); };
  joystick.addEventListener('pointerup', end);
  joystick.addEventListener('pointercancel', end);

  // 只認第一根手指，避免雙指誤觸
  canvas.addEventListener('pointerdown', e => { if (e.isPrimary) onTap(e.clientX, e.clientY); });
  for (const ev of ['gesturestart', 'dblclick', 'contextmenu']) document.addEventListener(ev, e => e.preventDefault());
}

function resetStick(knob) {
  stick.x = stick.z = 0;
  stick.id = null;
  if (knob) knob.style.transform = '';
}
export function resetInput() {
  keys.clear();
  resetStick(document.getElementById('knob'));
}
export function moveVector() {
  let x = stick.x + (keys.has('r') ? 1 : 0) - (keys.has('l') ? 1 : 0);
  let z = stick.z + (keys.has('d') ? 1 : 0) - (keys.has('u') ? 1 : 0);
  const len = Math.hypot(x, z);
  if (len < 0.15) return { x: 0, z: 0 };
  if (len > 1) { x /= len; z /= len; }
  return { x, z };
}
