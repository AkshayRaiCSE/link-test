const net = require('node:net');
const { analyzeUrl } = require('./analyze');

// Turns the redirect result into a review a person can read
function review({ chain, error }) {
  const first = new URL(chain[0]);
  const last = new URL(chain[chain.length - 1]);
  const { cleanLink } = analyzeUrl(last.href);

  const trackers = new Map(); // look at every stop, not only the last
  for (const link of chain) {
    for (const t of analyzeUrl(link).found) trackers.set(t.name, t.meaning);
  }

  const warnings = [];
  if (error) warnings.push(`Could not finish checking: ${error}`);
  if (last.protocol === 'http:') warnings.push('The link is not encrypted (no https)');
  if (first.hostname !== last.hostname) warnings.push(`It sends you to a different site: ${last.hostname}`);
  if (chain.some((l) => new URL(l).hostname.includes('xn--'))) warnings.push('The name uses special letters that can imitate another site');
  if (chain.some((l) => net.isIP(new URL(l).hostname.replace(/[[\]]/g, '')))) warnings.push('It uses a number address instead of a site name');
  if (chain.some((l) => new URL(l).username)) warnings.push('It has an "@" trick that can hide the real site');
  if (trackers.size) warnings.push('It carries tracking information');

  return {
    chain,
    cleanLink,
    warnings,
    trackers: [...trackers].map(([name, meaning]) => ({ name, meaning })),
    verdict: warnings.length ? 'Be careful' : 'No warnings found',
  };
}

module.exports = { review };
