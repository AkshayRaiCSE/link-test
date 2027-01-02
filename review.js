const { analyzeUrl } = require('./analyze');
const { checkLink } = require('./checks');
const { xray, receipt } = require('./xray');

// Turns the redirect result into a review a person can read
function review({ chain, error, status, download, skipped }) {
  const first = new URL(chain[0]);
  const last = new URL(chain[chain.length - 1]);

  const trackers = new Map();
  const found = new Map(); // a Map avoids repeating the same warning
  const add = (text, serious = false) => found.set(text, serious);

  for (const link of chain) { // check every stop, not only the last
    for (const t of analyzeUrl(link).found) trackers.set(t.name, t.meaning);
    for (const w of checkLink(link)) add(w.text, w.serious);
  }

  // Things only the journey can show
  if (first.hostname !== last.hostname) add(`Sends you to a different site: ${last.hostname}`);
  if (chain.length > 3) add('Bounces through many redirects');
  if (chain.some((l, i) => i && l.startsWith('http:') && chain[i - 1].startsWith('https:'))) add('Drops from https to http on the way', true);
  if (download) add('The site tries to download a file', true);
  if (status === 401 || status === 403) add('The site did not let the checker in, so this result is incomplete');
  else if (status >= 400) add(`The site replied with an error (${status})`);
  if (error) add(`Could not finish checking: ${error}`);
  if (trackers.size) add('Carries tracking information');

  if (skipped) add('This looks like a one-time link, so it was not opened. Check the real site name in Link X-ray.');

  const warnings = [...found.keys()];
  const serious = [...found.values()].includes(true);

  return {
    chain,
    skipped: Boolean(skipped),
    xray: { pasted: xray(chain[0]), final: xray(last.href) },
    receipt: receipt(chain),
    cleanLink: analyzeUrl(last.href).cleanLink,
    warnings,
    trackers: [...trackers].map(([name, meaning]) => ({ name, meaning })),
    verdict: serious ? 'Avoid this link' : warnings.length ? 'Be careful' : 'No warnings found',
  };
}

module.exports = { review };
