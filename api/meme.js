// Serves a random hand-picked meme on every request; no-cache makes GitHub's image proxy refetch per view.
const COUNT = 31; // memes are .github/assets/memes/01.jpg .. 31.jpg
const BASE = 'https://raw.githubusercontent.com/proobker/proobker/main/.github/assets/memes/';

export default async function handler(req, res) {
  const n = String(1 + Math.floor(Math.random() * COUNT)).padStart(2, '0');
  const img = await fetch(`${BASE}${n}.jpg`);
  if (!img.ok) return res.status(502).send('meme fetch failed');
  res.setHeader('Content-Type', 'image/jpeg');
  res.setHeader('Cache-Control', 'no-cache, no-store, max-age=0, must-revalidate');
  res.status(200).send(Buffer.from(await img.arrayBuffer()));
}
