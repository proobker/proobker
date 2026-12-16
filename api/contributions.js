import { fetchGrid } from './_grid.js';

export default async function handler(req, res) {
  try {
    res.setHeader('Cache-Control', 's-maxage=3600, stale-while-revalidate=86400');
    res.status(200).json(await fetchGrid());
  } catch (e) {
    res.status(502).json({ error: e.message });
  }
}
