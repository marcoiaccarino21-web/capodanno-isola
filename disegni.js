// Disegni a tratto per le intestazioni: inchiostro blu, rosso vino pieno, carta crema.
// Stessa regola per tutti: linee nette, luce da sinistra in alto, ombre portate verso destra.
const INK = '#1E2B5E', VINO = '#A3262F', VINO2 = '#7E1A22';
const CARTA = '#FBF7EF', CARTA2 = '#F3ECDF', OMBRA = '#E0D3BC', OMBRA2 = '#D3C4A8';
const svg = (id, w, hgt, body, label) =>
  `<svg class="disegno" viewBox="0 0 ${w} ${hgt}" role="img" aria-label="${label}" xmlns="http://www.w3.org/2000/svg">` +
  `<g fill="none" stroke="${INK}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">${body}</g></svg>`;

// riempimento pieno dentro un tracciato
const scarabocchio = (id, d, colore = VINO) => `<path d="${d}" fill="${colore}" stroke="${colore}" stroke-width="1.5"/>`;

// stellina a quattro raggi e scintille
const stella = (x, y, r) => `<path d="M${x} ${y - r} L${x + r * .28} ${y - r * .28} L${x + r} ${y} L${x + r * .28} ${y + r * .28} L${x} ${y + r} L${x - r * .28} ${y + r * .28} L${x - r} ${y} L${x - r * .28} ${y - r * .28} Z"/>`;
const scintilla = (x, y, r) => Array.from({ length: 8 }, (_, i) => { const a = i * Math.PI / 4, r0 = r * .3; return `<path d="M${(x + Math.cos(a) * r0).toFixed(1)} ${(y + Math.sin(a) * r0).toFixed(1)} L${(x + Math.cos(a) * r).toFixed(1)} ${(y + Math.sin(a) * r).toFixed(1)}"/>`; }).join('');

// calice semplice (usato dalla tavola, che resta com'è)
function calice(x, y, rot, pieno = true, id = 'c', sc = 1) {
  const coppa = 'M-22 0 C-24 26 -14 44 0 46 C14 44 24 26 22 0 Z';
  const vino = 'M-23 18 C-20 34 -12 44 0 45 C12 44 20 34 23 18 C10 22 -10 14 -23 18 Z';
  return `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${sc})">` + (pieno ? scarabocchio(id, vino) : '') +
    `<path d="${coppa}"/><path d="M0 46 L0 80 C0 82 -4 83 -8 83.4 M0 80 C0 82 4 83 8 83.4"/>` +
    // piede a disco con lo spessore
    `<path d="M-17 86 C-17 83.4 -9 82.4 0 82.4 C9 82.4 17 83.4 17 86 C17 88.8 9 90 0 90 C-9 90 -17 88.8 -17 86 Z" fill="${CARTA}"/></g>`;
}

// calice «vero»: coppa a tulipano con bocca ellittica, vino con la superficie sempre orizzontale
// anche quando il bicchiere è inclinato, riflesso sul vetro, stelo e piede.
// (x, y) = centro della bocca; livello = quota del vino nel disegno (non nel bicchiere)
function bicchiere(id, x, y, rot, sc, livello) {
  const T = `translate(${x} ${y}) rotate(${rot}) scale(${sc})`;
  const coppa = 'M-20 0 C-22 20 -14 39 0 41 C14 39 22 20 20 0 Z';
  return `<defs><clipPath id="${id}"><path transform="${T}" d="${coppa}"/></clipPath></defs>` +
    `<path transform="${T}" d="${coppa}" fill="${CARTA}" stroke="none"/>` +
    `<g clip-path="url(#${id})" stroke="none"><rect x="${x - 60}" y="${livello}" width="120" height="80" fill="${VINO}"/>` +
    `<rect x="${x - 60}" y="${livello}" width="120" height="${(2.2 * sc).toFixed(1)}" fill="${VINO2}"/>` +
    // ombra del vetro sul lato destro (luce da sinistra)
    `<path transform="${T}" d="M9 2 C16 3 19 6 20 0 C22 20 14 39 0 41 C10 34 13 18 9 2 Z" fill="${INK}" opacity=".12"/></g>` +
    `<g transform="${T}">` +
    // riflessi: una lama lunga e affusolata a sinistra, una più corta e tenue a destra, un punto di luce sul bordo
    `<path d="M-16 6 C-17.6 15 -15 25.4 -8.4 32.6 C-12 25.4 -13.2 15.6 -12.6 6.2 Z" fill="${CARTA}" stroke="none" opacity=".9"/>` +
    `<path d="M13.6 9 C14.4 13 14.2 17.4 13 21.4 C13.2 17.4 13 13 12.4 9.4 Z" fill="${CARTA}" stroke="none" opacity=".55"/>` +
    `<circle cx="-12.2" cy="3.2" r="1.1" fill="${CARTA}" stroke="none"/>` +
    `<path d="${coppa}"/><ellipse cx="0" cy="0" rx="20" ry="3.6" fill="${CARTA}" fill-opacity=".55" stroke-width="1.8"/>` +
    // stelo che si allarga in basso e piede a disco con lo spessore, ombreggiato a destra
    `<path d="M-1.6 41.5 C-1.3 50 -1.2 66 -1.4 74 C-1.6 77 -5 78.4 -10 79.2 L10 79.2 C5 78.4 1.6 77 1.4 74 C1.2 66 1.3 50 1.6 41.5 Z" fill="${CARTA}" stroke-width="1.8"/>` +
    `<path d="M-15 80.6 C-15 78.4 -8 77.4 0 77.4 C8 77.4 15 78.4 15 80.6 L15 81.8 C15 84 8 85 0 85 C-8 85 -15 84 -15 81.8 Z" fill="${CARTA}" stroke-width="1.9"/>` +
    `<path d="M4 78 C10 78.3 14 79.2 14.2 80.8 C11 82 7 82.4 3 82.4 Z" fill="${OMBRA}" stroke="none"/>` +
    `<path d="M-15 80.6 C-15 82.6 -8 83.6 0 83.6 C8 83.6 15 82.6 15 80.6" stroke-width="1.3"/></g>`;
}

// ombra portata del calice: la stessa sagoma spostata in basso a destra
const ombraBicchiere = (x, y, rot, sc, dx = 5, dy = 4) =>
  `<g transform="translate(${dx} ${dy}) translate(${x} ${y}) rotate(${rot}) scale(${sc})" fill="${OMBRA}" stroke="none">` +
  `<path d="M-20 0 C-22 20 -14 39 0 41 C14 39 22 20 20 0 Z"/><path d="M-2 40 L2 40 L1.6 76 C5 78.4 10 79.2 15 80.6 L15 81.8 C15 84 8 85 0 85 C-8 85 -15 84 -15 81.8 L-15 80.6 C-10 79.2 -5 78.4 -1.6 76 Z"/></g>`;

const brindisi = svg('m1', 320, 132,
  // due calici che si toccano sul bordo: il vino resta in piano, il vetro si inclina
  ombraBicchiere(137, 34, 15, 1) + ombraBicchiere(183, 34, -15, 1) + bicchiere('cb1', 137, 34, 15, 1, 55) + bicchiere('cb2', 183, 34, -15, 1, 55) +
  // tintinnio
  '<path d="M152 17 L148 9 M160 14 L160 4 M168 17 L172 9" stroke-width="2"/>' +
  stella(70, 40, 11) + stella(256, 34, 9) + stella(36, 96, 6) + scintilla(278, 92, 13) + scintilla(66, 112, 8),
  'Due calici che brindano');

const bottiglia = svg('m3', 320, 150,
  // bottiglia di vetro scuro inclinata: spalla, collo con capsula, etichetta; il vino scende nel calice
  `<path transform="translate(36 36) rotate(22) scale(.7)" d="M4 -19 L94 -19 C110 -19 116 -7 132 -6.5 L160 -6.5 L160 6.5 L132 6.5 C116 7 110 19 94 19 L4 19 C1 19 0 16 0 12 L0 -12 C0 -16 1 -19 4 -19 Z M160 -8.5 L165 -8.5 L165 8.5 L160 8.5 Z" fill="${OMBRA}" stroke="none"/>` +
  `<g transform="translate(30 30) rotate(22) scale(.7)">` +
  `<path d="M4 -19 L94 -19 C110 -19 116 -7 132 -6.5 L160 -6.5 L160 6.5 L132 6.5 C116 7 110 19 94 19 L4 19 C1 19 0 16 0 12 L0 -12 C0 -16 1 -19 4 -19 Z" fill="${INK}"/>` +
  // riflesso lungo il vetro in alto (luce da sinistra in alto)
  `<path d="M8 -13 L88 -13 C100 -13 108 -9 114 -5 M126 -3 L156 -3" stroke="${CARTA}" stroke-width="2.4" opacity=".45"/>` +
  // capsula rosso vino sul collo, anello della bocca
  `<path d="M138 -7.5 L160 -7.5 L160 7.5 L138 7.5 Z" fill="${VINO}" stroke="${VINO2}" stroke-width="1.6"/><path d="M144 -7.5 L144 7.5" stroke="${VINO2}" stroke-width="1.2"/>` +
  `<path d="M160 -8.5 L165 -8.5 L165 8.5 L160 8.5 Z" fill="${INK}" stroke-width="1.6"/>` +
  // etichetta che fascia tutta la bottiglia: cornice sottile, stemmino, righe di scritta, ombra in basso dove il vetro gira
  `<path d="M26 -19 L74 -19 L74 19 L26 19 Z" fill="${CARTA}" stroke="${CARTA}" stroke-width="1"/>` +
  `<path d="M26 11 L74 11 L74 19 L26 19 Z" fill="${OMBRA}" stroke="none"/>` +
  `<path d="M30 -15 L70 -15 L70 15 L30 15 Z" stroke="${VINO}" stroke-width="1.2"/>` +
  // scritte come su una bottiglia vera: dritte quando è in piedi, quindi di traverso rispetto all'asse
  `<circle cx="60" cy="0" r="4.5" stroke="${VINO}" stroke-width="1.4"/><path d="M58 0 L62 0 M60 -2 L60 2" stroke="${VINO}" stroke-width="1.2"/>` +
  `<path d="M48 -11 L48 11 M41 -8 L41 8 M35 -5 L35 5" stroke="${INK}" stroke-width="1.6"/></g>` +
  // filo di vino: esce dal labbro della bocca nella direzione del collo, cade ad arco e si assottiglia
  `<path d="M136.8 72.2 C142 74.2 149.4 84 150.1 107.6 L152.4 107.6 C151.6 86.4 143.4 77.4 137.8 75.8 Z" fill="${VINO}" stroke="none"/>` +
  `<path d="M139.2 73.6 C143 75.4 147 80 148.6 88" stroke="${CARTA}" stroke-width=".7" opacity=".55"/>` +
  ombraBicchiere(156, 96, 0, .6, 4, 3) + bicchiere('cg1', 156, 96, 0, .6, 107) +
  // il filo si vede anche attraverso il vetro, fino al vino; dove entra un anello si allarga
  `<path d="M149.7 96.6 C150 100 150.1 104 150.1 107.6 L152.4 107.6 C152.3 104 152.1 100 151.9 96.6 Z" fill="${VINO}" stroke="none" opacity=".85"/>` +
  `<ellipse cx="151.2" cy="107.8" rx="5" ry="1.1" stroke="${VINO2}" stroke-width=".6" opacity=".7"/>` +
  // ombra del calice verso destra (luce da sinistra)
  `<path d="M160 146.6 C172 144.8 188 144.8 195 146.2 C188 148.4 172 148.6 160 147.6 Z" fill="${OMBRA}" stroke="none"/>` +
  stella(272, 40, 9) + scintilla(282, 100, 11) + stella(64, 116, 7) + stella(214, 24, 6) + stella(20, 80, 6),
'Una bottiglia che versa il vino in un calice');

const premio = svg('m6', 320, 132,
  // busta vista dal retro, un po' girata: lembi laterali e di sotto, lembo di sopra chiuso dal sigillo
  '<g transform="rotate(-4 160 90)">' +
  // ombra portata sul piano, verso destra in basso
  `<path d="M101 64 L229 64 L229 129 L101 129 Z" fill="${OMBRA}" stroke="none"/>` +
  `<path d="M96 58 L224 58 L224 124 L96 124 Z" fill="${CARTA}"/>` +
  // lembo destro e lembo di sotto un filo più scuri (luce da sinistra)
  `<path d="M224 58 L170 94 L224 124 Z" fill="${CARTA2}" stroke="none"/>` +
  `<path d="M96 124 L150 92 L170 92 L224 124 Z" fill="${OMBRA}" stroke="none" opacity=".55"/>` +
  '<path d="M96 124 L151 91 M224 124 L169 91" stroke-width="2"/>' +
  // ombra sotto il lembo di sopra
  `<path d="M98 59 L160 99.5 L222 59 L160 96 Z" fill="${OMBRA2}" stroke="none"/>` +
  `<path d="M96 58 L160 96 L224 58 Z" fill="${CARTA2}"/>` +
  `<path d="M96 124 L96 58 L224 58 L224 124 Z"/>` +
  // sigillo di ceralacca: bordo colato, ombra a destra, rilievo con stella
  `<path d="M163 108 C167 107 172 110 173.5 113.5 C172 112 168 111.5 166 112 Z" fill="${OMBRA2}" stroke="none"/>` +
  `<path d="M177.0 96.0 L178.2 98.4 L177.8 100.8 L175.7 102.5 L173.5 103.8 L172.4 105.5 L172.0 108.0 L171.2 110.6 L169.2 111.9 L166.5 111.7 L164.0 111.1 L162.0 111.5 L160.0 113.0 L157.6 114.2 L155.2 113.8 L153.5 111.7 L152.2 109.5 L150.5 108.4 L148.0 108.0 L145.4 107.2 L144.1 105.2 L144.3 102.5 L144.9 100.0 L144.5 98.0 L143.0 96.0 L141.8 93.6 L142.2 91.2 L144.3 89.5 L146.5 88.2 L147.6 86.5 L148.0 84.0 L148.8 81.4 L150.8 80.1 L153.5 80.3 L156.0 80.9 L158.0 80.5 L160.0 79.0 L162.4 77.8 L164.8 78.2 L166.5 80.3 L167.8 82.5 L169.5 83.6 L172.0 84.0 L174.6 84.8 L175.9 86.8 L175.7 89.5 L175.1 92.0 L175.5 94.0 Z" fill="${VINO}" stroke="${VINO2}" stroke-width="1.6"/>` +
  `<path d="M171 89 C175 95 173 104 166 107.5 C163 108.6 158 109 154 107.5 C162 106 170 100 171 89 Z" fill="${VINO2}" stroke="none"/>` +
  `<circle cx="160" cy="96" r="11.5" stroke="#E9B9B0" stroke-width="1.4"/>` +
  `<path d="M151.5 90 C153 87.5 156 86 159 86" stroke="#F0C9C0" stroke-width="1.6"/>` +
  `<path d="M160.0 89.0 L161.8 93.6 L166.7 93.8 L162.9 96.9 L164.1 101.7 L160.0 99.0 L155.9 101.7 L157.1 96.9 L153.3 93.8 L158.2 93.6 Z" fill="#F0C9C0" stroke="#F0C9C0" stroke-width="1"/>` +
  '</g>' +
  stella(128, 28, 11) + stella(168, 14, 9) + stella(202, 32, 12) + scintilla(62, 52, 13) + scintilla(262, 72, 12) + stella(50, 104, 6) + stella(278, 114, 7),
'Una busta chiusa col sigillo');

// faccia del dado: (ox,oy) angolo, u e v i due lati; punti in coordinate 0..1 della faccia
const faccia = (ox, oy, u, v, fill, punti, colore = INK) =>
  `<path d="M${ox} ${oy} l${u[0]} ${u[1]} l${v[0]} ${v[1]} l${-u[0]} ${-u[1]} Z" fill="${fill}"/>` +
  `<g transform="matrix(${u[0]} ${u[1]} ${v[0]} ${v[1]} ${ox} ${oy})" fill="${colore}" stroke="none">` +
  punti.map(([a, b]) => `<circle cx="${a}" cy="${b}" r="${punti.length === 1 ? .15 : .11}"/>`).join('') + '</g>';

const carte = svg('m5', 320, 130,
  // tre carte a ventaglio (dorsi a losanghe, l'asso di cuori davanti) e un dado in prospettiva
  `<defs><pattern id="dorso" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">` +
  `<rect width="7" height="7" fill="${VINO}"/><path d="M0 0 L0 7 M0 0 L7 0" stroke="${CARTA}" stroke-width="1.1"/></pattern></defs>` +
  (() => {
    const bordo = 'M-28 -92 L28 -92 C31 -92 33 -90 33 -87 L33 -5 C33 -2 31 0 28 0 L-28 0 C-31 0 -33 -2 -33 -5 L-33 -87 C-33 -90 -31 -92 -28 -92 Z';
    const cuore = s => `<path transform="scale(${s})" d="M0 6 C-9 -1 -9 -10 -3 -10 C-1 -10 0 -8.5 0 -7 C0 -8.5 1 -10 3 -10 C9 -10 9 -1 0 6 Z" fill="${VINO}" stroke="none"/>`;
    const angolo = `<path d="M-4 6 L0 -6 L4 6 M-2.6 2 L2.6 2" stroke="${VINO}" stroke-width="1.9"/><g transform="translate(0 14)">${cuore(.55)}</g>`;
    const carta = (r, fronte) => `<g transform="rotate(${r} 0 40)">` +
      `<path d="${bordo}" transform="translate(4 3)" fill="${OMBRA}" stroke="none"/>` +
      `<path d="${bordo}" fill="${CARTA}"/>` +
      (fronte
        ? `<g transform="translate(-24 -79)">${angolo}</g><g transform="translate(24 -13) rotate(180)">${angolo}</g>` +
          `<g transform="translate(0 -48)">${cuore(2.2)}</g>` +
          // riflesso sul lobo sinistro del cuore: falce affusolata e punto di luce
          `<g transform="translate(0 -48) scale(2.2)" stroke="none" fill="${CARTA}"><path d="M-6.4 -5.4 C-6.6 -7.8 -5 -9.3 -3.1 -9.3 C-4.5 -8.6 -5.5 -7.4 -5.8 -5.2 C-5.9 -4.6 -6.4 -4.7 -6.4 -5.4 Z" opacity=".85"/>` +
          `<circle cx="-6.1" cy="-3.6" r=".42" opacity=".75"/></g>` +
          // lucidità della carta: una striscia diagonale appena più chiara
          `<clipPath id="asso"><path d="M-30.6 -89.6 L30.6 -89.6 L30.6 -2.4 L-30.6 -2.4 Z"/></clipPath>` +
          `<path clip-path="url(#asso)" d="M-33 -14 L33 -66 L33 -54 L-24 0 L-33 0 Z" fill="#FFFFFF" stroke="none" opacity=".3"/>` +
          `<path clip-path="url(#asso)" d="M-33 -24 L33 -76 L33 -72 L-33 -20 Z" fill="#FFFFFF" stroke="none" opacity=".25"/>`
        : `<path d="M-27 -86 L27 -86 L27 -6 L-27 -6 Z" fill="url(#dorso)" stroke="${VINO2}" stroke-width="1.2"/>` +
          `<path d="M-24 -83 L24 -83 L24 -9 L-24 -9 Z" stroke="${CARTA}" stroke-width="1.2"/>`) + `</g>`;
    return `<g transform="translate(146 114) scale(.9)">${carta(-24, false)}${carta(-6, false)}${carta(14, true)}</g>`;
  })() +
  // dado: ombra sul piano a destra, poi le tre facce (sopra chiara, sinistra media, destra scura)
  `<path d="M262 104 L286 92 L301 98 L277 110 Z" fill="${OMBRA}" stroke="none"/>` +
  faccia(238, 62, [24, -12], [24, 12], CARTA, [[.5, .5]], VINO) +
  faccia(238, 62, [24, 12], [0, 30], CARTA2, [[.27, .27], [.73, .73]]) +
  faccia(262, 74, [24, -12], [0, 30], '#E2D6BF', [[.25, .25], [.5, .5], [.75, .75]]) +
  stella(50, 40, 10) + scintilla(56, 96, 12) + stella(298, 26, 7),
'Carte da gioco e un dado');

const biglietto = `<g transform="rotate(-5 110 76)">` +
  `<path d="M50 40 L150 40 L160 50 L160 112 L50 112 Z" transform="translate(4 4)" fill="${OMBRA}" stroke="none"/>` +
  `<path d="M50 40 L150 40 L160 50 L160 112 L50 112 Z" fill="${CARTA}"/>` +
  `<path d="M150 40 L150 50 L160 50 Z" fill="${OMBRA2}" stroke-width="1.8"/>` +
  `<path d="M62 56 L134 56 M62 68 L144 68 M62 80 L140 80 M62 92 L112 92" stroke-width="1.5"/>` +
  `<path d="M120 101 C124 97 128 104 132 99 C135 96 138 101 144 99" stroke="${VINO}" stroke-width="1.6"/></g>`;
const lente = svg('m4', 320, 132,
  // biglietto con l'angolo piegato; la lente sopra ingrandisce davvero le righe che ha sotto
  biglietto +
  `<ellipse cx="147" cy="76" rx="31" ry="30" fill="${INK}" opacity=".1" stroke="none"/>` +
  `<path d="M168 90 L203 120" stroke="${INK}" stroke-width="10" opacity=".1"/>` +
  `<defs><clipPath id="vetro"><circle cx="140" cy="70" r="28"/></clipPath></defs>` +
  `<circle cx="140" cy="70" r="28" fill="${CARTA2}" stroke="none"/>` +
  `<g clip-path="url(#vetro)"><g transform="translate(140 70) scale(1.55) translate(-140 -70)" stroke-width="2">${biglietto}</g>` +
  `<circle cx="140" cy="70" r="28" fill="${INK}" opacity=".05" stroke="none"/>` +
  `<path d="M154 44 C164 50 168 60 166 72" stroke="${INK}" stroke-width="5" opacity=".07"/></g>` +
  `<circle cx="140" cy="70" r="30.5" stroke-width="5"/>` +
  `<path d="M119 58 C122 50 129 45 137 44" stroke="${CARTA}" stroke-width="3.2"/><path d="M117 66 L117.5 63" stroke="${CARTA}" stroke-width="2.6"/>` +
  `<path d="M161 92 L168 99" stroke-width="7"/>` +
  `<path d="M168.5 98.5 L200 125" stroke-width="10.5"/><path d="M170.5 97 L198.5 120.5" stroke="${CARTA}" stroke-width="2" opacity=".35"/>` +
  `<path d="M172 101 L175.5 104" stroke="${VINO}" stroke-width="10.5" stroke-linecap="butt"/>` +
  // chiave antica appoggiata: anello, fusto, mappa coi denti
  `<g transform="translate(244 52) rotate(28)">` +
  `<path d="M3 2 L44 2 M38 2 L38 12 L44 12 M31 2 L31 9" transform="translate(2 3)" stroke="${OMBRA2}" stroke-width="3.6"/>` +
  `<circle cx="-6" cy="2" r="7.5" stroke="${OMBRA2}" stroke-width="3.6" transform="translate(2 3)"/>` +
  `<circle cx="-6" cy="2" r="7.5" stroke-width="3.2"/><circle cx="-6" cy="2" r="2.6" stroke-width="1.4"/>` +
  `<path d="M1.5 2 L44 2" stroke-width="3.2"/><path d="M38 2 L38 12 L44 12 L44 2 M31 2 L31 9" stroke-width="2.6"/>` +
  `<path d="M6 -1 L6 5 M9 -1 L9 5" stroke-width="1.4"/></g>` +
  stella(28, 30, 8) + stella(296, 34, 7) + stella(28, 102, 5) + scintilla(286, 106, 10),
  'Una lente su un biglietto');


const tavola = svg('m2', 320, 148,
  // tavola rotonda: tovaglia a pieghe, vaso di fiori tra due candele, due calici
  // gamba centrale: spunta sotto l'orlo e finisce in un piede largo
  '<ellipse cx="165" cy="145" rx="32" ry="2.6" fill="#E0D3BC" stroke="none"/>' +
  '<path d="M154 120 L154 136 C154 140 145 141 139 145 L181 145 C175 141 166 140 166 136 L166 120 Z" fill="#FBF7EF"/>' +
  '<path d="M155 120 L165 120 L165 127 C162 129 158 129 155 127.5 Z M161.5 124 L165 124 L165 136 C165 140 172 141 176 143.9 L166 143.9 C163 141 161.5 139 161.5 135 Z" fill="#D3C4A8" stroke="none"/>' +
  // tovaglia: luce da sinistra in alto, quindi ogni piega fa ombra a destra (chiara e larga, poi piena e stretta)
  '<clipPath id="tov"><path d="M50 74 C49 86 47 97 46 105 C46 112 50 115 50.6 115.5 L51.9 115.2 L53.4 114.5 L54.9 114.5 L56.6 116.2 L58.5 117.7 L60.4 118.9 L62.5 119.5 L64.7 119.7 L67.0 119.5 L69.4 118.8 L71.9 118.0 L74.5 119.0 L77.3 120.5 L80.1 121.7 L83.0 122.6 L86.1 123.1 L89.2 123.1 L92.4 122.7 L95.7 122.0 L99.1 121.0 L102.5 121.9 L106.0 123.3 L109.6 124.4 L113.2 125.2 L116.9 125.5 L120.7 125.4 L124.5 124.8 L128.3 123.9 L132.2 122.9 L136.1 123.5 L140.0 124.7 L144.0 125.6 L148.0 126.3 L152.0 126.6 L156.0 126.5 L160.0 126.0 L164.0 125.3 L168.0 124.2 L172.0 123.1 L176.0 123.9 L180.0 124.8 L183.9 125.6 L187.8 126.0 L191.7 126.0 L195.5 125.6 L199.3 124.8 L203.1 123.7 L206.8 122.4 L210.4 122.0 L214.0 123.0 L217.5 123.8 L220.9 124.1 L224.3 124.0 L227.6 123.4 L230.8 122.4 L233.9 121.0 L237.0 119.3 L239.9 119.8 L242.7 120.5 L245.5 121.0 L248.1 121.1 L250.6 120.8 L253.0 120.2 L255.3 119.1 L257.5 117.8 L259.6 116.2 L261.5 115.6 L263.4 116.3 L265.1 116.9 L266.6 117.0 L268.1 116.7 L269.4 115.9 C270 115 274 112 274 105 C273 97 271 86 270 74 Z"/></clipPath><path d="M50 74 C49 86 47 97 46 105 C46 112 50 115 50.6 115.5 L51.9 115.2 L53.4 114.5 L54.9 114.5 L56.6 116.2 L58.5 117.7 L60.4 118.9 L62.5 119.5 L64.7 119.7 L67.0 119.5 L69.4 118.8 L71.9 118.0 L74.5 119.0 L77.3 120.5 L80.1 121.7 L83.0 122.6 L86.1 123.1 L89.2 123.1 L92.4 122.7 L95.7 122.0 L99.1 121.0 L102.5 121.9 L106.0 123.3 L109.6 124.4 L113.2 125.2 L116.9 125.5 L120.7 125.4 L124.5 124.8 L128.3 123.9 L132.2 122.9 L136.1 123.5 L140.0 124.7 L144.0 125.6 L148.0 126.3 L152.0 126.6 L156.0 126.5 L160.0 126.0 L164.0 125.3 L168.0 124.2 L172.0 123.1 L176.0 123.9 L180.0 124.8 L183.9 125.6 L187.8 126.0 L191.7 126.0 L195.5 125.6 L199.3 124.8 L203.1 123.7 L206.8 122.4 L210.4 122.0 L214.0 123.0 L217.5 123.8 L220.9 124.1 L224.3 124.0 L227.6 123.4 L230.8 122.4 L233.9 121.0 L237.0 119.3 L239.9 119.8 L242.7 120.5 L245.5 121.0 L248.1 121.1 L250.6 120.8 L253.0 120.2 L255.3 119.1 L257.5 117.8 L259.6 116.2 L261.5 115.6 L263.4 116.3 L265.1 116.9 L266.6 117.0 L268.1 116.7 L269.4 115.9 C270 115 274 112 274 105 C273 97 271 86 270 74 Z" fill="#FBF7EF" stroke="none"/><g clip-path="url(#tov)" stroke="none">' +
  '<path d="M59.0 81.4 C59.0 96.0 55.1 105.8 54.5 114.0 L54.5 120.0 L62.1 120.0 C61.3 104.2 61.7 94.4 59.0 81.4 Z M74.6 99.9 C74.6 108.0 72.9 113.3 72.6 117.7 L72.6 123.7 L82.4 123.7 C81.5 112.4 78.0 107.0 74.6 99.9 Z M102.5 88.6 C102.5 103.1 100.3 112.8 99.9 120.8 L99.9 126.8 L111.6 126.8 C110.4 111.1 106.6 101.5 102.5 88.6 Z M134.0 100.2 C134.0 110.3 133.3 117.0 133.2 122.6 L133.2 128.6 L146.0 128.6 C144.7 115.9 138.5 109.2 134.0 100.2 Z M172.1 90.9 C172.1 105.3 172.5 114.9 172.6 122.9 L172.6 128.9 L185.5 128.9 C184.3 113.3 176.6 103.7 172.1 90.9 Z M207.9 105.5 C207.9 112.7 208.8 117.6 209.0 121.6 L209.0 127.6 L221.1 127.6 C219.9 116.8 212.1 111.9 207.9 105.5 Z M234.0 86.8 C234.0 101.4 236.9 111.0 237.4 119.1 L237.4 125.1 L248.1 125.1 C247.0 109.4 237.7 99.7 234.0 86.8 Z M257.7 92.5 C257.7 102.7 260.3 109.5 260.8 115.2 L260.8 121.2 L269.1 121.2 C268.3 108.4 260.6 101.6 257.7 92.5 Z" fill="#E6DAC4"/>' +
  '<path d="M248 80 C254 92 257 104 257 120 L280 120 L280 70 Z" fill="#E6DAC4"/>' +
  '<path d="M50 74 A110 16 0 0 0 270 74 L270 79 A110 16 0 0 1 50 76.5 Z" fill="#E6DAC4"/>' +
  '<path d="M59.0 81.4 C59.0 96.0 55.1 105.8 54.5 114.0 L54.5 120.0 L57.4 120.0 C57.1 104.2 60.0 94.4 59.0 81.4 Z M74.6 99.9 C74.6 108.0 72.9 113.3 72.6 117.7 L72.6 123.7 L76.3 123.7 C75.9 112.4 75.9 107.0 74.6 99.9 Z M102.5 88.6 C102.5 103.1 100.3 112.8 99.9 120.8 L99.9 126.8 L104.2 126.8 C103.8 111.1 104.0 101.5 102.5 88.6 Z M134.0 100.2 C134.0 110.3 133.3 117.0 133.2 122.6 L133.2 128.6 L137.9 128.6 C137.4 115.9 135.6 109.2 134.0 100.2 Z M172.1 90.9 C172.1 105.3 172.5 114.9 172.6 122.9 L172.6 128.9 L177.4 128.9 C176.9 113.3 173.8 103.7 172.1 90.9 Z M207.9 105.5 C207.9 112.7 208.8 117.6 209.0 121.6 L209.0 127.6 L213.5 127.6 C213.0 116.8 209.5 111.9 207.9 105.5 Z M234.0 86.8 C234.0 101.4 236.9 111.0 237.4 119.1 L237.4 125.1 L241.4 125.1 C241.0 109.4 235.4 99.7 234.0 86.8 Z M257.7 92.5 C257.7 102.7 260.3 109.5 260.8 115.2 L260.8 121.2 L263.9 121.2 C263.6 108.4 258.8 101.6 257.7 92.5 Z" fill="#D3C4A8"/></g>' +
  '<path d="M50 74 C49 86 47 97 46 105 C46 112 50 115 50.6 115.5 L51.9 115.2 L53.4 114.5 L54.9 114.5 L56.6 116.2 L58.5 117.7 L60.4 118.9 L62.5 119.5 L64.7 119.7 L67.0 119.5 L69.4 118.8 L71.9 118.0 L74.5 119.0 L77.3 120.5 L80.1 121.7 L83.0 122.6 L86.1 123.1 L89.2 123.1 L92.4 122.7 L95.7 122.0 L99.1 121.0 L102.5 121.9 L106.0 123.3 L109.6 124.4 L113.2 125.2 L116.9 125.5 L120.7 125.4 L124.5 124.8 L128.3 123.9 L132.2 122.9 L136.1 123.5 L140.0 124.7 L144.0 125.6 L148.0 126.3 L152.0 126.6 L156.0 126.5 L160.0 126.0 L164.0 125.3 L168.0 124.2 L172.0 123.1 L176.0 123.9 L180.0 124.8 L183.9 125.6 L187.8 126.0 L191.7 126.0 L195.5 125.6 L199.3 124.8 L203.1 123.7 L206.8 122.4 L210.4 122.0 L214.0 123.0 L217.5 123.8 L220.9 124.1 L224.3 124.0 L227.6 123.4 L230.8 122.4 L233.9 121.0 L237.0 119.3 L239.9 119.8 L242.7 120.5 L245.5 121.0 L248.1 121.1 L250.6 120.8 L253.0 120.2 L255.3 119.1 L257.5 117.8 L259.6 116.2 L261.5 115.6 L263.4 116.3 L265.1 116.9 L266.6 117.0 L268.1 116.7 L269.4 115.9 C270 115 274 112 274 105 C273 97 271 86 270 74 Z"/><path d="M59.0 81.4 C59.0 96.0 55.1 105.8 54.5 114.0 M74.6 99.9 C74.6 108.0 72.9 113.3 72.6 117.7 M102.5 88.6 C102.5 103.1 100.3 112.8 99.9 120.8 M134.0 100.2 C134.0 110.3 133.3 117.0 133.2 122.6 M172.1 90.9 C172.1 105.3 172.5 114.9 172.6 122.9 M207.9 105.5 C207.9 112.7 208.8 117.6 209.0 121.6 M234.0 86.8 C234.0 101.4 236.9 111.0 237.4 119.1 M257.7 92.5 C257.7 102.7 260.3 109.5 260.8 115.2" stroke-width="1.4"/>' +
  '<ellipse cx="160" cy="74" rx="110" ry="16" fill="#F3ECDF"/>' +
  // ombre appoggiate sul piano, tutte verso destra
  '<path d="M160 73 C166 70 182 70.5 186 74 C182 78 166 78 160 76 Z M130 72 C136 70 150 71 153 73.5 C149 76 137 76 131 74.5 Z M189 72 C195 70 209 71 212 73.5 C208 76 196 76 190 74.5 Z M84 71.5 C89 69.5 101 70.5 104 72.5 C101 75 90 75 85 73.5 Z M236 71.5 C241 69.5 253 70.5 256 72.5 C253 75 242 75 237 73.5 Z" fill="#DCCFB6" stroke="none"/>' +
  // due calici col vino, appoggiati sulla tavola
  '<g stroke-width="4.8">' + calice(84, 35.0, 0, true, 't1', 0.42) + calice(236, 35.0, 0, true, 't2', 0.42) + '</g>' + '<path d="M78.1 37.6 C77.3 42.6 79.0 47.6 81.5 50.2" stroke="#FBF7EF" stroke-width="1.8"/><path d="M230.1 37.6 C229.3 42.6 231.0 47.6 233.5 50.2" stroke="#FBF7EF" stroke-width="1.8"/>' +
  // al centro: vaso di fiori tra due candele
  '<path d="M160 46 C160 38 148 36 142 31 M160 46 C160 33 155 25 152 20 M160 46 C160 32 165 23 167 18 M160 46 C160 37 172 34 179 29 M160 46 C160 39 160 39 160 34" stroke-width="1.6"/><path d="M0 0 C3.1 -3.1 6.8 -2.7 9 0 C6.8 2.7 3.1 3.1 0 0 Z" transform="translate(152 38) rotate(-150)" fill="#1E2B5E" stroke-width="0.8"/><path d="M0 0 C3.1 -3.1 6.8 -2.7 9 0 C6.8 2.7 3.1 3.1 0 0 Z" transform="translate(168 36) rotate(-30)" fill="#1E2B5E" stroke-width="0.8"/><path d="M0 0 C2.4 -2.4 5.2 -2.1 7 0 C5.2 2.1 2.4 2.4 0 0 Z" transform="translate(156 30) rotate(-120)" fill="#1E2B5E" stroke-width="0.8"/><path d="M0 0 C2.4 -2.4 5.2 -2.1 7 0 C5.2 2.1 2.4 2.4 0 0 Z" transform="translate(165 26) rotate(-60)" fill="#1E2B5E" stroke-width="0.8"/>' +
  `<g fill="${VINO}" stroke="${VINO}" stroke-width="0.8"><ellipse cx="0" cy="-3.4" rx="2.2" ry="3.3" transform="translate(142 28) rotate(0)"/><ellipse cx="0" cy="-3.4" rx="2.2" ry="3.3" transform="translate(142 28) rotate(72)"/><ellipse cx="0" cy="-3.4" rx="2.2" ry="3.3" transform="translate(142 28) rotate(144)"/><ellipse cx="0" cy="-3.4" rx="2.2" ry="3.3" transform="translate(142 28) rotate(216)"/><ellipse cx="0" cy="-3.4" rx="2.2" ry="3.3" transform="translate(142 28) rotate(288)"/></g><circle cx="142" cy="28" r="1.7" fill="${INK}" stroke="${INK}" stroke-width="0.6"/><g fill="${VINO}" stroke="${VINO}" stroke-width="0.8"><ellipse cx="0" cy="-3.4" rx="2.2" ry="3.3" transform="translate(152 17) rotate(0)"/><ellipse cx="0" cy="-3.4" rx="2.2" ry="3.3" transform="translate(152 17) rotate(72)"/><ellipse cx="0" cy="-3.4" rx="2.2" ry="3.3" transform="translate(152 17) rotate(144)"/><ellipse cx="0" cy="-3.4" rx="2.2" ry="3.3" transform="translate(152 17) rotate(216)"/><ellipse cx="0" cy="-3.4" rx="2.2" ry="3.3" transform="translate(152 17) rotate(288)"/></g><circle cx="152" cy="17" r="1.7" fill="${INK}" stroke="${INK}" stroke-width="0.6"/><g fill="${VINO}" stroke="${VINO}" stroke-width="0.8"><ellipse cx="0" cy="-3.4" rx="2.2" ry="3.3" transform="translate(167 15) rotate(0)"/><ellipse cx="0" cy="-3.4" rx="2.2" ry="3.3" transform="translate(167 15) rotate(72)"/><ellipse cx="0" cy="-3.4" rx="2.2" ry="3.3" transform="translate(167 15) rotate(144)"/><ellipse cx="0" cy="-3.4" rx="2.2" ry="3.3" transform="translate(167 15) rotate(216)"/><ellipse cx="0" cy="-3.4" rx="2.2" ry="3.3" transform="translate(167 15) rotate(288)"/></g><circle cx="167" cy="15" r="1.7" fill="${INK}" stroke="${INK}" stroke-width="0.6"/><g fill="${VINO}" stroke="${VINO}" stroke-width="0.8"><ellipse cx="0" cy="-3.4" rx="2.2" ry="3.3" transform="translate(179 26) rotate(0)"/><ellipse cx="0" cy="-3.4" rx="2.2" ry="3.3" transform="translate(179 26) rotate(72)"/><ellipse cx="0" cy="-3.4" rx="2.2" ry="3.3" transform="translate(179 26) rotate(144)"/><ellipse cx="0" cy="-3.4" rx="2.2" ry="3.3" transform="translate(179 26) rotate(216)"/><ellipse cx="0" cy="-3.4" rx="2.2" ry="3.3" transform="translate(179 26) rotate(288)"/></g><circle cx="179" cy="26" r="1.7" fill="${INK}" stroke="${INK}" stroke-width="0.6"/><g fill="${VINO}" stroke="${VINO}" stroke-width="0.8"><ellipse cx="0" cy="-3.4" rx="2.2" ry="3.3" transform="translate(160 31) rotate(0)"/><ellipse cx="0" cy="-3.4" rx="2.2" ry="3.3" transform="translate(160 31) rotate(72)"/><ellipse cx="0" cy="-3.4" rx="2.2" ry="3.3" transform="translate(160 31) rotate(144)"/><ellipse cx="0" cy="-3.4" rx="2.2" ry="3.3" transform="translate(160 31) rotate(216)"/><ellipse cx="0" cy="-3.4" rx="2.2" ry="3.3" transform="translate(160 31) rotate(288)"/></g><circle cx="160" cy="31" r="1.7" fill="${INK}" stroke="${INK}" stroke-width="0.6"/>` +
  // il vaso è un piccolo mappamondo: meridiani, paralleli e continenti
  '<path d="M154 46 L154 48 C154 49 166 49 166 48 L166 46 Z" fill="#FBF7EF"/>' +
  '<circle cx="160" cy="60.5" r="12.5" fill="#FBF7EF"/>' +
  `<path d="M151.5 54 C153.5 51.5 157.5 51 159.5 52.5 C159.5 55 157 55.5 157 58 C157 60 154.5 60.5 153 59 C151 58 150 56 151.5 54 Z M155.5 62.5 C158 62 159.5 64 158.5 66.5 C158 69 156 70.5 155.5 68 C155 66 154 64 155.5 62.5 Z M163.5 53 C166 52 169.5 54 170.5 57 C170.5 59.5 168.5 59 168 61.5 C167.5 65 165.5 68 164.5 65.5 C164 63 162.5 62.5 162.5 60 C162 57.5 161.5 54.5 163.5 53 Z" fill="${VINO}" stroke="${VINO}" stroke-width=".6"/>` +
  '<path d="M165 49.3 C174 54 174 67 165 71.8 C168.5 66 169 55 165 49.3 Z" fill="#D3C4A8" stroke="none" style="mix-blend-mode:multiply"/>' +
  '<path d="M160 48 C153.5 53 153.5 68 160 73 M160 48 C166.5 53 166.5 68 160 73 M160 48 L160 73 M148.8 55 C155 57.5 165 57.5 171.2 55 M147.5 60.5 L172.5 60.5 M148.8 66 C155 68.5 165 68.5 171.2 66" stroke-width=".9"/>' +
  '<circle cx="160" cy="60.5" r="12.5"/><path d="M153 75 C156 73 164 73 167 75 Z" fill="#1E2B5E"/>' +
  '<path d="M127.5 70 L128 42 L133 42 L133.5 70 Z M122 73 C122 69 139 69 139 73 Z M186.5 70 L187 42 L192 42 L192.5 70 Z M181 73 C181 69 198 69 198 73 Z" fill="#FBF7EF" stroke-width="2"/><path d="M131 43 L132.2 43 L132.6 69 L131 69 Z M190 43 L191.2 43 L191.6 69 L190 69 Z" fill="#D3C4A8" stroke="#D3C4A8" stroke-width=".4"/><path d="M130.5 42 L130.5 39 M189.5 42 L189.5 39" stroke-width="1.4"/>' +
  `<path d="M130.5 38 C127 33 130 28 130.5 24 C132 29 135 33 130.5 38 Z M189.5 38 C186 33 189 28 189.5 24 C191 29 194 33 189.5 38 Z" fill="${VINO}" stroke="${VINO}" stroke-width="1.2"/>` +
  stella(44, 26, 9) + stella(276, 22, 8) + stella(96, 12, 6) + stella(224, 10, 6) + scintilla(30, 56, 8) + scintilla(290, 54, 8) + stella(208, 22, 5) + stella(112, 22, 5),
'Una tavola apparecchiata', false);

export const DISEGNI = { chi: brindisi, squadra: tavola, giallo: bottiglia, indagine: lente, oscar: premio, giochi: carte, regia: lente };
