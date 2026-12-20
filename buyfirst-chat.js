/* Buyfirst shopping assistant: the customer chat on the storefront.
   Talks only to the public Edge Function "buyfirst-shop-assistant". No keys live in this file.
   Everything the assistant says is shown as plain text (never as HTML). */
(function () {
  'use strict';
  if (window.__bfChat) return; window.__bfChat = 1;

  var FN = 'https://raeqyjcgseygzvgswgog.supabase.co/functions/v1/buyfirst-shop-assistant';
  try { if (typeof CLOUD !== 'undefined' && CLOUD && CLOUD.url) FN = CLOUD.url + '/functions/v1/buyfirst-shop-assistant'; } catch (e) {}
  var IMG_ORIGIN = ''; try { IMG_ORIGIN = new URL(FN).origin + '/storage/'; } catch (e) {}
  var KEY = 'bfc.v1', MAX_LEN = 600;

  var CHIPS = ['What do you sell?', 'Help me choose a product', 'How do I pay and download?', 'What is your refund policy?'];
  var WELCOME = 'Hi! I can help you find the right product, answer questions about payment, downloads and refunds, or pass a message to the seller. What are you looking for?';

  var st = { open: false, busy: false, last: 0, sid: '', msgs: [] };
  try {
    var saved = JSON.parse(sessionStorage.getItem(KEY) || 'null');
    if (saved && Array.isArray(saved.msgs)) { st.sid = String(saved.sid || ''); st.msgs = saved.msgs.slice(-40); }
  } catch (e) {}
  if (!/^[A-Za-z0-9_-]{8,64}$/.test(st.sid)) {
    st.sid = (window.crypto && crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random().toString(36).slice(2)).replace(/[^A-Za-z0-9_-]/g, '').slice(0, 40);
  }
  function persist() { try { sessionStorage.setItem(KEY, JSON.stringify({ sid: st.sid, msgs: st.msgs.slice(-40) })); } catch (e) {} }

  /* ---------- styles: use the store's own colours so every template matches ---------- */
  var css = '\
#bfc-launch{position:fixed;right:16px;bottom:20px;z-index:31;width:56px;height:56px;border-radius:50%;border:0;cursor:pointer;display:grid;place-items:center;background:var(--p,#294C3B);color:var(--pt,#fff);box-shadow:var(--sh,0 6px 18px rgba(0,0,0,.25));transition:transform .15s}\
#bfc-launch:hover{transform:scale(1.06)}#bfc-launch:focus-visible,#bfc-panel button:focus-visible,#bfc-panel textarea:focus-visible{outline:2px solid var(--gold,#B8995A);outline-offset:2px}\
#bfc-launch svg{width:26px;height:26px}\
#bfc-panel{position:fixed;right:16px;bottom:88px;z-index:35;width:min(390px,calc(100vw - 24px));height:min(600px,calc(100dvh - 110px));display:none;flex-direction:column;background:var(--c,#fff);color:var(--t,#222);border:1px solid var(--b,#ddd);border-radius:16px;box-shadow:0 18px 50px rgba(0,0,0,.28);overflow:hidden;font:14px/1.45 system-ui,-apple-system,Segoe UI,Roboto,sans-serif}\
#bfc-panel.on{display:flex}\
#bfc-panel *{box-sizing:border-box}\
.bfc-h{display:flex;align-items:center;gap:10px;padding:12px 14px;background:var(--p,#294C3B);color:var(--pt,#fff)}\
.bfc-h b{display:block;font-size:15px}.bfc-h small{opacity:.85;font-size:12px}.bfc-h .sp{flex:1}\
.bfc-h button{background:transparent;border:0;color:inherit;cursor:pointer;font-size:12px;padding:6px 8px;border-radius:8px;opacity:.9}.bfc-h button:hover{background:rgba(255,255,255,.15)}\
.bfc-h .x{font-size:22px;line-height:1;padding:2px 9px}\
.bfc-m{flex:1;overflow-y:auto;padding:14px;display:flex;flex-direction:column;gap:10px;background:var(--bg,#f7f4ee);overscroll-behavior:contain}\
.bfc-b{max-width:86%;padding:9px 12px;border-radius:14px;white-space:pre-wrap;word-wrap:break-word;overflow-wrap:anywhere}\
.bfc-b.u{align-self:flex-end;background:var(--p,#294C3B);color:var(--pt,#fff);border-bottom-right-radius:4px}\
.bfc-b.a{align-self:flex-start;background:var(--c,#fff);border:1px solid var(--b,#ddd);border-bottom-left-radius:4px}\
.bfc-b.e{align-self:flex-start;background:transparent;border:1px dashed var(--bad,#a4503d);color:var(--bad,#a4503d)}\
.bfc-typing{align-self:flex-start;display:flex;gap:4px;padding:12px 14px;background:var(--c,#fff);border:1px solid var(--b,#ddd);border-radius:14px}\
.bfc-typing i{width:6px;height:6px;border-radius:50%;background:var(--m,#777);animation:bfcb 1s infinite ease-in-out}.bfc-typing i:nth-child(2){animation-delay:.15s}.bfc-typing i:nth-child(3){animation-delay:.3s}\
@keyframes bfcb{0%,80%,100%{opacity:.25;transform:translateY(0)}40%{opacity:1;transform:translateY(-3px)}}\
.bfc-cards{align-self:stretch;display:flex;flex-direction:column;gap:8px}\
.bfc-card{display:flex;gap:10px;align-items:center;padding:8px;background:var(--c,#fff);border:1px solid var(--b,#ddd);border-radius:12px}\
.bfc-card img{width:56px;height:56px;border-radius:8px;object-fit:cover;background:var(--bg2,#eee);flex:none}\
.bfc-card .i{flex:1;min-width:0}.bfc-card .n{font-weight:600;font-size:13px;line-height:1.25;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}\
.bfc-card .p{margin-top:2px;font-size:13px}.bfc-card .p s{color:var(--m,#777);margin-left:6px;font-size:12px}.bfc-card .p em{font-style:normal;color:var(--m,#777);margin-left:6px;font-size:12px}\
.bfc-card button{flex:none;background:var(--p,#294C3B);color:var(--pt,#fff);border:0;border-radius:999px;padding:7px 13px;font-size:12px;font-weight:600;cursor:pointer}\
.bfc-chips{display:flex;flex-wrap:wrap;gap:6px;padding:0 14px 10px;background:var(--bg,#f7f4ee)}\
.bfc-chips button{background:var(--c,#fff);border:1px solid var(--b,#ddd);color:var(--t,#222);border-radius:999px;padding:6px 11px;font-size:12px;cursor:pointer}.bfc-chips button:hover{border-color:var(--p,#294C3B)}\
.bfc-f{display:flex;gap:8px;padding:10px 12px 4px;border-top:1px solid var(--b,#ddd);background:var(--c,#fff)}\
.bfc-f textarea{flex:1;resize:none;max-height:96px;min-height:40px;border:1px solid var(--b,#ddd);border-radius:12px;padding:9px 11px;font:inherit;background:var(--bg,#fff);color:var(--t,#222)}\
.bfc-f button{flex:none;width:44px;height:40px;border:0;border-radius:12px;background:var(--p,#294C3B);color:var(--pt,#fff);cursor:pointer;display:grid;place-items:center}.bfc-f button:disabled{opacity:.5;cursor:default}.bfc-f svg{width:20px;height:20px}\
.bfc-n{padding:2px 14px 10px;font-size:11px;color:var(--m,#777);background:var(--c,#fff)}\
@media(max-width:600px){#bfc-panel{right:0;left:0;bottom:0;top:6vh;width:auto;height:auto;border-radius:16px 16px 0 0}}\
@media(prefers-reduced-motion:reduce){#bfc-launch,.bfc-typing i{transition:none;animation:none}}';
  var style = document.createElement('style'); style.id = 'bfc-css'; style.textContent = css; document.head.appendChild(style);

  /* ---------- tiny DOM helper (text only, never innerHTML) ---------- */
  function el(tag, attrs) {
    var n = document.createElement(tag);
    if (attrs) for (var k in attrs) { if (k === 'class') n.className = attrs[k]; else if (k === 'text') n.textContent = attrs[k]; else if (k.slice(0, 2) === 'on') n.addEventListener(k.slice(2), attrs[k]); else n.setAttribute(k, attrs[k]); }
    for (var i = 2; i < arguments.length; i++) { var c = arguments[i]; if (c != null) n.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); }
    return n;
  }
  function svg(path) { var s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('fill', 'none'); s.setAttribute('stroke', 'currentColor'); s.setAttribute('stroke-width', '2'); s.setAttribute('stroke-linecap', 'round'); s.setAttribute('stroke-linejoin', 'round'); s.setAttribute('aria-hidden', 'true'); var p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); p.setAttribute('d', path); s.appendChild(p); return s; }
  var ICON_CHAT = 'M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z', ICON_SEND = 'M22 2 11 13M22 2l-7 20-4-9-9-4 20-7z';
  function inr(n) { var v = Number(n); return '\u20b9' + (isFinite(v) ? v.toLocaleString('en-IN') : '0'); }

  /* ---------- build the widget ---------- */
  var launch = el('button', { id: 'bfc-launch', type: 'button', 'aria-label': 'Chat with our shopping assistant', 'aria-expanded': 'false', 'aria-controls': 'bfc-panel', onclick: function () { toggle(); } }, svg(ICON_CHAT));
  var list = el('div', { class: 'bfc-m', role: 'log', 'aria-live': 'polite', 'aria-label': 'Conversation' });
  var chips = el('div', { class: 'bfc-chips' });
  var input = el('textarea', { rows: '1', maxlength: String(MAX_LEN), placeholder: 'Ask about a product, payment or refunds\u2026', 'aria-label': 'Your message', onkeydown: function (e) { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); submit(); } }, oninput: grow });
  var sendBtn = el('button', { type: 'button', 'aria-label': 'Send message', onclick: function () { submit(); } }, svg(ICON_SEND));
  var panel = el('section', { id: 'bfc-panel', role: 'dialog', 'aria-label': 'Shopping assistant', onkeydown: function (e) { if (e.key === 'Escape') toggle(false); } },
    el('div', { class: 'bfc-h' }, el('div', null, el('b', { text: 'Shopping assistant' }), el('small', { text: 'AI assistant \u00b7 replies in seconds' })), el('span', { class: 'sp' }),
      el('button', { type: 'button', text: 'New chat', onclick: reset }), el('button', { type: 'button', class: 'x', 'aria-label': 'Close chat', text: '\u00d7', onclick: function () { toggle(false); } })),
    list, chips,
    el('div', { class: 'bfc-f' }, input, sendBtn),
    el('div', { class: 'bfc-n', text: 'AI assistant, can make mistakes. For an order, use \u201cTrack an order\u201d. Never share passwords or payment details.' }));
  document.body.appendChild(launch); document.body.appendChild(panel);

  function grow() { input.style.height = 'auto'; input.style.height = Math.min(96, input.scrollHeight) + 'px'; }
  function place() { // keep clear of the store's mobile bottom bar
    var bn = document.getElementById('bnav'), h = 0;
    try { if (bn && getComputedStyle(bn).display !== 'none') h = bn.offsetHeight; } catch (e) {}
    launch.style.bottom = (h + 16) + 'px'; panel.style.bottom = window.innerWidth <= 600 ? '0px' : (h + 84) + 'px';
  }
  function visibility() { // hide in the owner's admin screen, which shares this page
    var hide = false; try { hide = typeof S !== 'undefined' && S && S.R && S.R.n === 'admin'; } catch (e) {}
    launch.style.display = hide ? 'none' : ''; if (hide && st.open) toggle(false); place();
  }
  setInterval(visibility, 800); addEventListener('resize', place); visibility();

  /* ---------- rendering ---------- */
  function openProduct(id) {
    try { if (typeof go === 'function') go('pdp', id); else location.hash = 'p' + id; } catch (e) { location.hash = 'p' + id; }
    if (window.innerWidth <= 899) toggle(false);
  }
  function cardEl(p) {
    var img = el('img', { alt: '', width: '56', height: '56', loading: 'lazy' });
    if (typeof p.image === 'string' && IMG_ORIGIN && p.image.indexOf(IMG_ORIGIN) === 0) img.src = p.image; else img.style.visibility = 'hidden';
    var price = el('div', { class: 'p' }, el('b', { text: inr(p.price) }));
    if (p.mrp && p.mrp > p.price) price.appendChild(el('s', { text: inr(p.mrp) }));
    if (p.rating) price.appendChild(el('em', { text: '\u2605 ' + p.rating }));
    var id = Number(p.id);
    return el('div', { class: 'bfc-card' }, img, el('div', { class: 'i' }, el('div', { class: 'n', text: String(p.title || '') }), price), el('button', { type: 'button', 'aria-label': 'View ' + String(p.title || 'product'), text: 'View', onclick: function () { openProduct(id); } }));
  }
  function render() {
    list.textContent = '';
    list.appendChild(el('div', { class: 'bfc-b a', text: WELCOME }));
    st.msgs.forEach(function (m) {
      list.appendChild(el('div', { class: 'bfc-b ' + (m.r === 'user' ? 'u' : m.e ? 'e' : 'a'), text: m.t }));
      if (m.p && m.p.length) { var c = el('div', { class: 'bfc-cards' }); m.p.slice(0, 4).forEach(function (p) { c.appendChild(cardEl(p)); }); list.appendChild(c); }
    });
    if (st.busy) list.appendChild(el('div', { class: 'bfc-typing', 'aria-label': 'The assistant is typing' }, el('i'), el('i'), el('i')));
    list.scrollTop = list.scrollHeight;
    chips.textContent = '';
    if (!st.msgs.length) CHIPS.forEach(function (t) { chips.appendChild(el('button', { type: 'button', text: t, onclick: function () { send(t); } })); });
    chips.style.display = st.msgs.length ? 'none' : 'flex';
    sendBtn.disabled = st.busy; input.disabled = st.busy;
  }
  function toggle(force) {
    st.open = typeof force === 'boolean' ? force : !st.open;
    panel.classList.toggle('on', st.open); launch.setAttribute('aria-expanded', String(st.open)); place();
    if (st.open) { render(); setTimeout(function () { try { input.focus(); } catch (e) {} }, 50); } else { try { launch.focus(); } catch (e) {} }
  }
  function reset() { if (st.busy) return; st.msgs = []; st.sid = st.sid.slice(0, 20) + Math.random().toString(36).slice(2, 10); persist(); render(); }

  /* ---------- talking to the assistant ---------- */
  function submit() { var t = input.value; if (t.trim()) { input.value = ''; grow(); send(t); } }
  function send(text) {
    text = String(text).replace(/\s+/g, ' ').trim();
    if (!text || st.busy) return;
    if (text.length > MAX_LEN) { st.msgs.push({ r: 'bot', e: 1, t: 'Please keep your message under ' + MAX_LEN + ' characters.' }); render(); return; }
    if (Date.now() - st.last < 1200) return; st.last = Date.now();
    var history = st.msgs.filter(function (m) { return !m.e; }).slice(-8).map(function (m) { return { role: m.r === 'user' ? 'user' : 'assistant', text: m.t }; });
    st.msgs.push({ r: 'user', t: text }); st.busy = true; persist(); render();
    var ctl = typeof AbortController === 'function' ? new AbortController() : null, timer = setTimeout(function () { if (ctl) ctl.abort(); }, 50000);
    fetch(FN, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ message: text, history: history, session: st.sid }), signal: ctl ? ctl.signal : undefined })
      .then(function (r) { return r.json().catch(function () { return null; }).then(function (j) { return { ok: r.ok, j: j }; }); })
      .then(function (x) {
        if (x.ok && x.j && x.j.ok && typeof x.j.reply === 'string') {
          var prods = Array.isArray(x.j.products) ? x.j.products.slice(0, 4).map(function (p) { return { id: Number(p.id), title: String(p.title || '').slice(0, 120), price: Number(p.price), mrp: p.mrp ? Number(p.mrp) : null, rating: p.rating ? Number(p.rating) : null, image: typeof p.image === 'string' ? p.image : null }; }).filter(function (p) { return isFinite(p.id) && p.id > 0; }) : [];
          st.msgs.push({ r: 'bot', t: x.j.reply.slice(0, 1500), p: prods });
        } else {
          var msg = x.j && x.j.error && x.j.error.message ? String(x.j.error.message).slice(0, 200) : 'Sorry, something went wrong. Please try again, or use the Contact us page.';
          st.msgs.push({ r: 'bot', e: 1, t: msg });
        }
      })
      .catch(function () { st.msgs.push({ r: 'bot', e: 1, t: 'I could not reach the assistant. Check your connection and try again, or use the Contact us page.' }); })
      .then(function () { clearTimeout(timer); st.busy = false; persist(); render(); if (st.open) { try { input.focus(); } catch (e) {} } });
  }
  render();
})();
