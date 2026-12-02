let PRODUCTS = [];
let session = 's-' + Math.random().toString(36).slice(2, 10);
let ownerPass = '';
let currentFilter = 'All';
let zoom = 1;

async function api(path, opts) {
  const r = await fetch(path, opts);
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || 'Request failed');
  return j;
}
function money(n) { return '$' + Number(n).toFixed(0); }
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }

async function loadProducts() {
  const d = await api('/api/products');
  PRODUCTS = d.products;
  renderGrid();
}
function renderGrid() {
  const q = (document.getElementById('search').value || '').toLowerCase();
  const list = PRODUCTS.filter((p) => (currentFilter === 'All' || p.category === currentFilter) && (p.brand + ' ' + p.name + ' ' + p.color).toLowerCase().includes(q));
  document.getElementById('count').textContent = list.length + ' Pieces Live';
  document.getElementById('grid').innerHTML = list.map((p) => `
    <div class="card" data-id="${p.id}">
      <div class="photo"><img src="/photos/${p.id}-front.jpg" alt="" style="width:100%;height:100%;object-fit:cover;border-radius:12px" onerror="if(!this.dataset.fb){this.dataset.fb=1;this.src='/${p.id}-front.jpg';}else{this.remove();}"><span>${esc(p.num)} · ${esc(p.brand)}<br>${esc(p.name)}</span></div>
      <h3>${esc(p.name)} — ${esc(p.color)}</h3>
      <div class="price">${money(p.price)} · Size ${esc(p.size)}</div>
      <div class="meta">${esc(p.desc)}</div>
      <div class="meta">${p.sold ? '<span class="sold">SOLD</span>' : 'Available'} · Views: ${p.views.join(', ')}</div>
      <button class="btn small" onclick="event.stopPropagation();copyInquiry('${p.id}')">Copy Inquiry</button>
    </div>`).join('') || '<p>No pieces match.</p>';
  document.querySelectorAll('#grid .card').forEach((el) => el.addEventListener('click', () => openViewer(el.dataset.id)));
}
function copyInquiry(id) {
  const p = PRODUCTS.find((x) => x.id === id);
  const text = `Hi Resell Space — I'm interested in piece ${p.num}: ${p.name} (${p.color}), ${money(p.price)}, size ${p.size}. Is it still available?`;
  navigator.clipboard && navigator.clipboard.writeText(text);
  alert('Inquiry copied — paste it in Chat.');
}

let viewIdx = 0;
function openViewer(id) {
  const p = PRODUCTS.find((x) => x.id === id);
  viewIdx = 0; zoom = 1;
  const sheet = document.getElementById('viewerSheet');
  sheet.innerHTML = `
    <button class="btn small ghost" onclick="closeViewer()">Close</button>
    <h3>${esc(p.num)} · ${esc(p.name)} — ${esc(p.color)}</h3>
    <div class="photo zoom" id="viewPhoto" style="height:260px;font-size:18px"><img src="/photos/${p.id}-${p.views[0].toLowerCase()}.jpg" alt="" style="width:100%;height:100%;object-fit:cover;border-radius:12px" onerror="if(!this.dataset.fb){this.dataset.fb=1;this.src='/${p.id}-${p.views[0].toLowerCase()}.jpg';}else{this.remove();}"><span>${esc(p.views[0])} view<br>${esc(p.brand)} · ${esc(p.name)}</span></div>
    <p>${p.views.map((v, i) => `<button class="tab ${i === 0 ? 'active' : ''}" onclick="setView('${p.id}',${i})">${esc(v)}</button>`).join('')}</p>
    <p><button class="btn small" onclick="zoomIn()">Zoom +</button> <button class="btn small" onclick="zoomOut()">Zoom −</button> <span id="zoomLabel">1.0×</span></p>
    <p>${esc(p.desc)}</p>
    <p><strong>${money(p.price)}</strong> · Size ${esc(p.size)} · ${p.sold ? '<span class="sold">SOLD</span>' : 'Available'}</p>
    <div id="viewerReviews"></div>
    <h4>Leave a review</h4>
    <label>Your name <input id="revName"></label>
    <label>Stars <select id="revStars"><option>5</option><option>4</option><option>3</option><option>2</option><option>1</option></select></label>
    <label>Review <textarea id="revText"></textarea></label>
    <button class="btn" onclick="submitReview('${p.id}')">Post Review</button>
    ${p.sold ? '' : `<h4>Order this piece</h4>
    <label>Your name <input id="ordName"></label>
    <label>Phone <input id="ordPhone"></label>
    <label>How do you want it? <select id="ordFulfil"><option value="pickup">Pickup — cash pickup location</option><option value="local-delivery">Local Delivery</option><option value="shipping">Shipping (USA)</option></select></label>
    <label>Delivery area <select id="ordArea"><option value="queens">Queens — FREE local delivery (Forest 75 Ave – Roosevelt Ave)</option><option value="manhattan">Manhattan — $10</option><option value="brooklyn">Brooklyn — $10</option><option value="bronx">Bronx — $15</option><option value="long-island">Long Island — depends on mileage</option><option value="staten-island">Staten Island</option></select></label>
    <label>How you'll pay <select id="ordPay"><option value="cash-app">Cash App $anasf82</option><option value="zelle">Zelle 9293653886</option><option value="cash">Cash — pickup only</option></select></label>
    <label>Note <input id="ordNote" placeholder="Confirm price in Chat first"></label>
    <p class="total" id="ordTotal"></p>
    <button class="btn" onclick="submitOrder('${p.id}')">Place Order</button>
    <p>Local delivery &amp; meetup: pay half online in advance, half later. USA shipping: pay full price online in advance. No negotiation on shipping/local delivery; pickup can be lower — confirm in Chat first, bring the exact amount.</p>`}
    <div id="ordResult"></div>`;
  document.getElementById('viewer').classList.add('open');
  updateTotal(p); loadViewerReviews(p.id);
  document.getElementById('ordFulfil') && document.getElementById('ordFulfil').addEventListener('change', () => updateTotal(p));
  document.getElementById('ordArea') && document.getElementById('ordArea').addEventListener('change', () => updateTotal(p));
}
function setView(id, i) {
  const p = PRODUCTS.find((x) => x.id === id); viewIdx = i;
  document.getElementById('viewPhoto').innerHTML = '<img src="/photos/' + p.id + '-' + p.views[i].toLowerCase() + '.jpg" alt="" style="width:100%;height:100%;object-fit:cover;border-radius:12px" onerror="if(!this.dataset.fb){this.dataset.fb=1;this.src='/'+p.id+'-'+p.views[i].toLowerCase()+'.jpg';}else{this.remove();}"><span>' + esc(p.views[i]) + ' view<br>' + esc(p.brand) + ' · ' + esc(p.name) + '</span>';
  document.querySelectorAll('#viewerSheet .tab').forEach((t, j) => t.classList.toggle('active', j === i));
}
function zoomIn() { zoom = Math.min(3.5, zoom + 0.5); applyZoom(); }
function zoomOut() { zoom = Math.max(1, zoom - 0.5); applyZoom(); }
function applyZoom() { const el = document.getElementById('viewPhoto'); if (el) el.style.transform = 'scale(' + zoom + ')'; const l = document.getElementById('zoomLabel'); if (l) l.textContent = zoom.toFixed(1) + '×'; }
function closeViewer() { document.getElementById('viewer').classList.remove('open'); }
function updateTotal(p) {
  const f = document.getElementById('ordFulfil').value, a = document.getElementById('ordArea').value;
  let fee = 0; if (f === 'local-delivery') fee = { queens: 0, manhattan: 10, brooklyn: 10, bronx: 15 }[a] || 0;
  const total = p.price + fee;
  const due = f === 'shipping' ? total : (f === 'local-delivery' ? total / 2 : total);
  document.getElementById('ordTotal').textContent = 'Total ' + money(total) + (fee ? ' (incl. $' + fee + ' delivery)' : '') + ' · Due now ' + money(due) + (f === 'local-delivery' ? ' (half now, half later)' : '');
}
async function loadViewerReviews(id) {
  const d = await api('/api/reviews?productId=' + id);
  document.getElementById('viewerReviews').innerHTML = '<h4>Reviews</h4>' + (d.reviews.length ? d.reviews.map((r) => `<div class="review"><span class="stars">${'★'.repeat(r.stars)}</span> <strong>${esc(r.name)}</strong><br>${esc(r.text)}</div>`).join('') : '<p>No reviews yet — be the first.</p>');
}
async function submitReview(id) {
  try {
    await api('/api/reviews', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ productId: id, name: document.getElementById('revName').value, stars: document.getElementById('revStars').value, text: document.getElementById('revText').value }) });
    loadViewerReviews(id); loadAllReviews(); alert('Review saved.');
  } catch (e) { alert(e.message); }
}
async function submitOrder(id) {
  try {
    const d = await api('/api/orders', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ productId: id, name: document.getElementById('ordName').value, phone: document.getElementById('ordPhone').value, fulfilment: document.getElementById('ordFulfil').value, area: document.getElementById('ordArea').value, payment: document.getElementById('ordPay').value, note: document.getElementById('ordNote').value }) });
    document.getElementById('ordResult').innerHTML = '<p><strong>Order saved! Your code is ' + d.order.id + '</strong><br>Total ' + money(d.order.total) + ' · Due now ' + money(d.order.dueNow) + '. Track it with your phone number below.</p>';
    loadProducts();
  } catch (e) { alert(e.message); }
}
async function loadAllReviews() {
  const d = await api('/api/reviews');
  document.getElementById('allReviews').innerHTML = d.reviews.length ? d.reviews.map((r) => { const p = PRODUCTS.find((x) => x.id === r.productId); return `<div class="review"><span class="stars">${'★'.repeat(r.stars)}</span> <strong>${esc(r.name)}</strong> on ${esc(p ? p.name : r.productId)}<br>${esc(r.text)}</div>`; }).join('') : '<p>No reviews yet — be the first.</p>';
}

// Chat
function toggleChat(open) { document.getElementById('chatBox').classList.toggle('open', open); loadChat(); }
async function loadChat() {
  const d = await api('/api/chat?session=' + encodeURIComponent(session));
  document.getElementById('chatLog').innerHTML = d.messages.length ? d.messages.map((m) => `<div class="msg ${m.from}"><strong>${esc(m.name)}</strong><br>${esc(m.text)}</div>`).join('') : '<p>Message the shop here — chats save on this site. Include the piece number (01–08). Confirm price, size, and material before buying.</p>';
}
async function sendChat() {
  const text = document.getElementById('chatText').value;
  try { await api('/api/chat', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ session, name: document.getElementById('chatName').value || 'Buyer', text }) }); document.getElementById('chatText').value = ''; loadChat(); } catch (e) { alert(e.message); }
}

// Tracking
document.getElementById('trackBtn').addEventListener('click', async () => {
  try {
    const d = await api('/api/track?id=' + encodeURIComponent(document.getElementById('trackId').value) + '&phone=' + encodeURIComponent(document.getElementById('trackPhone').value));
    const o = d.order;
    document.getElementById('trackResult').innerHTML = `<div class="orderline"><strong>${o.id}</strong> — ${esc(o.productName)}<br>Status: <span class="status">${esc(o.status)}</span> · ${esc(o.fulfilment)} · Total ${money(o.total)} · Due now ${money(o.dueNow)}</div>`;
  } catch (e) { document.getElementById('trackResult').textContent = e.message; }
});
document.getElementById('carrierBtn').addEventListener('click', () => {
  const n = document.getElementById('carrierNo').value.trim(); const c = document.getElementById('carrier').value;
  if (!n) return alert('Enter a tracking number first.');
  const urls = { usps: 'https://tools.usps.com/go/TrackConfirmAction?tLabels=' + n, ups: 'https://www.ups.com/track?tracknum=' + n, fedex: 'https://www.fedex.com/fedextrack/?trknbr=' + n, dhl: 'https://www.dhl.com/en/express/tracking.html?AWB=' + n };
  window.open(urls[c], '_blank');
});

// Owner
async function ownerStatus() {
  const d = await api('/api/owner/status');
  document.getElementById('ownerSetup').innerHTML = d.ownerSet ? '<p>Owner passcode is set. Enter it to open the inbox.</p>' : '<p><strong>No owner passcode yet.</strong></p><label>Set owner passcode <input id="setupPass" type="password"></label><button class="btn small" id="setupBtn">Set Passcode</button>';
  const b = document.getElementById('setupBtn');
  if (b) b.addEventListener('click', async () => {
    try { await api('/api/owner/setup', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ passcode: document.getElementById('setupPass').value }) }); alert('Owner passcode set. Keep it safe — it is stored only as a hash.'); ownerStatus(); } catch (e) { alert(e.message); }
  });
}
document.getElementById('ownerBtn').addEventListener('click', async () => {
  ownerPass = document.getElementById('ownerPass').value;
  try {
    const [chat, orders] = await Promise.all([api('/api/owner/chat?passcode=' + encodeURIComponent(ownerPass)), api('/api/owner/orders?passcode=' + encodeURIComponent(ownerPass))]);
    const sessions = [...new Set(chat.messages.map((m) => m.session))];
    document.getElementById('ownerBoard').innerHTML =
      '<h3>Orders (' + orders.orders.length + ')</h3>' + (orders.orders.length ? orders.orders.map((o) => `<div class="orderline"><strong>${o.id}</strong> — ${esc(o.productName)} · ${esc(o.name)} · ${esc(o.fulfilment)} · Total ${money(o.total)}<br>Status: <span class="status">${esc(o.status)}</span> <select onchange="setOrderStatus('${o.id}',this.value)">${['New', 'Preparing', 'Ready', 'Completed', 'Cancelled'].map((s) => `<option ${s === o.status ? 'selected' : ''}>${s}</option>`).join('')}</select></div>`).join('') : '<p>No orders yet.</p>') +
      '<h3>Chats (' + sessions.length + ' threads)</h3>' + sessions.map((s) => `<div class="review"><strong>${esc(s)}</strong><br>${chat.messages.filter((m) => m.session === s).map((m) => esc(m.name) + ': ' + esc(m.text)).join('<br>')}<br><input id="reply-${esc(s)}" placeholder="Reply as shop…"> <button class="btn small" onclick="ownerReply('${esc(s)}')">Reply</button></div>`).join('') +
      '<h3>Products — price / size / sold</h3>' + PRODUCTS.map((p) => `<div class="orderline">${esc(p.num)} ${esc(p.name)} — $${p.price} · ${esc(p.size)} · ${p.sold ? 'SOLD' : 'Available'}<br>Price <input id="pr-${p.id}" type="number" value="${p.price}" style="width:90px"> Size <input id="sz-${p.id}" value="${esc(p.size)}" style="width:70px"> <button class="btn small" onclick="saveProduct('${p.id}')">Save</button> <button class="btn small" onclick="toggleSold('${p.id}',${!p.sold})">${p.sold ? 'Mark Available' : 'Mark Sold'}</button></div>`).join('');
  } catch (e) { alert(e.message); }
});
async function setOrderStatus(id, status) {
  try { await api('/api/owner/orders/' + id, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ passcode: ownerPass, status }) }); } catch (e) { alert(e.message); }
}
async function ownerReply(s) {
  const text = document.getElementById('reply-' + s).value;
  try { await api('/api/owner/chat/reply', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ passcode: ownerPass, session: s, text }) }); alert('Reply sent.'); document.getElementById('ownerBtn').click(); } catch (e) { alert(e.message); }
}
async function saveProduct(id) {
  try { await api('/api/owner/product/' + id, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ passcode: ownerPass, price: document.getElementById('pr-' + id).value, size: document.getElementById('sz-' + id).value }) }); loadProducts(); alert('Saved.'); } catch (e) { alert(e.message); }
}
async function toggleSold(id, sold) {
  try { await api('/api/owner/product/' + id, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ passcode: ownerPass, sold }) }); loadProducts(); } catch (e) { alert(e.message); }
}

document.getElementById('search').addEventListener('input', renderGrid);
document.querySelectorAll('#filters .tab').forEach((t) => t.addEventListener('click', () => { currentFilter = t.dataset.f; document.querySelectorAll('#filters .tab').forEach((x) => x.classList.toggle('active', x === t)); renderGrid(); }));
document.getElementById('chatBtn').addEventListener('click', () => toggleChat(true));
document.getElementById('heroChatBtn').addEventListener('click', () => toggleChat(true));
document.getElementById('supportChatBtn').addEventListener('click', () => toggleChat(true));
document.getElementById('chatSend').addEventListener('click', sendChat);
document.getElementById('copyAddr').addEventListener('click', () => { navigator.clipboard && navigator.clipboard.writeText('89-11 Merrick Blvd, Jamaica, NY 11432'); alert('Pickup address copied.'); });
loadProducts(); loadAllReviews(); ownerStatus();
