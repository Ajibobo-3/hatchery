(function () {
  'use strict';
  const $ = id => document.getElementById(id);
  const BAWK = '8J1rJYZN5S3zhFqm19mMY3pB7gW3CjJ3CM6VxczGpump';
  const HATCH = 'FvsxGkfDWxmABD2d6AAjG6mtxb4B7g9yzoyS7xgbpump'; // this site's own coin
  const API = `https://api.dexscreener.com/token-pairs/v1/solana/${BAWK}`;
  const calm = matchMedia('(prefers-reduced-motion: reduce)'), small = matchMedia('(max-width: 679px)');
  const framed = self !== top;
  const make = (tag, text, cls) => { const e = document.createElement(tag); if (text !== undefined) e.textContent = text; if (cls) e.className = cls; return e; };

  // ---------- numbers ----------
  const short = n => {
    if (!isFinite(n)) return 'unknown';
    for (const [k, s] of [[1e9, 'B'], [1e6, 'M'], [1e3, 'K']]) if (n >= k) return (n / k).toFixed(n / k < 10 ? 2 : n / k < 100 ? 1 : 0) + s;
    return n >= 1 ? n.toFixed(n < 10 ? 2 : 0) : String(+n.toPrecision(3));
  };
  const small$ = n => n >= 0.01 ? '$' + n.toFixed(2) : '$' + n.toFixed(Math.min(12, 2 - Math.floor(Math.log10(n)))); // three significant digits
  const usd = n => n >= 1 ? '$' + short(n) : n > 0 ? small$(n) : '$0';

  // ---------- market: a dated snapshot first, then live prices ----------
  const SNAP = Date.UTC(2026, 11, 19, 13, 29);
  const market = {
    live: false, at: SNAP, usd: 0.0001807, sol: 0.000003002, cap: 180490,
    coins: [
      ['Mr. Bawk', 'mr.bawk', 'D6RsFRHQshEZH5kyGsMx6D6NZrUfjFBHiFp5sTAgpump', 0.008027, 39, 1797628207000],
      ['BOCK', 'BOCK', 'D1yRYAuLJtG7Gvp6cm2wiDfaTuxYiWhcMgbBupGcpump', 0.007753, 17, 1797629900000],
      ['BABY BAWK', 'BABY BAWK', 'DQNDiqm8Pxfk9CxRuAzabLrKDsvKWbPPWXXc6hbkpump', 0.004964, 15, 1797633352000],
      ['KWAB', 'KWAB', 'HkrVpLhcK2kxuDdBrLMTYQPkRFaGtJ9dY6yTBKkqpump', 0.005196, 5, 1797634429000],
      ['Ordinals', 'ORDINALS', 'DbRUoSpdrEbZDcgawHsZEXeQzcMW8nfmK6nHkRNCpump', 0.004892, 3, 1797633355000],
      ['Noshi', 'NOSHI', 'AQ4YMatbopYRYx2oMyuTJGfTnFYvd98tccbZ9sH9pump', 0.00433, 3, 1797633272000],
      ['BOCK', 'BOCK', 'FtUKz2mXnFZmFnvbaXMfMws2igHFCFvs8QK9P3BjSxt4', 0, 0, 1797629906000],
    ].map(([name, symbol, address, price, trades, born]) => ({ name, symbol, address, price, trades, born })),
  };
  const isAddress = s => /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(s);

  async function refresh() {
    try {
      const res = await fetch(API, { signal: AbortSignal.timeout(9000) });
      if (!res.ok) throw new Error(res.status);
      const pairs = await res.json();
      if (!Array.isArray(pairs)) throw new Error('shape');
      const own = pairs.filter(p => p.baseToken?.address === BAWK && p.quoteToken?.symbol === 'SOL' && +p.priceNative > 0 && +p.priceUsd > 0)
        .sort((a, b) => (b.liquidity?.usd || 0) - (a.liquidity?.usd || 0))[0];
      if (!own) throw new Error('no price');
      const seen = new Set(), coins = [];
      for (const p of pairs) {
        const b = p.baseToken;
        if (p.quoteToken?.address !== BAWK || !b || !isAddress(b.address) || seen.has(b.address)) continue;
        seen.add(b.address);
        const h = p.txns?.h24 || {};
        coins.push({ name: String(b.name || '').slice(0, 40), symbol: String(b.symbol || '').slice(0, 16), address: b.address, price: +p.priceNative || 0, trades: (h.buys || 0) + (h.sells || 0), born: +p.pairCreatedAt || 0 });
      }
      Object.assign(market, { live: true, at: Date.now(), usd: +own.priceUsd, sol: +own.priceNative, cap: +own.marketCap || +own.fdv || NaN });
      if (coins.length) market.coins = coins;
    } catch { if (market.live && Date.now() - market.at > 300000) market.live = false; }
    paintMarket();
  }
  function ago(ms) {
    if (!ms) return 'unknown';
    const h = (Date.now() - ms) / 3.6e6;
    return h < 1 ? 'under an hour ago' : h < 36 ? `${Math.round(h)} hour${Math.round(h) === 1 ? '' : 's'} ago` : `${Math.round(h / 24)} days ago`;
  }
  function paintMarket() {
    $('sPrice').textContent = small$(market.usd);
    $('sCap').textContent = usd(market.cap);
    $('sCoins').textContent = market.coins.length;
    const when = new Date(market.at).toLocaleString([], { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
    const note = market.live ? `Live from DEX Screener, updated ${when}.` : `Saved prices from ${when}. ${framed ? 'Live prices load once the site is online.' : 'Live prices aren’t loading right now.'}`;
    $('asOf').textContent = note;
    $('boardNote').textContent = `${note} DEX Screener may not list every coin.`;
    const list = [...market.coins].sort((a, b) => b.trades - a.trades);
    $('coins').replaceChildren(...list.map(c => {
      const row = make('article', undefined, 'coin'), hen = make('canvas'), id = make('div'), link = make('a', 'View', 'button');
      Mascot.draw(hen, Mascot.fromSeed(c.address), 64);
      hen.setAttribute('aria-hidden', 'true');
      id.append(make('b', c.name || c.symbol), make('span', `$${c.symbol}${c.address === HATCH ? ', this site’s own coin' : ''}`));
      const num = (value, label) => { const d = make('div', undefined, 'num'); d.append(make('em', value), make('span', label)); return d; };
      link.href = `https://pump.fun/coin/${c.address}`;
      link.target = '_blank'; link.rel = 'noopener noreferrer';
      link.setAttribute('aria-label', `View ${c.name} on pump.fun`);
      row.append(hen, id, num(c.price ? `${short(c.price)} BAWK` : 'No price', 'price'), num(String(c.trades), 'trades in 24 hours'), num(ago(c.born), 'paired'), link);
      return row;
    }));
    update();
  }

  // ---------- the hen ----------
  let traits = { breed: 'White', head: 'Helmet', eyes: 'Shades', extra: 'Scarf', back: 'Barn' }, picture = null;
  const picks = {};
  for (const k of Mascot.keys) {
    const label = make('label', Mascot.TRAITS[k].label), select = make('select');
    select.id = 'trait-' + k;
    select.append(...Mascot.list(k).map(o => new Option(o)));
    select.onchange = () => { traits[k] = select.value; picture = null; paintHen(); };
    label.append(select);
    $('traits').append(label);
    picks[k] = select;
  }
  function paint(canvas, size) {
    if (!picture) return Mascot.draw(canvas, traits, size);
    canvas.width = canvas.height = size;
    const s = Math.min(picture.width, picture.height);
    canvas.getContext('2d').drawImage(picture, (picture.width - s) / 2, (picture.height - s) / 2, s, s, 0, 0, size, size);
    return canvas;
  }
  function paintHen() {
    for (const k of Mascot.keys) picks[k].value = traits[k];
    paint($('hen'), 512);
    $('hen').style.imageRendering = $('kitHen').style.imageRendering = picture ? 'auto' : '';
    save();
  }
  $('shuffle').onclick = () => { traits = Mascot.random(); picture = null; paintHen(); };
  $('upload').onchange = async e => {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file) return;
    try { picture = await createImageBitmap(file); paintHen(); } catch { $('warn').textContent = 'That picture couldn’t be opened. Try a PNG or JPG.'; }
  };

  // ---------- which hen are you? ----------
  const three = n => String(n).padStart(3, '0');
  function henCard(canvas, traits, title, line, user) {
    const S = 1080, g = canvas.getContext('2d'), hen = Mascot.draw(make('canvas'), traits, 640);
    canvas.width = canvas.height = S;
    g.fillStyle = '#ffc21a'; g.fillRect(0, 0, S, S);
    g.fillStyle = '#20140e'; g.beginPath(); g.roundRect(211, 61, 658, 658, 40); g.fill();
    g.save(); g.beginPath(); g.roundRect(220, 70, 640, 640, 32); g.clip(); g.imageSmoothingEnabled = false; g.drawImage(hen, 220, 70); g.restore();
    const put = (s, y, size, font, colour) => {
      g.font = `${font.replace('SIZE', size + 'px')}`;
      const w = g.measureText(s).width;
      if (w > 980) g.font = font.replace('SIZE', size * 980 / w + 'px');
      g.textAlign = 'center'; g.fillStyle = colour; g.fillText(s, 540, y);
    };
    put(title, 866, 148, '900 SIZE "Big Shoulders", sans-serif', '#20140e');
    put(line, 934, 46, '700 SIZE "Instrument Sans", sans-serif', '#a3200c');
    put(user, 1024, 36, '700 SIZE "Instrument Sans", sans-serif', '#20140e');
  }
  const host = /^(localhost|127\.|$)|claude/.test(location.hostname) ? 'hatchery.website' : location.host;
  let mine = null, hatching = 0;
  const blankCard = () => { if (!mine) henCard($('henCard'), { breed: 'White', head: 'Shell', eyes: 'Sleepy', extra: 'Nothing', back: 'Litecoin' }, 'Your hen is asleep', 'Type your username to wake it', host); };
  function readHandle(text) {
    const m = /^(?:https?:\/\/)?(?:www\.)?(?:x|twitter)\.com\/(\w+)/i.exec(text.trim());
    return (m ? m[1] : text.trim().replace(/^@/, ''));
  }
  function showHen(user) {
    const h = Mascot.forUser(user);
    mine = { ...h, user };
    henCard($('henCard'), h.traits, h.name, `Hen No. ${three(h.number)} of 1,000`, `@${user}  ·  ${host}`);
    $('henCard').setAttribute('aria-label', `@${user} is ${h.name}, hen number ${h.number} of 1,000`);
    $('henSay').textContent = `@${user} is ${h.name}, No. ${three(h.number)}`;
    $('henShare').href = 'https://x.com/intent/post?text=' + encodeURIComponent(`I’m ${h.name}, hen No. ${three(h.number)} of 1,000. 🐔🚀\n\nWhich hen are you?\n`) + '&url=' + encodeURIComponent(`https://${host}/#you`);
    $('henActions').hidden = false;
    $('henSave').hidden = framed;
  }
  $('henForm').onsubmit = e => {
    e.preventDefault();
    const user = readHandle($('handle').value);
    clearInterval(hatching);
    $('henActions').hidden = true;
    if (!/^\w{1,15}$/.test(user)) { $('henSay').textContent = 'That isn’t an X username. Use letters, numbers and _ only.'; return; }
    if (calm.matches) return showHen(user);
    $('henSay').textContent = 'Hatching…';
    let n = 0;
    const spin = () => { if (n++ < 9) { const t = Mascot.random(); henCard($('henCard'), t, '???', 'Hatching…', `@${user}`); } else { clearInterval(hatching); showHen(user); } };
    spin();
    hatching = setInterval(spin, 110);
    if (small.matches) $('henCard').scrollIntoView({ behavior: 'smooth', block: 'center' });
  };
  $('henUse').onclick = () => { traits = { ...mine.traits }; picture = null; paintHen(); $('launch').scrollIntoView(); };
  $('henSave').onclick = () => $('henCard').toBlob(b => download(b, `hen-${mine.user}.png`));
  // ---------- hen fight ----------
  const shareLink = (text, spot) => 'https://x.com/intent/post?text=' + encodeURIComponent(text + '\n') + '&url=' + encodeURIComponent(`https://${host}/#${spot}`);
  let bout = null;
  function drawFight() {
    const c = $('fightCard'), g = c.getContext('2d');
    c.width = 1080; c.height = 800;
    g.fillStyle = '#d42c12'; g.fillRect(0, 0, 1080, 800);
    g.fillStyle = '#24519f'; g.beginPath(); g.moveTo(590, 0); g.lineTo(1080, 0); g.lineTo(1080, 800); g.lineTo(490, 800); g.fill();
    const put = (s, x, y, size, colour, max = 470, font = '900 SIZE "Big Shoulders", sans-serif') => {
      g.font = font.replace('SIZE', size + 'px');
      const w = g.measureText(s).width;
      if (w > max) g.font = font.replace('SIZE', size * max / w + 'px');
      g.textAlign = 'center'; g.fillStyle = colour; g.fillText(s, x, y);
    };
    const two = bout ? bout.hens : [{ traits: { breed: 'White', head: 'Helmet', eyes: 'Shades', extra: 'Scarf', back: 'Yolk' }, name: 'You' }, { traits: { breed: 'Midnight', head: 'Mohawk', eyes: 'Laser', extra: 'Chain', back: 'Yolk' }, name: 'Your friend' }];
    two.forEach((h, k) => {
      const x = k ? 815 : 265, hen = Mascot.draw(make('canvas'), h.traits, 320), won = bout && bout.win === k;
      g.fillStyle = won ? '#fffaf0' : '#20140e'; g.beginPath(); g.roundRect(x - 170, 40, 340, 340, 26); g.fill();
      g.imageSmoothingEnabled = false; g.globalAlpha = bout && bout.win === 1 - k ? 0.55 : 1; g.drawImage(hen, x - 160, 50); g.globalAlpha = 1;
      put(h.name, x, 448, 64, '#fff');
      if (h.user) put('@' + h.user, x, 490, 30, '#fff', 470, '700 SIZE "Instrument Sans", sans-serif');
      if (won) { g.fillStyle = '#ffc21a'; g.beginPath(); g.roundRect(x - 110, 12, 220, 56, 14); g.fill(); put('Winner', x, 57, 50, '#20140e'); }
    });
    if (!bout) put('vs', 540, 250, 130, '#ffc21a');
    if (bout) Mascot.STATS.forEach((s, r) => {
      const y = 560 + r * 70, [a, b] = [bout.stats[0][r], bout.stats[1][r]];
      g.fillStyle = '#20140e66'; g.beginPath(); g.roundRect(40, y - 40, 1000, 56, 12); g.fill();
      put(s, 540, y, 44, '#fff');
      put(String(a), 265, y, 46, a > b ? '#ffd65e' : '#fff'); put(String(b), 815, y, 46, b > a ? '#ffd65e' : '#fff');
    });
    put(host, 540, 776, 30, '#fff', 900, '700 SIZE "Instrument Sans", sans-serif');
  }
  $('fightForm').onsubmit = e => {
    e.preventDefault();
    const users = [readHandle($('f1').value), readHandle($('f2').value)];
    $('fightActions').hidden = true;
    if (!users.every(u => /^\w{1,15}$/.test(u))) { $('fightSay').textContent = 'Type two X usernames to start.'; return; }
    if (users[0].toLowerCase() === users[1].toLowerCase()) { $('fightSay').textContent = 'A hen can’t fight herself. Pick someone else.'; return; }
    const st = users.map(Mascot.stats), won = k => st[k].filter((v, r) => v > st[1 - k][r]).length, score = [won(0), won(1)];
    const win = score[0] === score[1] ? -1 : score[0] > score[1] ? 0 : 1;
    bout = { hens: users.map(u => ({ ...Mascot.forUser(u), user: u })), stats: st, win };
    const say = win < 0 ? `@${users[0]} and @${users[1]} draw` : `@${users[win]} wins ${score[win]}–${score[1 - win]}`;
    drawFight();
    $('fightSay').textContent = say;
    $('fightCard').setAttribute('aria-label', say);
    $('fightShare').href = shareLink(`Hen fight: @${users[0]} vs @${users[1]} 🐔\n\n${win < 0 ? 'It’s a draw.' : `@${users[win]} wins ${score[win]}–${score[1 - win]}.`} Who wants to go next?`, 'play');
    $('fightActions').hidden = false;
    $('fightSave').hidden = framed;
  };
  $('fightSave').onclick = () => $('fightCard').toBlob(b => download(b, 'hen-fight.png'));

  // ---------- bawk translator ----------
  const NOISES = { 1: ['buk', 'bk'], 3: ['bok', 'buk', 'bawk'], 5: ['bawk', 'bok-bok', 'bagawk'], 8: ['ba-GAWK', 'buk-buk-bawk', 'bawk-bawk'] };
  const toBawk = text => text.replace(/[\p{L}\p{N}’']+/gu, w => {
    const list = NOISES[w.length < 3 ? 1 : w.length < 5 ? 3 : w.length < 8 ? 5 : 8], out = list[Mascot.hash(w.toLowerCase()) % list.length];
    return w.length > 1 && w === w.toUpperCase() && /\p{L}/u.test(w) ? out.toUpperCase() : /^\p{Lu}/u.test(w) ? out[0].toUpperCase() + out.slice(1) : out;
  });
  function translate() {
    const text = $('words').value.trim(), out = toBawk(text);
    $('bawked').textContent = out || 'Bawk?';
    $('talkShare').href = shareLink(`${out || 'Bawk?'}\n\n(Translated from human 🐔)`, 'play');
  }
  $('words').oninput = translate;
  $('talkCopy').onclick = () => copy($('bawked').textContent, $('talkCopy'));
  let audio = null, bus = null;
  $('speak').onclick = () => {
    audio ||= new (self.AudioContext || self.webkitAudioContext)();
    audio.resume();
    if (bus) bus.disconnect(); // start again instead of talking over herself
    bus = audio.createGain(); bus.gain.value = 0.5; bus.connect(audio.destination);
    let at = audio.currentTime + 0.05;
    for (const bit of $('bawked').textContent.split(/[\s-]+/).slice(0, 60)) {
      if (!/\p{L}/u.test(bit)) continue;
      const loud = /gawk/i.test(bit), d = loud ? 0.3 : 0.1 + bit.length * 0.012, f = (loud ? 430 : 300) * (0.9 + Mascot.hash(bit + at.toFixed(1)) % 30 / 100);
      const o = audio.createOscillator(), v = audio.createGain();
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(f * 1.15, at); o.frequency.linearRampToValueAtTime(loud ? f * 1.5 : f * 0.85, at + d * 0.5); o.frequency.linearRampToValueAtTime(f * 0.8, at + d);
      v.gain.setValueAtTime(0, at); v.gain.linearRampToValueAtTime(0.5, at + 0.008); v.gain.setValueAtTime(0.5, at + d * 0.6); v.gain.linearRampToValueAtTime(0, at + d);
      for (const [hz, q, amount] of [[950, 5, 1.3], [2500, 7, 0.8]]) { const b = audio.createBiquadFilter(), a = audio.createGain(); b.type = 'bandpass'; b.frequency.value = hz; b.Q.value = q; a.gain.value = amount; o.connect(b).connect(a).connect(v); }
      v.connect(bus); o.start(at); o.stop(at + d + 0.02);
      at += d + (/[.!?,]$/.test(bit) ? 0.22 : 0.05);
    }
  };
  translate();
  blankCard();
  drawFight();
  Promise.all(['900 40px "Big Shoulders"', '700 40px "Instrument Sans"'].map(f => document.fonts.load(f))).then(() => { blankCard(); drawFight(); }, () => {});

  // ---------- form, kept between visits ----------
  const FIELDS = ['name', 'ticker', 'about', 'web', 'x', 'own', 'crowd'];
  const START = { name: 'Astro Hen', ticker: 'ASTROHEN', about: 'The first hen in orbit. Made for fun by the BAWK flock.' };
  function save() { try { localStorage.setItem('hatchery', JSON.stringify({ traits, f: Object.fromEntries(FIELDS.map(k => [k, $(k).value])) })); } catch { /* private mode */ } }
  (function restore() {
    for (const k in START) $(k).value = START[k];
    try {
      const s = JSON.parse(localStorage.getItem('hatchery'));
      for (const k of FIELDS) if (typeof s.f[k] === 'string') $(k).value = s.f[k];
      for (const k of Mascot.keys) if (Mascot.list(k).includes(s.traits[k])) traits[k] = s.traits[k];
    } catch { /* first visit */ }
  })();

  // ---------- curve ----------
  // Sliders are cubic so small buys get most of the travel.
  const spend = (id, full) => (($(id).value / 100) ** 3) * full;
  let plan = null;
  function update() {
    const c = Curve.curve(market.sol), rate = market.usd * (1 + $('move').value / 100);
    const own = c.buy(spend('own', c.fullWithFee)), crowd = c.buy(spend('crowd', c.fullWithFee), own.sold);
    plan = { c, own, crowd, rate };
    $('ownOut').textContent = own.spent ? `${short(own.spent)} BAWK, ${usd(own.spent * market.usd)}` : 'none';
    $('crowdOut').textContent = crowd.spent > 1e-6 ? `${short(crowd.spent)} BAWK, ${usd(crowd.spent * market.usd)}` : 'none';
    const mv = +$('move').value;
    $('moveOut').textContent = mv ? `${mv > 0 ? 'up' : 'down'} ${Math.abs(mv)}%` : 'no change';
    const put = own.spent * market.usd, now = own.got * crowd.price * rate;
    const stat = (label, value, extra) => { const d = make('div'), dd = make('dd', value); if (extra) dd.append(make('small', extra)); d.append(make('dt', label), dd); return d; };
    $('result').replaceChildren(
      stat('Your share', (own.share * 100).toFixed(own.share < 0.1 ? 2 : 1) + '%', `${short(own.got)} coins`),
      stat('Market cap', usd(crowd.cap * rate), `${short(crowd.cap)} BAWK`),
      stat('Curve sold', Math.floor(crowd.sold / Curve.FOR_SALE * 100) + '%', crowd.done ? 'It graduates' : `${usd(Math.max(0, c.fullWithFee - own.spent - crowd.spent) * market.usd)} more to graduate`));
    $('warn').textContent = !own.spent ? 'You don’t have to buy any of your own coin.'
      : `You’d put in ${usd(put)}. At this price your coins are marked at ${usd(now)}, but selling them all at once would bring in less.`;
    chart(); checks(); save();
  }
  function chart() {
    const svg = $('chart'), W = svg.clientWidth || 500, H = 230, L = 4, R = 8, T = 26, B = 30, { c, own, crowd, rate } = plan;
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    const X = s => L + s / Curve.FOR_SALE * (W - L - R), Y = s => H - B - (c.priceAt(s) / c.priceAt(Curve.FOR_SALE)) * (H - T - B);
    const path = (a, b) => Array.from({ length: 61 }, (_, k) => a + (b - a) * k / 60).map(s => `${X(s).toFixed(1)},${Y(s).toFixed(1)}`).join(' L');
    const area = (a, b) => `M${X(a)},${H - B} L${path(a, b)} L${X(b)},${H - B}Z`;
    const at = X(crowd.sold), right = at > W * 0.55;
    svg.innerHTML = `<path d="${area(0, Curve.FOR_SALE)}" fill="#f1e3ca"/><path d="${area(own.sold, crowd.sold)}" fill="#ffc21a"/><path d="${area(0, own.sold)}" fill="#24519f"/>
      <path d="M${path(0, Curve.FOR_SALE)}" fill="none" stroke="#20140e" stroke-width="3"/><circle cx="${at}" cy="${Y(crowd.sold)}" r="8" fill="#d42c12" stroke="#fffaf0" stroke-width="3"/>
      <text x="${at + (right ? -15 : 13)}" y="${Math.max(14, Y(crowd.sold) - 13)}" text-anchor="${right ? 'end' : 'start'}" font-weight="700">${usd(crowd.price * rate)} per coin</text>
      <text x="${L}" y="${H - 8}">Launch</text><text x="${W - R}" y="${H - 8}" text-anchor="end">Graduates</text>`;
  }

  // ---------- checks ----------
  const ICON = { ok: ['#1d7a3e', 'M6 11.5l3.2 3.2L16 8'], warn: ['#a45200', 'M11 5.5v7M11 15.4v1.2'], no: ['#b3200a', 'M7 7l8 8M15 7l-8 8'] };
  const link = s => { if (!s) return true; try { return new URL(s).protocol === 'https:'; } catch { return false; } };
  function checks() {
    const name = $('name').value.trim(), tick = $('ticker').value.trim(), about = $('about').value.trim(), all = `${name} ${tick} ${about}`, list = [];
    const add = (kind, text) => list.push([kind, text]);
    add(name ? 'ok' : 'no', name ? 'Name is set' : 'Give it a name');
    add(/^[A-Z0-9]{2,10}$/.test(tick) ? 'ok' : 'no', /^[A-Z0-9]{2,10}$/.test(tick) ? 'Ticker is set' : 'Ticker needs 2 to 10 letters or numbers');
    const key = s => s.replace(/[^a-z0-9]/gi, '').toUpperCase();
    const clash = tick && (key(tick) === 'BAWK' || key(tick) === 'HATCH' || market.coins.some(c => key(c.symbol) === key(tick)));
    add(clash ? 'warn' : 'ok', clash ? `$${tick} is already used. People may mix them up` : 'Ticker is new on this board');
    add(about.length >= 20 ? 'ok' : 'no', about.length >= 20 ? 'It says what it’s about' : 'Write a sentence about it');
    if (!link($('web').value.trim()) || !link($('x').value.trim())) add('no', 'Links must start with https://');
    if (/guarantee|risk.?free|\b\d{2,}x\b|can.?t lose|safe investment|to the moon/i.test(all)) add('warn', 'Remove profit promises. They mislead buyers and can break the law');
    if (/\bofficial\b|noshi/i.test(all)) add('warn', 'Don’t suggest Noshi Labs or BAWK is behind it unless they are');
    const share = plan.own.share * 100;
    add(share > 10 ? 'warn' : 'ok', share > 10 ? `You’d hold ${share.toFixed(0)}% at launch. Buyers often avoid that` : 'Your own share is under 10%');
    $('checks').replaceChildren(...list.map(([kind, text]) => {
      const li = make('li');
      li.innerHTML = `<svg viewBox="0 0 22 22" role="img" aria-label="${{ ok: 'Passed', warn: 'Warning', no: 'To fix' }[kind]}"><circle cx="11" cy="11" r="11" fill="${ICON[kind][0]}"/><path d="${ICON[kind][1]}" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/></svg>`;
      li.append(make('span', text));
      return li;
    }));
    $('ignite').disabled = list.some(([k]) => k === 'no') || !$('agree').checked;
  }
  $('ticker').addEventListener('input', () => { const at = $('ticker').selectionStart; $('ticker').value = $('ticker').value.toUpperCase().replace(/^\$/, ''); $('ticker').setSelectionRange(at, at); });
  for (const id of [...FIELDS, 'move', 'agree']) $(id).addEventListener('input', update);
  const ro = new ResizeObserver(() => plan && chart());
  ro.observe($('chart'));

  // ---------- copying and saving ----------
  async function copy(text, button) {
    const was = button.textContent;
    try { await navigator.clipboard.writeText(text); button.textContent = 'Copied'; } catch { button.textContent = 'Select and copy it'; }
    setTimeout(() => { button.textContent = was; }, 1500);
  }
  for (const b of document.querySelectorAll('.copyCa')) b.onclick = () => copy(HATCH, b.querySelector('span'));
  $('copyHatch').onclick = () => copy(HATCH, $('copyHatch'));
  const fileName = () => ($('ticker').value.trim() || 'coin').toLowerCase();
  function download(blob, name) {
    const a = make('a');
    a.href = URL.createObjectURL(blob); a.download = name; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  $('savePng').onclick = () => paint(make('canvas'), 1024).toBlob(b => download(b, fileName() + '.png'));
  $('saveJson').onclick = () => download(new Blob([JSON.stringify({ name: $('name').value.trim(), symbol: $('ticker').value.trim(), description: $('about').value.trim(), website: $('web').value.trim(), twitter: $('x').value.trim(), pairedWith: { symbol: 'BAWK', address: BAWK } }, null, 2)], { type: 'application/json' }), fileName() + '.json');
  $('savePng').hidden = $('saveJson').hidden = framed;

  function openKit() {
    const name = $('name').value.trim();
    $('kitTitle').textContent = name;
    paint($('kitHen'), 256);
    const rows = [['Name', name], ['Ticker', $('ticker').value.trim()], ['Description', $('about').value.trim()], ['Website', $('web').value.trim()], ['X link', $('x').value.trim()], ['Pair (BAWK)', BAWK]].filter(r => r[1]);
    $('fields').replaceChildren(...rows.map(([label, value]) => {
      const d = make('div'), b = make('button', 'Copy', 'alt');
      b.onclick = () => copy(value, b);
      b.setAttribute('aria-label', `Copy ${label}`);
      d.append(make('span', label), make('output', value), b);
      return d;
    }));
    $('kitNote').textContent = framed ? 'Picture downloads work once the site is online.' : 'If pump.fun doesn’t offer BAWK as a pair when you get there, its rules may have changed. Stop and check before paying anything.';
    $('kit').showModal();
  }
  $('close').onclick = () => $('kit').close();

  // ---------- the flock ----------
  let flock = null;
  try { flock = Flock.create($('flock')); } catch (e) { console.error(e); }
  if (!flock) $('flock').hidden = true;
  const YOLK = [1, 0.761, 0.102], BLUE = [0.141, 0.318, 0.624], FIRE = [0.91, 0.24, 0.09];
  let launchAt = null, mouse = [0, 0], opened = false;
  const started = performance.now();

  $('ignite').onclick = () => {
    if (!flock || calm.matches) return openKit();
    launchAt = performance.now();
    document.body.classList.add('flying');
    $('flock').style.zIndex = 7;
    $('count').textContent = ''; $('count').className = '';
    $('show').hidden = false;
    $('skip').focus();
    flock.go('rocket');
  };
  function land() {
    if (launchAt === null) return;
    launchAt = null;
    flock.state.lift = 0;
    document.body.classList.remove('flying');
    $('flock').style.zIndex = '';
    $('show').hidden = true;
    flock.go('field');
    openKit();
  }
  $('skip').onclick = land;
  addEventListener('keydown', e => { if (e.key === 'Escape' && launchAt !== null) { e.preventDefault(); land(); } });
  addEventListener('pointermove', e => { mouse = [e.clientX, e.clientY]; }, { passive: true });

  function say(text, word) { if ($('count').textContent !== text) { $('count').textContent = text; $('count').className = word ? 'word' : ''; } }
  let before = started, snap = true;
  function step(now) {
    if (!flock) return;
    const dt = Math.min(0.1, Math.max(0, now - before) / 1000), t = (now - started) / 1000, s = flock.state;
    before = now;
    const H = innerHeight, model = $('model').getBoundingClientRect(), hero = $('top').getBoundingClientRect();
    const heroOn = hero.bottom > 0, modelOn = model.top < H && model.bottom > 0, fly = launchAt === null ? -1 : (now - launchAt) / 1000;
    if (fly < 0 && !heroOn && !modelOn && !snap) return; // nothing to see, so don't draw
    let want;
    if (fly >= 0) {
      const up = Math.max(0, fly - 5.2);
      s.lift = up;
      want = { yaw: s.yaw + dt * 0.12, pitch: 0.07, dist: small.matches ? 21 : 15, look: 3.6 + Math.min(1.6, up * 0.8), x: 0, y: 0, ground: up > 0 ? FIRE : YOLK };
      if (fly < 2.1) say('Flock, assemble', true); else if (fly < 5.1) say(String(3 - Math.floor(fly - 2.1))); else say(`$${$('ticker').value.trim()} is up`, true);
      if (fly > 9.6) return land();
    } else if (modelOn && !(heroOn && hero.bottom > H / 2)) {
      flock.go('block');
      want = { yaw: 0.6 + t * 0.12 + (mouse[0] / innerWidth - 0.5) * 0.4, pitch: 0.3, dist: small.matches ? 27 : 17, look: 3, x: small.matches ? 0 : 0.5, y: small.matches ? 0.46 : -0.03, ground: BLUE };
    } else {
      if (t > 0.5 || calm.matches) flock.go('giant');
      want = { yaw: 0.62 + Math.sin(t * 0.35) * 0.22 + (mouse[0] / innerWidth - 0.5) * 0.35, pitch: 0.12, dist: small.matches ? 30 : 14, look: 3.4, x: small.matches ? 0 : 0.47, y: small.matches ? 0.35 : -0.1, ground: YOLK };
    }
    if (calm.matches) { want.yaw = 0.62; s.k = 1; }
    const near = snap ? 1 : 1 - Math.exp(-4 * dt);
    for (const k of ['pitch', 'dist', 'look', 'x', 'y']) s[k] += (want[k] - s[k]) * near;
    s.yaw += Math.atan2(Math.sin(want.yaw - s.yaw), Math.cos(want.yaw - s.yaw)) * (fly >= 0 ? 1 : near);
    s.ground = s.ground.map((v, k) => v + (want.ground[k] - v) * (snap ? 1 : 1 - Math.exp(-6 * dt)));
    snap = false;
    s.k = Math.min(1, s.k + dt / 1.9);
    flock.draw(calm.matches ? 0 : t);
    const over = document.elementFromPoint(mouse[0], mouse[1]);
    const free = fly < 0 && mouse[0] && over && (over.id === 'top' || over.id === 'model');
    s.pick = free ? flock.at(mouse[0], mouse[1]) : -1;
    $('tip').hidden = s.pick < 0;
    if (s.pick >= 0) {
      $('tip').textContent = `Chicken ${s.pick + 1} of 1,000\nabout 596,000 parameters`;
      $('tip').style.transform = `translate(${Math.min(mouse[0] + 16, innerWidth - 240)}px, ${mouse[1] + 16}px)`;
    }
  }
  const loop = now => { step(now); if (!self.__hold) requestAnimationFrame(loop); };

  paintHen();
  paintMarket();
  refresh();
  setInterval(() => { if (!document.hidden) refresh(); }, 60000);
  requestAnimationFrame(loop);
  self.Hatchery = { step, flock, market, refresh };
})();
