const http = require('http');
const fs = require('fs');
const path = require('path');
const { AccessToken } = require('livekit-server-sdk');

const LIVEKIT_API_KEY    = process.env.LIVEKIT_API_KEY    || 'APIWA3B6mHmKXpc';
const LIVEKIT_API_SECRET = process.env.LIVEKIT_API_SECRET || 'TyEdrhrverdI0QGqeonlffLIlFUXzVpWfBCfeNfkmAM7';
const PORT = process.env.PORT || 3000;

// Render fornisce automaticamente RENDER_EXTERNAL_URL
const PUBLIC_URL = process.env.RENDER_EXTERNAL_URL
  || (process.env.RAILWAY_PUBLIC_DOMAIN ? `https://${process.env.RAILWAY_PUBLIC_DOMAIN}` : null)
  || `http://localhost:${PORT}`;

const server = http.createServer(async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') { res.writeHead(204); res.end(); return; }

  const url = new URL(req.url, `http://localhost:${PORT}`);

  // ── Serve HTML app ──
  if (url.pathname === '/' || url.pathname === '/index.html') {
    const htmlPath = path.join(__dirname, 'index.html');
    if (fs.existsSync(htmlPath)) {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      fs.createReadStream(htmlPath).pipe(res);
    } else {
      res.writeHead(404); res.end('index.html not found');
    }
    return;
  }

  // ── Token endpoint ──
  if (url.pathname === '/token' && req.method === 'GET') {
    const room     = url.searchParams.get('room');
    const identity = url.searchParams.get('identity') || 'utente';
    const role     = url.searchParams.get('role') || 'listener';

    if (!room) {
      res.writeHead(400, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: 'room parameter required' }));
      return;
    }

    try {
      const at = new AccessToken(LIVEKIT_API_KEY, LIVEKIT_API_SECRET, {
        identity: `${identity}-${Date.now()}`,
        ttl: '4h',
      });
      at.addGrant({
        roomJoin: true,
        room,
        canPublish: role === 'dj',
        canSubscribe: true,
        canPublishData: true,
      });
      const token = await at.toJwt();
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ token, room, role }));
    } catch (err) {
      res.writeHead(500, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: err.message }));
    }
    return;
  }

  // ── Public URL endpoint ──
  if (url.pathname === '/public-url' && req.method === 'GET') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ url: PUBLIC_URL }));
    return;
  }

  res.writeHead(404); res.end('Not found');
});

server.listen(PORT, () => {
  console.log(`\n✅ SilentWave avviato!`);
  console.log(`   Locale:      http://localhost:${PORT}`);
  console.log(`   Pubblico:    ${PUBLIC_URL}\n`);
});
