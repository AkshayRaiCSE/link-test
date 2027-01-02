const test = require('node:test');
const assert = require('node:assert');
const { analyzeUrl } = require('../analyze');
const { followRedirects, isPublicIp } = require('../follow');
const { review } = require('../review');

test('removes trackers but keeps other parameters', () => {
  const result = analyzeUrl('https://example.com/p?utm_source=x&id=5');
  assert.strictEqual(result.cleanLink, 'https://example.com/p?id=5');
});

test('refuses private addresses', () => {
  for (const ip of ['127.0.0.1', '10.0.0.1', '192.168.1.1', '169.254.169.254', '::1']) {
    assert.strictEqual(isPublicIp(ip), false, ip);
  }
  assert.strictEqual(isPublicIp('8.8.8.8'), true);
});

// A fake website that redirects to itself, so no internet is needed
test('stops a redirect loop', async () => {
  const loop = async () => ({ status: 302, location: '/again' });
  const result = await followRedirects('https://example.com', loop);
  assert.strictEqual(result.error, 'Too many redirects');
});

test('warns when a link moves to another site', () => {
  const result = review({ chain: ['https://a.com/', 'https://b.com/'] });
  assert.strictEqual(result.verdict, 'Be careful');
});

test('warns about a bait download link that does not redirect', () => {
  const result = review({ chain: ['https://a.com/x_redeem_gift.zip'], status: 200 });
  assert.strictEqual(result.warnings.length, 2);
});

test('catches a fake brand site but not the real one', () => {
  assert.strictEqual(review({ chain: ['https://paypa1-secure.com/'] }).verdict, 'Avoid this link');
  assert.strictEqual(review({ chain: ['https://www.paypal.com/'] }).verdict, 'No warnings found');
});

test('x-ray finds the real site behind a disguise', () => {
  const { xray } = require('../xray');
  const real = xray('https://paypal.com.secure-login.xyz/a').find((p) => p.real);
  assert.strictEqual(real.text, 'secure-login.xyz');
});

test('does not open a one-time link unless forced', async () => {
  let visits = 0;
  const fake = async () => { visits++; return { status: 200 }; };
  const link = 'https://example.com/reset?token=abc';
  assert.strictEqual((await followRedirects(link, fake)).skipped, true);
  assert.strictEqual(visits, 0);
  await followRedirects(link, fake, 10, true);
  assert.strictEqual(visits, 1);
});
