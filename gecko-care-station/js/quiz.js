// 題庫：讀取 CSV、依提問者分組抽題
export const NPCS = ['thermo', 'chef', 'molt'];
export const PER_NPC = 2;

export function parseCSV(text) {
  const rows = [];
  let row = [], cell = '', quoted = false;
  const s = text.replace(/^\uFEFF/, '');
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (quoted) {
      if (c === '"' && s[i + 1] === '"') { cell += '"'; i++; }
      else if (c === '"') quoted = false;
      else cell += c;
    } else if (c === '"') quoted = true;
    else if (c === ',') { row.push(cell); cell = ''; }
    else if (c === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; }
    else if (c !== '\r') cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  const [head, ...body] = rows.filter(r => r.some(v => v.trim()));
  return body.map((r, n) => {
    if (r.length !== head.length) throw new Error(`questions.csv 第 ${n + 2} 列欄位數不符（內容含半形逗號時要用雙引號包住）`);
    return Object.fromEntries(head.map((h, i) => [h.trim(), r[i].trim()]));
  });
}

export async function loadBank() {
  const res = await fetch(new URL('../data/questions.csv', import.meta.url));
  if (!res.ok) throw new Error('讀不到 data/questions.csv（' + res.status + '）');
  return parseCSV(await res.text());
}

export function shuffle(list) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// 回傳 { thermo:[q,q], chef:[q,q], molt:[q,q] }；選項順序同步打亂
export function drawRound(bank) {
  const out = {};
  for (const npc of NPCS) {
    const pool = bank.filter(q => q.npc === npc);
    if (pool.length < PER_NPC) throw new Error(`${npc} 題目不足 ${PER_NPC} 題`);
    out[npc] = shuffle(pool).slice(0, PER_NPC).map(q => ({
      ...q,
      options: shuffle(['a', 'b', 'c', 'd'].map(k => ({
        text: q['option_' + k], correct: q.answer.toLowerCase() === k
      })))
    }));
  }
  return out;
}
