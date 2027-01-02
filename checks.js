const net = require('node:net');

const SHORTENERS = ['bit.ly', 'tinyurl.com', 't.co', 'goo.gl', 'is.gd', 'cutt.ly', 'rb.gy', 'shorturl.at', 'ow.ly'];
const RISKY_ENDINGS = ['zip', 'mov', 'xyz', 'top', 'click', 'tk', 'ml', 'ga', 'cf', 'gq'];
const BRANDS = {
  google: ['google.com', 'google.co.in'], amazon: ['amazon.com', 'amazon.in'],
  paypal: ['paypal.com'], linkedin: ['linkedin.com'], instagram: ['instagram.com'],
  facebook: ['facebook.com'], whatsapp: ['whatsapp.com'], netflix: ['netflix.com'],
  microsoft: ['microsoft.com'], apple: ['apple.com'], paytm: ['paytm.com'], flipkart: ['flipkart.com'],
};
const BAIT = ['redeem', 'gift', 'free', 'prize', 'winner', 'reward', 'verify', 'login', 'signin', 'password', 'unlock', 'suspended', 'urgent', 'kyc', 'otp'];

// Looks at every part of one link. serious = a strong sign of a trap
function checkLink(link) {
  const url = new URL(link);
  const host = url.hostname.replace(/\.$/, '');
  const found = [];
  const add = (text, serious = false) => found.push({ text, serious });

  // Scheme and login part
  if (url.protocol === 'http:') add('Not encrypted (no https)');
  if (url.username || url.password) add('Has an "@" trick that can hide the real site', true);

  // Site name
  const isIp = net.isIP(host.replace(/[[\]]/g, '')) > 0;
  if (isIp) add('Uses a number address instead of a site name', true);
  if (host.includes('xn--')) add('Site name has special letters that can imitate another site', true);
  if (!isIp) {
    const labels = host.split('.');
    if (labels.length > 4) add('Very long chain of subdomains');
    if (host.split('-').length > 3) add('Many hyphens in the site name');
    if (RISKY_ENDINGS.includes(labels.at(-1))) add(`The ".${labels.at(-1)}" ending is often misused`);
    if (SHORTENERS.includes(host)) add('A short link hides where it goes');

    // Brand names, including look-alikes such as paypa1 or g00gle
    const words = host.split(/[.-]/).map((w) => w.replace(/0/g, 'o').replace(/1/g, 'l'));
    for (const [brand, real] of Object.entries(BRANDS)) {
      const official = real.some((d) => host === d || host.endsWith('.' + d));
      const used = words.some((w) => w === brand || (brand.length > 5 && w.includes(brand)));
      if (used && !official) add(`Uses the name "${brand}" but is not its official site`, true);
    }
  }

  // Path, query and the rest
  if (/\.(zip|rar|7z|exe|msi|apk|scr|bat|cmd|vbs|jar|iso)$/i.test(url.pathname)) add('Looks like a file download, which can carry malware', true);
  if (/\.(pdf|docx?|jpe?g|png)\.(exe|scr|apk|bat|js)$/i.test(url.pathname)) add('Hides a program behind a fake file type', true);
  const words = (host + url.pathname + url.search).toLowerCase().split(/[^a-z]+/);
  if (BAIT.some((w) => words.includes(w))) add('Uses words that scam links often use');
  if ([...url.searchParams.values()].some((v) => /^(https?:)?\/\//i.test(v))) add('Hides another link inside it');
  if (/[^\s/=]+(@|%40)[^\s/=]+\.[a-z]{2,}/i.test(url.search)) add('Carries an email address, which can identify you');
  if ((url.href.match(/%[0-9a-f]{2}/gi) || []).length > 8) add('Much of the link is written in code, which hides its meaning');
  if (url.href.length > 200) add('Unusually long link');

  return found;
}

module.exports = { checkLink };
