// Tracking parameters we know about, explained in plain words
const TRACKERS = {
  utm_source: 'which site or app you came from',
  utm_medium: 'the type of link, like email or ad',
  utm_campaign: 'which promotion it belongs to',
  fbclid: 'a Facebook click ID',
  gclid: 'a Google Ads click ID',
  igshid: 'an Instagram share ID',
};

function analyzeUrl(link) {
  const url = new URL(link); // splits the link into parts
  const found = [];

  // [...] makes a copy, so deleting while looping is safe
  for (const name of [...url.searchParams.keys()]) {
    if (Object.hasOwn(TRACKERS, name)) {
      found.push({ name, meaning: TRACKERS[name] });
      url.searchParams.delete(name);
    }
  }

  return { host: url.hostname, found, cleanLink: url.toString() };
}

module.exports = { analyzeUrl };

// Runs only when you type: node analyze.js "link"
if (require.main === module) {
  const link = process.argv[2];
  if (!link || !URL.canParse(link)) {
    console.log('Usage: node analyze.js "https://example.com/?utm_source=x"');
  } else {
    console.log(analyzeUrl(link));
  }
}
