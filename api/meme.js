// Serves a different programming meme on every request; no-cache makes GitHub's image proxy refetch per view.
const FALLBACK = [
  '01-excel-database.jpg', '02-read-the-stacktrace.jpg', '03-pseudo-code.jpg',
  '04-rewrite-in-rust.jpg', '05-test-password.jpg', '06-new-critical-vuln.jpg',
].map((f) => `https://raw.githubusercontent.com/proobker/proobker/main/.github/assets/memes/${f}`);

const pick = (a) => a[Math.floor(Math.random() * a.length)];

async function memeUrl() {
  try {
    const sub = pick(['ProgrammerHumor', 'programmingmemes', 'codingmemes']);
    const r = await fetch(`https://meme-api.com/gimme/${sub}/20`, { signal: AbortSignal.timeout(4000) });
    const ok = (await r.json()).memes.filter((m) => !m.nsfw && !m.spoiler && /\.(png|jpe?g|gif)$/i.test(m.url));
    if (ok.length) return pick(ok).url;
  } catch {}
  return pick(FALLBACK);
}

export default async function handler(req, res) {
  let img = await fetch(await memeUrl(), { signal: AbortSignal.timeout(5000) }).catch(() => null);
  if (!img?.ok) img = await fetch(pick(FALLBACK));
  res.setHeader('Content-Type', img.headers.get('content-type') || 'image/jpeg');
  res.setHeader('Cache-Control', 'no-cache, no-store, max-age=0, must-revalidate');
  res.status(200).send(Buffer.from(await img.arrayBuffer()));
}
