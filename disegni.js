// Disegni a tratto per le intestazioni: linee d'inchiostro un po' storte, rosso vino pieno.
// Il filtro "mano" fa tremare le linee come se fossero fatte a penna.
const INK = '#1E2B5E', VINO = '#A3262F';
const filtro = id => `<filter id="${id}" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency=".022" numOctaves="2" seed="7"/><feDisplacementMap in="SourceGraphic" scale="2.4"/></filter>`;
const svg = (id, w, hgt, body, label) =>
  `<svg class="disegno" viewBox="0 0 ${w} ${hgt}" role="img" aria-label="${label}" xmlns="http://www.w3.org/2000/svg"><defs>${filtro(id)}</defs>` +
  `<g filter="url(#${id})" fill="none" stroke="${INK}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">${body}</g></svg>`;

// riempimento a scarabocchio: righe fitte oblique dentro un tracciato
const scarabocchio = (id, d, colore = VINO) => `<path d="${d}" fill="${colore}" stroke="${colore}" stroke-width="1.5"/>`;

// stellina a quattro raggi e scintille
const stella = (x, y, r) => `<path d="M${x} ${y - r} L${x + r * .28} ${y - r * .28} L${x + r} ${y} L${x + r * .28} ${y + r * .28} L${x} ${y + r} L${x - r * .28} ${y + r * .28} L${x - r} ${y} L${x - r * .28} ${y - r * .28} Z"/>`;
const scintilla = (x, y, r) => Array.from({ length: 8 }, (_, i) => { const a = i * Math.PI / 4, r0 = r * .3; return `<path d="M${(x + Math.cos(a) * r0).toFixed(1)} ${(y + Math.sin(a) * r0).toFixed(1)} L${(x + Math.cos(a) * r).toFixed(1)} ${(y + Math.sin(a) * r).toFixed(1)}"/>`; }).join('');

// calice inclinato: coppa, stelo, piede; vino rosso dentro
function calice(x, y, rot, pieno = true, id = 'c', sc = 1) {
  const coppa = 'M-22 0 C-24 26 -14 44 0 46 C14 44 24 26 22 0 Z';
  const vino = 'M-23 18 C-20 34 -12 44 0 45 C12 44 20 34 23 18 C10 22 -10 14 -23 18 Z';
  return `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${sc})">` + (pieno ? scarabocchio(id, vino) : '') +
    `<path d="${coppa}"/><path d="M0 46 L0 84"/><path d="M-16 88 C-8 83 8 83 16 88"/></g>`;
}

const brindisi = svg('m1', 320, 130,
  calice(122, 26, -16, true, 'v1') + calice(198, 26, 16, true, 'v2') +
  '<path d="M150 14 L155 5 M160 12 L160 1 M170 14 L165 5"/>' +
  stella(70, 40, 11) + stella(258, 30, 9) + stella(40, 92, 6) + scintilla(282, 88, 14) + scintilla(92, 104, 9),
  'Due calici che brindano');

const tavola = svg('m2', 320, 130,
  // tavola rotonda con tovaglia e fiocco
  '<path d="M44 74 C60 56 260 56 276 74 C260 92 60 92 44 74 Z"/>' +
  '<path d="M44 74 C42 92 40 108 36 124 M276 74 C278 92 280 108 284 124 M36 124 C100 130 220 130 284 124"/>' +
  '<path d="M110 90 C108 104 106 116 104 128 M210 90 C212 104 214 116 216 128"/>' +
  '<path d="M160 96 C148 86 136 98 160 100 C184 98 172 86 160 96 Z M156 100 C150 110 146 118 142 126 M164 100 C170 110 174 118 178 126" stroke="' + VINO + '"/>' +
  // piatti e calici
  '<ellipse cx="100" cy="72" rx="20" ry="6"/><ellipse cx="220" cy="72" rx="20" ry="6"/><ellipse cx="160" cy="80" rx="22" ry="6"/>' +
  '<path d="M134 46 C134 58 146 58 146 46 Z M140 57 L140 70 M134 71 L146 71"/>' +
  '<path d="M176 46 C176 58 188 58 188 46 Z M182 57 L182 70 M176 71 L188 71"/>' +
  // candele
  '<path d="M70 66 L70 30 M76 66 L76 30 M70 30 L76 30 M73 26 C70 20 73 14 73 14 C73 14 77 20 73 26" />' +
  '<path d="M244 66 L244 24 M250 66 L250 24 M244 24 L250 24 M247 20 C244 14 247 8 247 8 C247 8 251 14 247 20"/>',
  'Una tavola apparecchiata');

const bottiglia = svg('m3', 320, 136,
  // bottiglia inclinata col collo in giù, il vino cade nel calice
  `<g transform="translate(66 14) rotate(26) scale(.82)">` +
  `<path d="M0 -14 C0 -18 3 -20 8 -20 L92 -20 C104 -20 112 -14 120 -8 C126 -5 132 -5 140 -5 L150 -5 L150 5 L140 5 C132 5 126 5 120 8 C112 14 104 20 92 20 L8 20 C3 20 0 18 0 14 Z" fill="${INK}"/>` +
  `<path d="M150 -7 L156 -7 L156 7 L150 7 Z" fill="${INK}"/>` +
  `<path d="M30 -20 L70 -20 L70 20 L30 20 Z" fill="#F3ECDF" stroke="#F3ECDF" stroke-width="1"/><path d="M30 -20 L30 20 M70 -20 L70 20" stroke-width="2"/><path d="M41 -12 L41 12 M50 -12 L50 12 M59 -8 L59 8" stroke="${VINO}" stroke-width="2.6"/></g>` +
  `<path d="M180 72 C184 78 187 84 188 94" stroke="${VINO}" stroke-width="3.2"/>` +
  calice(192, 82, 0, true, "v3", .6) + stella(282, 34, 9) + scintilla(268, 104, 11) + stella(40, 96, 7) + stella(232, 22, 6),
'Una bottiglia che versa il vino in un calice');

const lente = svg('m4', 320, 130,
  // lente d'ingrandimento sopra un biglietto, un'impronta, una chiave
  '<path d="M60 40 L170 30 L178 104 L68 114 Z"/><path d="M80 56 L150 50 M82 70 L156 64 M84 84 L132 80"/>' +
  '<circle cx="214" cy="62" r="34"/><circle cx="214" cy="62" r="27" stroke-width="1.4"/><path d="M238 88 L276 120" stroke-width="8"/>' +
  scarabocchio('l1', 'M196 48 C204 40 222 40 228 50 C214 46 204 48 196 56 Z') +
  '<path d="M270 30 C262 30 262 42 270 42 C278 42 278 30 270 30 Z M270 42 L270 70 M270 54 L278 54 M270 62 L276 62"/>' +
  stella(36, 30, 8) + stella(296, 96, 7),
  'Una lente su un biglietto');

const carte = svg('m5', 320, 130,
  // tre carte a ventaglio (l'asso di cuori davanti) e un dado in prospettiva
  (() => {
    const carta = (r, fronte) => `<g transform="rotate(${r} 0 40)">` +
      `<path d="M-30 -100 L30 -100 C34 -100 36 -98 36 -94 L36 -6 C36 -2 34 0 30 0 L-30 0 C-34 0 -36 -2 -36 -6 L-36 -94 C-36 -98 -34 -100 -30 -100 Z" fill="#F3ECDF"/>` +
      (fronte
        ? `<path d="M0 -42 C-16 -54 -16 -72 -4 -72 C-1 -72 0 -69 0 -66 C0 -69 1 -72 4 -72 C16 -72 16 -54 0 -42 Z" fill="${VINO}" stroke="${VINO}"/>` +
          `<path d="M-28 -78 L-24 -92 L-20 -78 M-27 -82 L-21 -82" stroke="${VINO}" stroke-width="2"/>`
        : `<path d="M-26 -90 L26 -90 L26 -10 L-26 -10 Z" stroke-width="1.6"/><path d="M0 -66 L12 -50 L0 -34 L-12 -50 Z" fill="${VINO}" stroke="${VINO}" stroke-width="1.4"/>`) + `</g>`;
    return `<g transform="translate(146 112) scale(.9)">${carta(-24, false)}${carta(-6, false)}${carta(14, true)}</g>`;
  })() +
  // dado: faccia sopra, sinistra, destra
  '<path d="M262 50 L286 62 L262 74 L238 62 Z" fill="#F3ECDF"/><path d="M238 62 L262 74 L262 104 L238 92 Z" fill="#F3ECDF"/><path d="M262 74 L286 62 L286 92 L262 104 Z" fill="#E9DFCC"/>' +
  `<ellipse cx="262" cy="62" rx="4" ry="2.4" fill="${VINO}" stroke="${VINO}"/>` +
  `<circle cx="245" cy="76" r="2.6" fill="${INK}"/><circle cx="255" cy="91" r="2.6" fill="${INK}"/>` +
  `<circle cx="280" cy="72" r="2.6" fill="${INK}"/><circle cx="274" cy="83" r="2.6" fill="${INK}"/><circle cx="268" cy="94" r="2.6" fill="${INK}"/>` +
  stella(50, 40, 10) + scintilla(56, 96, 12) + stella(298, 26, 7),
'Carte da gioco e un dado');

const premio = svg('m6', 320, 130,
  // busta chiusa: lembo di sopra a punta, lembi di sotto, sigillo di ceralacca sulla punta
  '<path d="M96 58 L224 58 L224 124 L96 124 Z" fill="#FBF7EF"/>' +
  '<path d="M96 124 L150 90 M224 124 L170 90"/>' +
  '<path d="M96 58 L160 96 L224 58" fill="#F3ECDF"/>' +
  `<path d="M177.0 96.0 L178.2 98.4 L177.8 100.8 L175.7 102.5 L173.5 103.8 L172.4 105.5 L172.0 108.0 L171.2 110.6 L169.2 111.9 L166.5 111.7 L164.0 111.1 L162.0 111.5 L160.0 113.0 L157.6 114.2 L155.2 113.8 L153.5 111.7 L152.2 109.5 L150.5 108.4 L148.0 108.0 L145.4 107.2 L144.1 105.2 L144.3 102.5 L144.9 100.0 L144.5 98.0 L143.0 96.0 L141.8 93.6 L142.2 91.2 L144.3 89.5 L146.5 88.2 L147.6 86.5 L148.0 84.0 L148.8 81.4 L150.8 80.1 L153.5 80.3 L156.0 80.9 L158.0 80.5 L160.0 79.0 L162.4 77.8 L164.8 78.2 L166.5 80.3 L167.8 82.5 L169.5 83.6 L172.0 84.0 L174.6 84.8 L175.9 86.8 L175.7 89.5 L175.1 92.0 L175.5 94.0 Z" fill="${VINO}" stroke="${VINO}"/>` +
  `<circle cx="160" cy="96" r="11.5" stroke="#F3ECDF" stroke-width="1.4"/>` +
  `<path d="M160.0 89.0 L161.8 93.6 L166.7 93.8 L162.9 96.9 L164.1 101.7 L160.0 99.0 L155.9 101.7 L157.1 96.9 L153.3 93.8 L158.2 93.6 Z" fill="#F3ECDF" stroke="#F3ECDF" stroke-width="1"/>` +
  stella(128, 30, 11) + stella(168, 16, 9) + stella(200, 34, 12) + scintilla(64, 52, 14) + scintilla(262, 72, 12) + stella(50, 104, 6) + stella(278, 114, 7),
'Una busta con le stelle');

export const DISEGNI = { chi: brindisi, squadra: tavola, giallo: bottiglia, indagine: lente, oscar: premio, giochi: carte, regia: lente };
