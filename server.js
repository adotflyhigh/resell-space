// Resell Space — standalone shop server
// Node.js built-in modules only. No npm install needed.
// Run: node server.js  ->  http://localhost:3000
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const PORT = process.env.PORT ? Number(process.env.PORT) : 3000;
const ROOT = __dirname;
const PUBLIC = path.join(ROOT, 'public');
const DATA = path.join(ROOT, 'data');
const ORDERS_FILE = path.join(DATA, 'orders.json');
const REVIEWS_FILE = path.join(DATA, 'reviews.json');
const CHAT_FILE = path.join(DATA, 'chat.json');
const PRODUCTS_FILE = path.join(DATA, 'products.json');
const OWNER_FILE = path.join(DATA, 'owner.json');
const STATUSES = ['New', 'Preparing', 'Ready', 'Completed', 'Cancelled'];
const PICKUP_ADDRESS = '89-11 Merrick Blvd, Jamaica, NY 11432';

// The Drop — 8 pieces (names, prices, sizes from the shop)
const PRODUCTS = [
  { id: 'sp5der-red-web', num: '01', name: 'Sp5der Web Hoodie', color: 'Red', price: 220, size: 'M', brand: 'Sp5der', category: 'Hoodies', views: ['Front', 'Detail', 'Back'], desc: 'Red hoodie with the yellow web hit and black Sp5der lettering across the chest.' },
  { id: 'sp5der-sky-rhinestone', num: '02', name: 'Sp5der Rhinestone Hoodie', color: 'Sky Blue', price: 320, size: 'M', brand: 'Sp5der', category: 'Hoodies', views: ['Front', 'Detail'], desc: 'All-over rhinestone sky blue hoodie, white arched Sp5der logo. Tags still on.' },
  { id: 'moose-knuckles-bomber', num: '03', name: 'Moose Knuckles Down Bomber', color: 'Black', price: 650, size: 'L', brand: 'Moose Knuckles', category: 'Jackets', views: ['Front', 'Back'], desc: 'Black down-filled bomber with fur-trim hood, ribbed cuffs and hem, and the hockey fight interior label.' },
  { id: 'chrome-hearts-longsleeve', num: '04', name: 'Chrome Hearts Long Sleeve Tee', color: 'Black', price: 380, size: 'M', brand: 'Chrome Hearts', category: 'Tees', views: ['Front'], desc: 'Black long sleeve with the red horseshoe logo and big graphic back hit. Sleeve logo too.' },
  { id: 'balenciaga-track', num: '05', name: 'Balenciaga Track Sneaker', color: 'Black', price: 550, size: 'US 10', brand: 'Balenciaga', category: 'Shoes', views: ['Front'], desc: 'Black Track runners with white laces and the reflective side panel.' },
  { id: 'sp5der-red-zipup', num: '06', name: 'Sp5der Web Zip-Up Hoodie', color: 'Red', price: 240, size: 'M', brand: 'Sp5der', category: 'Hoodies', views: ['Front', 'Detail'], desc: 'Red zip-up with the big black web across the front, puff Sp5der logo, and a studded hood. Tags still on.' },
  { id: 'sp5der-sky-web', num: '07', name: 'Sp5der Web Hoodie', color: 'Sky Blue', price: 200, size: 'S', brand: 'Sp5der', category: 'Hoodies', views: ['Front', 'Detail', 'Tag'], desc: 'Light blue hoodie with the blue web hit and white puff Sp5der logo outlined in rhinestones.' },
  { id: 'sp5der-black-web', num: '08', name: 'Sp5der Web Hoodie', color: 'Black', price: 200, size: 'L', brand: 'Sp5der', category: 'Hoodies', views: ['Front', 'Detail', 'Macro', 'Tag'], desc: 'Black hoodie with the white web hit, white Sp5der logo, and star hits down the sleeves.' },
]

const DELIVERY_FEES = { queens: 0, manhattan: 10, brooklyn: 10, bronx: 15, 'long-island': null, 'staten-island': null };

function ensureData() {
  fs.mkdirSync(DATA, { recursive: true });
  for (const [f, d] of [[ORDERS_FILE, '[]'], [REVIEWS_FILE, '[]'], [CHAT_FILE, '[]'], [PRODUCTS_FILE, '{}'], [OWNER_FILE, '{}']]) {
    if (!fs.existsSync(f)) fs.writeFileSync(f, d);
  }
}
function readJson(file, fallback) {
  try { const v = JSON.parse(fs.readFileSync(file, 'utf8')); return v === null || v === undefined ? fallback : v; } catch { return fallback; }
}
function writeJson(file, data) { fs.writeFileSync(file, JSON.stringify(data, null, 2)); }
function send(res, code, obj) {
  const body = JSON.stringify(obj);
  res.writeHead(code, { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(body) });
  res.end(body);
}
function sendText(res, code, text, type = 'text/plain') {
  res.writeHead(code, { 'Content-Type': type, 'Content-Length': Buffer.byteLength(text) });
  res.end(text);
}
function readBody(req) {
  return new Promise((resolve, reject) => {
    let data = '';
    req.on('data', (c) => { data += c; if (data.length > 200000) req.destroy(); });
    req.on('end', () => { try { resolve(data ? JSON.parse(data) : {}); } catch { reject(new Error('Invalid JSON')); } });
    req.on('error', reject);
  });
}
function money(n) { return Math.round(n * 100) / 100; }
function hashPasscode(passcode, salt) {
  return crypto.createHash('sha256').update(salt + ':' + String(passcode)).digest('hex');
}
function ownerIsSet() { const o = readJson(OWNER_FILE, {}); return Boolean(o && o.hash && o.salt); }
function ownerCheck(passcode) {
  const o = readJson(OWNER_FILE, {});
  if (!o || !o.hash || !o.salt) return false;
  return crypto.timingSafeEqual(Buffer.from(hashPasscode(passcode, o.salt)), Buffer.from(o.hash));
}
function getProducts() {
  const overrides = readJson(PRODUCTS_FILE, {});
  return PRODUCTS.map((p) => ({ ...p, ...(overrides[p.id] || {}) }));
}
function publicOrder(o) { const { phone, ...rest } = o; return rest; }

const MIME = { '.html': 'text/html', '.css': 'text/css', '.js': 'application/javascript', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml' };

const server = http.createServer(async (req, res) => {
  const u = new URL(req.url, `http://localhost:${PORT}`);
  const pathname = u.pathname;
  try {
    // --- Products ---
    if (pathname === '/api/products' && req.method === 'GET') {
      return send(res, 200, { products: getProducts(), pickupAddress: PICKUP_ADDRESS, deliveryFees: DELIVERY_FEES });
    }
    // --- Reviews ---
    if (pathname === '/api/reviews' && req.method === 'GET') {
      const all = readJson(REVIEWS_FILE, []);
      const pid = u.searchParams.get('productId');
      return send(res, 200, { reviews: pid ? all.filter((r) => r.productId === pid) : all });
    }
    if (pathname === '/api/reviews' && req.method === 'POST') {
      const b = await readBody(req);
      if (!b.productId || !PRODUCTS.find((p) => p.id === b.productId)) return send(res, 400, { error: 'Unknown product' });
      if (!b.name || !String(b.name).trim()) return send(res, 400, { error: 'Name is required' });
      const stars = Number(b.stars);
      if (!Number.isInteger(stars) || stars < 1 || stars > 5) return send(res, 400, { error: 'Stars must be 1-5' });
      const all = readJson(REVIEWS_FILE, []);
      const review = { id: 'R' + Date.now(), productId: b.productId, name: String(b.name).trim().slice(0, 60), stars, text: String(b.text || '').trim().slice(0, 500), createdAt: new Date().toISOString() };
      all.push(review); writeJson(REVIEWS_FILE, all);
      return send(res, 201, { review });
    }
    // --- Chat (customers) ---
    if (pathname === '/api/chat' && req.method === 'GET') {
      const session = (u.searchParams.get('session') || '').trim();
      const all = readJson(CHAT_FILE, []);
      return send(res, 200, { messages: session ? all.filter((m) => m.session === session) : [] });
    }
    if (pathname === '/api/chat' && req.method === 'POST') {
      const b = await readBody(req);
      if (!b.session || !String(b.session).trim()) return send(res, 400, { error: 'Session is required' });
      if (!b.text || !String(b.text).trim()) return send(res, 400, { error: 'Message is required' });
      const all = readJson(CHAT_FILE, []);
      const msg = { id: 'M' + Date.now(), session: String(b.session).trim().slice(0, 80), from: 'customer', name: String(b.name || 'Buyer').trim().slice(0, 60), text: String(b.text).trim().slice(0, 1000), createdAt: new Date().toISOString() };
      all.push(msg); writeJson(CHAT_FILE, all);
      return send(res, 201, { message: msg });
    }
    // --- Orders ---
    if (pathname === '/api/orders' && req.method === 'POST') {
      const b = await readBody(req);
      const products = getProducts();
      const product = products.find((p) => p.id === b.productId);
      if (!product) return send(res, 400, { error: 'Unknown product' });
      if (product.sold) return send(res, 400, { error: 'This piece is sold' });
      if (!b.name || !String(b.name).trim()) return send(res, 400, { error: 'Name is required' });
      if (!b.phone || !String(b.phone).trim()) return send(res, 400, { error: 'Phone is required' });
      const fulfilment = ['pickup', 'local-delivery', 'shipping'].includes(b.fulfilment) ? b.fulfilment : 'pickup';
      const payment = ['cash-app', 'zelle', 'cash'].includes(b.payment) ? b.payment : 'cash-app';
      if (payment === 'cash' && fulfilment !== 'pickup') return send(res, 400, { error: 'Cash is pickup only. Choose Cash App or Zelle for delivery / shipping.' });
      const qty = Math.max(1, Math.min(5, Number(b.qty) || 1));
      let deliveryFee = 0;
      if (fulfilment === 'local-delivery') {
        const area = String(b.area || 'queens');
        if (area === 'queens') deliveryFee = 0;
        else if (DELIVERY_FEES[area] !== undefined && DELIVERY_FEES[area] !== null) deliveryFee = DELIVERY_FEES[area];
        else deliveryFee = 0; // Long Island / Staten Island: confirm in chat
      }
      const subtotal = money(product.price * qty);
      const total = money(subtotal + deliveryFee);
      // Payment due now: half for local delivery / meetup, full for USA shipping, full for pickup
      const dueNow = fulfilment === 'shipping' ? total : (fulfilment === 'local-delivery' ? money(total / 2) : total);
      const all = readJson(ORDERS_FILE, []);
      const num = 1001 + all.length;
      const order = {
        id: 'RS-' + num, productId: product.id, productName: product.name + ' — ' + product.color,
        name: String(b.name).trim().slice(0, 60), phone: String(b.phone).trim().slice(0, 30),
        fulfilment, area: String(b.area || ''), payment, qty, unitPrice: product.price,
        deliveryFee, subtotal, total, dueNow,
        note: String(b.note || '').slice(0, 300), status: 'New', createdAt: new Date().toISOString(),
      };
      all.push(order); writeJson(ORDERS_FILE, all);
      return send(res, 201, { order: publicOrder(order) });
    }
    if (pathname === '/api/track' && req.method === 'GET') {
      const id = (u.searchParams.get('id') || '').trim().toUpperCase();
      const phone = (u.searchParams.get('phone') || '').trim();
      const all = readJson(ORDERS_FILE, []);
      const o = all.find((x) => x.id.toUpperCase() === id && x.phone === phone);
      if (!o) return send(res, 404, { error: 'Order not found. Check the order code and phone number.' });
      return send(res, 200, { order: publicOrder(o) });
    }
    // --- Owner: passcode setup / auth ---
    if (pathname === '/api/owner/status' && req.method === 'GET') return send(res, 200, { ownerSet: ownerIsSet() });
    if (pathname === '/api/owner/setup' && req.method === 'POST') {
      if (ownerIsSet()) return send(res, 400, { error: 'Owner passcode is already set. Use the inbox to change it.' });
      const b = await readBody(req);
      if (!b.passcode || String(b.passcode).length < 4) return send(res, 400, { error: 'Choose a passcode of at least 4 characters' });
      const salt = crypto.randomBytes(16).toString('hex');
      writeJson(OWNER_FILE, { salt, hash: hashPasscode(b.passcode, salt), createdAt: new Date().toISOString() });
      return send(res, 201, { ok: true });
    }
    if (pathname === '/api/owner/auth' && req.method === 'POST') {
      const b = await readBody(req);
      if (!ownerCheck(b.passcode)) return send(res, 403, { error: 'Wrong passcode' });
      return send(res, 200, { ok: true });
    }
    // --- Owner: inbox, orders, product edits (all passcode-gated) ---
    if (pathname === '/api/owner/chat' && req.method === 'GET') {
      if (!ownerCheck(u.searchParams.get('passcode'))) return send(res, 403, { error: 'Wrong passcode' });
      return send(res, 200, { messages: readJson(CHAT_FILE, []) });
    }
    if (pathname === '/api/owner/chat/reply' && req.method === 'POST') {
      const b = await readBody(req);
      if (!ownerCheck(b.passcode)) return send(res, 403, { error: 'Wrong passcode' });
      if (!b.session || !b.text || !String(b.text).trim()) return send(res, 400, { error: 'Session and message are required' });
      const all = readJson(CHAT_FILE, []);
      const msg = { id: 'M' + Date.now(), session: String(b.session).trim(), from: 'owner', name: 'Resell Space', text: String(b.text).trim().slice(0, 1000), createdAt: new Date().toISOString() };
      all.push(msg); writeJson(CHAT_FILE, all);
      return send(res, 201, { message: msg });
    }
    if (pathname === '/api/owner/orders' && req.method === 'GET') {
      if (!ownerCheck(u.searchParams.get('passcode'))) return send(res, 403, { error: 'Wrong passcode' });
      return send(res, 200, { orders: readJson(ORDERS_FILE, []) });
    }
    if (pathname.startsWith('/api/owner/orders/') && req.method === 'PATCH') {
      const b = await readBody(req);
      if (!ownerCheck(b.passcode)) return send(res, 403, { error: 'Wrong passcode' });
      if (!STATUSES.includes(b.status)) return send(res, 400, { error: 'Invalid status' });
      const id = decodeURIComponent(pathname.split('/').pop()).toUpperCase();
      const all = readJson(ORDERS_FILE, []);
      const o = all.find((x) => x.id.toUpperCase() === id);
      if (!o) return send(res, 404, { error: 'Order not found' });
      o.status = b.status; writeJson(ORDERS_FILE, all);
      return send(res, 200, { order: o });
    }
    if (pathname.startsWith('/api/owner/product/') && req.method === 'PATCH') {
      const b = await readBody(req);
      if (!ownerCheck(b.passcode)) return send(res, 403, { error: 'Wrong passcode' });
      const id = decodeURIComponent(pathname.split('/').pop());
      if (!PRODUCTS.find((p) => p.id === id)) return send(res, 404, { error: 'Unknown product' });
      const overrides = readJson(PRODUCTS_FILE, {});
      const cur = overrides[id] || {};
      if (b.price !== undefined) { const pr = Number(b.price); if (!Number.isFinite(pr) || pr < 0) return send(res, 400, { error: 'Invalid price' }); cur.price = money(pr); }
      if (b.size !== undefined) cur.size = String(b.size).slice(0, 10);
      if (b.sold !== undefined) cur.sold = Boolean(b.sold);
      overrides[id] = cur; writeJson(PRODUCTS_FILE, overrides);
      return send(res, 200, { product: getProducts().find((p) => p.id === id) });
    }

    // --- Static files ---
    let file = pathname === '/' ? '/index.html' : pathname;
    const filePath = path.join(PUBLIC, decodeURIComponent(file));
    if (!filePath.startsWith(PUBLIC)) return sendText(res, 403, 'Forbidden');
    if (!fs.existsSync(filePath) || !fs.statSync(filePath).isFile()) return sendText(res, 404, 'Not found');
    const ext = path.extname(filePath);
    res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
    fs.createReadStream(filePath).pipe(res);
  } catch (e) {
    send(res, 500, { error: e.message || 'Server error' });
  }
});

ensureData();
server.listen(PORT, () => {
  console.log(`Resell Space server running at http://localhost:${PORT}`);
  console.log('Owner passcode: set it on first use in the Shop Inbox (Owner tab).');
});
