// LOTAC local GPS terminal server
// Run with: node server.js
// Open: http://localhost:8080/Lotac.html

const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = __dirname;
const PORT = Number(process.env.PORT) || 8080;

const mimeTypes = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon'
};

const server = http.createServer((req, res) => {
  if (req.method === 'POST' && req.url === '/api/location') {
    let body = '';
    req.on('data', chunk => {
      body += chunk;
      if (body.length > 10000) {
        res.writeHead(413, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Payload too large' }));
        req.destroy();
      }
    });

    req.on('end', () => {
      try {
        const data = JSON.parse(body);
        const lat = Number(data.latitude);
        const lon = Number(data.longitude);
        const accuracy = Number(data.accuracy);
        const speed = data.speedKmh == null ? null : Number(data.speedKmh);

        if (!Number.isFinite(lat) || !Number.isFinite(lon) ||
            !Number.isFinite(accuracy) || Math.abs(lat) > 90 || Math.abs(lon) > 180) {
          throw new Error('Invalid GPS values');
        }

        console.clear();
        console.log('========== LOTAC LIVE GPS ==========');
        console.log(`Latitude  : ${lat.toFixed(6)}`);
        console.log(`Longitude : ${lon.toFixed(6)}`);
        console.log(`Accuracy  : ±${Math.round(accuracy)} meters`);
        console.log(`Speed     : ${Number.isFinite(speed) ? speed.toFixed(1) + ' km/h' : 'Not reported'}`);
        console.log(`Updated   : ${data.timestamp || new Date().toISOString()}`);
        console.log('====================================');

        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ ok: true }));
      } catch (error) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: error.message }));
      }
    });
    return;
  }

  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405);
    res.end('Method Not Allowed');
    return;
  }

  let requestPath;
  try {
    requestPath = decodeURIComponent(new URL(req.url, `http://${req.headers.host}`).pathname);
  } catch {
    res.writeHead(400);
    res.end('Bad Request');
    return;
  }

  const relative = requestPath === '/' ? '/Lotac.html' : requestPath;
  const filePath = path.resolve(ROOT, '.' + relative);

  if (!filePath.startsWith(ROOT + path.sep) && filePath !== path.join(ROOT, 'Lotac.html')) {
    res.writeHead(403);
    res.end('Forbidden');
    return;
  }

  fs.readFile(filePath, (error, content) => {
    if (error) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('File not found');
      return;
    }
    res.writeHead(200, {
      'Content-Type': mimeTypes[path.extname(filePath).toLowerCase()] || 'application/octet-stream',
      'Cache-Control': 'no-store'
    });
    if (req.method === 'HEAD') res.end();
    else res.end(content);
  });
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`LOTAC server running at http://localhost:${PORT}`);
  console.log('Open http://localhost:8080/Lotac.html and press Start tracking.');
  console.log('Waiting for GPS updates from this browser...');
});
