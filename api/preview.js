// README card: an animated snake auto-playing on the contribution grid, eating random commit days.
// GitHub READMEs can't run scripts, so the moves are precomputed here and baked into SMIL animations.
import { fetchGrid } from './_grid.js';

const THEMES = {
  dark: { bg: '#0d1117', border: '#30363d', fg: '#e6edf3', empty: '#151b23', apple: '#56d364', snake: '#a371f7' },
  light: { bg: '#ffffff', border: '#d1d9e0', fg: '#1f2328', empty: '#eff2f5', apple: '#2da44e', snake: '#8250df' },
};
const ROWS = 7, C = 12, G = 3, P = 10, TOP = 34, LEN = 4, STEP = 0.12, APPLES = 12; // STEP = seconds per move

// Shortest path from head to target avoiding the body (BFS). Returns cells after the head, or null.
export function bfs(cols, body, target) {
  const key = ([x, y]) => x + y * cols;
  const blocked = new Set(body.slice(0, -1).map(key)); // tail moves out of the way
  const prev = new Map([[key(body[0]), null]]);
  const queue = [body[0]];
  while (queue.length) {
    const cur = queue.shift();
    if (cur[0] === target[0] && cur[1] === target[1]) {
      const path = [];
      for (let c = cur; prev.get(key(c)); c = prev.get(key(c))) path.unshift(c);
      return path;
    }
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const n = [cur[0] + dx, cur[1] + dy];
      if (n[0] < 0 || n[1] < 0 || n[0] >= cols || n[1] >= ROWS || prev.has(key(n)) || blocked.has(key(n))) continue;
      prev.set(key(n), cur); queue.push(n);
    }
  }
  return null;
}

// Head positions over time plus when each apple appears and is eaten, ending back where it started so the loop is seamless.
export function simulate(cols, appleCells) {
  const start = Array.from({ length: LEN }, (_, i) => [LEN - 1 - i, 3]);
  let body = start.map((c) => [...c]);
  const heads = [...[...start].reverse()]; // history oldest -> newest; last entry is the head
  const apples = [];
  const pool = [...appleCells];
  const walk = (path) => { for (const c of path) { heads.push(c); body = [c, ...body.slice(0, -1)]; } };
  while (apples.length < APPLES && pool.length) {
    const cell = pool.splice(Math.floor(Math.random() * pool.length), 1)[0];
    if (body.some(([x, y]) => x === cell.col && y === cell.row)) continue;
    const path = bfs(cols, body, [cell.col, cell.row]);
    if (!path) continue;
    const appear = heads.length - 1;
    walk(path);
    apples.push({ col: cell.col, row: cell.row, appear, eaten: heads.length - 1 });
  }
  // walk home: go to row 3 past the start, then let the body slide back into the start position
  const back = bfs(cols, body, start[LEN - 1]) || [];
  walk(back);
  for (let i = LEN - 2; i >= 0; i--) walk([start[i]]);
  return { heads, apples };
}

// The walk home can clip the body; a run where the head ever enters its own body is thrown away and redone.
const valid = ({ heads }) => heads.every((h, i) => !heads.slice(Math.max(0, i - LEN + 1), i).some(([x, y]) => x === h[0] && y === h[1]));
export function play(cols, appleCells) {
  for (let i = 0; i < 50; i++) { const run = simulate(cols, appleCells); if (valid(run)) return run; }
  return simulate(cols, []); // shortcut: no apples if 50 random runs all fail, never seen in testing
}

export default async function handler(req, res) {
  const t = THEMES[req.query?.theme === 'light' ? 'light' : 'dark'];
  let cells = [];
  try { cells = await fetchGrid(); } catch {}
  const cols = Math.max(53, ...cells.map((c) => c.col + 1));
  const w = P * 2 + cols * (C + G) - G, h = TOP + ROWS * (C + G) - G + P;
  const px = ([x, y]) => `${P + x * (C + G)} ${TOP + y * (C + G)}`;
  const { heads, apples } = play(cols, cells.filter((c) => c.level > 0));
  const steps = heads.length - LEN, dur = (steps * STEP).toFixed(2); // animation step 0 = heads[LEN - 1]
  const kt = (i) => ((i - (LEN - 1)) / steps).toFixed(4);

  const grid = cells.map((c) => `<rect x="${P + c.col * (C + G)}" y="${TOP + c.row * (C + G)}" width="${C}" height="${C}" rx="2" fill="${t.empty}"/>`).join('');
  const appleRects = apples.map((a) => `<rect x="${P + a.col * (C + G)}" y="${TOP + a.row * (C + G)}" width="${C}" height="${C}" rx="2" fill="${t.apple}" opacity="0">` +
    `<animate attributeName="opacity" values="0;1;0" keyTimes="0;${kt(a.appear)};${kt(a.eaten)}" calcMode="discrete" dur="${dur}s" repeatCount="indefinite"/></rect>`).join('');
  // segment i trails the head by i moves
  const snake = Array.from({ length: LEN }, (_, i) => {
    const s = C - i * 1.5, o = ((C - s) / 2).toFixed(2);
    const values = heads.slice(LEN - 1 - i, heads.length - i).map(px).join(';');
    return `<rect x="${o}" y="${o}" width="${s}" height="${s}" rx="3" fill="${t.snake}">` +
      `<animateTransform attributeName="transform" type="translate" values="${values}" dur="${dur}s" repeatCount="indefinite"/></rect>`;
  }).reverse().join(''); // head drawn last, on top

  res.setHeader('Content-Type', 'image/svg+xml');
  res.setHeader('Cache-Control', 'max-age=3600, s-maxage=3600');
  res.status(200).send(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
<rect x="0.5" y="0.5" width="${w - 1}" height="${h - 1}" rx="8" fill="${t.bg}" stroke="${t.border}"/>
<text x="${P}" y="22" fill="${t.fg}" font-family="-apple-system,Segoe UI,Helvetica,Arial,sans-serif" font-size="13">🐍 snake, eating my commits</text>
<text x="${w - P}" y="22" text-anchor="end" fill="${t.snake}" font-family="-apple-system,Segoe UI,Helvetica,Arial,sans-serif" font-size="13" font-weight="600">▶ click to play</text>
${grid}${appleRects}${snake}</svg>`);
}
