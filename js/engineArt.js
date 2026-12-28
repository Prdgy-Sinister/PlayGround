// Hand-drawn procedural cutaway illustrations for every engine in the swap
// catalogue. Pure inline SVG — crisp at any size, zero external assets.
const METAL = '#8e9bb5', LIGHT = '#d7e0ef', DARK = '#2a3142', BLOCK = '#3b4459', BELT = '#141821';

function bolts(x, y, w, n, gap = 0) {
  let s = '';
  for (let i = 0; i < n; i++) {
    const bx = gap ? x + (w * i) / (n - 1) : x + i * w;
    s += `<circle cx="${bx}" cy="${y}" r="2.2" fill="${LIGHT}" opacity=".85"/>`;
  }
  return s;
}
function pulley(x, y, r, id) {
  return `<g><circle cx="${x}" cy="${y}" r="${r}" fill="url(#p-${id})" stroke="#10141d" stroke-width="2"/><circle cx="${x}" cy="${y}" r="${r * 0.58}" fill="#1b2231"/><circle cx="${x}" cy="${y}" r="${r * 0.22}" fill="${LIGHT}"/><path d="M${x - r * 0.42} ${y - r * 0.42} L${x + r * 0.42} ${y + r * 0.42} M${x + r * 0.42} ${y - r * 0.42} L${x - r * 0.42} ${y + r * 0.42}" stroke="#0e121b" stroke-width="2"/></g>`;
}
function turbo(x, y, r, id, flip = 1) {
  return `<g transform="translate(${x} ${y}) scale(${flip} 1)">
    <circle r="${r}" fill="url(#t-${id})" stroke="#0c1018" stroke-width="2.5"/>
    <circle r="${r * 0.62}" fill="#5d6a84" stroke="#111621" stroke-width="1.6"/>
    <path d="M0 ${-r * 0.62} C ${r * 0.55} ${-r * 0.35} ${r * 0.5} ${r * 0.4} 0 ${r * 0.62} C ${-r * 0.5} ${r * 0.4} ${-r * 0.45} ${-r * 0.2} ${r * 0.15} ${-r * 0.1} C ${r * 0.3} ${r * 0.1} ${-r * 0.2} ${r * 0.3} ${-r * 0.35} 0 C ${-r * 0.3} ${-r * 0.4} ${r * 0.1} ${-r * 0.5} 0 ${-r * 0.62} Z" fill="#c8d3e6" opacity=".85"/>
    <circle r="${r * 0.16}" fill="#1a2130"/>
    <rect x="${-r * 0.32}" y="${r * 0.55}" width="${r * 0.64}" height="${r * 1.05}" rx="5" fill="#7c5a3a" stroke="#2a1e14" stroke-width="1.5"/>
  </g>`;
}
function belt(pts, id, width = 7, ribbed = false) {
  const d = 'M' + pts.map(p => `${p[0]} ${p[1]}`).join(' L') + ' Z';
  let s = `<path d="${d}" fill="none" stroke="${BELT}" stroke-width="${width + 2.5}" stroke-linejoin="round"/>`;
  if (ribbed) s += `<path d="${d}" fill="none" stroke="#3a4358" stroke-width="${width - 1}" stroke-linejoin="round" stroke-dasharray="4 3"/>`;
  else s += `<path d="${d}" fill="none" stroke="#4b556b" stroke-width="${Math.max(1.5, width - 4)}" stroke-linejoin="round"/>`;
  void id;
  return s;
}
function header(x0, y0, n, dir, col, id, spread = 15, len = 44) {
  let s = '';
  for (let i = 0; i < n; i++) {
    const x = x0 + dir * i * spread;
    const y = y0 + i * 3;
    s += `<path d="M${x} ${y} C ${x + dir * 14} ${y + 12}, ${x + dir * 20} ${y + len * 0.6}, ${x + dir * 8} ${y + len}" fill="none" stroke="#0a0d15" stroke-width="9" stroke-linecap="round" opacity=".55"/>`;
    s += `<path d="M${x} ${y} C ${x + dir * 14} ${y + 12}, ${x + dir * 20} ${y + len * 0.6}, ${x + dir * 8} ${y + len}" fill="none" stroke="url(#h-${id})" stroke-width="6" stroke-linecap="round"/>`;
    s += `<path d="M${x - 1} ${y + 2} C ${x + dir * 12} ${y + 13}, ${x + dir * 18} ${y + len * 0.55}, ${x + dir * 7} ${y + len - 4}" fill="none" stroke="${col}" stroke-width="1.5" stroke-linecap="round" opacity=".7"/>`;
  }
  return s;
}
function defs(id) {
  return `<defs>
    <linearGradient id="m-${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c9d4e8"/><stop offset=".45" stop-color="#7f8ca6"/><stop offset="1" stop-color="#3e475c"/></linearGradient>
    <linearGradient id="b-${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5d6a84"/><stop offset=".5" stop-color="#333c52"/><stop offset="1" stop-color="#1b2130"/></linearGradient>
    <linearGradient id="v-${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe08a"/><stop offset=".25" stop-color="#ff7a4d"/><stop offset="1" stop-color="#8f2d2b"/></linearGradient>
    <linearGradient id="c-${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8d98b3"/><stop offset=".45" stop-color="#3a4358"/><stop offset="1" stop-color="#161b28"/></linearGradient>
    <radialGradient id="t-${id}" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#b9c5dc"/><stop offset=".6" stop-color="#58647d"/><stop offset="1" stop-color="#1d2433"/></radialGradient>
    <radialGradient id="p-${id}" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#dfe7f5"/><stop offset=".7" stop-color="#69758e"/><stop offset="1" stop-color="#232a3a"/></radialGradient>
    <linearGradient id="h-${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e6edf8"/><stop offset=".35" stop-color="#8e9ab2"/><stop offset=".7" stop-color="#6b5a4d"/><stop offset="1" stop-color="#3b2c25"/></linearGradient>
    <linearGradient id="ti-${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#d9e6ff"/><stop offset=".4" stop-color="#8f8ad8"/><stop offset=".75" stop-color="#b08a6a"/><stop offset="1" stop-color="#5a4c7a"/></linearGradient>
    <linearGradient id="cu-${id}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ffb066"/><stop offset=".5" stop-color="#c96b2c"/><stop offset="1" stop-color="#6f3415"/></linearGradient>
  </defs>`;
}

function i4na(id) {
  const cv = `fill="url(#c-${id})" stroke="#0d121c" stroke-width="2"`;
  return `${defs(id)}
  <ellipse cx="160" cy="172" rx="120" ry="11" fill="#000" opacity=".35"/>
  <!-- block -->
  <rect x="86" y="78" width="132" height="76" rx="10" ${cv}/>
  <rect x="98" y="92" width="108" height="10" rx="4" fill="#1a2130" opacity=".7"/>
  <!-- valve cover -->
  <rect x="92" y="52" width="120" height="34" rx="9" fill="url(#m-${id})" stroke="#0d121c" stroke-width="2"/>
  <rect x="100" y="58" width="104" height="8" rx="4" fill="#ffffff" opacity=".2"/>
  ${bolts(104, 78, 96, 5)}
  <!-- coils -->
  ${[0, 1, 2, 3].map(i => `<rect x="${106 + i * 26}" y="38" width="14" height="22" rx="4" fill="#222a3b" stroke="#0d121c" stroke-width="1.5"/><rect x="${109 + i * 26}" y="41" width="4" height="9" rx="2" fill="#ff5a4d"/>`).join('')}
  <!-- intake runners & plenum -->
  <rect x="206" y="62" width="44" height="20" rx="8" fill="url(#m-${id})" stroke="#0d121c" stroke-width="2"/>
  ${[0, 1, 2, 3].map(i => `<path d="M208 ${68 + i * 9} C 194 ${68 + i * 9} 192 ${86 + i * 11} 172 ${88 + i * 12}" fill="none" stroke="#9aa7be" stroke-width="7" stroke-linecap="round"/><path d="M208 ${68 + i * 9} C 194 ${68 + i * 9} 192 ${86 + i * 11} 172 ${88 + i * 12}" fill="none" stroke="#dfe7f4" stroke-width="2" stroke-linecap="round" opacity=".7"/>`).join('')}
  <circle cx="246" cy="56" r="9" fill="#2a3245" stroke="#0d121c" stroke-width="2"/><circle cx="246" cy="56" r="4" fill="#d7a921"/>
  <!-- headers left -->
  ${header(84, 92, 4, -1, '#ff9f43', id, 15, 52)}
  <!-- pulleys + belt -->
  ${pulley(84, 122, 15, id)}${pulley(84, 146, 10, id)}${pulley(62, 138, 12, id)}
  ${belt([[84, 107], [62, 126], [62, 150], [84, 156], [99, 122]], id, 7)}
  <circle cx="158" cy="98" r="6" fill="#111621" stroke="#8e9bb5" stroke-width="2"/>
  <rect x="140" y="146" width="46" height="10" rx="5" fill="#1b2231"/>
  <text x="160" y="184" text-anchor="middle" font-family="Barlow Condensed, sans-serif" font-weight="800" font-size="11" fill="#cfd9f0" letter-spacing="1.5">1.6L DOHC INLINE-4</text>`;
}

function i4turbo(id) {
  const cv = `fill="url(#c-${id})" stroke="#0d121c" stroke-width="2"`;
  return `${defs(id)}
  <ellipse cx="160" cy="174" rx="124" ry="10" fill="#000" opacity=".35"/>
  <!-- FMIC behind/below -->
  <rect x="150" y="120" width="128" height="44" rx="6" fill="#1d2536" stroke="#0d121c" stroke-width="2.5"/>
  ${Array.from({ length: 13 }, (_, i) => `<rect x="${156 + i * 9}" y="125" width="3" height="34" fill="#4e5e7c"/>`).join('')}
  <rect x="154" y="123" width="120" height="5" rx="2" fill="#8fa0bd" opacity=".55"/>
  <text x="214" y="146" text-anchor="middle" font-family="Barlow Condensed" font-weight="800" font-size="11" fill="#ffd23f" letter-spacing="1">FMIC</text>
  <!-- block -->
  <rect x="42" y="68" width="114" height="70" rx="9" ${cv}/>
  <rect x="46" y="48" width="104" height="28" rx="8" fill="url(#m-${id})" stroke="#0d121c" stroke-width="2"/>
  ${bolts(56, 72, 84, 5)}
  <!-- coils -->
  ${[0, 1, 2, 3].map(i => `<rect x="${56 + i * 23}" y="36" width="12" height="18" rx="3" fill="#222a3b"/><rect x="${59 + i * 23}" y="38" width="4" height="7" rx="1" fill="#ff5a4d"/>`).join('')}
  <!-- charge pipe -->
  <path d="M138 66 C 176 58 196 76 214 92 L 262 92 C 286 96 280 126 270 136 L 262 136" fill="none" stroke="#0d121c" stroke-width="12" stroke-linecap="round" opacity=".55"/>
  <path d="M138 66 C 176 58 196 76 214 92 L 262 92 C 286 96 280 126 270 136 L 262 136" fill="none" stroke="#9aa9c4" stroke-width="8" stroke-linecap="round"/>
  <path d="M138 64 C 176 56 196 74 214 90 L 262 90" fill="none" stroke="#e4edf9" stroke-width="2" stroke-linecap="round" opacity=".75"/>
  <!-- turbo right -->
  ${turbo(276, 76, 24, id, 1)}
  <path d="M292 76 C 304 74 308 86 306 102 L 306 150" fill="none" stroke="#6b5a4d" stroke-width="10" stroke-linecap="round"/>
  <path d="M292 76 C 304 74 308 86 306 102 L 306 150" fill="none" stroke="#c8d3e6" stroke-width="3" stroke-linecap="round" opacity=".5"/>
  <!-- intake filter -->
  <rect x="38" y="84" width="38" height="18" rx="9" fill="#2b7d7c" stroke="#0d121c" stroke-width="2"/>
  ${Array.from({ length: 5 }, (_, i) => `<line x1="${44 + i * 6}" y1="88" x2="${44 + i * 6}" y2="98" stroke="#7fd6c0" stroke-width="1.5"/>`).join('')}
  <!-- headers -->
  ${header(56, 120, 4, -1, '#ff9f43', id, 14, 38)}
  <!-- pulleys -->
  ${pulley(132, 146, 14, id)}${pulley(162, 150, 10, id)}
  ${belt([[132, 132], [162, 140], [162, 160], [132, 160]], id, 6)}
  <text x="160" y="185" text-anchor="middle" font-family="Barlow Condensed, sans-serif" font-weight="800" font-size="11" fill="#cfd9f0" letter-spacing="1.5">2.0L TURBO INLINE-4</text>`;
}

function rotary(id) {
  const housing = (cx) => `<g>
    <rect x="${cx - 44}" y="66" width="88" height="72" rx="18" fill="url(#m-${id})" stroke="#0d121c" stroke-width="2.5"/>
    <rect x="${cx - 34}" y="76" width="68" height="52" rx="14" fill="#1c2332"/>
    <path d="M${cx} 80 L${cx + 26} 108 L${cx - 26} 108 Z" fill="#8f9bb4" stroke="#0d121c" stroke-width="2"/>
    <circle cx="${cx}" cy="100" r="9" fill="#333d52" stroke="#0d121c" stroke-width="2"/><circle cx="${cx}" cy="100" r="3.5" fill="#ffd23f"/>
    <path d="M${cx - 14} 108 L${cx} 122 L${cx + 14} 108" fill="none" stroke="#4f5c76" stroke-width="3"/>
    <circle cx="${cx - 24}" cy="88" r="3" fill="#ff5a4d"/><circle cx="${cx + 24}" cy="88" r="3" fill="#ff5a4d"/>
  </g>`;
  return `${defs(id)}
  <ellipse cx="160" cy="170" rx="122" ry="10" fill="#000" opacity=".35"/>
  ${housing(108)}${housing(212)}
  <!-- intake plenum -->
  <rect x="76" y="40" width="168" height="24" rx="11" fill="url(#m-${id})" stroke="#0d121c" stroke-width="2"/>
  ${[0, 1, 2, 3].map(i => `<rect x="${94 + i * 40}" y="62" width="14" height="10" rx="3" fill="#8e9bb5" stroke="#0d121c" stroke-width="1.5"/>`).join('')}
  <circle cx="236" cy="46" r="7" fill="#232b3c" stroke="#0d121c" stroke-width="1.6"/><path d="M232 46h8M236 42v8" stroke="#ffd23f" stroke-width="1.6"/>
  <!-- twin exhaust ports left -->
  <path d="M66 86 C 44 84 40 104 24 104 M66 118 C 44 120 40 136 24 136" fill="none" stroke="#0d121c" stroke-width="11" stroke-linecap="round" opacity=".55"/>
  <path d="M66 86 C 44 84 40 104 24 104 M66 118 C 44 120 40 136 24 136" fill="none" stroke="url(#h-${id})" stroke-width="7" stroke-linecap="round"/>
  <!-- front pulleys -->
  ${pulley(52, 142, 13, id)}${pulley(78, 152, 10, id)}${pulley(50, 116, 9, id)}
  ${belt([[50, 107], [52, 129], [78, 142], [78, 162], [52, 155]], id, 6)}
  <text x="160" y="184" text-anchor="middle" font-family="Barlow Condensed, sans-serif" font-weight="800" font-size="11" fill="#cfd9f0" letter-spacing="1.5">1.3L TWIN-ROTOR · 2 × 654cc</text>`;
}

function boxer(id) {
  const cv = `fill="url(#c-${id})" stroke="#0d121c" stroke-width="2"`;
  const bank = (side) => {
    const x = side < 0 ? 26 : 194;
    return `<g>
      <rect x="${x}" y="86" width="100" height="48" rx="12" ${cv}/>
      <rect x="${x + 6}" y="76" width="88" height="18" rx="7" fill="url(#m-${id})" stroke="#0d121c" stroke-width="2"/>
      ${bolts(x + 18, 74, 62, 4)}
      <rect x="${side < 0 ? x + 2 : x + 84}" y="94" width="14" height="32" rx="4" fill="#1b2231"/>
    </g>`;
  };
  return `${defs(id)}
  <ellipse cx="160" cy="172" rx="132" ry="10" fill="#000" opacity=".35"/>
  <!-- central crank case -->
  <rect x="122" y="66" width="76" height="78" rx="16" ${cv}/>
  <circle cx="160" cy="106" r="22" fill="url(#m-${id})" stroke="#0d121c" stroke-width="2"/>
  <circle cx="160" cy="106" r="8" fill="#1a2130"/><path d="M160 86v40M140 106h40" stroke="#0d121c" stroke-width="2" opacity=".5"/>
  ${bank(-1)}${bank(1)}
  <!-- pistons hint -->
  <rect x="88" y="96" width="26" height="26" rx="5" fill="#68748d" stroke="#0d121c" stroke-width="1.5"/><rect x="206" y="96" width="26" height="26" rx="5" fill="#68748d" stroke="#0d121c" stroke-width="1.5"/>
  <!-- top-mount intercooler -->
  <rect x="112" y="22" width="96" height="38" rx="7" fill="#1d2536" stroke="#0d121c" stroke-width="2.5"/>
  ${Array.from({ length: 10 }, (_, i) => `<rect x="${119 + i * 9}" y="27" width="3" height="28" fill="#53627f"/>`).join('')}
  <text x="160" y="46" text-anchor="middle" font-family="Barlow Condensed" font-weight="800" font-size="12" fill="#ffd23f" letter-spacing="1">TOP-MOUNT IC</text>
  <path d="M208 56 C 230 60 240 74 252 92" fill="none" stroke="#0d121c" stroke-width="12" stroke-linecap="round" opacity=".5"/>
  <path d="M208 56 C 230 60 240 74 252 92" fill="none" stroke="#9aa9c4" stroke-width="8" stroke-linecap="round"/>
  <!-- unequal headers left -->
  <path d="M28 122 C 14 128 14 148 30 152 M50 126 C 34 140 36 156 54 158 M70 128 C 60 146 62 160 74 162" fill="none" stroke="url(#h-${id})" stroke-width="7" stroke-linecap="round"/>
  <!-- turbo right -->
  ${turbo(268, 150, 19, id, 1)}
  <path d="M98 134 C 180 176 250 176 286 160" fill="none" stroke="#6b5a4d" stroke-width="8" stroke-linecap="round" opacity=".5"/>
  <!-- pulleys -->
  ${pulley(146, 150, 12, id)}${pulley(172, 154, 9, id)}
  ${belt([[146, 138], [172, 145], [172, 163], [146, 162]], id, 6)}
  <text x="160" y="186" text-anchor="middle" font-family="Barlow Condensed, sans-serif" font-weight="800" font-size="11" fill="#cfd9f0" letter-spacing="1.5">2.5L TURBO BOXER-4 · BOXER RUMBLE</text>`;
}

function i6tt(id) {
  const cv = `fill="url(#c-${id})" stroke="#0d121c" stroke-width="2"`;
  return `${defs(id)}
  <ellipse cx="160" cy="176" rx="140" ry="9" fill="#000" opacity=".35"/>
  <!-- block long -->
  <rect x="30" y="76" width="238" height="62" rx="12" ${cv}/>
  <rect x="34" y="52" width="230" height="32" rx="10" fill="url(#m-${id})" stroke="#0d121c" stroke-width="2"/>
  <rect x="42" y="58" width="214" height="7" rx="3.5" fill="#fff" opacity=".18"/>
  ${bolts(46, 82, 206, 7)}
  ${Array.from({ length: 6 }, (_, i) => `<rect x="${46 + i * 36}" y="39" width="16" height="20" rx="4" fill="#222a3b" stroke="#0d121c" stroke-width="1.4"/><rect x="${50 + i * 36}" y="42" width="4" height="8" rx="2" fill="#ff5a4d"/>`).join('')}
  <!-- twin turbos -->
  ${turbo(62, 152, 21, id, -1)}${turbo(240, 152, 21, id, 1)}
  <!-- piping -->
  <path d="M54 132 C 70 116 102 116 118 126 M266 132 C 250 116 218 116 202 126" fill="none" stroke="#9aa9c4" stroke-width="8" stroke-linecap="round"/>
  <path d="M84 150 C 110 162 210 162 236 150" fill="none" stroke="#0d121c" stroke-width="11" stroke-linecap="round" opacity=".5"/>
  <path d="M84 150 C 110 162 210 162 236 150" fill="none" stroke="#8e9bb5" stroke-width="7" stroke-linecap="round"/>
  <!-- dual intakes -->
  <rect x="110" y="20" width="24" height="20" rx="6" fill="#2b7d7c" stroke="#0d121c" stroke-width="2"/><rect x="188" y="20" width="24" height="20" rx="6" fill="#2b7d7c" stroke="#0d121c" stroke-width="2"/>
  <path d="M122 40 C 116 52 112 60 112 66 M198 40 C 204 52 208 60 208 66" fill="none" stroke="#7fd6c0" stroke-width="6" stroke-linecap="round"/>
  <!-- headers -->
  ${header(38, 128, 6, -1, '#ff9f43', id, 11, 30)}
  <!-- front pulleys -->
  ${pulley(284, 116, 16, id)}${pulley(284, 146, 11, id)}${pulley(300, 134, 9, id)}
  ${belt([[284, 100], [300, 125], [300, 143], [284, 157], [269, 130]], id, 7)}
  <text x="160" y="187" text-anchor="middle" font-family="Barlow Condensed, sans-serif" font-weight="800" font-size="11" fill="#cfd9f0" letter-spacing="1.5">3.0L TWIN-TURBO INLINE-6 · DUAL SNALS</text>`;
}

function flat6(id) {
  const cv = `fill="url(#c-${id})" stroke="#0d121c" stroke-width="2"`;
  const side = (s) => {
    const x = s < 0 ? 10 : 196;
    return `<g>
      <rect x="${x}" y="74" width="114" height="58" rx="12" ${cv}/>
      ${[0, 1, 2].map(i => `<rect x="${x + 10 + i * 34}" y="64" width="26" height="16" rx="5" fill="url(#m-${id})" stroke="#0d121c" stroke-width="1.8"/><circle cx="${x + 23 + i * 34}" cy="72" r="2.5" fill="${LIGHT}"/>`).join('')}
      ${[0, 1, 2].map(i => `<path d="M${x + (s < 0 ? 96 - i * 22 : 18 + i * 22)} 100 L${x + (s < 0 ? 118 : -4)} ${92 + i * 16}" fill="none" stroke="url(#h-${id})" stroke-width="6" stroke-linecap="round"/>`).join('')}
    </g>`;
  };
  return `${defs(id)}
  <ellipse cx="160" cy="170" rx="140" ry="10" fill="#000" opacity=".35"/>
  ${side(-1)}${side(1)}
  <!-- central case -->
  <rect x="120" y="60" width="80" height="84" rx="18" ${cv}/>
  <!-- cooling fan -->
  <circle cx="160" cy="102" r="40" fill="#151c2a" stroke="url(#m-${id})" stroke-width="7"/>
  ${Array.from({ length: 9 }, (_, i) => { const a = (i / 9) * Math.PI * 2; return `<path d="M160 102 Q ${160 + Math.cos(a) * 24} ${102 + Math.sin(a) * 24} ${160 + Math.cos(a + 0.5) * 34} ${102 + Math.sin(a + 0.5) * 34} Q ${160 + Math.cos(a + 0.3) * 18} ${102 + Math.sin(a + 0.3) * 18} 160 102 Z" fill="#aab7cd" opacity=".85"/>`; }).join('')}
  <circle cx="160" cy="102" r="10" fill="url(#m-${id})" stroke="#0d121c" stroke-width="2"/><circle cx="160" cy="102" r="4" fill="#ffd23f"/>
  <!-- intake plenum -->
  <rect x="98" y="26" width="124" height="26" rx="12" fill="url(#m-${id})" stroke="#0d121c" stroke-width="2"/>
  ${[0, 1, 2, 3, 4, 5].map(i => `<path d="M${114 + i * 18} 52 C ${114 + i * 18} 58 ${110 + i * 18} 60 ${106 + i * 18} 64" fill="none" stroke="#b7c3d9" stroke-width="7" stroke-linecap="round"/>`).join('')}
  <text x="160" y="43" text-anchor="middle" font-family="Barlow Condensed" font-weight="800" font-size="11" fill="#ffd23f" letter-spacing="1">AIR-COOLED FAN</text>
  <text x="160" y="186" text-anchor="middle" font-family="Barlow Condensed, sans-serif" font-weight="800" font-size="11" fill="#cfd9f0" letter-spacing="1.5">3.5L NA FLAT-6 · REAR-STYLE FAN</text>`;
}

function v8na(id) {
  const cv = `fill="url(#c-${id})" stroke="#0d121c" stroke-width="2"`;
  const trumpet = (x, y) => `<g><path d="M${x - 4} ${y} L${x - 7} ${y - 20} L${x + 7} ${y - 20} L${x + 4} ${y} Z" fill="url(#m-${id})" stroke="#0d121c" stroke-width="1.6"/><ellipse cx="${x}" cy="${y - 20}" rx="7" ry="2.8" fill="#0f1420"/><ellipse cx="${x}" cy="${y - 20}" rx="7" ry="2.8" fill="none" stroke="#ffb066" stroke-width="1.2"/></g>`;
  return `${defs(id)}
  <ellipse cx="160" cy="174" rx="140" ry="10" fill="#000" opacity=".35"/>
  <!-- V banks -->
  <path d="M62 74 L138 108 L126 148 L42 108 Z" ${cv}/>
  <path d="M258 74 L182 108 L194 148 L278 108 Z" ${cv}/>
  <path d="M160 98 L208 70 L232 86 L186 132 Z" ${cv}/>
  <path d="M160 98 L112 70 L88 86 L134 132 Z" ${cv}/>
  <!-- valley / crank -->
  <rect x="126" y="122" width="68" height="34" rx="10" ${cv}/>
  <circle cx="160" cy="138" r="16" fill="url(#m-${id})" stroke="#0d121c" stroke-width="2"/><circle cx="160" cy="138" r="5" fill="#1a2130"/>
  <!-- 8 trumpets -->
  ${[0, 1, 2, 3].map(i => trumpet(92 + i * 16, 86 - i * 3) + trumpet(228 - i * 16, 86 - i * 3)).join('')}
  <rect x="84" y="88" width="60" height="12" rx="5" fill="url(#m-${id})" stroke="#0d121c" stroke-width="1.6" transform="rotate(-24 84 88)"/>
  <rect x="176" y="88" width="60" height="12" rx="5" fill="url(#m-${id})" stroke="#0d121c" stroke-width="1.6" transform="rotate(24 236 88)"/>
  <!-- headers -->
  ${header(56, 106, 4, -1, '#ff9f43', id, 13, 48)}
  ${header(266, 106, 4, 1, '#ff9f43', id, 13, 48)}
  <!-- pulleys -->
  ${pulley(160, 160, 15, id)}${pulley(134, 162, 10, id)}${pulley(188, 162, 10, id)}
  ${belt([[160, 145], [188, 152], [188, 172], [160, 175], [134, 172], [134, 152]], id, 7)}
  <text x="160" y="187" text-anchor="middle" font-family="Barlow Condensed, sans-serif" font-weight="800" font-size="11" fill="#cfd9f0" letter-spacing="1.5">4.0L NA V8 · 8-STACK VELOCITY TRUMPETS</text>`;
}

function v8sc(id) {
  const cv = `fill="url(#c-${id})" stroke="#0d121c" stroke-width="2"`;
  return `${defs(id)}
  <ellipse cx="160" cy="174" rx="140" ry="10" fill="#000" opacity=".35"/>
  <!-- V blocks -->
  <path d="M46 88 L130 112 L112 156 L34 122 Z" ${cv}/>
  <path d="M274 88 L190 112 L208 156 L286 122 Z" ${cv}/>
  <!-- headers -->
  ${header(42, 118, 4, -1, '#ff9f43', id, 13, 42)}
  ${header(280, 118, 4, 1, '#ff9f43', id, 13, 42)}
  <!-- blower case big top -->
  <rect x="80" y="30" width="160" height="64" rx="16" fill="url(#m-${id})" stroke="#0d121c" stroke-width="2.5"/>
  <rect x="88" y="36" width="144" height="12" rx="6" fill="#fff" opacity=".2"/>
  ${Array.from({ length: 7 }, (_, i) => `<rect x="${96 + i * 20}" y="54" width="10" height="34" rx="4" fill="#232c3e"/>`).join('')}
  <!-- blower hat / throttle body -->
  <rect x="130" y="8" width="60" height="26" rx="8" fill="url(#m-${id})" stroke="#0d121c" stroke-width="2"/>
  <ellipse cx="160" cy="12" rx="22" ry="6" fill="#111621" stroke="#ffd23f" stroke-width="2"/>
  <text x="160" y="72" text-anchor="middle" font-family="Barlow Condensed" font-weight="900" font-size="18" fill="#1a2130" letter-spacing="2">6.2L BLOWER</text>
  <!-- ribbed belt + pulleys -->
  ${pulley(160, 120, 26, id)}${pulley(88, 112, 15, id)}${pulley(236, 112, 15, id)}${pulley(160, 162, 12, id)}
  ${belt([[160, 94], [236, 97], [236, 127], [160, 146]], id, 9, true)}
  ${belt([[160, 94], [88, 97], [88, 127], [160, 146]], id, 9, true)}
  ${belt([[134, 160], [186, 160]], id, 8, true)}
  <path d="M214 44 C 250 34 274 52 278 78" fill="none" stroke="#9aa9c4" stroke-width="9" stroke-linecap="round"/>
  <rect x="16" y="148" width="46" height="24" rx="6" fill="#1a2130" stroke="#0d121c" stroke-width="2"/><text x="39" y="164" text-anchor="middle" font-family="Barlow Condensed" font-weight="800" font-size="10" fill="#37d5ff">HEAT EX</text>
  <text x="160" y="188" text-anchor="middle" font-family="Barlow Condensed, sans-serif" font-weight="800" font-size="11" fill="#cfd9f0" letter-spacing="1.5">6.2L SUPERCHARGED V8 · RIBBED BELT DRIVE</text>`;
}

function v10(id) {
  const cv = `fill="url(#c-${id})" stroke="#0d121c" stroke-width="2"`;
  return `${defs(id)}
  <ellipse cx="160" cy="176" rx="146" ry="9" fill="#000" opacity=".35"/>
  <!-- two long banks -->
  <path d="M30 70 L142 98 L132 140 L22 104 Z" ${cv}/>
  <path d="M290 70 L178 98 L188 140 L298 104 Z" ${cv}/>
  <rect x="128" y="112" width="64" height="42" rx="12" ${cv}/>
  <circle cx="160" cy="132" r="18" fill="url(#m-${id})" stroke="#0d121c" stroke-width="2"/><circle cx="160" cy="132" r="6" fill="#1a2130"/>
  <!-- intake plenum / 10 runners -->
  <rect x="88" y="38" width="144" height="24" rx="11" fill="url(#m-${id})" stroke="#0d121c" stroke-width="2"/>
  ${Array.from({ length: 5 }, (_, i) => `<path d="M${102 + i * 14} 62 L${74 + i * 13} 82" stroke="#c8d3e6" stroke-width="6" stroke-linecap="round"/><path d="M${218 - i * 14} 62 L${246 - i * 13} 82" stroke="#c8d3e6" stroke-width="6" stroke-linecap="round"/>`).join('')}
  <text x="160" y="54" text-anchor="middle" font-family="Barlow Condensed" font-weight="800" font-size="11" fill="#ffd23f" letter-spacing="1">10 INDIVIDUAL THROTTLES</text>
  <!-- titanium headers 10 primaries -->
  ${Array.from({ length: 5 }, (_, i) => `<path d="M${30 - i * 0} ${74 + i * 7} C ${10 + i * 3} ${94 + i * 7}, ${16 + i * 6} ${134 + i * 3}, ${74 + i * 12} 160" fill="none" stroke="#0d121c" stroke-width="8" stroke-linecap="round" opacity=".45"/><path d="M${30 - i * 0} ${74 + i * 7} C ${10 + i * 3} ${94 + i * 7}, ${16 + i * 6} ${134 + i * 3}, ${74 + i * 12} 160" fill="none" stroke="url(#ti-${id})" stroke-width="5" stroke-linecap="round"/>`).join('')}
  ${Array.from({ length: 5 }, (_, i) => `<path d="M${290} ${74 + i * 7} C ${310 - i * 3} ${94 + i * 7}, ${304 - i * 6} ${134 + i * 3}, ${246 - i * 12} 160" fill="none" stroke="#0d121c" stroke-width="8" stroke-linecap="round" opacity=".45"/><path d="M${290} ${74 + i * 7} C ${310 - i * 3} ${94 + i * 7}, ${304 - i * 6} ${134 + i * 3}, ${246 - i * 12} 160" fill="none" stroke="url(#ti-${id})" stroke-width="5" stroke-linecap="round"/>`).join('')}
  <!-- pulleys -->
  ${pulley(160, 162, 14, id)}${pulley(138, 166, 9, id)}${pulley(182, 166, 9, id)}
  ${belt([[160, 148], [182, 157], [182, 174], [160, 176], [138, 174], [138, 157]], id, 6)}
  <text x="160" y="188" text-anchor="middle" font-family="Barlow Condensed, sans-serif" font-weight="800" font-size="11" fill="#cfd9f0" letter-spacing="1.5">5.0L HIGH-REV V10 · TITANIUM HEADERS</text>`;
}

function v12tt(id) {
  const cv = `fill="url(#c-${id})" stroke="#0d121c" stroke-width="2"`;
  return `${defs(id)}
  <ellipse cx="160" cy="178" rx="150" ry="9" fill="#000" opacity=".35"/>
  <!-- long V12 banks -->
  <path d="M14 84 L142 108 L132 146 L8 114 Z" ${cv}/>
  <path d="M306 84 L178 108 L188 146 L312 114 Z" ${cv}/>
  <rect x="128" y="116" width="64" height="40" rx="12" ${cv}/>
  <circle cx="160" cy="136" r="15" fill="url(#m-${id})" stroke="#0d121c" stroke-width="2"/>
  <!-- twin top intake boxes -->
  <rect x="72" y="30" width="70" height="28" rx="9" fill="url(#m-${id})" stroke="#0d121c" stroke-width="2"/>
  <rect x="178" y="30" width="70" height="28" rx="9" fill="url(#m-${id})" stroke="#0d121c" stroke-width="2"/>
  ${Array.from({ length: 6 }, (_, i) => `<rect x="${78 + i * 10}" y="36" width="4" height="16" fill="#232c3e"/><rect x="${184 + i * 10}" y="36" width="4" height="16" fill="#232c3e"/>`).join('')}
  <path d="M142 44 L158 58 L162 58 L178 44" fill="none" stroke="#8fa0bd" stroke-width="5"/>
  <!-- twin intercoolers -->
  <rect x="62" y="64" width="58" height="16" rx="5" fill="#1d2536" stroke="#0d121c" stroke-width="2"/>
  <rect x="200" y="64" width="58" height="16" rx="5" fill="#1d2536" stroke="#0d121c" stroke-width="2"/>
  <!-- two turbos low -->
  ${turbo(42, 150, 19, id, -1)}${turbo(278, 150, 19, id, 1)}
  <path d="M60 138 C 74 126 84 126 92 130 M260 138 C 246 126 236 126 228 130" fill="none" stroke="#9aa9c4" stroke-width="7" stroke-linecap="round"/>
  <!-- exhaust manifolds -->
  ${header(16, 110, 6, -1, '#c0a0ff', id, 8, 26)}
  ${header(304, 110, 6, 1, '#c0a0ff', id, 8, 26)}
  <!-- pulleys -->
  ${pulley(160, 164, 15, id)}${pulley(186, 168, 9, id)}${pulley(134, 168, 9, id)}
  ${belt([[160, 149], [186, 159], [186, 176], [134, 176], [134, 159]], id, 6)}
  <text x="160" y="189" text-anchor="middle" font-family="Barlow Condensed, sans-serif" font-weight="800" font-size="11" fill="#cfd9f0" letter-spacing="1.5">6.0L TWIN-TURBO V12 · DUAL TOP INTAKES</text>`;
}

function diesel(id) {
  const cv = `fill="url(#c-${id})" stroke="#0d121c" stroke-width="2.5"`;
  return `${defs(id)}
  <ellipse cx="160" cy="174" rx="136" ry="10" fill="#000" opacity=".35"/>
  <!-- tall heavy block -->
  <rect x="38" y="64" width="150" height="94" rx="8" ${cv}/>
  <rect x="44" y="44" width="138" height="30" rx="7" fill="#59647a" stroke="#0d121c" stroke-width="2"/>
  ${bolts(56, 70, 114, 6)}
  ${Array.from({ length: 6 }, (_, i) => `<rect x="${56 + i * 21}" y="32" width="14" height="16" rx="3" fill="#202838"/>`).join('')}
  <!-- vertical exhaust stack -->
  <rect x="176" y="10" width="16" height="90" rx="6" fill="#59647a" stroke="#0d121c" stroke-width="2"/>
  <rect x="173" y="6" width="22" height="10" rx="4" fill="#222a3b"/>
  <ellipse cx="184" cy="8" rx="9" ry="3" fill="#10141d"/>
  <g opacity=".55"><circle cx="194" cy="16" r="8" fill="#2a2d35"/><circle cx="206" cy="8" r="11" fill="#23262d"/><circle cx="222" cy="2" r="9" fill="#2a2d35"/></g>
  <!-- huge turbo -->
  <circle cx="244" cy="118" r="42" fill="url(#t-${id})" stroke="#0d121c" stroke-width="3"/>
  <circle cx="244" cy="118" r="26" fill="#5d6a84" stroke="#10151f" stroke-width="2"/>
  <path d="M244 94 C 268 102 268 136 244 142 C 220 136 224 112 250 116 C 254 124 234 130 230 118 C 230 104 246 100 244 94 Z" fill="#c8d3e6" opacity=".85"/>
  <circle cx="244" cy="118" r="7" fill="#1a2130"/>
  <path d="M188 84 C 204 86 208 100 210 112" fill="none" stroke="#0d121c" stroke-width="14" stroke-linecap="round" opacity=".5"/>
  <path d="M188 84 C 204 86 208 100 210 112" fill="none" stroke="#8e9bb5" stroke-width="10" stroke-linecap="round"/>
  <!-- big intercooler -->
  <rect x="70" y="128" width="110" height="30" rx="5" fill="#1d2536" stroke="#0d121c" stroke-width="2"/>
  ${Array.from({ length: 12 }, (_, i) => `<rect x="${76 + i * 8.5}" y="133" width="3" height="20" fill="#55647f"/>`).join('')}
  <path d="M180 136 C 200 138 208 144 214 150" fill="none" stroke="#7fd6c0" stroke-width="7" stroke-linecap="round"/>
  <!-- fuel rail -->
  <rect x="60" y="118" width="90" height="6" rx="3" fill="#ffb038"/>
  <!-- flywheel/pulley -->
  ${pulley(290, 150, 20, id)}${pulley(290, 108, 12, id)}
  ${belt([[290, 128], [310, 142], [310, 158], [290, 170]], id, 7)}
  <text x="160" y="187" text-anchor="middle" font-family="Barlow Condensed, sans-serif" font-weight="800" font-size="11" fill="#cfd9f0" letter-spacing="1.5">3.0L TURBO DIESEL I6 · HUGE TURBO</text>`;
}

function ev(id) {
  return `${defs(id)}
  <ellipse cx="160" cy="172" rx="140" ry="10" fill="#000" opacity=".35"/>
  <!-- battery pack -->
  <rect x="26" y="134" width="268" height="34" rx="9" fill="#1a2233" stroke="#0d121c" stroke-width="2.5"/>
  ${Array.from({ length: 9 }, (_, i) => `<rect x="${38 + i * 28}" y="141" width="20" height="20" rx="3" fill="#2b7d7c" stroke="#0d121c" stroke-width="1.4"/><rect x="${44 + i * 28}" y="145" width="8" height="3" rx="1.5" fill="#7fd6c0"/>`).join('')}
  <text x="160" y="162" text-anchor="middle" font-family="Barlow Condensed" font-weight="800" font-size="9.5" fill="#bff6ea" letter-spacing="1.4">HIGH-VOLTAGE BATTERY PACK</text>
  <!-- two motors: copper coil housings -->
  ${[84, 228].map((cx, n) => `<g>
    <rect x="${cx - 52}" y="54" width="104" height="72" rx="26" fill="#2c3446" stroke="#0d121c" stroke-width="2.5"/>
    ${Array.from({ length: 7 }, (_, i) => `<rect x="${cx - 46 + i * 14}" y="62" width="8" height="56" rx="4" fill="url(#cu-${id})" stroke="#3a1c0d" stroke-width="1.2"/>`).join('')}
    <circle cx="${cx}" cy="90" r="22" fill="#1a2130" stroke="#59647a" stroke-width="3"/>
    <circle cx="${cx}" cy="90" r="10" fill="url(#m-${id})"/>
    <path d="M${cx - 8} 90 a 8 8 0 1 1 16 0" fill="none" stroke="#ff7a4d" stroke-width="2.5"/>
    <text x="${cx}" y="120" text-anchor="middle" font-family="Barlow Condensed" font-weight="800" font-size="9" fill="#ffb066" letter-spacing="1">${n ? 'REAR MOTOR' : 'FRONT MOTOR'}</text>
  </g>`).join('')}
  <!-- orange HV cables -->
  <path d="M96 126 C 80 140 120 146 148 136" fill="none" stroke="#0d121c" stroke-width="11" stroke-linecap="round" opacity=".55"/>
  <path d="M96 126 C 80 140 120 146 148 136" fill="none" stroke="#ff7a1a" stroke-width="7" stroke-linecap="round"/>
  <path d="M226 126 C 242 140 200 146 172 136" fill="none" stroke="#0d121c" stroke-width="11" stroke-linecap="round" opacity=".55"/>
  <path d="M226 126 C 242 140 200 146 172 136" fill="none" stroke="#ff7a1a" stroke-width="7" stroke-linecap="round"/>
  <path d="M152 54 C 152 30 168 30 168 54" fill="none" stroke="#ff7a1a" stroke-width="7" stroke-linecap="round"/>
  <rect x="140" y="52" width="40" height="28" rx="8" fill="url(#m-${id})" stroke="#0d121c" stroke-width="2"/>
  <rect x="146" y="58" width="28" height="7" rx="3" fill="#1a2130"/><circle cx="150" cy="73" r="3" fill="#5ef2a0"/><circle cx="170" cy="73" r="3" fill="#ffd23f"/>
  <circle cx="160" cy="34" r="6" fill="#ffd23f" stroke="#0d121c" stroke-width="2"/>
  <text x="160" y="188" text-anchor="middle" font-family="Barlow Condensed, sans-serif" font-weight="800" font-size="11" fill="#cfd9f0" letter-spacing="1.5">DUAL-MOTOR EV SWAP · 800V ORANGE CABLES</text>`;
}

const ART = {
  i4_16_na: i4na, i4_20_turbo: i4turbo, rotary_13b: rotary, boxer_25_turbo: boxer,
  i6_30_tt: i6tt, flat6_35_na: flat6, v8_40_na: v8na, v8_62_sc: v8sc,
  v10_50: v10, v12_60_tt: v12tt, diesel_30_turbo: diesel, ev_dual: ev
};

export function engineArt(id) {
  const fn = ART[id] || ART.i4_16_na;
  return `<svg class="engine-art" viewBox="0 0 320 190" role="img" aria-label="Engine cutaway illustration" preserveAspectRatio="xMidYMid meet">${fn(id)}</svg>`;
}

// Family key used by cars whose stock engine borrows a catalogue illustration.
export function engineArtFor(engine) {
  if (!engine) return engineArt('i4_16_na');
  if (engine.artId && ART[engine.artId]) return engineArt(engine.artId);
  if (engine.id && ART[engine.id]) return engineArt(engine.id);
  const bySound = { i4: 'i4_16_na', boxer: 'boxer_25_turbo', rotary: 'rotary_13b', i6: engine.induction === 'na' ? 'flat6_35_na' : 'i6_30_tt', flat6: 'flat6_35_na', v8: engine.induction === 'supercharged' ? 'v8_62_sc' : 'v8_40_na', v8sc: 'v8_62_sc', v10: 'v10_50', v12: 'v12_60_tt', diesel: 'diesel_30_turbo', ev: 'ev_dual' };
  return engineArt(bySound[engine.sound] || 'i4_16_na');
}
