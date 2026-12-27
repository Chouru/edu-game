// 全部用 Web Audio 即時合成，不需要任何音檔
let ctx, master, music, timer, step = 0, nextTime = 0, muted = false;

const hz = m => 440 * Math.pow(2, (m - 69) / 12);

function tone(freq, start, dur, { type = 'sine', vol = 0.2, to, out = master } = {}) {
  const osc = ctx.createOscillator(), g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  if (to) osc.frequency.exponentialRampToValueAtTime(to, start + dur);
  g.gain.setValueAtTime(0.0001, start);
  g.gain.exponentialRampToValueAtTime(vol, start + 0.03);
  g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
  osc.connect(g).connect(out);
  osc.start(start);
  osc.stop(start + dur + 0.05);
}

// 溫馨背景音樂：C – Am – F – G，柔和和弦加音樂盒旋律
const CHORDS = [[48, 55, 64], [45, 52, 60], [41, 48, 57], [43, 50, 59]];
const MELODY = [
  76, 0, 79, 0, 84, 0, 79, 76,  72, 0, 76, 0, 81, 0, 76, 0,
  69, 0, 72, 0, 77, 0, 81, 79,  74, 0, 79, 0, 83, 0, 79, 0
];
const EIGHTH = 0.34;

function schedule() {
  if (ctx.state !== 'running') return;
  if (nextTime < ctx.currentTime) nextTime = ctx.currentTime + 0.05;
  while (nextTime < ctx.currentTime + 0.6) {
    const s = step % MELODY.length;
    if (s % 8 === 0) CHORDS[s / 8].forEach(m =>
      tone(hz(m), nextTime, EIGHTH * 8, { type: 'triangle', vol: 0.09, out: music }));
    if (MELODY[s]) tone(hz(MELODY[s]), nextTime, 0.9, { vol: 0.1, out: music });
    nextTime += EIGHTH;
    step++;
  }
}

// 必須由使用者點擊觸發（瀏覽器自動播放限制）
export function startAudio() {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  if (!ctx) {
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.8;
    master.connect(ctx.destination);
    music = ctx.createGain();
    music.gain.value = 0.55;
    music.connect(master);
    timer = setInterval(schedule, 150);
    document.addEventListener('visibilitychange', () => document.hidden ? ctx.suspend() : ctx.resume());
  }
  ctx.resume();
}

export function toggleMute() {
  muted = !muted;
  if (master) master.gain.setTargetAtTime(muted ? 0 : 0.8, ctx.currentTime, 0.05);
  return muted;
}

export function sfx(name) {
  if (!ctx) return;
  const t = ctx.currentTime;
  // 音效播放時暫時壓低背景音樂
  music.gain.cancelScheduledValues(t);
  music.gain.setTargetAtTime(0.18, t, 0.05);
  music.gain.setTargetAtTime(0.55, t + 1.1, 0.3);
  if (name === 'right') [72, 76, 79, 84].forEach((m, i) => tone(hz(m), t + i * 0.1, 0.45, { type: 'triangle', vol: 0.3 }));
  if (name === 'wrong') {
    tone(196, t, 0.28, { type: 'sawtooth', vol: 0.18, to: 150 });
    tone(147, t + 0.26, 0.5, { type: 'sawtooth', vol: 0.18, to: 82 });
  }
  if (name === 'bell') [88, 95].forEach((m, i) => tone(hz(m), t + i * 0.18, 1.4, { vol: 0.25 }));
  if (name === 'hint') [91, 96].forEach((m, i) => tone(hz(m), t + i * 0.09, 0.35, { vol: 0.16 }));
  if (name === 'win') [72, 76, 79, 84, 79, 84, 88].forEach((m, i) => tone(hz(m), t + i * 0.15, 0.6, { type: 'triangle', vol: 0.28 }));
  if (name === 'lose') [67, 63, 60, 55].forEach((m, i) => tone(hz(m), t + i * 0.3, 0.7, { type: 'triangle', vol: 0.22 }));
}
