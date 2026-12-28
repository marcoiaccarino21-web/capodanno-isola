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

const bottiglia = svg('m3', 320, 130,
  // bottiglia sdraiata che versa nel calice
  `<g transform="translate(34 4) rotate(14) scale(.9)">` + scarabocchio('b1', 'M10 14 L96 14 C108 14 116 22 126 28 L126 48 C116 54 108 62 96 62 L10 62 C4 62 0 60 0 54 L0 22 C0 16 4 14 10 14 Z', INK) +
  `<path d="M0 22 C0 16 4 14 10 14 L96 14 C108 14 116 22 126 28 L150 32 L156 32 L156 44 L150 44 L126 48 C116 54 108 62 96 62 L10 62 C4 62 0 60 0 54 Z"/>` +
  `<path d="M24 24 L80 24 L80 52 L24 52 Z" fill="#F3ECDF"/><path d="M32 32 L72 32 M32 40 L64 40 M32 46 L50 46" stroke="${VINO}"/></g>` +
  `<path d="M168 62 C182 62 194 70 200 84" stroke="${VINO}" stroke-width="3"/>` +
  calice(208, 66, 0, true, 'v3', .7) + stella(278, 30, 9) + scintilla(262, 96, 11) + stella(30, 104, 7),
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
  // carte a ventaglio, un dado, una mano
  '<g transform="translate(150 118)">' +
  [-30, -10, 10, 30].map((r, i) => `<g transform="rotate(${r})"><path d="M-26 -96 L26 -96 C30 -96 32 -94 32 -90 L32 -6 C32 -2 30 0 26 0 L-26 0 C-30 0 -32 -2 -32 -6 L-32 -90 C-32 -94 -30 -96 -26 -96 Z" fill="#F3ECDF"/>` +
    (i % 2 ? `<path d="M-6 -58 C-14 -70 -2 -76 0 -66 C2 -76 14 -70 6 -58 L0 -50 Z" stroke="${VINO}" fill="${VINO}"/>` : `<path d="M0 -70 L10 -56 L0 -42 L-10 -56 Z" stroke="${VINO}"/>`) + `</g>`).join('') + '</g>' +
  '<path d="M240 70 L270 62 L278 92 L248 100 Z"/><path d="M240 70 L252 58 L282 50 L270 62 M282 50 L290 80 L278 92"/>' +
  '<circle cx="252" cy="78" r="2.5" fill="' + INK + '"/><circle cx="264" cy="84" r="2.5" fill="' + INK + '"/>' +
  stella(52, 40, 10) + scintilla(60, 96, 12) + stella(296, 28, 7),
  'Carte da gioco e un dado');

const premio = svg('m6', 320, 130,
  // busta aperta con stelle che escono
  '<path d="M100 60 L220 60 L220 124 L100 124 Z"/><path d="M100 60 L160 98 L220 60"/><path d="M100 124 L148 90 M220 124 L172 90"/>' +
  scarabocchio('p1', 'M150 104 C150 96 170 96 170 104 C170 112 150 112 150 104 Z') +
  stella(130, 34, 11) + stella(170, 18, 9) + stella(200, 40, 12) + scintilla(62, 50, 14) + scintilla(262, 70, 12) + stella(48, 104, 6) + stella(280, 112, 7),
  'Una busta con le stelle');

export const DISEGNI = { chi: brindisi, squadra: tavola, giallo: bottiglia, indagine: lente, oscar: premio, giochi: carte, regia: lente };
