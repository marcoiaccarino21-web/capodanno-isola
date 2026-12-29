// Bandierine nello stile dei disegni dell'app: colori pieni della palette, contorno a inchiostro,
// ombra portata beige in basso a destra, telo appena mosso, senza asta.
const INK = '#1E2B5E';
// colori un po' spenti, come stampati su carta
const C = { rosso: '#A3262F', giallo: '#D9A441', blu: '#1E2B5E', bianco: '#FBF7EF', zafferano: '#D9863A', verde: '#2F6B45', navy: '#1E2B5E', gblu: '#2E4F9A' };
const OMBRA = '#E0D3BC';

// bordo superiore e inferiore del telo (stesse curve, sfasate in basso): x da 5 a 37
const TOP = [[2, 8], [12, 5.5], [26, 10.5], [37, 7.5]];
const BOT = [[2, 31], [12, 28.5], [26, 33.5], [37, 30.5]];
const mix = (a, b, f) => a.map((p, i) => [p[0] + (b[i][0] - p[0]) * f, p[1] + (b[i][1] - p[1]) * f]);
const n = v => +v.toFixed(2);
const fwd = c => `M${n(c[0][0])} ${n(c[0][1])} C${c.slice(1).map(p => n(p[0]) + ' ' + n(p[1])).join(' ')}`;
const back = c => `L${n(c[3][0])} ${n(c[3][1])} C${[c[2], c[1], c[0]].map(p => n(p[0]) + ' ' + n(p[1])).join(' ')}`;
// fascia orizzontale tra le frazioni f0 e f1 dell'altezza, che segue l'onda
const fascia = (f0, f1, col) => `<path d="${fwd(mix(TOP, BOT, f0))} ${back(mix(TOP, BOT, f1))} Z" fill="${col}"/>`;
const telo = `${fwd(TOP)} ${back(BOT)} Z`;

const DISEGNO = {
  // rosso, giallo doppio, rosso (bandiera civile, senza stemma)
  // rosso, giallo doppio, rosso, con lo stemma (semplificato) verso l'asta
  Spagna: () => fascia(0, .25, C.rosso) + fascia(.25, .75, C.giallo) + fascia(.75, 1, C.rosso) +
    `<g transform="translate(12 19.6) skewY(-4)" stroke="${INK}" stroke-width=".55" stroke-linejoin="round">` +
    // colonne d'Ercole ai lati
    `<path d="M-5.2 -3.6 L-5.2 4 M5.2 -3.6 L5.2 4" stroke-width=".9"/><path d="M-6 -3.8 L-4.4 -3.8 M-6 4.2 L-4.4 4.2 M4.4 -3.8 L6 -3.8 M4.4 4.2 L6 4.2" stroke-width=".6"/>` +
    // corona
    `<path d="M-2.6 -4.2 L-2.9 -6 L-1.4 -5 L0 -6.6 L1.4 -5 L2.9 -6 L2.6 -4.2 Z" fill="${C.giallo}"/>` +
    // scudo inquartato rosso e crema con il fondo a punta
    `<path d="M-3 -4 L3 -4 L3 1.2 C3 3.4 1.4 4.6 0 5 C-1.4 4.6 -3 3.4 -3 1.2 Z" fill="${C.bianco}"/>` +
    `<path d="M-3 -4 L0 -4 L0 0.4 L-3 0.4 Z M0 0.4 L3 0.4 L3 1.2 C3 3.4 1.4 4.6 0 5 Z" fill="${C.rosso}" stroke="none"/>` +
    `<path d="M-3 -4 L3 -4 L3 1.2 C3 3.4 1.4 4.6 0 5 C-1.4 4.6 -3 3.4 -3 1.2 Z M0 -4 L0 5 M-3 0.4 L3 0.4" fill="none"/></g>`,
  // nove strisce blu e bianche, quadrato blu con croce bianca
  Grecia: () => Array.from({ length: 9 }, (_, i) => fascia(i / 9, (i + 1) / 9, i % 2 ? C.bianco : C.gblu)).join('') +
    `<path d="M2 8 C6 6.6 9.5 6.3 15 7.2 L15 20 C9.5 19.4 6 19.6 2 20.8 Z" fill="${C.gblu}"/>` +
    `<path d="M8.6 6.6 L8.6 20 M2 14.1 C6.5 13 10 12.9 15 13.5" stroke="${C.bianco}" stroke-width="2.4" fill="none"/>`,
  // zafferano, bianco, verde, ruota blu al centro
  India: () => fascia(0, 1 / 3, C.zafferano) + fascia(1 / 3, 2 / 3, C.bianco) + fascia(2 / 3, 1, C.verde) +
    `<g transform="translate(19.5 19.4) skewY(3)"><circle r="3.1" fill="none" stroke="${C.navy}" stroke-width=".9"/>` +
    Array.from({ length: 12 }, (_, i) => `<line x1="0" y1="0" x2="${n(3 * Math.cos(i * Math.PI / 6))}" y2="${n(3 * Math.sin(i * Math.PI / 6))}" stroke="${C.navy}" stroke-width=".45"/>`).join('') +
    `<circle r=".7" fill="${C.navy}"/></g>`,
  // blu, bianco, rosso in verticale
  Francia: () => `<rect x="0" y="0" width="13.6" height="40" fill="${C.blu}"/><rect x="13.6" y="0" width="12" height="40" fill="${C.bianco}"/><rect x="25.6" y="0" width="14" height="40" fill="${C.rosso}"/>`
};

let k = 0;
export function bandiera(paese) {
  const f = DISEGNO[paese]; if (!f) return '';
  const id = 'bd' + (k++);
  return `<svg class="bandiera" viewBox="1.2 4.6 39 31.4" role="img" aria-label="Bandiera ${paese}" xmlns="http://www.w3.org/2000/svg">` +
    `<defs><clipPath id="${id}c"><path d="${telo}"/></clipPath></defs>` +
    `<path d="${telo}" transform="translate(2.2 2)" fill="${OMBRA}"/>` +
    `<path d="${telo}" fill="${C.bianco}"/>` +
    `<g clip-path="url(#${id}c)">${f()}</g>` +
    `<path d="${telo}" fill="none" stroke="${INK}" stroke-width="1.5" stroke-linejoin="round"/>` +
    `</svg>`;
}

// «Spagna e Grecia» → ogni nazione con la sua bandierina accanto
export function nazioniConBandiere(testo, h) {
  return testo.split(/( e )/).map(s => {
    if (s === ' e ') return '\u2009e '; // spazio sottile tra bandiera e «e»
    if (!DISEGNO[s]) return s;
    const w = h('span', { class: 'bandiera-w' }); w.innerHTML = bandiera(s); // svg fisso del repo, niente dati utente
    return h('span', { class: 'nazione' }, s, w);
  });
}
