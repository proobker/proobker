// README card: the real contribution grid with a snake on it, linking to the game.
import { fetchGrid } from './_grid.js';

const COLORS = ['#161b22', '#0e4429', '#006d32', '#26a641', '#39d353'];
const C = 12, G = 3, P = 10, TOP = 34; // cell, gap, padding, header height

export default async function handler(req, res) {
  let cells = [];
  try { cells = await fetchGrid(); } catch {}
  const cols = Math.max(53, ...cells.map((c) => c.col + 1));
  const w = P * 2 + cols * (C + G) - G, h = TOP + 7 * (C + G) - G + P;
  const xy = (col, row) => [P + col * (C + G), TOP + row * (C + G)];
  const rects = cells.map((c) => { const [x, y] = xy(c.col, c.row); return `<rect x="${x}" y="${y}" width="${C}" height="${C}" rx="2" fill="${COLORS[c.level]}"/>`; });
  const snake = [0, 1, 2, 3].map((i) => { const [x, y] = xy(8 - i, 3), s = C - i * 1.5, o = (C - s) / 2; return `<rect x="${x + o}" y="${y + o}" width="${s}" height="${s}" rx="3" fill="#a371f7"/>`; });
  const total = cells.reduce((s, c) => s + c.count, 0);
  res.setHeader('Content-Type', 'image/svg+xml');
  res.setHeader('Cache-Control', 'max-age=3600, s-maxage=3600');
  res.status(200).send(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
<rect width="${w}" height="${h}" rx="8" fill="#0d1117" stroke="#30363d"/>
<text x="${P}" y="22" fill="#e6edf3" font-family="-apple-system,Segoe UI,Helvetica,Arial,sans-serif" font-size="13">${total} contributions in the last year</text>
<text x="${w - P}" y="22" text-anchor="end" fill="#a371f7" font-family="-apple-system,Segoe UI,Helvetica,Arial,sans-serif" font-size="13" font-weight="600">▶ click to play snake</text>
${rects.join('')}${snake.join('')}</svg>`);
}
