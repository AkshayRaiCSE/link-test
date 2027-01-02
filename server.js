const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { followRedirects } = require('./follow');
const { review } = require('./review');

const page = path.join(__dirname, 'public', 'index.html');

function send(res, status, type, body) {
  res.writeHead(status, { 'Content-Type': `${type}; charset=utf-8` });
  res.end(body);
}

const server = http.createServer(async (req, res) => {
  try {
    const { pathname, searchParams } = new URL(req.url, 'http://local');

    if (pathname === '/') return send(res, 200, 'text/html', fs.readFileSync(page));

    if (pathname === '/api/check') {
      const link = (searchParams.get('url') || '').trim();
      if (link.length > 2000 || !/^https?:\/\//i.test(link) || !URL.canParse(link)) {
        return send(res, 400, 'application/json', JSON.stringify({ error: 'Paste a full link starting with http:// or https://' }));
      }
      const result = review(await followRedirects(link, undefined, undefined, searchParams.get('force') === '1'));
      return send(res, 200, 'application/json', JSON.stringify(result));
    }

    send(res, 404, 'text/plain', 'Not found');
  } catch {
    send(res, 500, 'application/json', JSON.stringify({ error: 'Something went wrong. Try another link.' }));
  }
});

const port = process.env.PORT || 3000;
server.listen(port, () => console.log(`Open http://localhost:${port}`));
