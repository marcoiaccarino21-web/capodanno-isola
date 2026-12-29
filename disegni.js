// Disegni a tratto per le intestazioni: linee d'inchiostro un po' storte, rosso vino pieno.
// Il filtro "mano" fa tremare le linee come se fossero fatte a penna.
const INK = '#1E2B5E', VINO = '#A3262F';
const filtro = id => `<filter id="${id}" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency=".022" numOctaves="2" seed="7"/><feDisplacementMap in="SourceGraphic" scale="2.4"/></filter>`;
const svg = (id, w, hgt, body, label, trema = true) =>
  `<svg class="disegno" viewBox="0 0 ${w} ${hgt}" role="img" aria-label="${label}" xmlns="http://www.w3.org/2000/svg"><defs>${filtro(id)}</defs>` +
  `<g ${trema ? `filter="url(#${id})"` : ""} fill="none" stroke="${INK}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">${body}</g></svg>`;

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
