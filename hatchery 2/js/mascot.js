/* An original pixel-art hen generator. 32 x 32, drawn from a handful of traits. */
(function (root) {
  'use strict';
  const TRAITS = {
    breed: { label: 'Feathers', options: { White: ['#fffaf0', '#e5d5bd'], Golden: ['#f0a52e', '#c4771a'], Rust: ['#b4532a', '#85371a'], Midnight: ['#3b3346', '#251f30'], Silver: ['#c9d2dc', '#97a4b5'], Pink: ['#ff9fb4', '#e36f8b'] } },
    head: { label: 'On the head', options: { Comb: 1, Mohawk: 1, Helmet: 1, Crown: 1, Headset: 1, Shell: 1 } },
    eyes: { label: 'Eyes', options: { Calm: 1, Wide: 1, Shades: 1, Laser: 1, Sleepy: 1, Monocle: 1 } },
    extra: { label: 'Around the neck', options: { Nothing: 1, Scarf: 1, Chain: 1, Bandana: 1, Medal: 1 } },
    back: { label: 'Background', options: { Yolk: '#ffc21a', Barn: '#e5371b', Litecoin: '#3565b8', Grass: '#4d9a4a', Shell: '#f6e7cf', Ink: '#2a1a12' } },
  };
  const keys = Object.keys(TRAITS), list = k => Object.keys(TRAITS[k].options);
  function hash(text) { let h = 2166136261; for (const c of text) h = Math.imul(h ^ c.codePointAt(0), 16777619); return h >>> 0; }
  function fromSeed(text) {
    let h = hash(text);
    return Object.fromEntries(keys.map(k => { h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0; const o = list(k); return [k, o[(h >>> 8) % o.length]]; }));
  }
  const random = () => fromSeed(String(Math.random()));

  function draw(canvas, t, size = 32) {
    const s = Math.floor(size / 32);
    canvas.width = canvas.height = s * 32;
    const g = canvas.getContext('2d');
    const r = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x * s, y * s, w * s, h * s); };
    const [main, dark] = TRAITS.breed.options[t.breed], bg = TRAITS.back.options[t.back], ink = '#20140e', red = t.back === 'Barn' ? '#8f1508' : '#e5371b', beak = '#ff9a1f', gold = '#ffd23e';
    r(0, 0, 32, 32, bg);
    // body
    r(7, 22, 18, 10, main); r(5, 25, 2, 7, main); r(25, 25, 2, 7, main); r(7, 28, 3, 4, dark); r(22, 28, 3, 4, dark);
    for (const [x, y] of [[13, 29], [18, 29], [15, 31], [20, 31], [11, 31]]) r(x, y, 2, 1, dark);
    // head
    r(10, 8, 12, 15, main); r(9, 10, 14, 11, main); r(9, 19, 2, 2, dark); r(21, 19, 2, 2, dark); r(10, 21, 12, 1, dark);
    // headwear
    if (t.head === 'Comb') { r(12, 5, 2, 4, red); r(15, 3, 2, 6, red); r(18, 5, 2, 4, red); r(12, 7, 8, 1, red); }
    if (t.head === 'Mohawk') for (let k = 0; k < 5; k++) r(11 + k * 2, 4 - (k % 2) * 2, 2, 5 + (k % 2) * 2, k % 2 ? gold : red);
    if (t.head === 'Helmet') { r(9, 5, 14, 5, '#f4f6fa'); r(11, 3, 10, 2, '#f4f6fa'); r(8, 8, 2, 11, '#dfe5ee'); r(22, 8, 2, 11, '#dfe5ee'); r(15, 3, 2, 6, red); }
    if (t.head === 'Crown') { r(10, 5, 12, 4, gold); r(10, 2, 2, 3, gold); r(15, 1, 2, 4, gold); r(20, 2, 2, 3, gold); r(15, 6, 2, 2, red); r(11, 6, 1, 2, '#3565b8'); r(20, 6, 1, 2, '#3565b8'); }
    if (t.head === 'Headset') { r(10, 5, 12, 2, ink); r(8, 6, 2, 6, ink); r(22, 6, 2, 6, ink); r(7, 12, 3, 5, '#3565b8'); r(22, 12, 3, 5, '#3565b8'); r(13, 7, 2, 1, red); r(16, 7, 2, 1, red); }
    if (t.head === 'Shell') { r(9, 4, 14, 5, '#fff6e4'); r(11, 2, 10, 2, '#fff6e4'); for (const x of [9, 13, 17, 21]) r(x, 9, 2, 1, '#fff6e4'); r(12, 4, 3, 1, '#e8d6b6'); }
    // eyes
    const eye = (x, y, w, h) => { r(x, y, w, h, ink); r(x, y, 1, 1, '#fff'); };
    if (t.eyes === 'Calm') { eye(11, 13, 2, 3); eye(19, 13, 2, 3); }
    if (t.eyes === 'Wide') { r(10, 12, 4, 4, '#fff'); r(18, 12, 4, 4, '#fff'); r(12, 13, 2, 2, ink); r(18, 13, 2, 2, ink); }
    if (t.eyes === 'Shades') { r(9, 12, 14, 1, ink); r(10, 12, 5, 4, ink); r(17, 12, 5, 4, ink); r(11, 13, 1, 1, '#fff'); r(18, 13, 1, 1, '#fff'); }
    if (t.eyes === 'Laser') { r(0, 13, 13, 2, '#ff3b5c'); r(19, 13, 13, 2, '#ff3b5c'); r(10, 12, 4, 4, '#ff3b5c'); r(18, 12, 4, 4, '#ff3b5c'); r(11, 13, 2, 2, '#fff'); r(19, 13, 2, 2, '#fff'); }
    if (t.eyes === 'Sleepy') { r(10, 14, 4, 1, ink); r(18, 14, 4, 1, ink); r(11, 15, 2, 1, dark); r(19, 15, 2, 1, dark); }
    if (t.eyes === 'Monocle') { eye(11, 13, 2, 3); r(17, 11, 6, 6, gold); r(18, 12, 4, 4, '#fff'); r(19, 13, 2, 2, ink); r(22, 17, 1, 5, gold); }
    // beak
    r(14, 15, 4, 2, beak); r(13, 16, 6, 2, beak); r(14, 18, 4, 1, '#d9720b'); r(14, 19, 1, 3, red); r(17, 19, 1, 3, red); r(15, 19, 2, 2, red);
    // neck
    if (t.extra === 'Scarf') { r(8, 22, 16, 3, '#3565b8'); r(19, 25, 3, 5, '#3565b8'); r(10, 22, 2, 3, '#fff'); r(16, 22, 2, 3, '#fff'); }
    if (t.extra === 'Chain') { for (let k = 0; k < 7; k++) r(9 + k * 2, 22 + [0, 1, 2, 3, 2, 1, 0][k], 2, 1, gold); r(14, 26, 4, 4, gold); r(15, 27, 2, 2, '#c98a00'); }
    if (t.extra === 'Bandana') { r(9, 22, 14, 2, red); r(11, 24, 10, 1, red); r(13, 25, 6, 1, red); r(15, 26, 2, 1, red); r(12, 22, 1, 1, '#fff'); r(19, 22, 1, 1, '#fff'); r(15, 24, 1, 1, '#fff'); }
    if (t.extra === 'Medal') { r(11, 22, 2, 3, '#3565b8'); r(19, 22, 2, 3, '#3565b8'); r(13, 25, 2, 1, '#3565b8'); r(17, 25, 2, 1, '#3565b8'); r(14, 26, 4, 4, gold); r(15, 27, 2, 2, '#fff'); }
    return canvas;
  }
  const FEATHERS = { White: 'Classic', Golden: 'Golden', Rust: 'Rusty', Midnight: 'Midnight', Silver: 'Silver', Pink: 'Pink' };
  const HEADS = { Comb: 'Rooster', Mohawk: 'Rebel', Helmet: 'Pilot', Crown: 'Royal', Headset: 'DJ', Shell: 'Hatchling' };
  const name = t => `${FEATHERS[t.breed]} ${HEADS[t.head]}`;
  /** The same username always gets the same hen. */
  const forUser = user => { const traits = fromSeed('x:' + user.toLowerCase()); return { traits, name: name(traits), number: hash('no:' + user.toLowerCase()) % 1000 + 1 }; };
  /** Fight stats, 40 to 99. Fixed for each username, so a rematch never changes the result. */
  const STATS = ['Peck', 'Speed', 'Drama'];
  const stats = user => STATS.map(s => hash(`${s}:${user.toLowerCase()}:${s}`) % 60 + 40);
  root.Mascot = { STATS, stats, hash, name, forUser, TRAITS, keys, list, fromSeed, random, draw };
})(self);
