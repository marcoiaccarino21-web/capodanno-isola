// Bandierine a tratto per la Cena dei mondi: telo che ondeggia sull'asta, pieghe in chiaroscuro,
// bordo crema sotto l'inchiostro così si leggono sia sulla carta sia sul riquadro rosso vino.
const INK = '#1E2B5E';
// colori un po' spenti, come stampati su carta
const C = { rosso: '#B8323A', giallo: '#E8B634', blu: '#2E4F9A', bianco: '#FBF7EF', zafferano: '#E58B3A', verde: '#2F7A47', navy: '#1E2B5E', gblu: '#3C68B0' };

// bordo superiore e inferiore del telo (stesse curve, sfasate in basso): x da 5 a 37
const TOP = [[5, 4], [14, 0.5], [24, 8], [37, 4]];
const BOT = [[5, 25], [14, 21.5], [24, 29], [37, 25]];
const mix = (a, b, f) => a.map((p, i) => [p[0] + (b[i][0] - p[0]) * f, p[1] + (b[i][1] - p[1]) * f]);
const n = v => +v.toFixed(2);
const fwd = c => `M${n(c[0][0])} ${n(c[0][1])} C${c.slice(1).map(p => n(p[0]) + ' ' + n(p[1])).join(' ')}`;
const back = c => `L${n(c[3][0])} ${n(c[3][1])} C${[c[2], c[1], c[0]].map(p => n(p[0]) + ' ' + n(p[1])).join(' ')}`;
// fascia orizzontale tra le frazioni f0 e f1 dell'altezza, che segue l'onda
const fascia = (f0, f1, col) => `<path d="${fwd(mix(TOP, BOT, f0))} ${back(mix(TOP, BOT, f1))} Z" fill="${col}"/>`;
const telo = `${fwd(TOP)} L37 25 C24 29 14 21.5 5 25 Z`;

const DISEGNO = {
  // rosso, giallo doppio, rosso (bandiera civile, senza stemma)
  Spagna: () => fascia(0, .25, C.rosso) + fascia(.25, .75, C.giallo) + fascia(.75, 1, C.rosso),
  // nove strisce blu e bianche, quadrato blu con croce bianca
  Grecia: () => Array.from({ length: 9 }, (_, i) => fascia(i / 9, (i + 1) / 9, i % 2 ? C.bianco : C.gblu)).join('') +
    `<path d="M5 4 C8 2.8 10.5 2.6 16.5 3.4 L17 15.6 C11 15 8 15.3 5 16.3 Z" fill="${C.gblu}"/>` +
    `<path d="M10.8 3.1 L11 15.5 M5 10.2 C9 9.2 12 9.1 16.8 9.5" stroke="${C.bianco}" stroke-width="2.3" fill="none"/>`,
  // zafferano, bianco, verde, ruota blu al centro
  India: () => fascia(0, 1 / 3, C.zafferano) + fascia(1 / 3, 2 / 3, C.bianco) + fascia(2 / 3, 1, C.verde) +
    `<g transform="translate(20.6 14.6) skewY(4)"><circle r="3.1" fill="none" stroke="${C.navy}" stroke-width=".9"/>` +
    Array.from({ length: 12 }, (_, i) => `<line x1="0" y1="0" x2="${n(3 * Math.cos(i * Math.PI / 6))}" y2="${n(3 * Math.sin(i * Math.PI / 6))}" stroke="${C.navy}" stroke-width=".45"/>`).join('') +
    `<circle r=".7" fill="${C.navy}"/></g>`,
  // blu, bianco, rosso in verticale
  Francia: () => `<rect x="4" y="0" width="11.2" height="31" fill="${C.blu}"/><rect x="15.2" y="0" width="10.8" height="31" fill="${C.bianco}"/><rect x="26" y="0" width="12" height="31" fill="${C.rosso}"/>`
};

let k = 0;
export function bandiera(paese) {
  const f = DISEGNO[paese]; if (!f) return '';
  const id = 'bd' + (k++);
  return `<svg class="bandiera" viewBox="0 0 40 40" role="img" aria-label="Bandiera ${paese}" xmlns="http://www.w3.org/2000/svg">` +
    `<defs><clipPath id="${id}c"><path d="${telo}"/></clipPath>` +
    // pieghe: chiaro sulle creste, scuro negli avvallamenti dell'onda
    `<linearGradient id="${id}g" x1="5" x2="37" y1="0" y2="0" gradientUnits="userSpaceOnUse">` +
    `<stop offset="0" stop-color="#000" stop-opacity=".16"/><stop offset=".22" stop-color="#fff" stop-opacity=".22"/>` +
    `<stop offset=".5" stop-color="#000" stop-opacity=".2"/><stop offset=".78" stop-color="#fff" stop-opacity=".18"/><stop offset="1" stop-color="#000" stop-opacity=".1"/></linearGradient></defs>` +
    // asta con pomolo
    `<line x1="4" y1="2.5" x2="4" y2="38.5" stroke="#FBF7EF" stroke-width="3.6" stroke-linecap="round"/>` +
    `<line x1="4" y1="2.5" x2="4" y2="38.5" stroke="${INK}" stroke-width="1.6" stroke-linecap="round"/>` +
    `<circle cx="4" cy="1.9" r="1.7" fill="${INK}" stroke="#FBF7EF" stroke-width=".8"/>` +
    // telo
    `<path d="${telo}" fill="#FBF7EF" stroke="#FBF7EF" stroke-width="3" stroke-linejoin="round"/>` +
    `<g clip-path="url(#${id}c)">${f()}<rect x="4" y="0" width="34" height="31" fill="url(#${id}g)"/></g>` +
    `<path d="${telo}" fill="none" stroke="${INK}" stroke-width="1.3" stroke-linejoin="round"/>` +
    `</svg>`;
}

// «Spagna e Grecia» → ogni nazione con la sua bandierina accanto
export function nazioniConBandiere(testo, h) {
  return testo.split(/( e )/).map(s => {
    if (!DISEGNO[s]) return s;
    const w = h('span', { class: 'bandiera-w' }); w.innerHTML = bandiera(s); // svg fisso del repo, niente dati utente
    return h('span', { class: 'nazione' }, s, w);
  });
}
