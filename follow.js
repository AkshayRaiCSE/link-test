const http = require('node:http');
const https = require('node:https');
const dns = require('node:dns');
const net = require('node:net');

// Addresses our server must never visit (its own computer and private networks)
const blocked = new net.BlockList();
for (const [ip, bits] of [
  ['0.0.0.0', 8], ['10.0.0.0', 8], ['100.64.0.0', 10], ['127.0.0.0', 8],
  ['169.254.0.0', 16], ['172.16.0.0', 12], ['192.168.0.0', 16], ['224.0.0.0', 3],
]) blocked.addSubnet(ip, bits);

const publicV6 = new net.BlockList();
publicV6.addSubnet('2000::', 3, 'ipv6');

function isPublicIp(ip) {
  if (net.isIPv4(ip)) return !blocked.check(ip);
  return publicV6.check(ip, 'ipv6') && !ip.startsWith('2002:');
}

// Looks up the website's address and refuses private ones
function safeLookup(host, options, callback) {
  dns.lookup(host, { all: true }, (error, list) => {
    if (error) return callback(error);
    if (!list.every((a) => isPublicIp(a.address))) {
      return callback(new Error('Blocked: private address'));
    }
    if (options.all) return callback(null, list);
    callback(null, list[0].address, list[0].family);
  });
}

// Visits ONE link and reads only the reply headers, never the page
function visit(url) {
  return new Promise((resolve, reject) => {
    const host = url.hostname.replace(/[[\]]/g, '');
    if (!['http:', 'https:'].includes(url.protocol)) return reject(new Error('Only http and https links'));
    if (url.port) return reject(new Error('Blocked: unusual port'));
    if (net.isIP(host) && !isPublicIp(host)) return reject(new Error('Blocked: private address'));

    const lib = url.protocol === 'https:' ? https : http;
    const request = lib.get(url, { lookup: safeLookup, signal: AbortSignal.timeout(5000) }, (reply) => {
      const download = /attachment/i.test(reply.headers['content-disposition'] || '');
      resolve({ status: reply.statusCode, location: reply.headers.location, download });
      reply.destroy(); // stop here, don't download the page
    });
    request.on('error', reject);
  });
}

// Links that may work only once, so visiting could use them up
function looksOneTime(link) {
  const url = new URL(link);
  const words = [url.pathname, ...url.searchParams.keys()].join(' ').toLowerCase().split(/[^a-z]+/);
  return ['reset', 'token', 'otp', 'magic', 'confirm', 'activate', 'verify', 'invite', 'unsubscribe'].some((w) => words.includes(w));
}

// Follows redirects one by one and remembers each stop
async function followRedirects(link, visitOne = visit, limit = 10, force = false) {
  let url = new URL(link);
  const chain = [url.href];

  try {
    for (let i = 0; i < limit; i++) {
      if (!force && looksOneTime(url)) return { chain, skipped: true };
      const { status, location, download } = await visitOne(url);
      if (status < 300 || status >= 400 || !location) return { chain, status, download };
      url = new URL(location, url); // location can be a short path
      chain.push(url.href);
    }
    return { chain, error: 'Too many redirects' };
  } catch (error) {
    return { chain, error: error.message };
  }
}

module.exports = { looksOneTime, followRedirects, isPublicIp };

if (require.main === module) {
  const link = process.argv[2];
  if (!link || !URL.canParse(link)) console.log('Usage: node follow.js "http://github.com"');
  else followRedirects(link).then(console.log);
}
