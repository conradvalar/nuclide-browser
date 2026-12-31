/* Isotope of the Day: static, offline browser homepage.
   Data: window.NUCLIDE_DATA from data/nuclides.js (built by tools/build_data.py). */
(() => {
  'use strict';

  const grid = document.getElementById('grid');
  const D = window.NUCLIDE_DATA;
  if (!D) {
    grid.innerHTML = '<div class="card err">data/nuclides.js was not found. Run <b>python tools/build_data.py</b> once (needs internet) to build it.</div>';
    return;
  }

  // ---------------------------------------------------------------- data
  const ELEMENTS = ['', 'Hydrogen', 'Helium', 'Lithium', 'Beryllium', 'Boron', 'Carbon', 'Nitrogen', 'Oxygen', 'Fluorine', 'Neon',
    'Sodium', 'Magnesium', 'Aluminium', 'Silicon', 'Phosphorus', 'Sulfur', 'Chlorine', 'Argon', 'Potassium', 'Calcium',
    'Scandium', 'Titanium', 'Vanadium', 'Chromium', 'Manganese', 'Iron', 'Cobalt', 'Nickel', 'Copper', 'Zinc',
    'Gallium', 'Germanium', 'Arsenic', 'Selenium', 'Bromine', 'Krypton', 'Rubidium', 'Strontium', 'Yttrium', 'Zirconium',
    'Niobium', 'Molybdenum', 'Technetium', 'Ruthenium', 'Rhodium', 'Palladium', 'Silver', 'Cadmium', 'Indium', 'Tin',
    'Antimony', 'Tellurium', 'Iodine', 'Xenon', 'Cesium', 'Barium', 'Lanthanum', 'Cerium', 'Praseodymium', 'Neodymium',
    'Promethium', 'Samarium', 'Europium', 'Gadolinium', 'Terbium', 'Dysprosium', 'Holmium', 'Erbium', 'Thulium', 'Ytterbium',
    'Lutetium', 'Hafnium', 'Tantalum', 'Tungsten', 'Rhenium', 'Osmium', 'Iridium', 'Platinum', 'Gold', 'Mercury',
    'Thallium', 'Lead', 'Bismuth', 'Polonium', 'Astatine', 'Radon', 'Francium', 'Radium', 'Actinium', 'Thorium',
    'Protactinium', 'Uranium', 'Neptunium', 'Plutonium', 'Americium', 'Curium', 'Berkelium', 'Californium', 'Einsteinium', 'Fermium',
    'Mendelevium', 'Nobelium', 'Lawrencium', 'Rutherfordium', 'Dubnium', 'Seaborgium', 'Bohrium', 'Hassium', 'Meitnerium', 'Darmstadtium',
    'Roentgenium', 'Copernicium', 'Nihonium', 'Flerovium', 'Moscovium', 'Livermorium', 'Tennessine', 'Oganesson'];

  const NUC = new Map();     // "z-n" -> nuclide
  const BY_ZA = new Map();   // "z-a" -> nuclide
  const BY_SYM = new Map();  // "cs-137" -> nuclide
  for (const row of D.nuclides) {
    const o = {};
    D.cols.forEach((c, i) => { o[c] = row[i]; });
    o.a = o.z + o.n;
    o.key = o.z + '-' + o.n;
    NUC.set(o.key, o);
    BY_ZA.set(o.z + '-' + o.a, o);
    BY_SYM.set(o.s.toLowerCase() + '-' + o.a, o);
  }
  // N-Z chart counts as "stable" anything found in nature: truly stable nuclides plus radioactive ones with a
  // natural abundance (double-beta emitters, K-40, Rb-87, Bi-209, Th-232, U-235, U-238, chain members U-234 ...)
  const isNat = o => !!(o.st || o.ab != null);
  const STABLE = [...NUC.values()].filter(isNat);
  // fixed N-Z chart extent: every known nuclide (up to Og-294) fits, so the scale never changes between nuclides
  const ALL_N = Math.max(...[...NUC.values()].map(o => o.n)), ALL_Z = Math.max(...[...NUC.values()].map(o => o.z));
  const POOL = D.pool.filter(k => NUC.has(k));

  // decay mode -> daughter offset (dz, dn) and label (HTML)
  const MODES = {
    'B-': { dz: 1, dn: -1, l: 'β⁻' }, '2B-': { dz: 2, dn: -2, l: '2β⁻' },
    'B-N': { dz: 1, dn: -2, l: 'β⁻n' }, 'B-2N': { dz: 1, dn: -3, l: 'β⁻2n' }, 'B-3N': { dz: 1, dn: -4, l: 'β⁻3n' },
    'B-A': { dz: -1, dn: -3, l: 'β⁻α' }, 'B-P': { dz: 0, dn: -1, l: 'β⁻p' },
    'EC+B+': { dz: -1, dn: 1, l: 'EC+β⁺' }, 'EC': { dz: -1, dn: 1, l: 'EC' }, 'B+': { dz: -1, dn: 1, l: 'β⁺' },
    '2EC': { dz: -2, dn: 2, l: '2EC' }, '2B+': { dz: -2, dn: 2, l: '2β⁺' },
    'ECP': { dz: -2, dn: 1, l: 'ECp' }, 'B+P': { dz: -2, dn: 1, l: 'β⁺p' },
    'EC2P': { dz: -3, dn: 1, l: 'EC2p' }, 'B+2P': { dz: -3, dn: 1, l: 'β⁺2p' },
    'ECA': { dz: -3, dn: -1, l: 'ECα' }, 'B+A': { dz: -3, dn: -1, l: 'β⁺α' },
    'A': { dz: -2, dn: -2, l: 'α' }, 'P': { dz: -1, dn: 0, l: 'p' }, '2P': { dz: -2, dn: 0, l: '2p' },
    'N': { dz: 0, dn: -1, l: 'n' }, '2N': { dz: 0, dn: -2, l: '2n' }, 'IT': { dz: 0, dn: 0, l: 'IT' },
    '14C': { dz: -6, dn: -8, l: '<sup>14</sup>C' }, '24NE': { dz: -10, dn: -14, l: '<sup>24</sup>Ne' }, '34SI': { dz: -14, dn: -20, l: '<sup>34</sup>Si' },
    'SF': { sf: true, l: 'SF' }, 'ECSF': { sf: true, l: 'EC-SF' }, 'B-SF': { sf: true, l: 'β⁻SF' }, 'SF+EC+B+': { sf: true, l: 'SF' },
  };
  const modeInfo = m => MODES[m] || { l: esc(m), unknown: true };
  const RAD_LABEL = {
    'B-': 'β⁻', '2B-': '2β⁻', 'B-N': 'β⁻, n', 'B-2N': 'β⁻, 2n', 'B-3N': 'β⁻, 3n', 'A': 'α', 'EC': 'EC (ν, X-rays)',
    'EC+B+': 'β⁺, EC', 'B+': 'β⁺', 'P': 'p', '2P': '2p', 'N': 'n', 'IT': 'γ, e⁻', 'ECP': 'EC, p', 'B+P': 'β⁺, p', '2EC': '2EC',
  };
  // decay modes for a nuclide (detail if present), de-duplicated
  function modesOf(o, det) {
    const list = (det && det.md) || o.dk.map(([m, br]) => ({ m, br }));
    const seen = new Set();
    return list.filter(md => !seen.has(md.m) && seen.add(md.m));
  }
  // Q-value from atomic masses when the decay data has none
  const U_KEV = 931494.10242;
  const EMIT = { 'A': 4.00260325413, 'B-N': 1.00866491595, 'B-2N': 2 * 1.00866491595, 'B-3N': 3 * 1.00866491595, 'N': 1.00866491595, '2N': 2 * 1.00866491595,
    'P': 1.00782503207, '2P': 2 * 1.00782503207, 'ECP': 1.00782503207, 'B+P': 1.00782503207, 'EC2P': 2 * 1.00782503207, 'B+2P': 2 * 1.00782503207,
    'ECA': 4.00260325413, 'B+A': 4.00260325413, 'B-A': 4.00260325413, 'B-P': 1.00782503207, '14C': 14.0032419884, '24NE': 23.99361065 };
  function qFromMasses(o, m) {
    const mi = MODES[m];
    if (!mi || mi.sf || (mi.dz === 0 && mi.dn === 0)) return null;
    const d = NUC.get(`${o.z + mi.dz}-${o.n + mi.dn}`);
    if (!d || o.m == null || d.m == null) return null;
    return (o.m - d.m - (EMIT[m] || 0)) * U_KEV;
  }
  // prompt-neutron multiplicity P(nu) for thermal U-235 fission
  const P_NU = [0.033, 0.174, 0.336, 0.303, 0.123, 0.028];

  // ---------------------------------------------------------------- formatting (functions return HTML)
  function esc(s) { return String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }
  const label = o => `<sup>${o.a}</sup>${esc(o.s)}`;
  const name = o => `${ELEMENTS[o.z] || o.s}-${o.a}`;
  // HTML -> SVG text content, and HTML -> plain text (for <title>)
  const svg = h => String(h).replace(/<sup>(.*?)<\/sup>/g, '<tspan baseline-shift="super" font-size="66%">$1</tspan>').replace(/<\/?sub>/g, '');
  const plain = h => String(h).replace(/<sup>(.*?)<\/sup>/g, '^$1').replace(/<[^>]+>/g, '');
  const UNIT = { Y: 'y', y: 'y', d: 'd', h: 'h', m: 'min', s: 's', ms: 'ms', us: 'µs', ns: 'ns', ps: 'ps' };

  function trim(s) { return s.includes('.') && !s.includes('e') ? s.replace(/0+$/, '').replace(/\.$/, '') : s; }
  function sci(x, digits = 3) {
    if (x === 0) return '0';
    const e = Math.floor(Math.log10(Math.abs(x)));
    const m = x / Math.pow(10, e);
    return `${trim(m.toPrecision(digits))}×10<sup>${String(e).replace('-', '−')}</sup>`;
  }
  function numStr(s) {
    const v = Number(s);
    if (!isFinite(v)) return esc(s);
    if (/e/i.test(s) || Math.abs(v) >= 1e6) return sci(v);
    return esc(s);
  }
  function fmtHL(o) {
    if (o.st) return 'Stable';
    if (!o.ht) return 'unknown';
    const m = o.ht.match(/^([<>~≤≥]?)(\S+)\s+(\S+)$/);
    if (!m) return esc(o.ht);
    return `${esc(m[1])}${numStr(m[2])} ${esc(UNIT[m[3]] || m[3])}`;
  }
  function fmtE(keV) {
    if (keV == null || !isFinite(keV)) return '—';
    if (Math.abs(keV) >= 1000) return `${(keV / 1000).toFixed(3)} MeV`;
    return `${keV.toFixed(Math.abs(keV) < 10 ? 2 : 1)} keV`;
  }
  function fmtPct(x) {
    if (x == null || !isFinite(x)) return '—';
    if (x === 0) return '0 %';
    if (x >= 0.01) return `${trim(x >= 100 ? x.toFixed(0) : x.toPrecision(3))} %`;
    return `${sci(x, 2)} %`;
  }
  const fmtFY = f => (f ? fmtPct(f * 100) : '—');

  // ---------------------------------------------------------------- selection
  function parseRef(ref) {
    if (!ref) return null;
    ref = decodeURIComponent(ref).trim().toLowerCase();
    if (NUC.has(ref)) return ref;
    let m = ref.match(/^([a-z]{1,3})-?(\d{1,3})$/);
    if (m && BY_SYM.has(`${m[1]}-${m[2]}`)) return BY_SYM.get(`${m[1]}-${m[2]}`).key;
    m = ref.match(/^(\d{1,3})-?([a-z]{1,3})$/);
    if (m && BY_SYM.has(`${m[2]}-${m[1]}`)) return BY_SYM.get(`${m[2]}-${m[1]}`).key;
    return null;
  }
  function randomKey() {
    let last = null;
    try { last = localStorage.getItem('iotd-last'); } catch (e) { /* storage may be blocked on file:// */ }
    let k;
    do { k = POOL[Math.floor(Math.random() * POOL.length)]; } while (k === last && POOL.length > 1);
    try { localStorage.setItem('iotd-last', k); } catch (e) { /* ignore */ }
    return k;
  }

  // ---------------------------------------------------------------- fission partner (n + U-235 -> A1 + A2 + nu n)
  function fissionInfo(o) {
    const f = D.fy[`${o.z}-${o.a}`];
    if (!f) return null;
    const binary = o.z >= 24 && o.z <= 68;   // lighter ones come from ternary fission
    if (!binary) return { f, binary: false };
    const zp = 92 - o.z;
    const alts = [];
    for (let nu = 0; nu <= 5; nu++) {
      const ap = 236 - o.a - nu;
      const p = BY_ZA.get(`${zp}-${ap}`);
      const y = D.fy[`${zp}-${ap}`];
      const yi = y ? y.i : 0;
      if (p) alts.push({ nu, p, yi, score: yi * P_NU[nu] });
    }
    let best = alts.reduce((b, a) => (a.score > (b ? b.score : 0) ? a : b), null);
    if (!best) best = alts.find(a => a.nu === 2) || alts[0] || null;
    return { f, binary: true, alts, best };
  }

  // ---------------------------------------------------------------- cards
  const card = (cls, span, title, body, tag = '') =>
    `<article class="card span-${span} ${cls}"><h2>${title}${tag ? ` <span class="tag">${tag}</span>` : ''}</h2>${body}</article>`;

  function tileHTML(o) {
    return `<div class="tile-wrap">
      <div class="tile ${o.st ? '' : 'radio'}">
        <div class="corners"><span class="lz">Z <b>${o.z}</b></span><span class="ln">N <b>${o.n}</b></span></div>
        <div class="notation"><span class="A">${o.a}</span><span class="Z">${o.z}</span><span class="X">${esc(o.s)}</span><span class="N">${o.n}</span></div>
        <div class="foot">
          <div class="name">${esc(name(o))}</div>
          <div class="mass">${o.m != null ? o.m.toFixed(7) : '—'} u</div>
        </div>
      </div>
    </div>`;
  }

  // ---------------------------------------------------------------- nucleus tags under the tile (at most 4)
  const MAGIC = [2, 8, 20, 28, 50, 82, 126];
  let SERIES = null;   // natural decay series, built on first use
  function seriesOf(o) {
    if (!SERIES) SERIES = [['92-146', 'U-238 series'], ['92-143', 'U-235 series'], ['90-142', 'Th-232 series']]
      .filter(([k]) => NUC.has(k)).map(([k, nm]) => ({ nm, head: k, keys: new Set([k, ...decayChain(NUC.get(k)).nodes.keys()]) }));
    return SERIES.filter(sr => sr.keys.has(o.key));
  }
  function nucleusTags(o, fi) {
    const tags = [];
    // 1. half-life (always)
    tags.push({ k: 'Half-life', v: fmtHL(o), c: o.st ? 't' : 'o', big: true });
    // 2. which side of the valley of stability, from the beta Q-values (decay mode as the tie-breaker)
    if (!o.st) {
      const m = (o.dk[0] || [])[0] || '';
      const how = m === 'A' ? 'α emitter' : /SF/.test(m) ? 'fissions (SF)' : /^B-|^2B-/.test(m) ? 'β⁻ decay'
        : m === 'EC' || m === '2EC' ? 'EC' : /^(EC|B\+|2B\+)/.test(m) ? 'β⁺ / EC' : /^2?P$/.test(m) ? 'p emission' : m === 'N' ? 'n emission' : '';
      const nr = o.qb > 0, pr = o.qe > 0;
      const side = nr && !pr ? 'n' : pr && !nr ? 'p' : nr && pr ? (/^B-|^2B-/.test(m) ? 'n' : 'p') : 's';
      if (side === 'n') tags.push({ k: 'Neutron-rich', v: how, c: 't' });
      else if (side === 'p') tags.push({ k: 'Proton-rich', v: how, c: 'p' });
      else tags.push({ k: 'β-stable', v: how, c: 'p' });
    }
    // 3. U-235 fission product
    if (fi) tags.push({ k: '²³⁵U IFY', v: fmtFY(fi.f.c || fi.f.i), c: 'o' });
    // 4. magic numbers
    const mz = MAGIC.includes(o.z), mn = MAGIC.includes(o.n);
    if (mz && mn) tags.push({ k: 'Doubly magic', v: `Z=${o.z} · N=${o.n}`, c: 'p' });
    else if (mz) tags.push({ k: 'Magic proton number', v: `Z=${o.z}`, c: 'p' });
    else if (mn) tags.push({ k: 'Magic neutron number', v: `N=${o.n}`, c: 'p' });
    // 5. found in nature
    if (o.ab != null) tags.push({ k: 'Naturally occurring', v: fmtPct(o.ab), c: 't' });
    // 6. member of a natural decay series
    for (const sr of seriesOf(o)) tags.push({ k: sr.head === o.key ? 'Heads the' : 'Member of', v: sr.nm, c: 'o' });
    // 7. nucleon pairing (always applies; fills any remaining slot)
    const ez = o.z % 2 === 0, en = o.n % 2 === 0;
    tags.push(ez && en ? { k: 'Even–even', v: 'all paired', c: 'p' } : !ez && !en ? { k: 'Odd–odd', v: 'p + n unpaired', c: 'p' }
      : { k: 'Odd A', v: ez ? 'odd neutron' : 'odd proton', c: 'p' });
    return tags.slice(0, 4);
  }
  function tagsHTML(o, fi) {
    return `<div class="ntags">${nucleusTags(o, fi).map(t =>
      `<div class="ntag ${t.c}${t.big ? ' big' : ''}"><span class="k">${t.k}</span><span class="v">${t.v}</span></div>`).join('')}</div>`;
  }

  function propsHTML(o, fi) {
    const rows = [];
    const row = (k, v, cls = '') => rows.push(`<dt>${k}</dt><dd class="${cls}">${v}</dd>`);
    row('Mass number A', o.a, 'hi');
    row('Protons Z / Neutrons N', `${o.z} / ${o.n}`);
    row('N − Z', o.n - o.z);
    row('Spin-parity J<sup>π</sup>', esc(o.jp || '—'), 'tl');
    row('Half-life', fmtHL(o), o.st ? 'tl' : 'hi');
    if (o.ab != null) row('Natural abundance', fmtPct(o.ab), 'tl');
    rows.push('<div class="sep"></div>');
    row('Atomic mass', o.m != null ? `${o.m.toFixed(6)} u` : '—');
    row('Mass excess', o.me != null ? fmtE(o.me) : '—');
    row('Binding energy / A', o.be != null ? `${(o.be / 1000).toFixed(4)} MeV` : '—');
    if (o.mu != null) row('Magnetic moment', `${o.mu} μ<sub>N</sub>`);
    row('S<sub>n</sub> / S<sub>p</sub>', `${o.sn != null ? (o.sn / 1000).toFixed(2) : '—'} / ${o.sp != null ? (o.sp / 1000).toFixed(2) : '—'} MeV`);
    if (fi) {
      rows.push('<div class="sep"></div>');
      row('<sup>235</sup>U fission yield, ind.', fmtFY(fi.f.i), 'hi');
      row('<sup>235</sup>U fission yield, cum.', fmtFY(fi.f.c), 'hi');
    }
    if (o.dis) row('Discovered', esc(o.dis));
    return `<dl class="props">${rows.join('')}</dl>`;
  }

  // Decay chain of a natural radionuclide, followed through every branch of at least 0.01 % until truly stable nuclides.
  // Spontaneous fission and cluster emission are left out. Returns nodes (excluding the start) and edges.
  let CHAIN = null;   // chain of the nuclide on screen, or null
  // chain arrow colour: alpha purple, beta / EC (and beta-delayed modes) teal
  const chainCol = m => (m === 'A' ? '#b44dff' : '#14f1d9');
  function decayChain(o) {
    const nodes = new Map(), edges = [], ends = new Map(), queue = [o], seen = new Set([o.key]);
    while (queue.length && seen.size < 300) {
      const p = queue.shift();
      if (p.st) { ends.set(p.key, p); continue; }
      const modes = modesOf(p, D.detail[p.key]);
      for (const md of modes) {
        const mi = MODES[md.m];
        if (!mi || mi.sf || Math.abs(mi.dz) > 4 || Math.abs(mi.dn) > 4 || (mi.dz === 0 && mi.dn === 0)) continue;
        if (md.br != null && md.br < 0.01 && modes.length > 1) continue;
        const d = NUC.get(`${p.z + mi.dz}-${p.n + mi.dn}`);
        if (!d) continue;
        edges.push([p, d, md.m]);
        nodes.set(d.key, d);
        if (!seen.has(d.key)) { seen.add(d.key); queue.push(d); }
      }
    }
    return { nodes, edges, ends: [...ends.values()].sort((a, b) => a.z - b.z || a.n - b.n) };
  }

  // N vs Z chart: transparent, two axes, floating squares for stable nuclides
  function chartSVG(o, partner) {
    const s = 6, ml = 70, mb = 66, mt = 50, mr = 26;
    const nMax = ALL_N + 4, zMax = ALL_Z + 4;
    const W = ml + nMax * s + mr, H = mt + zMax * s + mb;
    const X = n => ml + n * s, Y = z => H - mb - z * s;
    const out = [];
    out.push(`<svg class="nz" viewBox="0 0 ${W} ${H}" data-geo="${ml},${mb},${s},${H},${nMax},${zMax}" role="img" aria-label="Chart of stable nuclides, N versus Z, with ${esc(name(o))} highlighted">
      <defs>
        <filter id="glow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="1.6" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
        <filter id="glow2" x="-200%" y="-200%" width="500%" height="500%"><feGaussianBlur stdDeviation="4" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
        <marker id="ax" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="#a39dc2"/></marker>
      </defs>`);
    // two simple axes
    out.push(`<g stroke="#a39dc2" stroke-width="3.8" fill="none">
      <line x1="${X(0)}" y1="${Y(0)}" x2="${X(nMax) + 10}" y2="${Y(0)}" marker-end="url(#ax)"/>
      <line x1="${X(0)}" y1="${Y(0)}" x2="${X(0)}" y2="${Y(zMax) - 10}" marker-end="url(#ax)"/></g>`);
    // magic-number ticks
    out.push('<g font-size="24" font-weight="600" fill="#9d97bd">');
    for (const m of [2, 8, 20, 28, 50, 82, 126]) {
      if (m <= nMax) out.push(`<line x1="${X(m + 0.5)}" y1="${Y(0)}" x2="${X(m + 0.5)}" y2="${Y(0) + 13}" stroke="#9d97bd" stroke-width="3"/><text x="${X(m + 0.5)}" y="${Y(0) + 38}" text-anchor="middle">${m}</text>`);
      if (m <= zMax) out.push(`<line x1="${X(0) - 13}" y1="${Y(m + 0.5)}" x2="${X(0)}" y2="${Y(m + 0.5)}" stroke="#9d97bd" stroke-width="3"/><text x="${X(0) - 18}" y="${Y(m + 0.5) + 8}" text-anchor="end">${m}</text>`);
    }
    out.push(`</g>
      <text x="${X(nMax) + 8}" y="${H - 4}" text-anchor="end" font-size="23" font-weight="600" fill="#14f1d9">N (neutrons) →</text>
      <text x="${X(0) - 6}" y="${Y(zMax) - 26}" text-anchor="start" font-size="23" font-weight="600" fill="#b44dff">↑ Z (protons)</text>`);
    // stable nuclides: floating squares (plus the decay chain of a natural radionuclide, in orange)
    const q = s * 0.78, pad = (s - q) / 2;
    const extra = [];
    if (CHAIN) for (const t of CHAIN.nodes.values()) if (!isNat(t)) extra.push(t);
    out.push('<g class="stable" filter="url(#glow)">');
    for (const t of STABLE.concat(extra)) {
      const inChain = CHAIN && CHAIN.nodes.has(t.key), same = t.z === o.z;
      const fill = inChain ? '#ff8c1a' : same ? '#14f1d9' : '#b44dff';
      out.push(`<rect data-key="${t.key}" x="${X(t.n) + pad}" y="${Y(t.z + 1) + pad}" width="${q}" height="${q}" rx="1.2"
        fill="${fill}" fill-opacity="${inChain ? 0.9 : same ? 0.95 : 0.7}"/>`);
    }
    out.push('</g>');
    if (CHAIN) {   // chain arrows on top of the squares: alpha purple, beta teal
      out.push('<g stroke-width="2.4" stroke-linecap="round">');
      for (const [a, d, m] of CHAIN.edges) out.push(`<line x1="${X(a.n + 0.5)}" y1="${Y(a.z + 0.5)}" x2="${X(d.n + 0.5)}" y2="${Y(d.z + 0.5)}" stroke="${chainCol(m)}"/>`);
      out.push('</g>');
    }
    // label the stable end(s) of the chain
    if (CHAIN) {
      out.push('<g font-size="22" font-weight="700" fill="#d9a6ff" font-family="var(--sans)" style="paint-order:stroke" stroke="#05040a" stroke-width="5" text-anchor="end">');
      CHAIN.ends.forEach((t, i) => out.push(`<text x="${X(t.n) - 6}" y="${Y(t.z + 0.5) + 6 + i * 4}">${svg(label(t))}</text>`));
      out.push('</g>');
    }
    // fission partner
    if (partner) {
      const cx = X(partner.n + 0.5), cy = Y(partner.z + 0.5), b = s * 1.6;
      out.push(`<g class="clickable" data-key="${partner.key}"><rect x="${cx - b / 2}" y="${cy - b / 2}" width="${b}" height="${b}" rx="2" fill="rgba(20,241,217,.15)" stroke="#14f1d9" stroke-width="1.6" filter="url(#glow2)"/>
        <text x="${cx}" y="${cy + b + 16}" text-anchor="middle" font-size="18" font-weight="700" fill="#14f1d9" font-family="var(--sans)">${svg(label(partner))}</text></g>`);
    }
    // selected nuclide
    const cx = X(o.n + 0.5), cy = Y(o.z + 0.5), b = s * 2;
    const left = cx > W * 0.7;
    const dx = left ? -1 : 1;
    out.push(`<g stroke="#ff8c1a" stroke-opacity="0.75" stroke-dasharray="9 7" stroke-width="3.4">
        <line x1="${X(0)}" y1="${cy}" x2="${cx - b / 2}" y2="${cy}"/><line x1="${cx}" y1="${Y(0)}" x2="${cx}" y2="${cy + b / 2}"/></g>
      <g font-size="27" font-weight="700" fill="#ff8c1a" style="paint-order:stroke" stroke="#05040a" stroke-width="6">
        <text x="${X(0) + 9}" y="${cy - 10}">Z=${o.z}</text>
        <text x="${cx + 9}" y="${Y(0) - 11}">N=${o.n}</text></g>
      <rect class="sel" x="${cx - b / 2}" y="${cy - b / 2}" width="${b}" height="${b}" rx="2.4" fill="#ff8c1a" filter="url(#glow2)"/>
      <line x1="${cx + dx * b * 0.7}" y1="${cy - b * 0.7}" x2="${cx + dx * 26}" y2="${cy - 26}" stroke="#ff8c1a" stroke-width="1.2"/>
      <text x="${cx + dx * 30}" y="${cy - 30}" text-anchor="${left ? 'end' : 'start'}" font-size="28" font-weight="800" fill="#fff" font-family="var(--sans)"
        style="paint-order:stroke" stroke="#05040a" stroke-width="6">${svg(label(o))}</text>`);
    // magnifier footprint: ring + hovered cell, moved by the loupe code
    out.push(`<g class="lens-mark" visibility="hidden"><radialGradient id="lensFade"><stop offset="0" stop-color="#ece9f7" stop-opacity=".10"/><stop offset=".6" stop-color="#ece9f7" stop-opacity=".06"/><stop offset="1" stop-color="#ece9f7" stop-opacity="0"/></radialGradient>
      <circle r="${(LENS_R + 0.5) * s}" fill="url(#lensFade)"/>
      <rect width="${s}" height="${s}" fill="none" stroke="#fff" stroke-width="1.2"/></g>`);
    out.push('</svg>');
    out.push(`<div class="chart-legend"><span><i style="background:#b44dff;box-shadow:0 0 6px #b44dff"></i>stable &amp; naturally occurring (${STABLE.length})</span>
      <span><i style="background:#14f1d9;box-shadow:0 0 6px #14f1d9"></i>natural isotopes of ${esc(ELEMENTS[o.z] || o.s)}</span>
      <span><i style="background:#ff8c1a;box-shadow:0 0 6px #ff8c1a"></i>${esc(name(o))}</span>
      ${partner ? '<span><i style="border:1.5px solid #14f1d9"></i>fission partner</span>' : ''}
      ${CHAIN && CHAIN.edges.length ? `<span><i style="background:#ff8c1a;opacity:.85"></i>decay chain → ${CHAIN.ends.map(t => label(t)).join(', ') || '…'} (${CHAIN.nodes.size} nuclide${CHAIN.nodes.size === 1 ? '' : 's'})</span>
        <span><i style="height:3px;width:14px;background:#b44dff;vertical-align:3px"></i>α <i style="height:3px;width:14px;background:#14f1d9;vertical-align:3px;margin-left:8px"></i>β / EC</span>` : ''}
      <span style="color:#6f6990">ticks at magic numbers · hover to magnify</span></div>`);
    return out.join('');
  }

  // ---------------------------------------------------------------- N-Z magnifier
  // A round lens beside the cursor showing the nuclide under it and every cell within LENS_R isotopes,
  // labelled "Symbol-A". Colours follow the chart: purple = stable & natural, teal = natural isotopes of the
  // current element, orange = current nuclide and its decay chain (arrows: alpha purple, beta teal).
  // Known radioactive nuclides are outlined only.
  // The lens disc reaches to the outer edge of the 4th ring, and every cell touching the disc is drawn,
  // so there are no empty gaps at the rim. CSS keeps rings 1-3 fully visible and fades ring 4 to transparent.
  const LENS_R = 4;                                           // radius in cells
  const LENS_C = 44;                                          // cell size in px
  const LENS_RAD = (LENS_R + 0.5) * LENS_C, LENS_D = Math.round(2 * LENS_RAD);
  const loupe = document.createElement('div');
  loupe.className = 'loupe';
  loupe.hidden = true;
  document.body.appendChild(loupe);
  let lensKey = null;                                         // "z-n" under the cursor
  const hideLoupe = () => { loupe.hidden = true; lensKey = null; };

  function loupeHTML(n, z, o, partner) {
    const c = LENS_C, h = LENS_D / 2, q = c * 0.86;
    const out = [`<svg width="${LENS_D}" height="${LENS_D}" viewBox="0 0 ${LENS_D} ${LENS_D}" style="width:${LENS_D}px;height:${LENS_D}px">
      <defs><clipPath id="lensClip"><circle cx="${h}" cy="${h}" r="${LENS_RAD - 1}"/></clipPath>
        <filter id="lglow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="2.5" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
        <marker id="lmA" viewBox="0 0 10 10" refX="8" refY="5" markerUnits="userSpaceOnUse" markerWidth="11" markerHeight="11" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="#b44dff"/></marker>
        <marker id="lmB" viewBox="0 0 10 10" refX="8" refY="5" markerUnits="userSpaceOnUse" markerWidth="11" markerHeight="11" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="#14f1d9"/></marker></defs>
      <g clip-path="url(#lensClip)" text-anchor="middle" font-weight="700">`];
    const reach = LENS_R + 1;
    for (let dz = reach; dz >= -reach; dz--) {
      for (let dn = -reach; dn <= reach; dn++) {
        // skip cells that don't touch the lens disc (nearest point of the cell outside the radius)
        const ex = Math.max(0, Math.abs(dn) - 0.5) * c, ey = Math.max(0, Math.abs(dz) - 0.5) * c;
        if (ex * ex + ey * ey >= LENS_RAD * LENS_RAD) continue;
        const x = h + dn * c - q / 2, y = h - dz * c - q / 2;
        const t = (z + dz >= 0 && n + dn >= 0) ? NUC.get(`${z + dz}-${n + dn}`) : null;
        if (!t) {
          out.push(`<rect x="${x}" y="${y}" width="${q}" height="${q}" rx="3" fill="none" stroke="rgba(255,255,255,.06)" stroke-dasharray="2 3"/>`);
          continue;
        }
        let fill = null, op = 1, ink = '#8f89ad';
        if (t.key === o.key) { fill = '#ff8c1a'; ink = '#05040a'; }
        else if (isNat(t) && t.z === o.z) { fill = '#14f1d9'; op = 0.95; ink = '#05040a'; }
        else if (CHAIN && CHAIN.nodes.has(t.key)) { fill = '#ff8c1a'; op = 0.6; ink = '#fff'; }
        else if (isNat(t)) { fill = '#b44dff'; op = 0.7; ink = '#fff'; }
        const stroke = partner && t.key === partner.key ? ' stroke="#14f1d9" stroke-width="2"' : fill ? '' : ' stroke="#4d4766" stroke-width="1"';
        out.push(`<rect x="${x}" y="${y}" width="${q}" height="${q}" rx="3" fill="${fill || 'rgba(255,255,255,.03)'}" fill-opacity="${op}"${stroke}${fill ? ' filter="url(#lglow)"' : ''}/>`);
        const txt = `${t.s}-${t.a}`;
        out.push(`<text x="${x + q / 2}" y="${y + q / 2 + 4.5}" font-size="13" fill="${ink}"${txt.length > 5 ? ` textLength="${q - 4}" lengthAdjust="spacingAndGlyphs"` : ''}>${esc(txt)}</text>`);
      }
    }
    // decay-chain arrows, from the edge of the parent cell to the edge of the daughter cell
    if (CHAIN) {
      const lim = reach + 2;
      for (const [a, d, m] of CHAIN.edges) {
        const an = a.n - n, az = a.z - z, dn = d.n - n, dz = d.z - z;
        if (Math.max(Math.abs(an), Math.abs(az)) > lim && Math.max(Math.abs(dn), Math.abs(dz)) > lim) continue;
        const x0 = h + an * c, y0 = h - az * c, x1 = h + dn * c, y1 = h - dz * c;
        const len = Math.hypot(x1 - x0, y1 - y0), ux = (x1 - x0) / len, uy = (y1 - y0) / len;
        const t = (q / 2) / Math.max(Math.abs(ux), Math.abs(uy));   // centre-to-box-edge distance along the arrow
        const sx = x0 + ux * t, sy = y0 + uy * t, ex = x1 - ux * (t - 2), ey = y1 - uy * (t - 2);
        const col = chainCol(m);
        out.push(`<line x1="${sx}" y1="${sy}" x2="${ex}" y2="${ey}" stroke="#05040a" stroke-width="6" stroke-linecap="round" stroke-opacity=".8"/>
          <line x1="${sx}" y1="${sy}" x2="${ex}" y2="${ey}" stroke="${col}" stroke-width="2.6" stroke-linecap="round" marker-end="url(#${m === 'A' ? 'lmA' : 'lmB'})" filter="url(#lglow)"/>`);
      }
    }
    // cell under the cursor
    out.push(`</g><rect x="${h - q / 2 - 3}" y="${h - q / 2 - 3}" width="${q + 6}" height="${q + 6}" rx="5" fill="none" stroke="#fff" stroke-width="2"/></svg>`);
    // caption
    const t = NUC.get(`${z}-${n}`);
    let cap;
    if (t) {
      const tag = t.key === o.key ? '<span class="tag o">this nuclide</span>' : partner && t.key === partner.key ? '<span class="tag t">fission partner</span>'
        : CHAIN && CHAIN.nodes.has(t.key) ? '<span class="tag o">decay chain</span>' : '';
      const st = t.st ? 'stable' : `t½ ${fmtHL(t)}`;
      cap = `<div><b>${esc(t.s)}-${t.a}</b>${esc(ELEMENTS[t.z] || '')}${tag}</div>
        <div>Z ${z} · N ${n} · ${st}${t.ab != null ? ` · ${fmtPct(t.ab)}` : ''}</div>`;
    } else {
      cap = `<div><b>${esc(ELEMENTS[z] ? `${ELEMENTS[z]}` : '—')}</b></div><div>Z ${z} · N ${n} · no known nuclide</div>`;
    }
    return out.join('') + `<div class="loupe-cap">${cap}</div>`;
  }

  function initLoupe(svgEl, o, partner) {
    if (!svgEl) return;
    const [ml, mb, s, H, nMax, zMax] = svgEl.dataset.geo.split(',').map(Number);
    const mark = svgEl.querySelector('.lens-mark'), ring = mark.querySelector('circle'), cell = mark.querySelector('rect');
    svgEl.addEventListener('mousemove', e => {
      const ctm = svgEl.getScreenCTM();
      if (!ctm) return;
      const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(ctm.inverse());
      const n = Math.floor((p.x - ml) / s), z = Math.floor((H - mb - p.y) / s);
      if (n < 0 || z < 0 || n > nMax || z > zMax) { hideLoupe(); mark.setAttribute('visibility', 'hidden'); return; }
      const key = `${z}-${n}`;
      if (key !== lensKey) {
        lensKey = key;
        loupe.innerHTML = loupeHTML(n, z, o, partner);
        ring.setAttribute('cx', ml + (n + 0.5) * s); ring.setAttribute('cy', H - mb - (z + 0.5) * s);
        cell.setAttribute('x', ml + n * s); cell.setAttribute('y', H - mb - (z + 1) * s);
        mark.setAttribute('visibility', 'visible');
      }
      loupe.hidden = false;
      // beside the cursor, clear of the ring; flip left / clamp at the window edges
      const gap = (LENS_R + 0.5) * s * ctm.a + 14, w = loupe.offsetWidth, ht = loupe.offsetHeight;
      let x = e.clientX + gap;
      if (x + w > innerWidth - 8) x = e.clientX - gap - w;
      const y = Math.min(Math.max(8, e.clientY - LENS_D / 2), innerHeight - ht - 8);
      loupe.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;
    });
    svgEl.addEventListener('mouseleave', () => { hideLoupe(); mark.setAttribute('visibility', 'hidden'); });
    // click any known nuclide in the chart, not just the stable squares
    svgEl.addEventListener('click', e => {
      if (!e.target.closest('[data-key]') && lensKey && NUC.has(lensKey)) show(lensKey);
    });
  }
  addEventListener('scroll', hideLoupe, { passive: true });

  // Daughter chart: small Z/N grid, +N to the right, +Z up. Default span is N-2..N+1 and Z-2..Z+1;
  // it grows only when a decay needs more (2β⁻ reaches Z+2, 2EC/2β⁺ reach N+2).
  function daughterSVG(o, det) {
    const modes = modesOf(o, det);
    const onGrid = [], offGrid = [];
    for (const md of modes) {
      const mi = modeInfo(md.m);
      if (mi.sf || mi.unknown || Math.abs(mi.dz) > 4 || Math.abs(mi.dn) > 4) offGrid.push({ md, mi });
      else onGrid.push({ md, mi });
    }
    let nLo = -2, nHi = 1, zLo = -2, zHi = 1;
    for (const { mi } of onGrid) {
      nLo = Math.min(nLo, mi.dn); nHi = Math.max(nHi, mi.dn);
      zLo = Math.min(zLo, mi.dz); zHi = Math.max(zHi, mi.dz);
    }
    const c = 64, ml = 50, mb = 36, mt = 22, mr = 30;
    const cols = nHi - nLo + 1, rows = zHi - zLo + 1;
    const gridB = mt + rows * c;
    const W = ml + cols * c + mr, H = gridB + mb + offGrid.length * 24;
    const gx = dn => ml + (dn - nLo) * c, gy = dz => mt + (zHi - dz) * c;
    const out = [`<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Decay daughters of ${esc(name(o))}">
      <defs>
        <filter id="dglow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="3" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
        <marker id="arr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="#ff8c1a"/></marker>
      </defs>`];
    // empty grid cells
    out.push('<g fill="none" stroke="#2c2742" stroke-width="1">');
    for (let dz = zLo; dz <= zHi; dz++) for (let dn = nLo; dn <= nHi; dn++) {
      out.push(`<rect x="${gx(dn) + 5}" y="${gy(dz) + 5}" width="${c - 10}" height="${c - 10}" rx="7"/>`);
    }
    const off = d => (d === 0 ? '' : d > 0 ? `+${d}` : `−${-d}`);
    out.push('</g><g font-size="12" fill="#6f6990" text-anchor="middle">');
    for (let dn = nLo; dn <= nHi; dn++) out.push(`<text x="${gx(dn) + c / 2}" y="${gridB + 16}" ${dn === 0 ? 'fill="#14f1d9"' : ''}>N${off(dn)}</text>`);
    for (let dz = zLo; dz <= zHi; dz++) out.push(`<text x="${ml - 24}" y="${gy(dz) + c / 2 + 4}" ${dz === 0 ? 'fill="#b44dff"' : ''}>Z${off(dz)}</text>`);
    out.push(`</g><text x="${ml + cols * c}" y="${gridB + 32}" font-size="12" fill="#14f1d9" text-anchor="end">N →</text>
      <text x="${ml - 34}" y="${mt - 8}" font-size="12" fill="#b44dff">Z ↑</text>`);

    const arrows = [], cells = [], labels = [];
    const x0 = gx(0) + c / 2, y0 = gy(0) + c / 2;
    for (const { md, mi } of onGrid) {
      if (mi.dz === 0 && mi.dn === 0) {   // isomeric transition: same cell
        cells.push(`<circle cx="${x0}" cy="${y0}" r="${c * 0.6}" fill="none" stroke="#ff8c1a" stroke-dasharray="4 3"/>`);
        labels.push({ x: x0, y: y0 - c * 0.66, t: `IT ${fmtPct(md.br)}` });
        continue;
      }
      const d = NUC.get(`${o.z + mi.dz}-${o.n + mi.dn}`);
      const x1 = gx(mi.dn) + c / 2, y1 = gy(mi.dz) + c / 2;
      const len = Math.hypot(x1 - x0, y1 - y0), ux = (x1 - x0) / len, uy = (y1 - y0) / len;
      const r = c * 0.44;
      arrows.push(`<line x1="${x0 + ux * r}" y1="${y0 + uy * r}" x2="${x1 - ux * r}" y2="${y1 - uy * r}" stroke="#ff8c1a" stroke-width="2" marker-end="url(#arr)" filter="url(#dglow)"/>`);
      // label in the empty cell beside the arrow's midpoint
      let px = -uy, py = ux;
      if (py > 0 || (py === 0 && px < 0)) { px = -px; py = -py; }   // prefer above / right
      const k = len < 1.5 * c ? c * 0.74 : c * 0.45;   // adjacent moves: put the label in the neighbouring empty cell
      labels.push({ x: (x0 + x1) / 2 + px * k, y: (y0 + y1) / 2 + py * k, t: `${mi.l} ${fmtPct(md.br)}` });
      const col = d && d.st ? '#14f1d9' : '#b44dff';
      cells.push(`<g ${d ? `class="clickable" data-key="${d.key}"` : ''}>
        <rect class="cell" x="${gx(mi.dn) + 3}" y="${gy(mi.dz) + 3}" width="${c - 6}" height="${c - 6}" rx="8" fill="${col}" fill-opacity="0.16" stroke="${col}" stroke-width="1.8" filter="url(#dglow)"/>
        <text x="${x1}" y="${y1 + 2}" text-anchor="middle" font-size="18" font-weight="800" fill="#fff" font-family="var(--sans)">${d ? svg(label(d)) : '?'}</text>
        <text x="${x1}" y="${y1 + 19}" text-anchor="middle" font-size="10.5" fill="${col}" font-family="var(--sans)">${d ? svg(fmtHL(d)) : ''}</text>
        <title>${d ? `${esc(name(d))} · ${plain(fmtHL(d))}` : 'unknown nuclide'}</title></g>`);
    }
    out.push(arrows.join(''), cells.join(''));
    // parent
    out.push(`<rect x="${gx(0) + 2}" y="${gy(0) + 2}" width="${c - 4}" height="${c - 4}" rx="9" fill="#ff8c1a" fill-opacity="0.22" stroke="#ff8c1a" stroke-width="2.4" filter="url(#dglow)"/>
      <text x="${x0}" y="${y0 + 2}" text-anchor="middle" font-size="18" font-weight="800" fill="#fff" font-family="var(--sans)">${svg(label(o))}</text>
      <text x="${x0}" y="${y0 + 19}" text-anchor="middle" font-size="10.5" fill="#ff8c1a" font-family="var(--sans)">parent</text>`);
    for (const l of labels) {
      const w = plain(l.t).length * 6.4 + 10;
      out.push(`<rect x="${l.x - w / 2}" y="${l.y - 10}" width="${w}" height="19" rx="5" fill="#0b0816" fill-opacity="0.92" stroke="#ff8c1a" stroke-opacity="0.5"/>
        <text x="${l.x}" y="${l.y + 4}" text-anchor="middle" font-size="11" font-weight="700" fill="#ffb15e" font-family="var(--sans)">${svg(l.t)}</text>`);
    }
    offGrid.forEach(({ md, mi }, i) => {
      const what = mi.sf ? 'spontaneous fission' : 'cluster emission';
      out.push(`<text x="${ml - 34}" y="${gridB + mb + 14 + i * 24}" font-size="12" fill="#ffb15e" font-family="var(--sans)">⟿ ${svg(mi.l)} ${svg(fmtPct(md.br))}  <tspan fill="#8f89ad">${what}</tspan></text>`);
    });
    out.push('</svg>');
    out.push('<div class="chart-legend"><span><i style="background:#ff8c1a"></i>parent</span><span><i style="background:#14f1d9"></i>stable daughter</span><span><i style="background:#b44dff"></i>radioactive daughter</span></div>');
    return out.join('');
  }

  // Decay table: one column per decay mode, one row per quantity (fits narrow cards)
  function decayTableHTML(o, det) {
    const modes = modesOf(o, det);
    const cols = modes.map(md => {
      const mi = modeInfo(md.m);
      const d = !mi.sf && !mi.unknown ? NUC.get(`${o.z + mi.dz}-${o.n + mi.dn}`) : null;
      const rads = [md.r, md.ec].filter(Boolean);
      const rad = rads.length ? rads.map(r => `<div class="rad">${esc(r.t)}</div>`).join('')
        : `<div class="rad">${mi.sf ? 'fragments, n, γ' : (RAD_LABEL[md.m] || mi.l)}</div>`;
      const en = rads.length ? rads.map(r => {
        const main = r.t === 'α' ? fmtE(r.e) : r.t === 'EC' ? `E<sub>EC</sub> ${fmtE(r.e)}` : `E<sub>max</sub> ${fmtE(r.e)}`;
        const extra = [];
        if (r.em != null) extra.push(`Ē ${fmtE(r.em)}`);
        if (r.lv) extra.push(`to ${fmtE(r.lv)} level`);
        else if (r.lv === 0) extra.push('to ground state');
        return `<div>${main}${extra.length ? `<div class="sub">${extra.join(' · ')}</div>` : ''}</div>`;
      }).join('') : `<div>—${md.q != null && !mi.sf ? '<div class="sub">no line data</div>' : ''}</div>`;
      const inten = rads.length ? rads.map(r => `<div>${fmtPct(r.i)}<div class="sub">${esc(r.t)} per decay</div></div>`).join('') : '—';
      return {
        head: `<span class="mode">${mi.l}</span>${d ? `<span class="to">→ ${label(d)}</span>` : mi.sf ? '<span class="to">→ fragments</span>' : ''}`,
        br: fmtPct(md.br),
        hl: fmtHL(o),
        jp: `${esc(o.jp || '?')} → ${d ? esc(d.jp || '?') : '—'}`,
        rad, en, inten,
        q: (() => { const q = md.q != null ? md.q : qFromMasses(o, md.m); return q != null ? fmtE(q) : '—'; })(),
      };
    });
    const R = (k, th) => `<tr><th>${th}</th>${cols.map(c => `<td class="stack">${c[k]}</td>`).join('')}</tr>`;
    const g = det && det.g;
    return `<div class="table-wrap"><table class="decay">
      <thead><tr><th></th>${cols.map(c => `<td class="head">${c.head}</td>`).join('')}</tr></thead>
      <tbody>
        ${R('br', 'Branching')}
        ${R('hl', 'Half-life')}
        ${R('jp', 'J<sup>π</sup> parent → daughter')}
        ${R('rad', 'Radiation')}
        ${R('en', 'Energy')}
        ${R('inten', 'Intensity')}
        ${R('q', 'Q-value')}
      </tbody></table></div>
      ${g ? `<div class="gline">Strongest accompanying γ: <b>${fmtE(g[0])}</b> at <b>${fmtPct(g[1])}</b> per decay</div>` : ''}
      <div class="note">Radiation = the <b>most intense branch</b> of each mode (α line energy or β endpoint), intensity per 100 parent decays. Daughter J<sup>π</sup> is its ground state.</div>`;
  }

  function isotopesHTML(o) {
    const sibs = [...NUC.values()].filter(t => t.z === o.z && t.st).sort((a, b) => a.n - b.n);
    const known = [...NUC.values()].filter(t => t.z === o.z).length;
    return `<div class="isos">${sibs.map(t => `
      <div class="iso ${t.key === o.key ? 'on' : ''}" data-key="${t.key}" title="${esc(name(t))}">
        <div class="s">${label(t)}</div>
        <div class="bar"><i style="width:${Math.max(2, t.ab || 0)}%"></i></div>
        <div class="p">${t.ab != null ? fmtPct(t.ab) : 'trace'}</div>
      </div>`).join('')}</div>
      <div class="note" style="text-align:center">${esc(ELEMENTS[o.z])} has <b>${sibs.length}</b> stable isotope${sibs.length === 1 ? '' : 's'} and <b>${known - sibs.length}</b> known radioactive ones. Click any to explore.</div>`;
  }

  function fissionHTML(o, fi) {
    const b = fi.best;
    const p = b && b.p;
    const mini = p ? `<div class="mini" data-key="${p.key}" title="Show ${esc(name(p))}">
        <div class="corners"><span class="lz">Z ${p.z}</span><span class="ln">N ${p.n}</span></div>
        <div class="notation"><span class="A">${p.a}</span><span class="Z">${p.z}</span><span class="X">${esc(p.s)}</span><span class="N">${p.n}</span></div>
        <div class="foot"><div>${esc(name(p))}</div><div class="mass">${p.m != null ? p.m.toFixed(5) : '—'} u</div><div class="hl">${fmtHL(p)}</div></div>
      </div>` : '<div class="note">No partner nuclide in the data set.</div>';
    const alts = fi.alts.map(a => `<tr data-key="${a.p.key}" class="${a === b ? 'best' : ''}">
        <td>${a.nu}</td><td>${label(a.p)}</td><td>${a.yi ? fmtPct(a.yi * 100) : '—'}</td></tr>`).join('');
    return `<p class="fp-intro"><b>n + <sup>235</sup>U → ${label(o)} + ${p ? label(p) : '?'} + ${b ? b.nu : 'ν'}n</b><span class="fp-why"><br>
      Z<sub>1</sub>+Z<sub>2</sub> = 92 and A<sub>1</sub>+A<sub>2</sub> = 236 − ν. Most likely partner = independent yield × P(ν):</span></p>
      ${mini}
      <table class="alts"><thead><tr><th class="nu">ν</th><th>Partner</th><th>Ind. yield</th></tr></thead><tbody>${alts}</tbody></table>`;
  }

  // ---------------------------------------------------------------- render
  function show(key) {
    const o = NUC.get(key);
    if (!o) return;
    const det = D.detail[key];
    const fi = fissionInfo(o);
    const hasFP = !!(fi && fi.binary && fi.best);
    const partner = hasFP ? fi.best.p : null;
    const cards = [];
    cards.push(card('nuc', 3, 'Nuclide', tileHTML(o) + tagsHTML(o, fi)));
    CHAIN = !o.st && o.ab != null ? decayChain(o) : null;
    cards.push(card('clear chart', 6, 'N vs Z · stable &amp; natural nuclides', chartSVG(o, partner)));
    cards.push(card('props', 3, 'Properties', propsHTML(o, fi)));
    if (!o.st) {
      cards.push(card('daughters', 4, 'Decay daughters', daughterSVG(o, det)));
      cards.push(card('table', hasFP ? 5 : 8, 'Decay data', decayTableHTML(o, det), 'parent → daughter'));
    } else {
      cards.push(card('isotopes', hasFP ? 9 : 12, `Stable isotopes of ${esc(ELEMENTS[o.z])}`, isotopesHTML(o)));
    }
    if (hasFP) cards.push(card('fission', 3, 'U-235 fission partner', fissionHTML(o, fi)));
    hideLoupe();
    grid.innerHTML = cards.join('');
    // layout hints for the full-screen pages (fit.css): radioactive or stable, with or without a fission partner
    grid.className = `${o.st ? 'is-stable' : 'is-radio'} ${hasFP ? 'has-fp' : 'no-fp'}`;
    initLoupe(grid.querySelector('svg.nz'), o, partner);
    document.title = `${name(o)} · Isotope of the Day`;
    window.scrollTo({ top: 0 });
  }

  grid.addEventListener('click', e => {
    const el = e.target.closest('[data-key]');
    if (el && NUC.has(el.dataset.key)) show(el.dataset.key);
  });
  document.getElementById('next').addEventListener('click', () => show(randomKey()));
  document.addEventListener('keydown', e => {
    if ((e.key === 'r' || e.key === 'R') && !e.ctrlKey && !e.metaKey && !e.altKey && e.target === document.body) show(randomKey());
  });
  // search box: focused on load (autofocus can lose out to scripts), Esc leaves it so R works again
  const q = document.getElementById('q');
  if (q) {
    const focusQ = () => { if (document.activeElement !== q) q.focus({ preventScroll: true }); };
    focusQ();
    addEventListener('load', focusQ);
    q.addEventListener('keydown', e => { if (e.key === 'Escape') { q.value = ''; q.blur(); } });
  }

  // header date + clock
  const dateEl = document.getElementById('date'), clockEl = document.getElementById('clock');
  function tick() {
    const now = new Date();
    dateEl.innerHTML = `<b>${now.toLocaleDateString(undefined, { weekday: 'long' })}</b> · ${now.toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' })}`;
    clockEl.textContent = now.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
  }
  tick(); setInterval(tick, 15000);

  document.getElementById('footer').innerHTML =
    `${POOL.length.toLocaleString()} nuclides in rotation (all stable + radioactive with t½ ≥ 1 s) · Data: ${esc(D.source)}, built ${esc(D.built)} · ` +
    'Press <kbd>Esc</kbd> then <kbd>R</kbd> for another · open <kbd>index.html#Cs-137</kbd> to jump to one';

  window.IOTD = { show, pool: POOL };   // handy from the dev console: IOTD.show('55-82')

  // a hash like #Cs-137 shows that nuclide once; a plain refresh is random
  const fromHash = parseRef(location.hash.slice(1));
  if (fromHash) history.replaceState(null, '', location.pathname + location.search);
  show(fromHash || randomKey());
})();
