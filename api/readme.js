// The profile README rendered by GitHub itself, so the game page can wrap it and look like the profile.
const RAW = 'https://raw.githubusercontent.com/proobker/proobker/main/';

export default async function handler(req, res) {
  try {
    const text = await (await fetch(RAW + 'README.md')).text();
    const r = await fetch('https://api.github.com/markdown', {
      method: 'POST', headers: { Accept: 'application/vnd.github+json', 'User-Agent': 'readme-snake' },
      body: JSON.stringify({ text, mode: 'gfm', context: 'proobker/proobker' }),
    });
    if (!r.ok) throw new Error(`markdown api ${r.status}`); // unauthenticated: 60/hour, the cache below keeps us well under
    const html = (await r.text()).replace(/(src|srcset)="\.\//g, `$1="${RAW}`);
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('Cache-Control', 's-maxage=3600, stale-while-revalidate=86400');
    res.status(200).send(html);
  } catch (e) {
    res.status(502).send(e.message);
  }
}
