const net = require('node:net');
const { analyzeUrl } = require('./analyze');

// Endings where the real site name is one label further left
const TWO_PART = ['co.in', 'org.in', 'ac.in', 'gov.in', 'edu.in', 'co.uk', 'com.au', 'co.jp', 'github.io', 'netlify.app', 'onrender.com', 'vercel.app', 'web.app'];

function realSite(host) {
  if (net.isIP(host.replace(/[[\]]/g, ''))) return host;
  const labels = host.replace(/\.$/, '').split('.');
  const keep = TWO_PART.includes(labels.slice(-2).join('.')) ? 3 : 2;
  return labels.slice(-keep).join('.');
}

// Cuts a link into labelled pieces
function xray(link) {
  const url = new URL(link);
  const real = realSite(url.hostname);
  const front = url.hostname.slice(0, -real.length).replace(/\.$/, '');
  const parts = [];
  const add = (label, text, note, flag = false) => parts.push({ label, text, note, flag });

  const secure = url.protocol === 'https:';
  add('Connection', `${url.protocol}//`, secure ? 'Encrypted on the way.' : 'Not encrypted. Others on the network can read it.', !secure);
  if (url.username) add('Before the @', `${url.username}@`, 'This is not the site. It is often used to look like one.', true);
  if (front) {
    const fake = /\.(com|in|org|net)(\.|-|$)|login|secure|verify/.test(front);
    add('Subdomain', `${front}.`, 'The owner of the real site can write anything here.', fake);
  }
  parts.push({ label: 'Real site', text: real, note: 'This decides who you are actually visiting.', flag: false, real: true });
  if (url.pathname !== '/') {
    const file = /\.(zip|rar|7z|exe|msi|apk|scr|bat|cmd)$/i.test(url.pathname);
    add('Path', url.pathname, file ? 'Ends like a downloadable file.' : 'The page or file being asked for.', file);
  }
  const trackers = new Set(analyzeUrl(link).found.map((t) => t.name));
  for (const [name, value] of url.searchParams) {
    add('Detail', `${name}=${value}`, trackers.has(name) ? 'A tracker: tells the site about you.' : 'Extra information sent to the site.', trackers.has(name));
  }
  if (url.hash) add('Section', url.hash, 'Stays in your browser. Not sent to the server.');
  return parts;
}

// What each site on the route would learn if YOU opened the link
function receipt(chain) {
  return chain.map((link) => {
    const url = new URL(link);
    const items = ['Your IP address (shows your rough location)', 'Your browser and device type', 'Your language settings', 'The time you clicked'];
    for (const t of analyzeUrl(link).found) items.push(`${t.name}: ${t.meaning}`);
    if (/(@|%40)[^&]+\./.test(url.search)) items.push('An email address written in the link');
    items.push('Any cookies this site already gave you (some may be held back)');
    return { site: url.hostname, items };
  });
}

module.exports = { realSite, xray, receipt };
