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
  // tavola rotonda: tovaglia che ricade a pieghe, piatti, posate, calici e due candele
  // sedie: due dietro il tavolo, una per lato di profilo
  '<path d="M80 70 L80 40 C80 36 108 36 108 40 L108 70" fill="#FBF7EF"/><path d="M80 48 L108 48 M89 48 L89 70 M99 48 L99 70" stroke-width="1.6"/><path d="M212 70 L212 40 C212 36 240 36 240 40 L240 70" fill="#FBF7EF"/><path d="M212 48 L240 48 M221 48 L221 70 M231 48 L231 70" stroke-width="1.6"/>' +
  '<path d="M14 56 L19 56 L19 94 L40 94 L40 100 L14 100 Z" fill="#FBF7EF"/><path d="M15 100 L15 124 M38 100 L38 124 M15 114 L38 114" /><path d="M14 66 L19 66 M14 78 L19 78" stroke-width="1.4"/><path d="M306 56 L301 56 L301 94 L280 94 L280 100 L306 100 Z" fill="#FBF7EF"/><path d="M305 100 L305 124 M282 100 L282 124 M305 114 L282 114" /><path d="M306 66 L301 66 M306 78 L301 78" stroke-width="1.4"/>' +
  '<path d="M50 74 C46 90 44 104 44 116  Q57.0 126 70 118 Q83.0 121 96 116 Q109.0 126 122 118 Q135.0 121 148 116 Q161.0 126 174 118 Q187.0 121 200 116 Q213.0 126 226 118 Q239.0 121 252 116 L276 116 C276 104 274 90 270 74 Z" fill="#FBF7EF"/>' +
  '<path d="M90 86 C88 98 86 108 84 120 M128 89 C127 100 127 110 126 122 M192 89 C193 100 193 110 194 122 M230 86 C232 98 234 108 236 120" stroke-width="1.6"/>' +
  '<ellipse cx="160" cy="74" rx="110" ry="16" fill="#F3ECDF"/>' +
  // piatti con forchetta e coltello tutto intorno
  '<ellipse cx="76" cy="74" rx="11.7" ry="3.6"/><ellipse cx="76" cy="74" rx="6.4" ry="2.0" stroke-width="1.2"/><path d="M60.3 71.3 L59.3 77.6 M91.7 71.3 L92.7 77.6" stroke-width="1.6"/><ellipse cx="244" cy="74" rx="11.7" ry="3.6"/><ellipse cx="244" cy="74" rx="6.4" ry="2.0" stroke-width="1.2"/><path d="M228.3 71.3 L227.3 77.6 M259.7 71.3 L260.7 77.6" stroke-width="1.6"/><ellipse cx="118" cy="85" rx="13.0" ry="4.0"/><ellipse cx="118" cy="85" rx="7.2" ry="2.2" stroke-width="1.2"/><path d="M101.0 82.0 L100.0 89.0 M135.0 82.0 L136.0 89.0" stroke-width="1.6"/><ellipse cx="202" cy="85" rx="13.0" ry="4.0"/><ellipse cx="202" cy="85" rx="7.2" ry="2.2" stroke-width="1.2"/><path d="M185.0 82.0 L184.0 89.0 M219.0 82.0 L220.0 89.0" stroke-width="1.6"/><ellipse cx="160" cy="89" rx="13.7" ry="4.2"/><ellipse cx="160" cy="89" rx="7.5" ry="2.3" stroke-width="1.2"/><path d="M142.3 85.8 L141.3 93.2 M177.7 85.8 L178.7 93.2" stroke-width="1.6"/><ellipse cx="112" cy="64" rx="9.8" ry="3.0"/><ellipse cx="112" cy="64" rx="5.4" ry="1.7" stroke-width="1.2"/><path d="M98.2 61.8 L97.2 67.0 M125.8 61.8 L126.8 67.0" stroke-width="1.6"/><ellipse cx="208" cy="64" rx="9.8" ry="3.0"/><ellipse cx="208" cy="64" rx="5.4" ry="1.7" stroke-width="1.2"/><path d="M194.2 61.8 L193.2 67.0 M221.8 61.8 L222.8 67.0" stroke-width="1.6"/>' +
  // al centro: vaso di fiori tra due candele
  '<path d="M160 48 C152 43 144 36 144 30 M160 48 C157 38 154 26 154 20 M160 48 C164 37 167 24 167 18 M160 48 C169 42 178 35 178 29 M160 48 C160 44 161 39 161 33" stroke-width="1.6"/>' +
  '<path d="M150 40 C144 38 142 44 150 46 Z M171 38 C178 36 180 42 171 45 Z" fill="#1E2B5E" stroke-width="1"/>' +
  `<g fill="${VINO}" stroke="${VINO}" stroke-width="1"><circle cx="144.0" cy="26.5" r="3.2"/><circle cx="147.3" cy="28.9" r="3.2"/><circle cx="146.1" cy="32.8" r="3.2"/><circle cx="141.9" cy="32.8" r="3.2"/><circle cx="140.7" cy="28.9" r="3.2"/></g><circle cx="144" cy="30" r="1.9" fill="#F3ECDF" stroke="#F3ECDF"/><g fill="${VINO}" stroke="${VINO}" stroke-width="1"><circle cx="154.0" cy="16.5" r="3.2"/><circle cx="157.3" cy="18.9" r="3.2"/><circle cx="156.1" cy="22.8" r="3.2"/><circle cx="151.9" cy="22.8" r="3.2"/><circle cx="150.7" cy="18.9" r="3.2"/></g><circle cx="154" cy="20" r="1.9" fill="#F3ECDF" stroke="#F3ECDF"/><g fill="${VINO}" stroke="${VINO}" stroke-width="1"><circle cx="167.0" cy="14.5" r="3.2"/><circle cx="170.3" cy="16.9" r="3.2"/><circle cx="169.1" cy="20.8" r="3.2"/><circle cx="164.9" cy="20.8" r="3.2"/><circle cx="163.7" cy="16.9" r="3.2"/></g><circle cx="167" cy="18" r="1.9" fill="#F3ECDF" stroke="#F3ECDF"/><g fill="${VINO}" stroke="${VINO}" stroke-width="1"><circle cx="178.0" cy="25.5" r="3.2"/><circle cx="181.3" cy="27.9" r="3.2"/><circle cx="180.1" cy="31.8" r="3.2"/><circle cx="175.9" cy="31.8" r="3.2"/><circle cx="174.7" cy="27.9" r="3.2"/></g><circle cx="178" cy="29" r="1.9" fill="#F3ECDF" stroke="#F3ECDF"/><g fill="${VINO}" stroke="${VINO}" stroke-width="1"><circle cx="161.0" cy="29.5" r="3.2"/><circle cx="164.3" cy="31.9" r="3.2"/><circle cx="163.1" cy="35.8" r="3.2"/><circle cx="158.9" cy="35.8" r="3.2"/><circle cx="157.7" cy="31.9" r="3.2"/></g><circle cx="161" cy="33" r="1.9" fill="#F3ECDF" stroke="#F3ECDF"/>` +
  '<path d="M150 72 C142 62 145 54 154 52 L154 47 C154 45 166 45 166 47 L166 52 C175 54 178 62 170 72 Z" fill="#FBF7EF"/><path d="M148 62 C156 65 164 65 172 62" stroke="#A3262F" stroke-width="1.6"/>' +
  '<path d="M128 72 L128 42 M133 72 L133 42 M128 42 L133 42 M124 73 C126 70 135 70 137 73 M187 72 L187 42 M192 72 L192 42 M187 42 L192 42 M183 73 C185 70 194 70 196 73"/>' +
  `<path d="M130.5 38 C127 33 130 28 130.5 24 C132 29 135 33 130.5 38 Z M189.5 38 C186 33 189 28 189.5 24 C191 29 194 33 189.5 38 Z" fill="${VINO}" stroke="${VINO}" stroke-width="1.2"/>` +
  stella(44, 26, 9) + stella(276, 22, 8) + stella(96, 12, 6) + stella(224, 10, 6) + scintilla(64, 46, 9) + scintilla(258, 46, 9) + stella(208, 22, 5) + stella(112, 22, 5),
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
