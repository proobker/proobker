// Scrapes the public contribution calendar (no token needed). Files starting with _ are not routes on Vercel.
export async function fetchGrid(user = 'proobker') {
  const html = await (await fetch(`https://github.com/users/${user}/contributions`)).text();
  const counts = {};
  for (const [, id, text] of html.matchAll(/<tool-tip[^>]*for="(contribution-day-component-\d+-\d+)"[^>]*>([^<]*)<\/tool-tip>/g))
    counts[id] = parseInt(text) || 0; // "No contributions..." -> 0, "3 contributions..." -> 3
  const cells = [];
  for (const [tag] of html.matchAll(/<td[^>]*data-date[^>]*>/g)) {
    const [, row, col] = tag.match(/id="contribution-day-component-(\d+)-(\d+)"/);
    const id = `contribution-day-component-${row}-${col}`;
    cells.push({ date: tag.match(/data-date="([^"]+)"/)[1], row: +row, col: +col,
                 level: +tag.match(/data-level="(\d)"/)[1], count: counts[id] ?? 0 });
  }
  if (!cells.length) throw new Error('contribution calendar not found');
  return cells;
}
