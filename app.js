import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js';
import { getFirestore, doc, collection, onSnapshot, setDoc as setDocFb, updateDoc as updateDocFb, runTransaction, deleteDoc, getDocs } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js';
import { firebaseConfig, ADMIN_PIN } from './config.js';
import { MENUS, PORTATE, chosenDishes, COMUNE, CATEGORIES, DISHES, SPESA, RICETTE, dishById, slug, draw, menuById, teamOf, teamLabel, nominees, activeCategories, spoglioCategories, detectives, tally, nominations, assignCharacters } from './logic.js';
import { GIALLO, femminile, RIF_F } from './giallo.js';
import { classifica, puntiImpostore, puntiLupus, puntiGiallo, PAROLE, nuovoImpostore, cartaImpostore, contaVoti, piuVotati, RUOLI, lupiConsigliati, nuovoLupus, ruoloDi, vivi, bersagliNotte, notteCompleta, risolviNotte, giornoCompleto, risolviGiorno, nuovaNotte, slugG, nuovoAssassino, viviA, uccidi, annullaUltima, puntiAssassino, nuovoTaboo, spiega, cartaTaboo, puntiTaboo } from './giochi.js';
// ?giallo nel link: app solo per la cena con delitto (niente programma, squadre e Oscar)
const SOLO = new URLSearchParams(location.search).has('giallo');
const HOME = SOLO ? 'giallo' : 'squadra';
if (SOLO) document.title = 'Delitto a Villa Ferraris';
import { NOMI, caricaRitratti } from './ritratti.js';
import { ACCESSORI, cartellino } from './accessori.js';
import { DISEGNI } from './disegni.js';
import { nazioniConBandiere } from './bandiere.js';

/* ---------- stato ---------- */
const NO_GIALLO = { assign: [], narrator: null, round: 0, accuse: false, solved: false, call: null, task: null, allarme: null, via: null };
let state = { people: [], teams: [], sesso: {}, votingOpen: false, opened: false, revealed: [], nominated: [], revealedAt: {}, presenter: null, presenterMode: 'staffetta', giallo: NO_GIALLO, tavola: null, gioco: null, assassino: null, torneo: {}, scelte: {}, spesa: {}, presenze: {} };
let RITRATTI = {};
caricaRitratti().then(r => { RITRATTI = r; render(); }).catch(() => {});
let accuse = [];            // [{id, voter, suspect}]
let ballots = [];           // [{id, voter, votes, at}]
let loaded = false;
const schedeLette = {};    // liste arrivate davvero dal server, non dalla memoria vuota
let me = load('me');
let admin = load('admin') === '1';
let tab = me ? HOME : 'chi';
let flow = null;            // voto in corso: {i, votes}
let confirm = null;         // conferme in pagina: 'draw' | 'open' | 'reset'
let error = '';

function load(k, store = localStorage) { try { return store.getItem('capo:' + k); } catch { return null; } }
function save(k, v, store = localStorage) { try { v == null ? store.removeItem('capo:' + k) : store.setItem('capo:' + k, v); } catch {} }

/* ---------- firebase ---------- */
// senza rete Firestore non dà errore: tiene la scrittura in attesa. Se passa troppo tempo lo diciamo, così nessuno chiude l'app credendo di aver salvato
const inInvio = new Map(); let nInvio = 0;
function traccia(p) {
  const k = ++nInvio; inInvio.set(k, Date.now()); const via = () => { inInvio.delete(k); mostraRete(); };
  p.then(via, via); setTimeout(mostraRete, 5000); return p;
}
const setDoc = (...a) => traccia(setDocFb(...a));
const updateDoc = (...a) => traccia(updateDocFb(...a));
function mostraRete() {
  const fermo = [...inInvio.values()].some(t => Date.now() - t >= 4900); const old = document.getElementById('rete');
  document.body.classList.toggle('con-rete', fermo); if (!fermo) { old?.remove(); return; }
  if (!old) document.body.append(h('p', { id: 'rete', role: 'status' }, 'Senza rete: le ultime modifiche non sono ancora partite. Tieni aperta l’app, si inviano da sole.'));
}
// avviso sempre in vista sopra la barra in basso, a qualunque altezza della pagina
function mostraAvviso() {
  const old = document.getElementById('avviso'); document.body.classList.toggle('con-avviso', !!error); if (!error) { old?.remove(); return; }
  if (old) { if (old.textContent !== error) old.textContent = error; return; }
  document.body.append(h('p', { id: 'avviso', class: 'warn', role: 'alert', onclick: () => { error = ''; mostraAvviso(); } }, error));
}
const salvato = () => { if (error) { error = ''; mostraAvviso(); } };
// pulsante non ancora pronto: si può toccare e dice cosa manca
let timerMotivo = null;
function spiegaPerche(msg) { error = msg; mostraAvviso(); clearTimeout(timerMotivo); timerMotivo = setTimeout(() => { if (error === msg) salvato(); }, 5000); }
const pulsante = (attrs, manca, azione, testo) => h('button', { ...attrs, class: attrs.class + (manca ? ' spento' : ''), onclick: manca ? () => spiegaPerche(manca) : azione }, testo);
const elenco = l => l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' e ' + l[l.length - 1];
const SENZA_RETE = 'Senza rete: riprovo da solo appena torna.';
const configured = !Object.values(firebaseConfig).some(v => String(v).includes('INCOLLA'));
let db = null, stateRef = null;
if (configured) {
  db = getFirestore(initializeApp(firebaseConfig));
  stateRef = doc(db, 'capodanno', 'stato');
  onSnapshot(stateRef, snap => {
    // senza rete il primo dato arriva vuoto: non vuol dire che la lista è vuota, quindi non si dimentica chi sei
    if (!snap.exists() && snap.metadata?.fromCache) { error = SENZA_RETE; render(); return; }
    if (error === SENZA_RETE) error = '';
    const v = snap.exists() ? snap.data() : {};
    state = { people: v.people || [], teams: v.teams || [], sesso: v.sesso || {}, votingOpen: !!v.votingOpen, opened: !!v.opened, revealed: v.revealed || [], nominated: v.nominated || [], revealedAt: v.revealedAt || {}, presenter: v.presenter || null, presenterMode: v.presenterMode || 'staffetta', giallo: { ...NO_GIALLO, ...(v.giallo || {}) }, tavola: v.tavola || null, gioco: v.gioco?.tipo ? v.gioco : null, assassino: v.assassino?.id ? v.assassino : null, urne: v.urne || null, torneo: v.torneo || {}, scelte: v.scelte || {}, spesa: v.spesa || {}, presenze: v.presenze || {} };
    // un voto arrivato dopo la chiusura ricrea un pezzo di gioco senza tipo: qui sopra non conta come partita aperta
    if (!state.votingOpen && !state.opened) { flow = null; save('voto', null); }
    if (!loaded && me && state.giallo.call?.to === me && state.giallo.round === 0 && !state.giallo.allarme) tab = 'giallo';
    loaded = true; rimandaPartite(); rimandaSchede();
    if (me && state.people.length && !state.people.includes(me)) { me = null; save('me', null); if (tab !== 'regia') tab = 'chi'; }
    ridisegna();
  }, e => { error = 'Non riesco a leggere i dati: controlla le regole di Firestore. (' + e.code + ')'; render(); });
  onSnapshot(collection(db, 'ballots'), snap => {
    ballots = snap.docs.map(d => ({ id: d.id, ...d.data() })); if (!snap.metadata?.fromCache) schedeLette.ballots = true; rimandaSchede();
    ridisegna();
  }, () => {});
  onSnapshot(collection(db, 'accuse'), snap => {
    accuse = snap.docs.map(d => ({ id: d.id, ...d.data() })); if (!snap.metadata?.fromCache) schedeLette.accuse = true; rimandaSchede();
    ridisegna();
  }, () => {});
}
async function patch(p) {
  try { await setDoc(stateRef, p, { merge: true }); salvato(); }
  catch (e) { error = 'Salvataggio non riuscito (' + e.code + '). Controlla la connessione e riprova.'; render(); }
}

// passi che valgono una volta sola (aprire una busta, un'uccisione): si riparte dai dati del server. f dà i campi da scrivere, o null se non serve più
let occupato = false;
async function transazione(f) {
  if (occupato) return false; occupato = true; render();
  try {
    const ok = await runTransaction(db, async t => { const c = f((await t.get(stateRef)).data() || {}); if (!c) return false; t.update(stateRef, c); return true; });
    salvato(); return ok;
  } catch (e) { error = 'Non salvato: serve la rete. Riprova tra poco.'; return false; }
  finally { occupato = false; render(); }
}
// giallo: si scrive solo quello che cambia. Così un telefono rimasto senza rete non riporta indietro il giro quando si ricollega
async function patchGiallo(campi) {
  try { await updateDoc(stateRef, Object.fromEntries(Object.entries(campi).map(([k, v]) => ['giallo.' + k, v]))); salvato(); }
  catch (e) { error = 'Salvataggio non riuscito (' + e.code + '). Controlla la connessione e riprova.'; render(); }
}

// scelta dei piatti: un campo per portata, così due squadre che scelgono insieme non si sovrascrivono
async function scegli(portata, id) {
  try { await updateDoc(stateRef, { ['scelte.' + portata]: id }); salvato(); }
  catch (e) { error = 'Salvataggio non riuscito (' + e.code + '). Controlla la connessione e riprova.'; render(); }
}
const azzeraScelte = () => updateDoc(stateRef, { scelte: {} }).catch(() => {});

/* ---------- helper DOM ---------- */
function h(tag, attrs, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === false || v == null) continue;
    if (k === 'class') el.className = v;
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const kid of kids.flat()) { if (kid == null || kid === false) continue; el.append(kid.nodeType ? kid : document.createTextNode(String(kid))); }
  return el;
}
const go = t => { tab = t; confirm = null; error = ''; partitaSalvata = ''; render(); window.scrollTo(0, 0); };
// il voto a metà resta anche se cambi scheda o si ricarica l'app
let votoLetto = '';
function ricordaVoto() { if (me && votoLetto === me) save('voto', flow ? JSON.stringify({ chi: me, urne: state.urne, flow }) : null); }
function riprendiVoto() {
  if (!me || votoLetto === me) return; votoLetto = me; flow = null;
  try { const v = JSON.parse(load('voto') || 'null'); if (v && v.chi === me && (v.urne || null) === state.urne && v.flow?.votes) flow = v.flow; } catch {}
}
const myBallot = () => me && ballots.find(b => b.id === slug(me));

/* ---------- schermate ---------- */
function screenChi() {
  if (!state.people.length) return [h('div', { class: 'box' }, h('h2', {}, 'Quasi pronti'),
    h('p', { class: 'sub' }, 'L’organizzatore sta preparando la lista dei partecipanti. Riapri tra poco.'))];
  return [h('div', { class: 'box' },
    h('h3', {}, 'Benvenuto'), h('h2', {}, 'Chi sei?'),
    h('p', { class: 'sub' }, 'Tocca il tuo nome: il telefono se lo ricorda.'),
    h('div', { class: 'names' }, state.people.map(p => h('button', { class: 'name', onclick: () => { me = p; save('me', p); go(HOME); } }, p))))];
}

// spunte della spesa condivise tra tutti i telefoni: un campo per voce, così due persone che spuntano insieme non si sovrascrivono
async function spunta(k, v) {
  state.spesa = { ...state.spesa, [k]: v }; render();
  try { await updateDoc(stateRef, { ['spesa.' + k]: v }); salvato(); }
  catch (e) { error = 'Salvataggio non riuscito (' + e.code + '). Controlla la connessione e riprova.'; render(); }
}
const vocePresa = k => !!state.spesa[k];
function bottoneVoce(k, cosa, qt, onPresa) {
  const preso = vocePresa(k);
  return h('button', { class: 'nominee', 'data-k': 'v' + k, 'aria-pressed': preso ? 'true' : 'false', onclick: () => { spunta(k, !preso); if (!preso && onPresa) onPresa(); } },
    h('span', {}, cosa), h('small', {}, qt));
}

// lista della spesa unica: spesa comune + ingredienti dei piatti scelti dalle squadre (dosi per 6).
// Le voci "dalla spesa comune" o "da casa" dei piatti non si ripetono; quelle uguali in due piatti si sommano (reti e cassette no).
var listaAperta = null; // null = ancora non toccata: aperta di default
function vociPiatti() {
  const piatti = PORTATE.map(p => dishById((state.scelte || {})[p.id])).filter(Boolean);
  const per = new Map();
  for (const d of piatti) (SPESA[d.id] || []).forEach(([cosa, qt], i) => {
    if (/dalla spesa comune|^da casa|: da casa/i.test(qt)) return;
    const x = per.get(cosa);
    if (x) { x.qts.push(qt); x.piatti.push(d.label); } else per.set(cosa, { k: 'd-' + d.id + '-' + i, cosa, qts: [qt], piatti: [d.label] });
  });
  return [...per.values()].map(x => {
    let qt = x.qts[0];
    if (x.qts.length > 1) {
      const n = x.qts.map(q => parseInt(q, 10));
      const prezzo = (x.qts.map(q => (q.match(/\(([^)]*)\)/) || [])[1]).find(Boolean) || '').replace(/ l’un[oa]$/, '');
      // reti e cassette bastano per più piatti (limoni, cipolle): se ne prende il massimo, il resto si somma
      const sfuso = /\brete\b|minicollo|cassa/i.test(x.cosa);
      qt = !n.every(v => v > 0) ? x.qts.join(' + ')
        : sfuso ? Math.max(...n) + ' (' + prezzo + '): basta per tutti i piatti'
        : n.reduce((t, v) => t + v, 0) + ' in tutto' + (prezzo ? ' (' + prezzo + ' l’uno)' : '');
    }
    return { k: x.k, cosa: x.cosa, qt: qt + ' · ' + x.piatti.join(', ') };
  });
}
function boxLista() {
  const dp = vociPiatti();
  const gruppi = COMUNE.map(g => ({ titolo: g.gruppo, voci: g.voci.map(([cosa, qt, nota, id]) => ({ k: id, cosa, qt: qt + (nota ? ' · ' + nota : '') })) }));
  if (dp.length) gruppi.splice(2, 0, { titolo: 'Cena dei mondi (piatti scelti, dosi per 6)', voci: dp });
  const tutte = gruppi.flatMap(g => g.voci);
  const presi = tutte.filter(v => vocePresa(v.k)).length;
  return h('details', { class: 'box ricetta', open: listaAperta !== false, ontoggle: e => { listaAperta = e.target.open; } },
    h('summary', {}, h('h3', {}, 'Lista della spesa · 30 mattina'), h('strong', {}, presi + ' su ' + tutte.length + ' nel carrello'),
      h('span', { class: 'small' }, 'Tutto in un elenco: spesa comune e piatti scelti per la cena dei mondi. Le spunte le vedono tutti in tempo reale: dividetevi i reparti.')),
    gruppi.map(g => [h('p', { class: 'squadra-piatto' }, g.titolo),
      h('div', { class: 'spesa' }, g.voci.map(v => bottoneVoce(v.k, v.cosa, v.qt)))]).flat());
}

// scelta del piatto per una portata della squadra: tre proposte, si può cambiare fino agli Oscar
// disegnino a tratto per ogni passaggio di ricetta, scelto dalle parole del passaggio (svg fissi del repo)
const PASSI = [
  [/sbatti|monta |frust/i, '<path d="M12 14 L12 22"/><path d="M12 14 C6 10 7 2 12 2 C17 2 18 10 12 14 M12 14 C9.5 10 9.6 3 12 2 C14.4 3 14.5 10 12 14"/>'],
  [/frigo/i, '<rect x="6" y="2.5" width="12" height="19" rx="1.6"/><path d="M6 9.5 L18 9.5 M8.6 5 L8.6 7.4 M8.6 12 L8.6 15.4"/>'],
  [/padell|piastra/i, '<ellipse cx="10" cy="13.5" rx="7" ry="4.2"/><path d="M16.6 12.2 L22.4 9.4"/><path d="M6.5 12.6 C8 11.6 11 11.4 13 12" stroke-width="1"/>'],
  [/forn/i, '<rect x="3" y="4" width="18" height="16.5" rx="1.4"/><rect x="6" y="10" width="12" height="7.6" rx=".8"/><path d="M6.5 6.8 L6.6 6.8 M9.5 6.8 L9.6 6.8 M14 6.8 L18 6.8"/>'],
  [/pentol|riso:|bagnomaria|brodo/i, '<path d="M4.5 10 L19.5 10 L18.8 19 C18.7 20 18 20.5 17 20.5 L7 20.5 C6 20.5 5.3 20 5.2 19 Z"/><path d="M2.4 11.4 L4.6 11.4 M19.4 11.4 L21.6 11.4 M5.2 10 C7.5 6.6 16.5 6.6 18.8 10 M12 6 L12 7.4"/>'],
  [/tagli|trit|affett|sbuccia|separa|grattugi/i, '<path d="M6.4 17.6 L16.4 7.6 C18.4 5.6 20.8 4.6 21.8 5.6 C21.3 7.6 18.8 10.1 16.8 12.1 L10.4 18.6 Z"/><path d="M6.4 17.6 L2.4 21.6" stroke-width="2.6"/>'],
  [/servi|tavola|rovescia|farcisci/i, '<ellipse cx="12" cy="14" rx="9.5" ry="4.2"/><ellipse cx="12" cy="13.6" rx="5.4" ry="2.1" stroke-width="1"/>']
];
function iconaPasso(testo) {
  const t = (PASSI.find(([re]) => re.test(testo)) || [0, ''])[1];
  const sp = document.createElement('span'); sp.className = 'icona-passo'; // senza parole adatte resta vuoto
  if (!t) return sp;
  sp.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${t}</svg>`;
  return sp;
}
function boxScelta(p) {
  const scelto = dishById(state.scelte[p.id]);
  const opzioni = DISHES.filter(d => d.slot === p.id);
  const altro = scelto && scelto.forno ? DISHES.find(d => d.forno && d.id !== scelto.id && state.scelte[d.slot] === d.id) : null;
  const bloccato = state.votingOpen || state.opened;
  if (scelto && (bloccato || scegliendo !== p.id)) return h('div', { class: 'box' }, h('h3', {}, p.label + ' · ' + p.country), h('p', { class: 'big-dish', style: 'font-size:24px' }, scelto.label),
    h('p', { class: 'sub' }, scelto.desc),
    altro ? h('p', { class: 'small' }, 'Il forno è uno solo e lo usa anche l’altra squadra (' + altro.label + '): mettetevi d’accordo sugli orari.') : null,
    bloccato ? null : h('button', { class: 'btn ghost', onclick: () => { scegliendo = p.id; render(); } }, 'Cambia piatto'));
  return h('div', { class: 'box gold' }, h('h3', {}, p.label + ' · ' + p.country), h('h2', {}, 'Scegliete il piatto'),
    h('p', { class: 'sub' }, 'Decidete insieme: la scelta vale per tutta la squadra e la vedono tutti i compagni.'),
    h('div', { class: 'opzioni' }, opzioni.map(d => h('button', { class: 'nominee', 'data-k': 's' + p.id + ':' + d.id, 'aria-pressed': scelto && scelto.id === d.id ? 'true' : 'false', onclick: () => { scegliendo = null; scegli(p.id, d.id); } },
      h('b', {}, d.label), h('small', {}, d.desc + (d.forno && !/forno/i.test(d.desc) ? ' Usa il forno.' : ''))))),
    scelto ? h('button', { class: 'btn ghost', onclick: () => { scegliendo = null; render(); } }, 'Tieni ' + scelto.label) : null);
}
let scegliendo = null;

function screenSquadra() {
  const out = [];
  if (!state.teams.length) {
    out.push(h('div', { class: 'box' }, h('h3', {}, 'Cena giro del mondo'), h('h2', {}, 'Squadre ancora da sorteggiare'),
      h('p', { class: 'sub' }, 'Il sorteggio si fa alla Metro il 30 mattina. Appena estratte, qui vedrai la tua squadra e cosa cucinare; i piatti che scegliete entrano da soli nella lista della spesa qui sotto.')));
    out.push(boxLista());
    return out;
  }
  const t = teamOf(state.teams, me);
  if (t) {
    const m = menuById(t.menu); const mates = t.members.filter(x => x !== me);
    out.push(h('div', { class: 'box gold reveal' },
      h('h3', {}, 'La tua squadra · ' + m.course),
      h('p', { class: 'big-dish', style: 'font-size:clamp(32px,10vw,42px)' }, nazioniConBandiere(m.country, h)),
      h('p', { style: 'font-size:18px;font-weight:600' }, m.dish),
      h('p', { class: 'sub' }, mates.length ? 'Cucini con ' + mates.join(', ') : 'Cucini da solo: tutta la gloria è tua')));
    out.push(h('div', { class: 'box' }, h('h3', {}, 'Quando si cucina'),
      h('div', { class: 'list' },
        h('div', { class: 'item' }, h('b', {}, 'Mercoledì 30'), h('span', {}, 'Dalle 17:30 ai fornelli, con la tua squadra')),
        h('div', { class: 'item' }, h('b', {}, '20:00'), h('span', {}, 'A tavola: si servono le portate')))));
    const portate = PORTATE.filter(p => p.menu === t.menu);
    for (const p of portate) out.push(boxScelta(p));
    const piatti = portate.map(p => dishById(state.scelte[p.id])).filter(Boolean);
    for (const d of piatti) { const r = RICETTE[d.id]; if (!r) continue;
      out.push(h('details', { class: 'box ricetta' }, h('summary', {}, h('h3', {}, 'Ricetta · ' + r.portata + ' · ' + d.country), h('strong', {}, d.label), h('span', { class: 'small' }, 'Dosi per 6 · ' + r.tempo)),
        h('ol', { class: 'passi' }, r.passi.map(x => h('li', {}, iconaPasso(x), h('span', {}, x)))))); }
  } else if (me) {
    out.push(h('div', { class: 'box' }, h('p', { class: 'sub' }, 'Non sei in nessuna squadra: chiedi all’organizzatore di rifare il sorteggio.')));
  }
  out.push(boxLista());
  return out;
}

function screenOscar() {
  const cats = activeCategories(state); riprendiVoto();
  if (myBallot() || (!state.votingOpen && !state.opened)) flow = null;
  if (state.opened && flow) { flow = null; error = 'Le urne sono state chiuse prima che imbucassi la scheda: il tuo voto non conta.'; }
  if (state.opened) return screenSpoglio(spoglioCategories(state));
  if (!state.votingOpen) return [h('div', { class: 'box' }, h('h3', {}, 'Gli Oscar del Capodanno'), h('h2', {}, 'Le urne sono chiuse'),
    h('p', { class: 'sub' }, 'Si vota il 1° gennaio. Le categorie:'),
    h('ol', { class: 'premi' }, CATEGORIES.map(c => h('li', {}, h('span', {}, c.label),
      c.kind === 'auto' ? h('small', {}, ' · dalle accuse del giallo') : c.kind === 'torneo' ? h('small', {}, ' · dal torneo dei giochi') : null))))];
  if (myBallot()) return [h('div', { class: 'box reveal' }, h('h3', {}, 'Scheda nell’urna'), h('h2', {}, 'Hai votato'),
    h('p', { class: 'sub' }, `Hanno votato ${ballots.length} su ${state.people.length}. Le buste si aprono tutti insieme.`))];
  if (!flow) return [h('div', { class: 'box' }, h('h3', {}, 'Urne aperte'), h('h2', {}, 'Tocca a te, ' + me),
    h('p', { class: 'sub' }, `${cats.length} categorie, voto segreto. Non puoi votare te stesso, ma il piatto della tua squadra sì. Dopo aver imbucato non si cambia.`),
    h('button', { class: 'btn big', onclick: () => { flow = { i: 0, votes: {} }; render(); } }, 'Inizia a votare'))];
  for (const c of cats) if (flow.votes[c.id] && !nominees(c, me, state).some(n => n.value === flow.votes[c.id])) { delete flow.votes[c.id]; flow.i = Math.min(flow.i, cats.indexOf(c)); }
  if (flow.i < cats.length) {
    const c = cats[flow.i]; const pick = flow.votes[c.id];
    return [h('p', { class: 'step' }, `Categoria ${flow.i + 1} di ${cats.length}`),
      h('h2', { style: 'text-align:center' }, c.label), c.note ? h('p', { class: 'sub', style: 'text-align:center' }, c.note) : null,
      h('div', { class: 'nominees' }, nominees(c, me, state).map(n => h('button', { class: 'nominee', 'aria-pressed': pick === n.value ? 'true' : 'false',
        onclick: () => { flow.votes[c.id] = n.value; salvato(); render(); } }, n.label, n.sub ? h('small', {}, n.sub) : null))),
      h('div', { class: 'row' },
        h('button', { class: 'btn ghost', style: 'flex:1', onclick: () => { if (flow.i === 0) flow = null; else flow.i--; render(); } }, 'Indietro'),
        pulsante({ class: 'btn', style: 'flex:2' }, !pick && 'Tocca un nome per andare avanti.', () => { flow.i++; error = ''; render(); window.scrollTo(0, 0); }, flow.i === cats.length - 1 ? 'Rivedi la scheda' : 'Avanti'))];
  }
  return [h('div', { class: 'box' }, h('h3', {}, 'La tua scheda'), h('h2', {}, 'Tutto giusto?'),
    h('div', { class: 'summary' }, cats.map(c => h('div', {}, h('span', { class: 'sub' }, c.label), h('span', {}, c.kind === 'dish' && dishById(flow.votes[c.id]) ? dishById(flow.votes[c.id]).label : flow.votes[c.id])))),
    h('button', { class: 'btn big', onclick: castVote }, 'Imbuca la scheda'),
    h('button', { class: 'btn ghost big', onclick: () => { flow.i = 0; render(); } }, 'Correggi'))];
}
// scheda e accusa restano sul telefono finché il server non le ha prese: se chiudi l'app senza rete, ripartono alla prossima apertura
const chiaveInvio = coll => 'invia:' + coll;
function inviaScheda(coll, body, sessione) {
  save(chiaveInvio(coll), JSON.stringify({ body, sessione }));
  return setDoc(doc(db, coll, slug(body.voter)), body).then(() => save(chiaveInvio(coll), null), e => { save(chiaveInvio(coll), null); throw e; });
}
const rimandate2 = {};
function rimandaScheda(coll, gia, aperta, sessione) {
  if (rimandate2[coll]) return; let v; try { v = JSON.parse(load(chiaveInvio(coll)) || 'null'); } catch {}
  if (!v?.body) { rimandate2[coll] = true; return; }
  if (!loaded) return; rimandate2[coll] = true;
  if (aperta && v.sessione === sessione && !gia.some(x => x.id === slug(v.body.voter))) inviaScheda(coll, v.body, sessione).catch(() => {}); else save(chiaveInvio(coll), null);
}
const sessioneGiallo = () => state.giallo.via || 0;
function rimandaSchede() {
  if (schedeLette.ballots) rimandaScheda('ballots', ballots, state.votingOpen, state.urne);
  if (schedeLette.accuse) rimandaScheda('accuse', accuse, state.giallo.accuse && !state.giallo.solved, sessioneGiallo());
}
async function castVote() {
  const f = flow, chi = me;
  const body = { voter: me, votes: flow.votes, at: new Date().toISOString() };
  try { await inviaScheda('ballots', body, state.urne); if (me === chi) flow = null; error = ''; render(); }
  catch (e) { if (me === chi) flow = f; error = 'La scheda non è stata salvata (' + e.code + '). Se avevi già votato non puoi rivotare.'; render(); }
}

// Cerimonia: per ogni busta il presentatore legge le nomination, poi «E l'Oscar va a…»
// (3 secondi di attesa su tutti i telefoni), poi il vincitore ha 30 secondi di discorso.
const DISCORSO = 30000;
let sbircia = null; // busta di cui il presentatore ha già visto il vincitore (solo su questo telefono)
function esito(c) {
  if (c.kind === 'torneo') {
    const rows = classifica(state.torneo, state.people).filter(r => r[1] > 0); const top = rows.length ? rows[0][1] : 0;
    const t = { rows, top, winners: rows.filter(r => r[1] === top).map(r => r[0]) };
    return { t, nome: v => v, squadre: [], nomi: nominations(rows).map(r => r[0]), vincitori: t.winners, persone: t.winners, punti: true };
  }
  if (c.kind === 'auto') {
    const d = detectives(accuse.filter(a => a.voter !== state.giallo.narrator), GIALLO.culprit);
    return { nomi: d.slice(0, 3).map(x => x.voter), vincitori: d.length ? [d[0].voter] : [], dopo: d.slice(1), persone: d.length ? [d[0].voter] : [], d };
  }
  const t = tally(ballots, c.id);
  const nome = v => c.kind === 'dish' && dishById(v) ? dishById(v).label + ' (' + dishById(v).country + ')' : v;
  const squadre = c.kind === 'dish' ? [...new Set(t.winners.map(v => dishById(v)?.menu))].map(m => (state.teams || []).find(x => x.menu === m)).filter(Boolean) : [];
  return { t, nome, squadre, nomi: nominations(t.rows).map(r => nome(r[0])).sort((x, y) => x.localeCompare(y)),
    vincitori: t.winners.map(nome), persone: c.kind === 'dish' ? squadre.flatMap(x => x.members) : t.winners };
}
// la busta la vede solo chi presenta (in modalità «Tutti» chiunque la apra)
const presenta = () => state.presenterMode === 'app' || (!!state.presenter && state.presenter === me);
function prossimoPresentatore(e) {
  const m = state.presenterMode, ppl = state.people;
  const caso = l => l.length ? l[Math.floor(Math.random() * l.length)] : state.presenter;
  if (m === 'staffetta') { const l = e.persone.filter(p => p !== state.giallo.narrator); return l.length ? caso(l) : state.presenter; }
  if (m === 'sorteggio') return caso(ppl.filter(p => p !== state.presenter && p !== state.giallo.narrator));
  return state.presenter;
}
function apriBusta(c) {
  const presenter = prossimoPresentatore(esito(c));
  transazione(v => (v.revealed || []).includes(c.id) ? null : { revealed: [...(v.revealed || []), c.id], ['revealedAt.' + c.id]: new Date().toISOString(), presenter });
}
// conti alla rovescia: aggiorna solo i numeri, e ridisegna quando una fase finisce
let ticker = null;
function tick(on) {
  if (on && !ticker) ticker = setInterval(() => {
    const els = document.querySelectorAll('[data-end]');
    if (!els.length || (tab !== 'oscar' && tab !== 'giochi')) return tick(false);
    for (const el of els) {
      const left = +el.dataset.end - Date.now();
      if (left <= 0) return render();
      if (el.dataset.dur) el.style.width = left / +el.dataset.dur * 100 + '%';
      else el.textContent = Math.ceil(left / 1000) + (el.dataset.s ? ' s' : '');
    }
  }, 250);
  if (!on && ticker) { clearInterval(ticker); ticker = null; }
}

function screenSpoglio(cats) {
  const ora = x => new Date(x.at).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  const corrente = cats.find(c => !state.revealed.includes(c.id));
  const chi = state.presenterMode === 'app' ? 'L’app: tocca chi vuoi' : state.presenter || 'da scegliere in Regia';
  const out = [h('div', { class: 'box' }, h('h3', {}, 'Gli Oscar del Capodanno'),
    h('h2', {}, corrente ? (state.presenter === me && state.presenterMode !== 'app' ? 'Presenti tu' : 'Presenta: ' + chi) : 'Cerimonia finita'),
    h('p', { class: 'sub' }, corrente
      ? (state.presenterMode === 'app' ? 'Presenta chi vuole, uno alla volta. Leggi ad alta voce categoria e nomination, poi guarda il vincitore e annuncialo. Poi ha 30 secondi per il discorso.' : presenta() ? 'Le buste le vedi solo tu. Leggi ad alta voce categoria e nomination, poi guarda il vincitore e annuncialo. Poi ha 30 secondi per il discorso.' : 'Ascolta il presentatore: qui compare il vincitore appena lo annuncia.')
      : 'Tutte le statuette sono state consegnate.'))];
  let attivo = false;
  for (const c of cats) {
    const open = state.revealed.includes(c.id), nom = state.nominated.includes(c.id), cur = c === corrente;
    const e = esito(c);
    const kids = [h('h3', {}, c.label)];
    if (open) {
      const t0 = Date.parse(state.revealedAt[c.id] || 0) || 0, dt = Date.now() - t0;
      {
        kids.push(h('p', { class: 'winner' }, e.vincitori.length ? elenco(e.vincitori) : c.kind === 'auto' ? 'Nessuno' : e.punti ? 'Nessun punto' : 'Nessun voto'));
        if (c.kind === 'auto') {
          kids.push(h('p', { class: 'sub' }, e.d.length ? 'Il primo ad accusare il colpevole, alle ' + ora(e.d[0]) + '.' : 'Nessuno ha accusato il colpevole.'));
          if (e.dopo.length) kids.push(h('p', { class: 'small' }, 'Dopo: ' + e.dopo.map(x => x.voter + ' (' + ora(x) + ')').join(', ')));
        } else {
          if (e.squadre.length) kids.push(h('p', { class: 'sub' }, 'Vince la squadra ' + e.squadre.map(x => (menuById(x.menu)?.country ?? '') + ' (' + x.members.join(', ') + ')').join(' e la squadra ')));
          else if (e.t.winners.length > 1) kids.push(h('p', { class: 'sub' }, `Ex aequo: ${e.t.winners.length === 2 ? 'due' : e.t.winners.length} statuette.`));
        }
        const left = DISCORSO - dt;
        if (left > 0 && e.vincitori.length) { attivo = true; kids.push(h('div', { class: 'speech' }, h('b', {}, 'Discorso di ringraziamento'), h('span', { class: 'count', 'data-end': t0 + DISCORSO, 'data-s': 1 }, Math.ceil(left / 1000) + ' s'), h('span', { class: 'bar' }, h('i', { 'data-end': t0 + DISCORSO, 'data-dur': DISCORSO, style: `width:${left / DISCORSO * 100}%` })))); }
        else if (e.t) kids.push(h('div', { class: 'tally' }, e.t.rows.map(([n, k]) => h('div', {}, h('span', {}, e.nome(n)), h('span', { class: 'count' }, `${k} ${e.punti ? (k === 1 ? 'punto' : 'punti') : k === 1 ? 'voto' : 'voti'}`),
          h('span', { class: 'bar' }, h('i', { style: `width:${e.t.top ? k / e.t.top * 100 : 0}%` }))))));
      }
    } else if (nom && cur && presenta()) {
      kids.push(h('p', { class: 'step', style: 'text-align:left' }, 'Solo per te · leggi le nomination'),
        e.nomi.length ? h('ul', { class: 'nomi' }, e.nomi.map(n => h('li', {}, n))) : h('p', { class: 'sub' }, c.kind === 'auto' ? 'Nessuno ha indovinato il colpevole.' : 'Nessun voto.'));
      if (sbircia !== c.id) kids.push(h('button', { class: 'btn', onclick: () => { sbircia = c.id; render(); } }, 'E l’Oscar va a… (guarda il vincitore)'));
      else kids.push(h('p', { class: 'step', style: 'text-align:left' }, 'Annuncia ad alta voce'),
        h('p', { class: 'winner' }, e.vincitori.length ? elenco(e.vincitori) : c.kind === 'auto' ? 'Nessuno' : e.punti ? 'Nessun punto' : 'Nessun voto'),
        h('button', { class: 'btn', onclick: () => apriBusta(c) }, 'Annunciato: parte il discorso'));
    } else if (nom && cur) {
      kids.push(h('p', { class: 'sub' }, 'Il presentatore ha aperto la busta: ascolta le nomination…'));
    } else if (cur && presenta()) {
      kids.push(c.note ? h('p', { class: 'small' }, c.note) : null, h('button', { class: 'btn', onclick: () => transazione(v => (v.nominated || []).includes(c.id) ? null : { nominated: [...(v.nominated || []), c.id] }) }, 'Apri la busta'));
    } else kids.push(h('p', { class: 'sub' }, cur ? 'Busta ancora sigillata' : 'Dopo'));
    out.push(h('div', { class: 'envelope' + (open ? ' reveal' : '') + (cur ? ' current' : '') }, kids));
  }
  tick(attivo);
  return out;
}

/* ---------- giallo ---------- */
function charById(id) { return GIALLO.characters.find(c => c.id === id); }
// nome, ruolo e ritratto del personaggio secondo il sesso di chi lo interpreta
function pers(a) {
  const c = charById(a.c), s = state.sesso[a.p], n = NOMI[a.c];
  return { name: s && n ? n[s][0] : c.name, role: s && n ? n[s][1] : c.role, key: s ? a.c + '-' + s : null, sesso: s };
}
function ritratto(key, cls) {
  const svg = key && RITRATTI[key];
  return svg ? h('img', { class: cls || 'ritratto', alt: '', src: 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg) }) : null;
}
const genere0 = (t, s, id) => !s ? t : s === 'F' ? femminile(id, t.replace(/un figlio o una figlia/g, 'una figlia')) : t.replace(/un figlio o una figlia/g, 'un figlio');
// accorda anche i riferimenti agli altri personaggi interpretati da ragazze (es. «il segretario» → «la segretaria»)
// testo lungo: la prima frase fa da attacco, il resto va a capo ogni due frasi
function paragrafi(t) {
  const frasi = t.match(/[^.!?]+[.!?]+(\s+|$)/g) || [t];
  const out = [h('p', { class: 'attacco' }, frasi[0].trim())];
  for (let i = 1; i < frasi.length; i += 2) out.push(h('p', { class: 'sub' }, frasi.slice(i, i + 2).join('').trim()));
  return out;
}
const altri = t => (state.giallo.assign || []).reduce((x, a) => pers(a).sesso === 'F' && RIF_F[a.c] ? RIF_F[a.c].reduce((y, [m, f]) => y.split(m).join(f), x) : x, t || '');
const genere = (t, s, id) => altri(genere0(t, s, id));
// come interpretare il personaggio: carattere, voce, frasi, gesto, cosa pensa degli altri
function boxCarattere(k, titolo) {
  if (!k) return null;
  const nome = id => { if (id === 'ottavio') return 'Ottavio'; const a = (state.giallo.assign || []).find(x => x.c === id); return a ? pers(a).name + ' (' + a.p + ')' : null; };
  const opinioni = Object.entries(k.altri || {}).map(([id, t]) => [nome(id), t]).filter(([n]) => n);
  return h('details', { class: 'box ricetta' }, h('summary', {}, h('h3', {}, titolo || 'Come lo interpreti'), h('span', { class: 'small' }, 'Carattere, voce, frasi e cosa pensi degli altri')),
    h('h3', {}, 'Carattere'), h('p', {}, altri(k.tipo)), h('h3', {}, 'Come parli'), h('p', {}, altri(k.voce)),
    h('h3', {}, 'Frasi da usare'), h('ul', {}, k.frasi.map(f => h('li', {}, altri(f)))), h('h3', {}, 'Il tuo gesto'), h('p', {}, altri(k.gesto)),
    opinioni.length ? h('h3', {}, 'Cosa pensi degli altri') : null,
    opinioni.length ? h('div', { class: 'list' }, opinioni.map(([n, t]) => h('div', { class: 'item' }, h('b', {}, n), h('span', {}, altri(t))))) : null);
}
(() => { const st = document.createElement('style'); st.textContent =
  '.ritratto{display:block;width:min(240px,70%);margin:0 auto 4px;aspect-ratio:540/620;filter:drop-shadow(0 6px 16px rgba(0,0,0,.35))}' +
  '.galleria{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px 10px}' +
  '.galleria figure{margin:0;display:flex;flex-direction:column;align-items:center;text-align:center;gap:2px}' +
  '.galleria img,.galleria .vuoto{width:100%;aspect-ratio:540/620}.galleria .vuoto{border:2px solid var(--line);border-radius:50%/44%}' +
  '.galleria b{font-family:var(--display);font-size:20px;line-height:1}.galleria small{color:var(--faint);font-size:12px;line-height:1.2}.galleria .mine b{color:var(--gold)}' +
  '.sx{display:inline-flex;border:1px solid var(--line);border-radius:999px;overflow:hidden}.sx button{background:none;border:0;color:var(--faint);font:700 12px var(--body);padding:4px 9px;min-height:30px;cursor:pointer}' +
  '.sx button[aria-pressed="true"]{background:var(--gold);color:var(--night)}' +
  '.cartellino{width:min(300px,82%);margin:0 auto}.cartellino svg{display:block;width:100%;height:auto;filter:drop-shadow(0 6px 16px rgba(0,0,0,.35))}';
  document.head.append(st); })();
function galleria(list, withNarrator) {
  const g = state.giallo;
  const figs = list.map(a => { const x = pers(a); return h('figure', { class: a.p === me ? 'mine' : null }, ritratto(x.key, ' ') || h('div', { class: 'vuoto' }), h('b', {}, x.name), h('small', {}, x.role + ' · ' + a.p)); });
  if (withNarrator && g.narrator) figs.unshift(h('figure', {}, ritratto('ottavio', ' '), h('b', {}, GIALLO.ottavio.name), h('small', {}, 'La vittima · ' + g.narrator)));
  return h('div', { class: 'galleria' }, figs);
}
// i cartellini li stampa il narratore: nell’app non si scaricano
function svgEl(svg, cls) { const d = h('div', { class: cls }); d.innerHTML = svg; return d; }
const myChar = () => { const a = state.giallo.assign.find(x => x.p === me); return a && charById(a.c); };
const myAccusa = () => me && accuse.find(a => a.id === slug(me));

function screenGiallo() {
  const g = state.giallo; const out = [];
  // prima del ritrovamento i giocatori non sanno ancora che Ottavio morirà
  const morto = !!g.allarme || g.round > 0;
  const prologo = GIALLO.setting.split(' Dopo il brindisi')[0];
  out.push(h('div', { class: 'box' }, h('h3', {}, 'Cena con delitto · 31 sera'), h('h2', {}, GIALLO.title), ...paragrafi(altri(morto ? GIALLO.setting : prologo))));
  if (!g.assign.length) {
    out.push(h('div', { class: 'box' }, h('p', { class: 'sub' }, 'I personaggi si assegnano da soli appena qualcuno apre l’app: tra un attimo qui vedrai chi sei. Il resto lo scoprirai durante la serata.')));
    return out;
  }
  if (me && me === g.narrator) return [...(g.solved ? boxSoluzione() : []), ...out, ...screenNarratore()];
  const c = myChar();
  if (c) {
    const x = pers(state.giallo.assign.find(a => a.p === me));
    out.push(h('div', { class: 'box gold reveal' }, h('h3', {}, 'Il tuo personaggio · ' + x.role), h('p', { class: 'big-dish' }, x.name),
      h('p', {}, genere(c.intro, x.sesso, c.id)),
      h('p', { style: 'font-size:15px;font-weight:600' }, 'Porta a tracolla il cartellino che ti ha dato Ottavio. Scheda segreta della busta e telefono: non farli vedere a nessuno.')));
    if (c.carattere) out.push(boxCarattere(c.carattere));
    if (!morto) { const bo = boxOutfit(c.id, x.sesso); if (bo) out.push(bo); }
    if (g.call && g.call.to === me && !g.allarme && g.round === 0) out.unshift(h('div', { class: 'box gold' }, h('h3', {}, 'Nello studio'),
      h('p', {}, 'Quando trovi il maestro, premi qui e grida: «Il maestro è morto!»'),
      h('button', { class: 'btn big', onclick: () => patchGiallo({ allarme: { at: Date.now() } }) }, 'Allarme!')));
    if (!morto) out.push(h('div', { class: 'box' }, h('p', { class: 'sub' }, 'Goditi l’aperitivo nei panni del tuo personaggio. Il resto arriva sul telefono durante la serata.')));
    if (mosseAttive(g) && GIALLO.mosse[c.id]) out.push(boxMosse(c.id));
    else if (!morto && g.round === 0 && !g.via) out.push(h('div', { class: 'box gold' }, h('h3', {}, 'L’ora che conta'),
      h('p', {}, 'Fino al discorso del maestro vale l’ora vera. Dal discorso in poi guarda solo il telefono: quando il maestro dà il via, qui parte l’orologio della villa (dalle 19:20, a metà velocità) e ti avvisa quando tocca a te. Dal via all’allarme ti muovi solo quando te lo dice l’orologio: niente bagno, niente giri per casa.')));
    if (!morto && g.task && g.task.to === me) out.push(h('div', { class: 'box' }, h('h3', {}, 'La tua missione · non mostrarla'), h('div', { class: 'sub' }, passiMissione())));
    else {
      out.push(h('div', { class: 'box reveal' }, h('h3', {}, 'Il tuo segreto · non mostrarlo'), h('p', {}, genere(c.secret, x.sesso, c.id)),
        c.where ? h('h3', {}, 'Dove eri davvero · 19:20–19:35') : null, c.where ? h('p', {}, genere(c.where, x.sesso, c.id)) : null,
        h('h3', {}, 'Il tuo obiettivo'), h('p', {}, genere(c.goal, x.sesso, c.id))));
      const sbloccati = c.clues.slice(0, g.round);
      if (sbloccati.length) out.push(h('div', { class: 'box' }, h('h3', {}, sbloccati.length === 1 ? 'Il tuo indizio' : 'I tuoi indizi'),
        h('div', { class: 'list' }, sbloccati.map((t, i) => h('div', { class: 'item' + (i === sbloccati.length - 1 ? ' reveal' : '') }, h('b', {}, 'Giro ' + (i + 1)), h('span', {}, genere(t, x.sesso, c.id)))))));
      const tel = [...telefonateDi(c.id), ...telefonateFatte()];
      if (tel.length) out.push(h('div', { class: 'box' }, h('h3', {}, tel.length === 1 ? (tel[0].uscita ? 'La tua telefonata' : 'La telefonata che hai ricevuto') : 'Le tue telefonate'),
        ...tel.map(t => h('div', { style: 'display:flex;flex-direction:column;gap:6px' }, h('strong', {}, t.from + ' · ' + t.role),
          h('audio', { controls: true, preload: 'none', src: './telefonate/' + t.id + '.mp3', style: 'width:100%' }),
          h('p', { class: 'small' }, '«' + genere(t.text, x.sesso, c.id) + '»')))));
      if (g.round >= 1 && !g.solved) out.push(boxTelefono());
    }
  } else if (me) {
    out.push(h('div', { class: 'box' }, h('p', { class: 'sub' }, 'Non hai un personaggio: chiedi all’organizzatore di rifare l’assegnazione.')));
  }
  if (c || (me && me === g.narrator)) out.push(boxCartina());
  if (g.accuse && !g.solved && me !== g.narrator) out.unshift(...boxAccusa()); // il narratore sa già chi è stato
  if (g.solved) out.unshift(...boxSoluzione());
  return out;
}
function boxCartina() {
  // piantina schematica della casa vera (non in scala): nome nella storia in grande, posto vero sotto
  const R = (x, y, w, hh, nome, vero, gioco = true, fs = 12) => `<g><rect x="${x}" y="${y}" width="${w}" height="${hh}" rx="4" class="${gioco ? 'mp-in' : 'mp-out'}"/>` +
    `<text x="${x + w / 2}" y="${y + hh / 2 - (vero ? 3 : -4)}" class="mp-t" style="font-size:${fs}px">${nome}</text>` +
    (vero ? `<text x="${x + w / 2}" y="${y + hh / 2 + 11}" class="mp-s">${vero}</text>` : '') + '</g>';
  const door = (x1, y1, x2, y2) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="mp-door"/>`;
  const terra = `<svg viewBox="0 0 384 432" class="mp-svg" role="img" aria-label="Piantina del piano terra"><g transform="translate(24,0)">
    ${R(10, 40, 160, 146, 'Camera', '', false)}
    ${R(170, 40, 70, 110, 'Bagno', '', false, 11)}
    ${R(240, 40, 110, 110, 'Camera', '', false)}
    ${R(170, 150, 120, 36, 'Corridoio notte', '', false, 10)}
    ${R(290, 150, 60, 36, 'Sgabuzzino', '', true, 10)}
    ${R(240, 186, 110, 94, 'Camera', '', false)}
    ${R(105, 186, 70, 80, 'Scale', 'allo studio', true, 12)}
    ${R(10, 186, 95, 80, 'Cucina', '', true, 12)}
    ${R(10, 266, 165, 114, 'Salone', 'salotto', true, 15)}
    ${R(175, 186, 65, 194, 'Ingresso', '', true, 12)}
    <path d="M-14 266 H10 V380 H240 V414 H-14 Z" class="mp-in"/><text x="125" y="401" class="mp-t" style="font-size:13px">Porticato</text>
    ${door(186, 186, 229, 186)}${door(175, 205, 175, 245)}${door(175, 272, 175, 304)}${door(190, 380, 225, 380)}${door(130, 380, 165, 380)}${door(290, 156, 290, 180)}${door(170, 156, 170, 180)}
    <text x="207" y="372" class="mp-s">porta di casa</text><text x="128" y="370" class="mp-s">porta-finestra</text>
    <text x="-14" y="24" class="mp-h">PIANO TERRA</text></g></svg>`;
  const sotto = `<svg viewBox="0 0 360 150" class="mp-svg" role="img" aria-label="Piantina del seminterrato">
    <text x="10" y="18" class="mp-h">SEMINTERRATO</text>
    ${R(10, 30, 240, 110, 'Studio di Ottavio', 'seminterrato', true, 15)}
    ${R(250, 30, 50, 60, 'Scale', '', true, 10)}
    ${R(250, 90, 100, 50, 'Bagno', 'in fondo alle scale', true, 11)}
    ${door(250, 50, 250, 80)}${door(265, 90, 290, 90)}</svg>`;
  const fuori = `<svg viewBox="0 0 360 236" class="mp-svg" role="img" aria-label="Il terreno visto dall’alto">
    <text x="10" y="18" class="mp-h">FUORI</text>
    <rect x="10" y="28" width="340" height="200" rx="8" class="mp-garden"/>
    ${R(80, 36, 200, 52, 'Cantina', 'capannone', true, 14)}
    <rect x="128" y="98" width="26" height="26" rx="5" class="mp-in"/><text x="141" y="117" class="mp-t" style="font-size:16px">P</text>
    ${R(40, 136, 120, 62, 'Villa', '', false, 13)}
    <path d="M24 168 H40 V198 H160 V214 H24 Z" class="mp-in"/><text x="100" y="210" class="mp-s" style="fill:var(--cream);font-weight:700">Porticato</text>
    ${R(232, 146, 96, 46, 'Gazebo', 'angolo del giardino', true, 12)}
    <text x="290" y="114" class="mp-s">giardino</text></svg>`;
  const box = h('div', { class: 'mp' });
  box.innerHTML = terra + sotto + fuori;
  return h('div', { class: 'box' }, h('h3', {}, 'La villa · cartina'),
    h('p', { class: 'small' }, 'In grassetto il nome nella storia, sotto il posto vero. In grigio le stanze fuori gioco: porte chiuse.'), box);
}
function boxStanze() {
  // solo per il narratore: i giocatori scoprono le stanze dal vivo, con la cartina e gli oggetti
  return h('div', { class: 'box' }, h('h3', {}, 'Le stanze della villa'),
    h('div', { class: 'list' }, GIALLO.rooms.map(x => h('div', { class: 'item' }, h('b', {}, x.name + ' · giro ' + x.round), h('span', { style: 'display:flex;flex-direction:column;gap:4px' }, x.porta ? h('strong', {}, 'Porta chiusa · si apre con: ' + x.porta.soluzione) : null, altri(x.text))))));
}
function screenNarratore() {
  const g = state.giallo; const out = [];
  const O = GIALLO.ottavio;
  out.push(h('div', { class: 'box gold' }, ritratto('ottavio'), h('h3', {}, 'Il tuo ruolo · narratore'), h('p', { class: 'big-dish' }, O.name),
    h('p', { style: 'font-size:16px;font-weight:600' }, 'Il tuo cartellino: ' + ACCESSORI.ottavio.cosa),
    h('p', {}, 'Nel prologo sei vivo: accogli gli ospiti, brindi e muori. Poi torni come fantasma e guidi la serata. Giri, accuse e soluzione si comandano dalla Regia.'),
    admin ? h('button', { class: 'btn', onclick: () => go('regia') }, 'Vai alla Regia') : null));
  if (mosseAttive(g)) out.push(boxMosse('ottavio'));
  if (O.carattere) out.push(boxCarattere(O.carattere, 'Come interpreti Ottavio'));
  out.push(h('div', { class: 'box' }, h('h3', {}, 'Il discorso di Ottavio · verso le 19:25'), h('p', { style: 'font-style:italic;line-height:1.6' }, '«' + O.speech + '»')));
  out.push(h('div', { class: 'box' }, h('h3', {}, 'Una battuta per ogni ospite'), h('p', { class: 'small' }, 'Dille durante l’aperitivo, a ciascuno: lì per lì non significano niente, si capiscono dopo.'),
    h('div', { class: 'list' }, g.assign.map(a => { const x = pers(a); return h('div', { class: 'item' }, h('b', {}, a.p), h('span', {}, h('strong', {}, x.role + ': '), genere(O.lines[a.c] || '', x.sesso, a.c))); }))));
  out.push(h('div', { class: 'box' }, h('h3', {}, 'Il copione della serata'),
    h('div', { class: 'list' }, GIALLO.script.map(x => h('div', { class: 'item' }, h('b', {}, x.time), h('span', {}, h('strong', {}, x.title + '. '), altri(x.text)))))));
  out.push(h('div', { class: 'box' }, h('h3', {}, 'Da preparare prima di cena'), h('ul', { class: 'sub', style: 'margin:0;padding-left:18px;display:flex;flex-direction:column;gap:6px' }, GIALLO.prep.map(t => h('li', {}, altri(t))))));
  out.push(h('div', { class: 'box' }, h('h3', {}, 'Le telefonate dei personaggi assenti'),
    h('p', { class: 'small' }, 'Quelle in arrivo partono da sole sul telefono di chi le riceve quando sblocchi il giro; quella a Gianni la fa chi compone il numero. Se serve, falle sentire tu da qui.'),
    h('div', { class: 'list' }, (GIALLO.calls || []).map(t => { const a = g.assign.find(x => x.c === t.to);
      return h('div', { class: 'item' }, h('b', {}, 'Giro ' + t.round), h('span', { style: 'display:flex;flex-direction:column;gap:6px' },
        h('strong', {}, t.numero ? 'Si chiama ' + t.from + ' dal Telefono della villa, numero ' + t.numero.replace(/^(\d{4})(\d{2})(\d{2})(\d{2})$/, '$1 $2 $3 $4') + ' (biglietto nello studio)' : t.from + ' chiama ' + (a ? a.p + ' (' + pers(a).role.toLowerCase() + ')' : charById(t.to).role.toLowerCase() + ': non assegnato, leggila tu')),
        h('audio', { controls: true, preload: 'none', src: './telefonate/' + t.id + '.mp3', style: 'width:100%' }), h('span', { class: 'small' }, '«' + t.text + '»'))); }))));
  out.push(boxCartina());
  out.push(boxStanze());
  const ca = g.assign.find(a => a.c === GIALLO.culprit); const who = ca?.p;
  out.push(h('div', { class: 'envelope' }, h('h3', {}, 'Solo per te · la soluzione'),
    h('p', { class: 'winner' }, (ca ? pers(ca).name : charById(GIALLO.culprit).name) + (who ? ' (' + who + ')' : '')), h('p', {}, altri(GIALLO.solution))));
  if (g.accuse || g.solved) out.push(...boxSoluzioneConteggio());
  out.push(h('div', { class: 'box' }, h('h3', {}, 'Gli ospiti della villa'), galleria(g.assign, false),
    h('div', { class: 'list' }, g.assign.map(a => { const x = pers(a); return h('div', { class: 'item' }, h('b', {}, a.p), h('span', {}, h('strong', {}, x.name + ': '), 'cartellino ' + ACCESSORI[a.c].cosa.toLowerCase() + (x.sesso === 'F' ? ' (versione F)' : ' (versione M)'))); }))));
  out.push(h('div', { class: 'box' }, h('h3', {}, 'Solo per te · chi era dove tra le 19:25 e le 19:35'),
    h('div', { class: 'list' }, g.assign.map(a => { const x = pers(a); return h('div', { class: 'item' }, h('b', {}, a.p), h('span', {}, h('strong', {}, x.role + ': '), genere(charById(a.c).where || '', x.sesso, a.c))); }))));
  return out;
}
const nomeDi = id => { const a = state.giallo.assign.find(x => x.c === id); return a ? pers(a).name : charById(id).name; };
function boxSoluzioneConteggio() {
  const t = {}; for (const a of accuse) t[a.suspect] = (t[a.suspect] || 0) + 1;
  const rows = Object.entries(t).sort((a, b) => b[1] - a[1]); const top = rows.length ? rows[0][1] : 0;
  return [h('div', { class: 'box' }, h('h3', {}, `Accuse · ${accuse.length} su ${state.giallo.assign.length}`),
    rows.length ? h('div', { class: 'tally' }, rows.map(([id, k]) => h('div', {}, h('span', {}, nomeDi(id)), h('span', { class: 'count' }, `${k} ${k === 1 ? 'accusa' : 'accuse'}`),
      h('span', { class: 'bar' }, h('i', { style: `width:${top ? k / top * 100 : 0}%` }))))) : h('p', { class: 'sub' }, 'Ancora nessuna accusa.'))];
}
let suspect = null;
function boxAccusa() {
  const mine = myAccusa();
  if (mine) return [h('div', { class: 'box reveal' }, h('h3', {}, 'Accusa registrata'), h('h2', {}, 'Hai accusato ' + nomeDi(mine.suspect)),
    h('p', { class: 'sub' }, `Hanno accusato ${accuse.length} su ${state.giallo.assign.length}. La soluzione arriva tra poco.`))];
  const myId = state.giallo.assign.find(x => x.p === me)?.c;
  return [h('div', { class: 'box' }, h('h3', {}, 'Le accuse'), h('h2', {}, 'Chi ha ucciso Ottavio?'),
    h('p', { class: 'sub' }, 'Una sola accusa, segreta e definitiva.'),
    h('div', { class: 'nominees' }, state.giallo.assign.filter(a => a.c !== myId).map(a => { const x = pers(a);
      return h('button', { class: 'nominee', 'aria-pressed': suspect === a.c ? 'true' : 'false', onclick: () => { suspect = a.c; render(); } }, x.name, h('small', {}, x.role + ' · ' + a.p)); })),
    pulsante({ class: 'btn big' }, !suspect && 'Tocca prima il nome di chi accusi.', castAccusa, 'Accusa'))];
}
async function castAccusa() {
  try { await inviaScheda('accuse', { voter: me, suspect, at: new Date().toISOString() }, sessioneGiallo()); suspect = null; error = ''; render(); }
  catch (e) { error = 'L’accusa non è stata salvata (' + e.code + '). Se avevi già accusato non puoi cambiarla.'; render(); }
}
function boxSoluzione() {
  const culprit = { name: nomeDi(GIALLO.culprit) }; const who = state.giallo.assign.find(a => a.c === GIALLO.culprit)?.p;
  const t = {}; for (const a of accuse) t[a.suspect] = (t[a.suspect] || 0) + 1;
  const rows = Object.entries(t).sort((a, b) => b[1] - a[1]); const top = rows.length ? rows[0][1] : 0;
  const right = accuse.filter(a => a.suspect === GIALLO.culprit).map(a => a.voter);
  return [h('div', { class: 'envelope reveal' }, h('h3', {}, 'La soluzione'), h('p', { class: 'winner' }, culprit.name + (who ? ' (' + who + ')' : '')), h('p', {}, altri(GIALLO.solution)),
    h('h3', {}, 'Le accuse'), h('div', { class: 'tally' }, rows.map(([id, k]) => h('div', {}, h('span', {}, nomeDi(id)), h('span', { class: 'count' }, `${k} ${k === 1 ? 'accusa' : 'accuse'}`),
      h('span', { class: 'bar' }, h('i', { style: `width:${top ? k / top * 100 : 0}%` }))))),
    h('p', { class: 'sub' }, right.length ? 'Hanno indovinato: ' + right.join(', ') : 'Nessuno ha indovinato: il colpevole l’ha fatta franca.'))];
}

function screenRegia() {
  if (!admin) {
    const pin = h('input', { type: 'password', id: 'pin', inputmode: 'numeric', placeholder: 'Codice regia', autocomplete: 'off' });
    const tryPin = () => { if (pin.value === ADMIN_PIN) { admin = true; save('admin', '1'); error = ''; render(); } else { pin.value = ''; error = 'Codice sbagliato.'; render(); } };
    pin.addEventListener('keydown', e => { if (e.key === 'Enter') tryPin(); });
    return [h('div', { class: 'box' }, h('h3', {}, 'Regia'), h('h2', {}, 'Solo per l’organizzatore'),
      h('div', { class: 'row' }, pin, h('button', { class: 'btn', onclick: tryPin }, 'Entra')))];
  }
  const out = [];
  // a tavola: avviso a tutti i telefoni con l'app aperta
  const ultimo = state.tavola && Date.now() - state.tavola.at < 30 * 60000;
  out.push(h('div', { class: 'box' }, h('h3', {}, 'A tavola'),
    h('p', { class: 'sub' }, 'Fa comparire a tutti un avviso a schermo intero e fa vibrare il telefono. Arriva a chi ha l’app aperta.'),
    ultimo ? h('p', { class: 'small' }, 'Ultimo avviso alle ' + new Date(state.tavola.at).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' }) + '.') : null,
    h('button', { class: 'btn', onclick: () => patch({ tavola: { at: Date.now() } }) }, 'A tavola!')));
  // partecipanti
  const inp = h('input', { type: 'text', id: 'nuovo', placeholder: 'Nome (es. Giulia)', maxlength: '30', autocomplete: 'off' });
  const add = async () => { const n = inp.value.trim(); if (!n) { spiegaPerche('Scrivi prima un nome.'); return; }
    if (state.people.some(p => slug(p) === slug(n))) { inp.value = ''; spiegaPerche(n + ' c’è già.'); return; }
    inp.value = ''; await patch({ people: [...state.people, n] }); document.getElementById('nuovo')?.focus(); };
  inp.addEventListener('keydown', e => { if (e.key === 'Enter') add(); });
  const locked = state.teams.length > 0;
  out.push(h('div', { class: 'box' }, h('h3', {}, 'Partecipanti · ' + state.people.length),
    locked ? h('p', { class: 'small' }, 'Sorteggio fatto: per cambiare i nomi rifai il sorteggio.') : h('div', { class: 'row' }, inp, h('button', { class: 'btn', onclick: add }, 'Aggiungi')),
    state.people.length ? h('div', { class: 'row' }, state.people.map(p => h('span', { class: 'chip' }, p,
      h('span', { class: 'sx' }, ['M', 'F'].map(s => h('button', { 'aria-pressed': state.sesso[p] === s ? 'true' : 'false', 'aria-label': p + (s === 'M' ? ': maschio' : ': femmina'),
        onclick: () => patch({ sesso: { ...state.sesso, [p]: s } }) }, s))),
      locked ? null : h('button', { 'aria-label': 'Togli ' + p, onclick: () => patch({ people: state.people.filter(x => x !== p) }) }, '×'))))
      : h('p', { class: 'sub' }, 'Aggiungi i nomi: compariranno a tutti nella schermata “Chi sei?”.'),
    state.people.some(p => !state.sesso[p]) ? h('p', { class: 'small' }, 'Tocca M o F accanto a ogni nome: serve per il nome e il ritratto del personaggio nel giallo.') : null));
  out.push(boxPresenze());
  // sorteggio
  if (!SOLO) out.push(h('div', { class: 'box' }, h('h3', {}, 'Sorteggio squadre e menu'),
    h('p', { class: 'sub' }, locked ? 'Squadre estratte: ognuno vede solo la sua squadra e il suo menu.' : `Con ${state.people.length} persone escono ${Math.min(MENUS.length, state.people.length)} squadre, ognuna con un menu.`),
    confirm === 'draw'
      ? h('div', { class: 'row' }, h('button', { class: 'btn', onclick: () => { confirm = null; patch({ teams: draw(state.people) }); azzeraScelte(); } }, locked ? 'Sì, rifai il sorteggio' : 'Sì, sorteggia'),
          h('button', { class: 'btn ghost', onclick: () => { confirm = null; render(); } }, 'Annulla'))
      : h('div', { class: 'row' },
          pulsante({ class: 'btn' }, state.people.length < 2 ? 'Servono almeno 2 persone.' : (state.votingOpen || state.opened) && 'Oscar in corso: le squadre non si possono più cambiare.', () => { confirm = 'draw'; render(); }, locked ? 'Rifai il sorteggio' : 'Sorteggia adesso'),
          locked && !state.votingOpen && !state.opened ? conferma('undraw', 'Annulla sorteggio', () => { patch({ teams: [] }); azzeraScelte(); }) : null)));
  // giallo
  const g = state.giallo;
  const gBtns = [];
  if (confirm === 'gassign') gBtns.push(h('button', { class: 'btn', onclick: () => { confirm = null; patchGiallo({ narrator: me, assign: assignCharacters(state.people, GIALLO.order, me) }); } }, g.assign.length ? 'Sì, riassegna' : 'Sì, assegna'),
    h('button', { class: 'btn ghost', onclick: () => { confirm = null; render(); } }, 'Annulla'));
  else if (g.round === 0) gBtns.push(h('button', { class: 'btn', disabled: state.people.length < 3 || !me, onclick: () => { confirm = 'gassign'; render(); } }, g.assign.length ? 'Riassegna i personaggi' : 'Assegna i personaggi'));
  const callee = GIALLO.callOrder.map(id => g.assign.find(a => a.c === id)).find(Boolean);
  if (g.assign.length && g.round === 0 && callee && !g.allarme) gBtns.push(conferma('gcall', g.call ? 'Rimanda l’avviso a ' + callee.p : 'Manda ' + callee.p + ' nello studio',
    () => patchGiallo({ call: { to: callee.p, at: Date.now() } }), g.via && !g.call ? 'btn' : 'btn ghost'));
  if (g.call && g.round === 0 && !g.allarme) gBtns.push(conferma('gallarme', 'Dai tu l’allarme a tutti', () => patchGiallo({ allarme: { at: Date.now() } })));
  // durante l'aperitivo: il colpevole va a svuotare davvero la boccetta del medico
  const killer = g.assign.find(a => a.c === GIALLO.culprit);
  if (killer && g.round === 0 && !g.call && !g.via) gBtns.push(conferma('gtask', g.task ? 'Rimanda la missione a ' + killer.p : 'Manda ' + killer.p + ' a svuotare la boccetta',
    () => patchGiallo({ task: { to: killer.p, at: Date.now() } }), g.task ? 'btn ghost' : 'btn'));
  const ugiPronta = !killer || (g.task && g.task.done);
  if (g.assign.length && g.round === 0 && !g.allarme && !g.via && !ugiPronta && confirm !== 'gvia') gBtns.push(
    h('button', { class: 'btn', disabled: true }, g.task ? 'Via! · aspetta che ' + killer.p + ' prema «Fatto»' : 'Via! · prima manda ' + killer.p + ' a svuotare la boccetta'),
    h('button', { class: 'btn ghost', onclick: () => { confirm = 'gvia'; render(); } }, 'Via lo stesso'));
  else if (g.assign.length && g.round === 0 && !g.allarme) gBtns.push(confirm === 'gvia'
    ? h('button', { class: 'btn', onclick: () => { confirm = null; patchGiallo({ via: Date.now() }); } }, g.via ? 'Sì, riparti dalle 19:20' : 'Sì, via!')
    : h('button', { id: g.via ? 'ora-regia' : null, class: g.via ? 'btn ghost' : 'btn', onclick: () => { confirm = 'gvia'; render(); } }, g.via ? 'Orologio della villa: ' + oraVilla(g) + ' · riparti da capo' : 'Via! Partono le mosse'));
  if (g.assign.length && g.round < 3) gBtns.push(conferma('ggiro', 'Sblocca il giro ' + (g.round + 1), () => patchGiallo({ round: g.round + 1 }), g.round === 0 && !g.allarme ? 'btn ghost' : 'btn'));
  if (g.round === 3 && !g.accuse) gBtns.push(conferma('gaccuse', 'Apri le accuse', () => patchGiallo({ accuse: true }), 'btn'));
  if (g.accuse && !g.solved) gBtns.push(confirm === 'gsolve'
    ? h('button', { class: 'btn', onclick: () => { confirm = null; patchGiallo({ solved: true }); go('giallo'); } }, accuse.length ? 'Sì, rivela la soluzione' : 'Nessuno ha accusato: rivela lo stesso')
    : h('button', { class: 'btn', onclick: () => { confirm = 'gsolve'; render(); } }, 'Rivela la soluzione'));
  if (confirm === 'gvia' || confirm === 'gsolve') gBtns.push(h('button', { class: 'btn ghost', onclick: () => { confirm = null; render(); } }, 'Annulla'));
  // un tocco sbagliato si rimedia: si torna indietro di un passo, senza toccare cena e Oscar
  const passo = g.solved ? ['nascondi la soluzione', { solved: false }] : g.accuse ? ['richiudi le accuse', { accuse: false }] : g.round ? [g.round > 1 ? 'torna al giro ' + (g.round - 1) : 'richiudi il giro 1', { round: g.round - 1 }]
    : g.allarme ? ['togli l’allarme e la chiamata', { allarme: null, call: null }] : g.call ? ['annulla la chiamata nello studio', { call: null }] : g.via ? ['ferma l’orologio della villa', { via: null }] : g.task ? ['annulla la missione', { task: null }] : null;
  if (passo) gBtns.push(conferma('gindietro', 'Indietro: ' + passo[0], () => { patchGiallo(passo[1]); if (g.solved) togliPunti('giallo'); }),
    conferma('griparti', 'Ricomincia solo il giallo', ricominciaGiallo));
  const accused = new Set(accuse.map(a => a.id));
  const mancanoG = g.assign.filter(a => !accused.has(slug(a.p))).map(a => a.p);
  out.push(h('div', { class: 'box' }, h('h3', {}, 'Cena con delitto'),
    !me ? h('p', { class: 'small' }, 'Prima scegli il tuo nome in “Chi sei?”: sarai il narratore e non riceverai un personaggio.') : null,
    h('p', { class: 'sub' }, !g.assign.length ? `Si assegnano da soli appena qualcuno apre l’app; puoi anche farlo da qui. Tu sei il narratore; per gli altri ${Math.max(0, state.people.length - (me ? 1 : 0))} servono ${Math.min(Math.max(0, state.people.length - (me ? 1 : 0)), GIALLO.order.length)} personaggi su ${GIALLO.order.length}.`
      : g.solved ? 'Soluzione rivelata.' : g.accuse ? `Accuse: ${accuse.length} su ${g.assign.length}.` : g.round ? `Giro ${g.round} di 3 sbloccato.` : `${g.assign.length} personaggi assegnati: ognuno vede il suo nell’app.`),
    g.accuse && !g.solved && mancanoG.length ? h('p', { class: 'small' }, 'Mancano: ' + mancanoG.join(', ')) : null,
    g.assign.length ? h('p', { class: 'small' }, 'Narratore: ' + (g.narrator || '—') + '. La sera della cena segui il copione nella scheda Giallo e sblocca un giro a ogni portata.') : null,
    h('div', { class: 'row' }, gBtns)));
  // urne
  const voted = new Set(ballots.map(b => b.id));
  const missing = state.people.filter(p => !voted.has(slug(p)));
  if (!SOLO) out.push(h('div', { class: 'box' }, h('h3', {}, 'Oscar'),
    h('div', { class: 'row', style: 'justify-content:space-between' }, h('span', {}, state.opened ? 'Buste aperte' : state.votingOpen ? 'Urne aperte' : 'Urne chiuse'),
      h('span', { class: 'count' }, `${ballots.length} su ${state.people.length} schede`)),
    h('div', { class: 'meter' }, h('i', { style: `width:${state.people.length ? ballots.length / state.people.length * 100 : 0}%` })),
    state.votingOpen && !state.opened && missing.length ? h('p', { class: 'small' }, 'Mancano: ' + missing.join(', ')) : null,
    !state.votingOpen && !state.opened ? conferma('gurne', 'Apri le urne', () => patch({ votingOpen: true, ...(ballots.length ? {} : { urne: Date.now() }) }), 'btn') : null,
    state.votingOpen && !state.opened ? (confirm === 'open'
      ? h('div', { class: 'row' }, h('p', { class: 'sub' }, missing.length ? `Mancano ${missing.length} voti: chi non ha votato non potrà più farlo.` : 'Hanno votato tutti.'),
          h('button', { class: 'btn', onclick: () => { confirm = null;
            // senza presentatore nessuno potrebbe aprire le buste: se manca lo sceglie l'app
            const l = state.people.filter(p => p !== state.giallo.narrator);
            const manca = state.presenterMode !== 'app' && !state.people.includes(state.presenter);
            patch({ opened: true, votingOpen: false, ...(manca && l.length ? { presenter: l[Math.floor(Math.random() * l.length)] } : {}) }); go('oscar'); } }, 'Apri le buste'),
          h('button', { class: 'btn ghost', onclick: () => { confirm = null; render(); } }, 'Aspetta'))
      : pulsante({ class: 'btn' }, !ballots.length && 'Non ha ancora votato nessuno.', () => { confirm = 'open'; render(); }, 'Chiudi le urne e apri le buste')) : null,
    state.votingOpen && !state.opened && confirm !== 'open' ? conferma('grichiudi', 'Richiudi le urne senza aprire le buste', () => patch({ votingOpen: false })) : null,
    h('p', { class: 'small' }, 'Chi presenta la cerimonia'),
    h('div', { class: 'sx', style: 'align-self:flex-start;flex-wrap:wrap' }, [['staffetta', 'Staffetta'], ['fisso', 'Sempre lo stesso'], ['sorteggio', 'A sorte'], ['app', 'Tutti']].map(([v, l]) =>
      h('button', { 'aria-pressed': state.presenterMode === v ? 'true' : 'false', onclick: () => patch({ presenterMode: v }) }, l))),
    state.presenterMode !== 'app' ? h('label', { class: 'small' }, state.presenterMode === 'staffetta' ? 'Primo presentatore (poi presenta chi vince): ' : state.presenterMode === 'sorteggio' ? 'Primo presentatore (poi a sorte): ' : 'Presentatore: ',
      h('select', { onchange: ev => { ev.target.blur(); patch({ presenter: ev.target.value || null }); } }, h('option', { value: '' }, '—'), state.people.map(p => h('option', { value: p, selected: state.presenter === p ? true : null }, p)))) : null,
    state.presenterMode !== 'app' ? h('button', { class: 'btn ghost', disabled: state.people.length < 2, onclick: () => { const l = state.people.filter(p => p !== state.giallo.narrator); patch({ presenter: l[Math.floor(Math.random() * l.length)] }); } }, 'Sorteggia il presentatore') : null,
    state.opened ? h('button', { class: 'btn', onclick: () => go('oscar') }, 'Vai allo spoglio') : null));
  // azzera
  out.push(h('div', { class: 'box' }, h('h3', {}, 'Azzera tutto'),
    h('p', { class: 'sub' }, 'Cancella schede, accuse, sorteggio, personaggi e stato delle urne. I partecipanti restano.'),
    confirm === 'reset'
      ? h('div', { class: 'row' }, h('button', { class: 'btn danger', onclick: resetAll }, 'Sì, azzera'), h('button', { class: 'btn ghost', onclick: () => { confirm = null; render(); } }, 'Annulla'))
      : h('button', { class: 'btn ghost', onclick: () => { confirm = 'reset'; render(); } }, 'Azzera')));
  out.push(h('button', { class: 'btn ghost', onclick: () => { admin = false; save('admin', null); render(); } }, 'Esci dalla regia'));
  return out;
}
// solo il giallo: restano personaggi, squadre, piatti, Oscar e gli altri punti
async function ricominciaGiallo() {
  try {
    await patchGiallo({ round: 0, accuse: false, solved: false, call: null, task: null, allarme: null, via: null });
    const snap = await getDocs(collection(db, 'accuse')); await Promise.all(snap.docs.map(d => deleteDoc(d.ref)));
    togliPunti('giallo');
  } catch (e) { error = 'Non sono riuscito a ricominciare il giallo (' + e.code + ').'; render(); }
}
async function resetAll() {
  confirm = null;
  try {
    // prima si chiude il giallo: se no, mentre si cancellano le accuse, i telefoni ricalcolano i punti
    await patch({ teams: [], votingOpen: false, opened: false, revealed: [], nominated: [], revealedAt: {}, presenter: null, giallo: NO_GIALLO, tavola: null }); azzeraScelte();
    const snap = await getDocs(collection(db, 'ballots'));
    await Promise.all(snap.docs.map(d => deleteDoc(d.ref)));
    const snap2 = await getDocs(collection(db, 'accuse'));
    await Promise.all(snap2.docs.map(d => deleteDoc(d.ref)));
    togliPunti('giallo');
  } catch (e) { error = 'Non sono riuscito ad azzerare (' + e.code + ').'; render(); }
}


/* ---------- giochi: impostore e lupus ---------- */
let setup = null;           // { tipo, sel: [nomi], opz }
let cartaAperta = false;    // carta personale mostrata (resta coperta finché non la tocchi)
let chiuso = '';            // fase già chiusa da questo telefono (evita scritture doppie)
async function setGioco(g) {
  try { await updateDoc(stateRef, { gioco: g }); salvato(); }
  catch (e) { error = 'Salvataggio non riuscito (' + e.code + '). Riprova.'; render(); }
}
const setCampo = (path, v) => aggiorna({ [path]: v });
async function aggiorna(campi) {
  try { await updateDoc(stateRef, campi); salvato(); }
  catch (e) { error = 'Salvataggio non riuscito (' + e.code + '). Riprova.'; render(); }
}
// chiude in automatico la fase quando tutti hanno fatto la loro mossa: lo fa il primo telefono che se ne accorge
// scrive i punti del torneo di una partita finita, solo se mancano o sono cambiati
function segnaPunti(key, gioco, punti) {
  if (!punti || !stateRef) return;
  const ora = state.torneo?.auto?.[key];
  if (ora && JSON.stringify(ora.punti) === JSON.stringify(punti)) return;
  if (ora !== null && segnati[key] === JSON.stringify(punti)) return;
  segnati[key] = JSON.stringify(punti);
  updateDoc(stateRef, { ['torneo.auto.' + key]: { gioco, punti } }).catch(() => { delete segnati[key]; });
}
const togliPunti = key => { delete segnati[key]; if (state.torneo?.auto?.[key]) updateDoc(stateRef, { ['torneo.auto.' + key]: null }).catch(() => {}); };
var segnati = {}, attesaChiusura = '', turnoChiusura = '';
// lupus: la fase la chiudono più telefoni insieme, quindi si scrive solo l'esito e non i voti già arrivati per la fase dopo
function chiudiLupus(g) {
  const campi = { 'gioco.fase': g.fase, 'gioco.morti': g.morti, 'gioco.vince': g.vince, 'gioco.log': g.log };
  for (const [gruppo, k] of [['notti', 'n' + g.turno], ['giorni', 'g' + g.turno]]) if (g[gruppo][k]?.esito) campi[`gioco.${gruppo}.${k}.esito`] = g[gruppo][k].esito;
  updateDoc(stateRef, campi).catch(e => { chiuso = ''; error = 'Salvataggio non riuscito (' + e.code + '). Riprova.'; render(); });
}
function avanzaGioco() {
  const gg = state.giallo;
  if (gg && gg.solved && accuse.length) segnaPunti('giallo', 'Giallo', puntiGiallo(accuse, GIALLO.culprit, (gg.assign.find(a => a.c === GIALLO.culprit) || {}).p, gg.narrator));
  if (state.assassino?.vince) segnaPunti('a' + state.assassino.id, 'Parola assassina', puntiAssassino(state.assassino));
  const g = state.gioco; if (!g) return;
  if (g.tipo === 'impostore' && g.fase === 'svelato') segnaPunti('i' + g.id, 'Impostore', puntiImpostore(g));
  if (g.tipo === 'lupus' && g.fase === 'fine') segnaPunti('l' + g.id, 'Lupus', puntiLupus(g));
  if (g.tipo === 'taboo' && g.fase === 'fine') segnaPunti('t' + g.id, 'Parole vietate', puntiTaboo(g));
  // fine del tempo: chiude chi spiega; se il suo telefono dorme, chiunque dopo 4 secondi
  if (g.tipo === 'taboo' && g.fase === 'turno' && g.turno && Date.now() > g.turno.fine + (spiega(g) === me ? 0 : 4000)) {
    const kt = g.id + ':t:' + g.turno.fine; if (chiuso !== kt) { chiuso = kt; chiudiTurnoTaboo(g); } return;
  }
  const k = g.id + ':' + g.fase + ':' + (typeof g.turno === 'object' ? 0 : g.turno || 0);
  if (chiuso === k) return;
  const completa = g.tipo === 'lupus' ? (g.fase === 'notte' ? notteCompleta(g) : g.fase === 'giorno' && giornoCompleto(g))
    : g.tipo === 'impostore' && g.fase === 'voto' && g.players.every(p => (g.voti || {})[slugG(p)]);
  if (!completa) return;
  // chiude un telefono solo: il primo giocatore subito, gli altri a turno se il suo dorme. Se chiudessero tutti insieme, uno in ritardo riporterebbe indietro la partita
  const posto = g.players.includes(me) ? g.players.indexOf(me) : g.players.length;
  if (posto && turnoChiusura !== k) { if (attesaChiusura !== k) { attesaChiusura = k; setTimeout(() => { if (attesaChiusura === k) { turnoChiusura = k; avanzaGioco(); } }, posto * 800); } return; }
  if (g.tipo === 'lupus' && g.fase === 'notte' && notteCompleta(g)) { chiuso = k; chiudiLupus(risolviNotte(g)); }
  else if (g.tipo === 'lupus' && g.fase === 'giorno' && giornoCompleto(g)) { chiuso = k; chiudiLupus(risolviGiorno(g)); }
  else if (g.tipo === 'impostore' && g.fase === 'voto' && g.players.every(p => (g.voti || {})[slugG(p)])) { chiuso = k; setCampo('gioco.fase', 'svelato'); }
}
const nomiBtn = (lista, scelto, onpick, disabled) => h('div', { class: 'names' }, lista.map(p => h('button', { class: 'name', 'aria-pressed': scelto === p ? 'true' : 'false',
  style: scelto === p ? 'border-color:var(--gold);box-shadow:inset 0 0 0 1px var(--gold)' : null, disabled: disabled || null, onclick: () => onpick(p) }, p)));
const conferma = (id, label, azione, stile = 'btn ghost') => confirm === id
  ? h('div', { class: 'row' }, h('button', { class: 'btn danger', onclick: () => { confirm = null; azione(); } }, 'Sì, ' + (state.people.some(p => label.startsWith(p)) ? label : label.charAt(0).toLowerCase() + label.slice(1))), h('button', { class: 'btn ghost', onclick: () => { confirm = null; render(); } }, 'Annulla'))
  : h('button', { class: stile, onclick: () => { confirm = id; render(); } }, label);
function cartaCoperta(titolo, contenuto) {
  return h('div', { class: 'envelope' + (cartaAperta ? ' current' : '') }, h('h3', {}, titolo),
    cartaAperta ? contenuto : h('p', { class: 'sub' }, 'Coperta: guardala senza farti vedere.'),
    h('button', { class: 'btn ' + (cartaAperta ? 'ghost' : ''), onclick: () => { cartaAperta = !cartaAperta; render(); } }, cartaAperta ? 'Copri' : 'Tocca per vedere'));
}
function fineBox(g) {
  return h('div', { class: 'box' }, h('h3', {}, 'Partita'),
    h('p', { class: 'small' }, `Avviata da ${g.by} · ${g.players.length} giocatori. Chiunque può chiuderla o rigiocarla.`),
    h('div', { class: 'row' }, conferma('gend', 'Chiudi la partita', () => { cartaAperta = false; setGioco(null); })));
}

let ultimoGioco = null, ultimaFase = '';
// con una partita aperta restano comunque classifica e «Registra una partita»
function screenGiochi() { const r = screenGiochiBase(); return partita || regoleBar ? r : state.gioco ? [...boxAssassino(), ...r, ...boxTorneo()] : setup ? r : [...boxAssassino(), ...r]; }
function screenGiochiBase() {
  const g = state.gioco;
  if ((g && g.id) !== ultimoGioco) { ultimoGioco = g && g.id; cartaAperta = false; }
  // un «Sì» lasciato a metà non deve valere per la fase o la partita dopo
  const fase = g ? [g.id, g.fase, g.tipo === 'taboo' ? g.sq + '-' + Object.values(g.giro) : g.turno].join(':') : '';
  if (fase !== ultimaFase) { ultimaFase = fase; if (['gend', 'gsvela', 'gforza', 'tsalta'].includes(confirm)) confirm = null; }
  if (partita) return screenPartita();
  if (regoleBar) return screenRegoleBarcellona();
  if (g && g.tipo === 'impostore') return screenImpostore(g);
  if (g && g.tipo === 'lupus') return screenLupus(g);
  if (g && g.tipo === 'taboo') return screenTaboo(g);
  if (setup) return screenSetup();
  return [h('div', { class: 'box' }, h('h3', {}, 'Giochi'), h('h2', {}, 'A cosa giochiamo?'),
      h('p', { class: 'sub' }, 'Chiunque può far partire una partita: ognuno gioca dal suo telefono. Una partita alla volta.')),
    h('button', { class: 'nominee', onclick: () => { setup = { tipo: 'impostore', sel: [...state.people], opz: { impostori: 1, modo: 'sa', indizio: true } }; render(); } },
      h('strong', { style: 'font-family:var(--display);font-size:28px;color:var(--ink)' }, 'L’impostore'), h('small', {}, 'Tutti hanno la stessa parola tranne l’impostore. A turno dite una parola collegata, poi votate chi bluffa. Da 3 giocatori.')),
    h('button', { class: 'nominee', onclick: () => { setup = { tipo: 'lupus', sel: [...state.people], opz: { lupi: 0, veggente: true, guardia: true, medium: true } }; render(); } },
      h('strong', { style: 'font-family:var(--display);font-size:28px;color:var(--ink)' }, 'Lupus in fabula'), h('small', {}, 'Lupi contro villaggio. Di notte i lupi sbranano, di giorno il villaggio vota chi giustiziare. L’app fa da narratore. Da 5 giocatori.')),
    h('button', { class: 'nominee', onclick: () => { setup = { tipo: 'taboo', sel: [...state.people], opz: { durata: 60, obiettivo: 20 } }; render(); } },
      h('strong', { style: 'font-family:var(--display);font-size:28px;color:var(--ink)' }, 'Parole vietate'), h('small', {}, 'Due squadre, a tempo: fai indovinare la parola senza dire le 5 vietate. Chi spiega ha la carta sul telefono, gli avversari controllano. Da 4 giocatori.')),
    h('button', { class: 'nominee', onclick: () => { regoleBar = true; render(); } },
      h('strong', { style: 'font-family:var(--display);font-size:28px;color:var(--ink)' }, 'Il Barcellona'), h('small', {}, 'Gioco alcolico con un mazzo di carte vero: qui ci sono le regole. Non conta per il torneo.')),
    state.assassino ? null : h('button', { class: 'nominee', onclick: () => { setup = { tipo: 'assassino', sel: [...state.people], opz: {} }; render(); } },
      h('strong', { style: 'font-family:var(--display);font-size:28px;color:var(--ink)' }, 'Parola assassina'), h('small', {}, 'Dura tutto il weekend, in sottofondo. Ognuno ha una parola segreta e una vittima: se riesci a fargliela dire, è morta e ti prendi la sua parola e la sua vittima. Da 3 giocatori.')),
    ...boxTorneo()];
}
// giochi da tavolo del torneo: si registra chi ha giocato e chi ha vinto. Il Barcellona resta fuori dal torneo.
const GIOCHI_TAVOLO = [
  { id: 'Bang!', nota: 'Vince una fazione: segnate tutti i vincitori, anche se giocate a coppie (per esempio le due coppie di sceriffo e vice, o tutte le coppie di fuorilegge). Nessun limite di numero.' },
  { id: 'Exploding Kittens', nota: 'Vince chi resta in gioco per ultimo.' },
  { id: 'That’s Not a Hat', nota: 'Vince chi finisce con meno carte penalità; se siete pari, segnateli tutti.' }
];
const PUNTI_VITTORIA = 3;
// il modulo a metà resta per due ore anche se il telefono chiude l'app
const leggi = k => { try { return JSON.parse(load(k) || 'null'); } catch { return null; } };
var partita = (() => { const p = leggi('partita'); return p && Date.now() - p.t < 2 * 3600000 && Array.isArray(p.giocatori) && Array.isArray(p.vincitori) ? p : null; })();
// ogni partita resta sul telefono finché il server non l'ha presa: se chiudi l'app senza rete, riparte alla prossima apertura con la stessa chiave
const inAttesaPartite = () => leggi('partite') || {};
function dimenticaPartita(t) { const { [t]: _, ...resto } = inAttesaPartite(); save('partite', Object.keys(resto).length ? JSON.stringify(resto) : null); }
function inviaPartita(t, m) {
  save('partite', JSON.stringify({ ...inAttesaPartite(), [t]: m }));
  return updateDoc(stateRef, { ['torneo.man.' + t]: m }).then(() => dimenticaPartita(t), e => { dimenticaPartita(t); throw e; });
}
let rimandate = false;
function rimandaPartite() {
  if (rimandate) return; rimandate = true; const man = state.torneo?.man || {};
  for (const [t, m] of Object.entries(inAttesaPartite())) { if (t in man) dimenticaPartita(t); else inviaPartita(t, m).catch(() => {}); }
}
// forma: { gioco, giocatori: [], vincitori: [] }
var storicoAperto = false;
var avvisoPartita = '', partitaSalvata = '';
function screenPartita() {
  const p = partita; p.t = Date.now(); save('partita', JSON.stringify(p)); const info = GIOCHI_TAVOLO.find(x => x.id === p.gioco);
  const tocca = (lista, n) => { p[lista] = p[lista].includes(n) ? p[lista].filter(x => x !== n) : [...p[lista], n]; if (lista === 'giocatori') p.vincitori = p.vincitori.filter(x => p.giocatori.includes(x));
    else if (p.vincitori.includes(n) && !p.giocatori.includes(n)) p.giocatori = [...p.giocatori, n]; // chi vince ha anche giocato
    avvisoPartita = ''; render(); };
  const nomi = (lista, chi) => h('div', { class: 'names' }, chi.map(n => h('button', { class: 'nominee', 'aria-pressed': p[lista].includes(n) ? 'true' : 'false', onclick: () => tocca(lista, n) }, h('span', {}, (p[lista].includes(n) ? '✓ ' : '') + n))));
  const manca = [!me && 'scegli chi sei', !p.gioco && 'tocca il gioco (punto 1)', p.giocatori.length < 2 && 'segna almeno 2 giocatori (punto 2)', !p.vincitori.length && 'segna chi ha vinto (punto 3)'].filter(Boolean);
  const salva = () => {
    if (manca.length) { avvisoPartita = 'Per salvare manca ancora: ' + manca.join(', ') + '.'; render(); return; }
    const uguali = (a, b) => [...a].sort().join() === [...b].sort().join();
    const doppia = Object.entries(state.torneo?.man || {}).find(([t, m]) => m && m.gioco === p.gioco && m.giocatori && Date.now() - t < 10 * 60000 && uguali(m.chi, p.vincitori) && uguali(m.giocatori, p.giocatori));
    if (doppia && p.doppia !== doppia[0]) { p.doppia = doppia[0]; avvisoPartita = `L’ha già registrata ${doppia[1].da} da poco. Se è un’altra partita, premi di nuovo «Salva la partita».`; render(); return; }
    const q = { ...p }; partita = null; save('partita', null); avvisoPartita = ''; error = ''; storicoAperto = true;
    const cosa = `${q.gioco}, vince ${elenco(q.vincitori)}`; partitaSalvata = `Salvataggio in corso: ${cosa}…`;
    inviaPartita(String(Date.now()), { gioco: q.gioco, chi: q.vincitori, pt: PUNTI_VITTORIA, giocatori: q.giocatori, da: me })
      .then(() => { partitaSalvata = `Partita salvata: ${cosa}.`; ridisegna(); })
      .catch(e => { partitaSalvata = ''; partita = q; avvisoPartita = 'Partita non salvata (' + e.code + '). Riprova.'; render(); });
    render(); document.getElementById('partita-salvata')?.scrollIntoView({ block: 'center' });
  };
  return [h('div', { class: 'box' }, h('h3', {}, 'Torneo · Campione di Isola'), h('h2', {}, 'Registra una partita'),
      h('p', { class: 'sub' }, `Chi vince prende ${PUNTI_VITTORIA} punti a testa nel torneo.`),
      state.gioco ? h('p', { class: 'small' }, 'C’è una partita aperta sui telefoni: salva o annulla per tornarci.') : null),
    h('div', { class: 'box' }, h('h3', {}, '1. A cosa avete giocato'),
      h('div', { class: 'opzioni' }, GIOCHI_TAVOLO.map(x => h('button', { class: 'nominee', 'aria-pressed': p.gioco === x.id ? 'true' : 'false', onclick: () => { p.gioco = x.id; avvisoPartita = ''; render(); } },
        h('b', {}, x.id), h('small', {}, x.nota))))),
    h('div', { class: 'box' }, h('h3', {}, '2. Chi ha giocato'), h('p', { class: 'small' }, p.giocatori.length + (p.giocatori.length === 1 ? ' selezionato.' : ' selezionati.')), nomi('giocatori', state.people)),
    h('div', { class: 'box' }, h('h3', {}, '3. Chi ha vinto'), info ? h('p', { class: 'small' }, info.nota) : null, nomi('vincitori', state.people)),
    avvisoPartita ? h('p', { class: 'warn', role: 'alert' }, avvisoPartita) : null,
    h('div', { class: 'row' }, h('button', { class: 'btn ghost', style: 'flex:1', onclick: () => { partita = null; save('partita', null); avvisoPartita = ''; render(); } }, 'Annulla'),
      h('button', { class: 'btn', style: 'flex:2', onclick: salva }, 'Salva la partita'))];
}
function boxTorneo() {
  const rows = classifica(state.torneo, state.people); const top = rows.length ? rows[0][1] : 0;
  const out = [h('div', { class: 'box tally' }, h('h3', {}, 'Torneo · Campione di Isola'),
    h('p', { class: 'small' }, `Punti automatici da impostore (1 a chi vota giusto se il gruppo lo becca, 3 all’impostore che la fa franca), parola assassina (1 per vittima, 3 a chi vince), lupus (2 a chi vince, +1 se è vivo), parole vietate (2 a chi vince) e giallo (2 a chi accusa il colpevole, 3 al primo, 4 al colpevole se lo scopre meno di metà). Bang!, Exploding Kittens e That’s Not a Hat: ${PUNTI_VITTORIA} a chi vince, li registrate voi. Il Barcellona non conta. Chi è primo il 1° gennaio vince l’Oscar.`),
    ...rows.map(([n, k], i) => h('div', {}, h('span', { class: n === me ? 'mine' : null }, (i + 1) + '. ' + n), h('span', { class: 'count' }, k + (k === 1 ? ' punto' : ' punti')),
      h('div', { class: 'bar' }, h('i', { style: `width:${top ? Math.max(0, k) / top * 100 : 0}%` })))))];
  out.push(h('button', { class: 'btn', onclick: () => { partitaSalvata = ''; partita = { gioco: null, giocatori: [], vincitori: [] }; render(); } }, 'Registra una partita'));
  if (partitaSalvata) out.unshift(h('p', { id: 'partita-salvata', class: 'salvata', role: 'status' }, partitaSalvata));
  const man = Object.entries(state.torneo?.man || {}).filter(([, m]) => m).sort((a, b) => b[0] - a[0]);
  const auto = Object.values(state.torneo?.auto || {}).filter(Boolean);
  const ora = t => new Date(+t).toLocaleString('it-IT', { weekday: 'short', hour: '2-digit', minute: '2-digit' });
  if (man.length || auto.length) out.push(h('details', { class: 'box ricetta', open: storicoAperto, ontoggle: e => { storicoAperto = e.target.open; } }, h('summary', {}, h('h3', {}, 'Partite e punti')),
    h('div', { class: 'list' }, ...man.map(([t, m]) => h('div', { class: 'item' }, h('b', {}, m.gioco),
        h('span', {}, m.giocatori ? `Vince ${m.chi.join(', ')} (+${m.pt}) · giocavano ${m.giocatori.join(', ')} · ${ora(t)}, segnata da ${m.da}` : `${m.pt > 0 ? '+' + m.pt : m.pt} a ${m.chi.join(', ')} · segnati da ${m.da}`,
          ' ', conferma('del' + t, 'Cancella', () => updateDoc(stateRef, { ['torneo.man.' + t]: null }).catch(() => {}))))),
      ...auto.map(a => h('div', { class: 'item' }, h('b', {}, a.gioco), h('span', {}, Object.entries(a.punti).map(([n, k]) => n + ' +' + k).join(', ') || 'nessun punto'))))));
  return out;
}

function screenSetup() {
  const s = setup; const n = s.sel.length; const lup = s.tipo === 'lupus'; const tab_ = s.tipo === 'taboo'; const ass = s.tipo === 'assassino';
  const min = lup ? 5 : tab_ ? 4 : 3;
  const toggle = p => { s.sel = s.sel.includes(p) ? s.sel.filter(x => x !== p) : [...s.sel, p]; render(); };
  const opt = (label, on, fn) => h('button', { class: 'nominee', 'aria-pressed': on ? 'true' : 'false', onclick: () => { fn(); render(); } }, h('span', {}, (on ? '✓ ' : '') + label));
  const out = [h('div', { class: 'box' }, h('h3', {}, 'Nuova partita'), h('h2', {}, lup ? 'Lupus in fabula' : tab_ ? 'Parole vietate' : ass ? 'Parola assassina' : 'L’impostore'),
    h('p', { class: 'sub' }, `Chi gioca? ${n} selezionati.`),
    h('div', { class: 'names' }, state.people.map(p => h('button', { class: 'nominee', 'aria-pressed': s.sel.includes(p) ? 'true' : 'false', onclick: () => toggle(p) }, h('span', {}, (s.sel.includes(p) ? '✓ ' : '') + p)))))];
  if (tab_) {
    out.push(h('div', { class: 'box' }, h('h3', {}, 'Regole'), h('p', { class: 'small' }, 'Le squadre le fa l’app a caso, metà e metà.'),
      h('div', { class: 'row' }, h('span', {}, 'Secondi a turno'), ...[45, 60, 90].map(k => h('button', { class: k === s.opz.durata ? 'btn' : 'btn ghost', onclick: () => { s.opz.durata = k; render(); } }, String(k)))),
      h('div', { class: 'row' }, h('span', {}, 'Si vince a'), ...[10, 20, 30].map(k => h('button', { class: k === s.opz.obiettivo ? 'btn' : 'btn ghost', onclick: () => { s.opz.obiettivo = k; render(); } }, String(k))))));
  } else if (ass) {
    out.push(h('div', { class: 'box' }, h('h3', {}, 'Regole'), REGOLE_ASSASSINO.map(r => h('p', { class: 'small' }, r))));
  } else if (!lup) {
    const maxImp = Math.max(1, Math.floor((n - 1) / 2));
    out.push(h('div', { class: 'box' }, h('h3', {}, 'Regole'),
      h('div', { class: 'row' }, h('span', {}, 'Impostori'), ...[1, 2].map(k => h('button', { class: k === s.opz.impostori ? 'btn' : 'btn ghost', disabled: k > maxImp || null, onclick: () => { s.opz.impostori = k; render(); } }, String(k)))),
      opt('L’impostore sa di esserlo (non ha la parola)', s.opz.modo === 'sa', () => { s.opz.modo = 'sa'; }),
      s.opz.modo === 'sa' ? opt('…ma vede la categoria come indizio', s.opz.indizio, () => { s.opz.indizio = !s.opz.indizio; }) : null,
      opt('Infiltrato: ha una parola simile e non sa di essere l’impostore', s.opz.modo === 'infiltrato', () => { s.opz.modo = 'infiltrato'; })));
  } else {
    const cons = lupiConsigliati(n); const lupi = s.opz.lupi || cons; const maxL = Math.max(1, Math.floor((n - 1) / 2));
    const spec = ['veggente', 'guardia', 'medium'].filter(r => s.opz[r]).length;
    out.push(h('div', { class: 'box' }, h('h3', {}, 'Ruoli'),
      h('div', { class: 'row' }, h('span', {}, 'Lupi'), h('button', { class: 'btn ghost', disabled: lupi <= 1 || null, onclick: () => { s.opz.lupi = lupi - 1; render(); } }, '−'),
        h('strong', { style: 'font-size:20px;min-width:24px;text-align:center' }, String(Math.min(lupi, maxL))),
        h('button', { class: 'btn ghost', disabled: lupi >= maxL || null, onclick: () => { s.opz.lupi = lupi + 1; render(); } }, '+'),
        h('span', { class: 'small' }, `consigliati ${cons}`)),
      ...['veggente', 'guardia', 'medium'].map(r => opt(RUOLI[r].nome + ' · ' + RUOLI[r].desc, s.opz[r], () => { s.opz[r] = !s.opz[r]; })),
      h('p', { class: 'small' }, `Contadini: ${Math.max(0, n - Math.min(lupi, maxL) - spec)}. I morti non rivelano il ruolo: lo scopre solo il medium.`)));
  }
  out.push(h('div', { class: 'row' },
    h('button', { class: 'btn ghost', style: 'flex:1', onclick: () => { setup = null; render(); } }, 'Indietro'),
    h('button', { class: 'btn', style: 'flex:2', disabled: n < min || !me || null, onclick: () => {
      const players = state.people.filter(p => s.sel.includes(p));
      if (ass) { setup = null; assAperta = false; if (state.assassino) { error = 'Parola assassina è già partita: la trovi qui.'; render(); return; } setCampo('assassino', nuovoAssassino(players, me)); return; }
      const g = tab_ ? nuovoTaboo(players, me, s.opz) : lup ? nuovoLupus(players, me, { ...s.opz, lupi: s.opz.lupi || lupiConsigliati(players.length) }) : nuovoImpostore(players, me, s.opz, (state.gioco && state.gioco.usate) || []);
      setup = null; cartaAperta = false; if (state.gioco) { error = 'Qualcuno ha appena avviato un’altra partita.'; render(); return; } setGioco(g);
    } }, n < min ? `Servono almeno ${min} giocatori` : 'Inizia la partita')));
  return out;
}

function screenImpostore(g) {
  const out = []; const gioca = g.players.includes(me); const voti = g.voti || {};
  out.push(h('div', { class: 'box' }, h('h3', {}, 'L’impostore · ' + (g.opz.impostori > 1 ? g.opz.impostori + ' impostori' : '1 impostore')),
    h('h2', {}, g.fase === 'svelato' ? 'Svelato!' : g.fase === 'voto' ? 'Si vota' : 'Giro di parole'),
    h('p', { class: 'sub' }, g.fase === 'gioco' ? `Guarda la tua carta. Poi a turno, nell’ordine qui sotto, ognuno dice UNA parola legata alla sua. ${g.opz.modo === 'infiltrato' ? 'Attenzione: l’impostore non sa di esserlo, ha una parola simile.' : 'L’impostore deve bluffare.'} Fate due o tre giri, poi votate.` : g.fase === 'voto' ? `Hanno votato ${Object.keys(voti).length} su ${g.players.length}.` : '')));
  if (g.fase !== 'svelato') {
    if (gioca) { const c = cartaImpostore(g, me);
      out.push(cartaCoperta('La tua carta', c.impostore
        ? h('div', {}, h('p', { class: 'winner' }, 'Sei l’impostore'), h('p', { class: 'sub' }, c.categoria ? 'Categoria: ' + c.categoria + '. Ascolta gli altri e bluffa.' : 'Nessun indizio: ascolta gli altri e bluffa.'))
        : h('div', {}, h('p', { class: 'winner' }, c.parola), h('p', { class: 'sub' }, 'Categoria: ' + c.categoria)))); }
    else out.push(h('div', { class: 'box' }, h('p', { class: 'sub' }, 'Non sei in questa partita: guardati lo spettacolo.')));
    out.push(h('div', { class: 'box' }, h('h3', {}, 'Ordine di parola'), h('ol', { class: 'nomi' }, g.ordine.map(p => h('li', { class: p === me ? 'mine' : null }, p)))));
  }
  if (g.fase === 'gioco') out.push(h('button', { class: 'btn big', onclick: () => setCampo('gioco.fase', 'voto') }, 'Passiamo al voto'));
  if (g.fase === 'voto') {
    const mio = voti[slugG(me)];
    if (gioca) out.push(h('div', { class: 'box' }, h('h3', {}, mio ? 'Hai votato ' + mio : 'Chi è l’impostore?'),
      nomiBtn(g.players.filter(p => p !== me), mio, p => setCampo('gioco.voti.' + slugG(me), p), !!mio)));
    out.push(h('p', { class: 'small' }, 'Mancano: ' + (g.players.filter(p => !voti[slugG(p)]).join(', ') || 'nessuno')));
    out.push(conferma('gsvela', 'Svela adesso', () => setCampo('gioco.fase', 'svelato')));
  }
  if (g.fase === 'svelato') {
    const [cat, parola, simile] = PAROLE[g.parola]; const top = piuVotati(voti, g.players);
    const preso = top.length > 0 && top.every(n => g.impostori.includes(n));
    out.push(h('div', { class: 'envelope current reveal' }, h('h3', {}, g.impostori.length > 1 ? 'Gli impostori erano' : 'L’impostore era'),
      h('p', { class: 'winner' }, g.impostori.join(' e ')),
      h('p', { class: 'sub' }, `Parola: ${parola} (${cat})` + (g.opz.modo === 'infiltrato' ? ` · l’impostore aveva: ${simile}` : '')),
      Object.keys(voti).length ? h('p', { style: 'font-weight:700' }, preso ? 'Beccato! ' + (g.opz.modo === 'sa' ? 'Ultima chance: se indovina la parola, vince lui.' : 'Vince il gruppo.') : top.length ? 'Il gruppo ha sbagliato: vince l’impostore.' : '') : null));
    const t = contaVoti(voti, g.players);
    if (t.length) out.push(h('div', { class: 'box tally' }, h('h3', {}, 'Voti'), ...t.map(([p, k]) => h('div', {}, h('span', {}, p), h('span', { class: 'count' }, String(k)),
      h('div', { class: 'bar' }, h('i', { style: `width:${Math.round(k / g.players.length * 100)}%` }))))));
    out.push(h('button', { class: 'btn big', onclick: () => { cartaAperta = false; setGioco(nuovoImpostore(g.players, me, g.opz, g.usate || [])); } }, 'Nuova parola, stessi giocatori'));
  }
  out.push(fineBox(g));
  return out;
}

function screenLupus(g) {
  const out = []; const gioca = g.players.includes(me); const alive = vivi(g); const vivo = alive.includes(me);
  const r = gioca ? ruoloDi(g, me) : null; const R = r && RUOLI[r]; const mk = slugG(me);
  const lupiAltri = r === 'lupo' ? g.players.filter(p => p !== me && ruoloDi(g, p) === 'lupo') : [];
  const titolo = g.fase === 'fine' ? 'Fine partita' : g.fase === 'notte' ? 'Notte ' + g.turno : 'Giorno ' + g.turno;
  out.push(h('div', { class: 'box' + (g.fase === 'notte' ? '' : ' gold') }, h('h3', {}, 'Lupus in fabula · ' + alive.length + ' vivi'), h('h2', {}, titolo),
    h('p', { class: 'sub' }, g.fase === 'notte' ? 'Il villaggio dorme. Tutti toccano un nome sul telefono, in silenzio e senza guardare gli schermi degli altri.'
      : g.fase === 'giorno' ? (g.notti['n' + g.turno]?.esito?.morto ? `Stanotte i lupi hanno sbranato ${g.notti['n' + g.turno].esito.morto}.` : 'Stanotte non è morto nessuno.') + ' Discutete, poi votate chi giustiziare.'
      : g.fase === 'esito' ? (g.giorni['g' + g.turno]?.esito?.giustiziato ? `Il villaggio ha giustiziato ${g.giorni['g' + g.turno].esito.giustiziato}.` : 'Pareggio: oggi nessuno viene giustiziato.')
      : g.vince === 'lupi' ? 'Hanno vinto i lupi.' : 'Ha vinto il villaggio: i lupi sono tutti morti.')));
  // carta personale
  if (gioca && g.fase !== 'fine') out.push(cartaCoperta('Il tuo ruolo' + (vivo ? '' : ' · sei morto'), h('div', {}, h('p', { class: 'winner' }, R.nome), h('p', { class: 'sub' }, R.desc),
    lupiAltri.length ? h('p', { class: 'sub' }, 'Gli altri lupi: ' + lupiAltri.join(', ')) : null,
    r === 'veggente' ? h('p', { class: 'sub' }, Object.entries(g.notti).filter(([, n]) => n.az?.[mk]).map(([k, n]) => `${k.slice(1)}ª notte: ${n.az[mk]} ${ruoloDi(g, n.az[mk]) === 'lupo' ? 'è un LUPO' : 'non è un lupo'}`).join(' · ') || 'Ancora nessuna visione.') : null)));
  if (!gioca) out.push(h('div', { class: 'box' }, h('p', { class: 'sub' }, 'Non sei in questa partita.')));
  // morti: vedono tutto
  if (gioca && !vivo && g.fase !== 'fine') out.push(h('div', { class: 'box' }, h('h3', {}, 'Sei morto: non parlare!'), h('p', { class: 'small' }, 'Da morto vedi tutti i ruoli.'),
    h('div', { class: 'list' }, g.players.map(p => h('div', { class: 'item' }, h('b', {}, RUOLI[ruoloDi(g, p)].nome), h('span', {}, p + (g.morti.includes(p) ? ' (morto)' : '')))))));
  // notte
  if (g.fase === 'notte') {
    const az = g.notti['n' + g.turno]?.az || {}; const mio = az[mk];
    if (vivo) {
      const domanda = { lupo: 'Chi sbraniamo stanotte?', veggente: 'Di chi vuoi scoprire il ruolo?', guardia: 'Chi proteggi stanotte?', medium: 'Tocca un nome qualsiasi', contadino: 'Tocca chi sospetti' }[r];
      const box = [h('h3', {}, mio ? 'Fatto: ' + mio : 'La tua mossa'), h('h2', {}, domanda)];
      if (r === 'medium') { const ieri = g.giorni['g' + (g.turno - 1)]?.esito?.giustiziato;
        box.push(h('p', { class: 'sub' }, ieri ? `La visione: ${ieri}, giustiziato ieri, ${ruoloDi(g, ieri) === 'lupo' ? 'ERA un lupo' : 'NON era un lupo'}.` : 'Nessun giustiziato ieri: niente visione.')); }
      if (r === 'lupo' && lupiAltri.length) box.push(h('p', { class: 'small' }, lupiAltri.filter(p => alive.includes(p)).map(p => `${p}: ${az[slugG(p)] || 'sta scegliendo'}`).join(' · ') + '. A pari voti sceglie la sorte.'));
      if (r === 'veggente' && mio) box.push(h('p', { class: 'winner' }, `${mio} ${ruoloDi(g, mio) === 'lupo' ? 'è un LUPO' : 'non è un lupo'}`));
      box.push(nomiBtn(bersagliNotte(g, me), mio, p => setCampo(`gioco.notti.n${g.turno}.az.${mk}`, p), !!mio));
      out.push(h('div', { class: 'box' }, ...box));
    }
    const mancano = alive.filter(p => !az[slugG(p)]);
    out.push(h('p', { class: 'small' }, `Hanno scelto ${alive.length - mancano.length} su ${alive.length}. All’ultimo arriva l’alba.`));
  }
  // giorno: voto
  if (g.fase === 'giorno') {
    const voti = g.giorni['g' + g.turno]?.voti || {}; const mio = voti[mk];
    if (vivo) out.push(h('div', { class: 'box' }, h('h3', {}, mio ? 'Hai votato ' + mio : 'Il tuo voto'), h('h2', {}, 'Chi giustiziamo?'),
      nomiBtn(alive.filter(p => p !== me), mio, p => setCampo(`gioco.giorni.g${g.turno}.voti.${mk}`, p), !!mio)));
    const mancano = alive.filter(p => !voti[slugG(p)]);
    out.push(h('p', { class: 'small' }, `Hanno votato ${alive.length - mancano.length} su ${alive.length}` + (mancano.length ? ': mancano ' + mancano.join(', ') : '') + '. A pari voti non muore nessuno.'));
  }
  if (g.fase === 'esito') {
    const t = contaVoti(g.giorni['g' + g.turno]?.voti, g.players);
    out.push(h('div', { class: 'box tally' }, h('h3', {}, 'Voti di oggi'), ...t.map(([p, k]) => h('div', {}, h('span', {}, p), h('span', { class: 'count' }, String(k)),
      h('div', { class: 'bar' }, h('i', { style: `width:${Math.round(k / alive.length * 100)}%` }))))));
    out.push(h('button', { class: 'btn big', onclick: () => { const n = nuovaNotte(g); aggiorna({ 'gioco.fase': n.fase, 'gioco.turno': n.turno }); } }, 'Cala la notte'));
  }
  if (g.fase === 'fine') {
    out.push(h('div', { class: 'envelope current reveal' }, h('h3', {}, 'Vincono'), h('p', { class: 'winner' }, g.vince === 'lupi' ? 'I lupi' : 'Il villaggio'),
      h('div', { class: 'list' }, g.players.map(p => h('div', { class: 'item' }, h('b', {}, RUOLI[ruoloDi(g, p)].nome), h('span', {}, p + (g.morti.includes(p) ? ' †' : '')))))));
    out.push(h('div', { class: 'box' }, h('h3', {}, 'Com’è andata'), h('ol', { class: 'nomi', style: 'font-size:15px' }, g.log.map(x => h('li', {}, x)))));
    out.push(h('button', { class: 'btn big', onclick: () => { cartaAperta = false; setGioco(nuovoLupus(g.players, me, g.opz)); } }, 'Rigioca, stessi giocatori'));
  }
  // se qualcuno si addormenta davvero
  if ((g.fase === 'notte' || g.fase === 'giorno') && gioca) out.push(conferma('gforza', 'Qualcuno non risponde: procedi senza', () => chiudiLupus(g.fase === 'notte' ? risolviNotte(g) : risolviGiorno(g))));
  out.push(fineBox(g));
  return out;
}

const REGOLE_ASSASSINO = [
  'Ognuno riceve in segreto una parola e una vittima. Lo scopo è far dire quella parola alla vittima, quando vuoi, durante tutto il weekend: a tavola, in macchina, al gioco.',
  'Se la vittima la dice, la fai fuori: premi «Ha detto la parola» e diglielo (a voce o con un’occhiata). Da quel momento ti prendi la sua parola e la sua vittima.',
  'Vale solo se la dice lei di sua iniziativa: niente «ripeti dopo di me», niente leggere ad alta voce. Si vale invece fare domande furbe.',
  'Chi è morto non gioca più ma può fare il tifo, e non deve rivelare la parola che aveva.',
  'Vince chi resta vivo per ultimo. Torneo: 1 punto per ogni vittima, 3 a chi vince.'];
var assAperta = false;
// due che si fanno fuori nello stesso momento: ognuno riparte dai dati appena letti. f dà null se la mossa è già stata fatta
const cambiaAssassino = (id, f) => transazione(v => { const a = v.assassino; const b = a && a.id === id && f(a); return b ? { assassino: b } : null; });
function boxAssassino() {
  const a = state.assassino; if (!a) return [];
  const morti = a.morti || []; const vivi = viviA(a); const gioca = a.players.includes(me);
  const mioMorto = morti.find(m => m.chi === me); const k = slugG(me || '');
  const out = [h('div', { class: 'box' }, h('h3', {}, 'Parola assassina'),
    h('h2', {}, a.vince ? 'Ha vinto ' + a.vince : vivi.length + ' vivi su ' + a.players.length),
    h('p', { class: 'small' }, a.vince ? 'Partita finita.' : 'Si gioca in sottofondo per tutto il weekend, anche mentre fate altri giochi.'))];
  if (!a.vince && gioca && !mioMorto) {
    out.push(h('div', { class: 'envelope' + (assAperta ? ' current' : '') }, h('h3', {}, 'La tua missione'),
      assAperta ? h('div', {}, h('p', { class: 'sub' }, 'Fai dire a ' + a.bersaglio[k] + ' la parola'), h('p', { class: 'winner' }, '«' + a.parola[k] + '»')) : h('p', { class: 'sub' }, 'Coperta: guardala senza farti vedere.'),
      h('button', { class: 'btn ' + (assAperta ? 'ghost' : ''), onclick: () => { assAperta = !assAperta; render(); } }, assAperta ? 'Copri' : 'Tocca per vedere')));
    out.push(occupato ? h('p', { class: 'small' }, 'Salvataggio in corso…') : conferma('assk', (assAperta ? a.bersaglio[k] : 'La mia vittima') + ' ha detto la parola', () => { assAperta = false; const vit = a.bersaglio[k]; cambiaAssassino(a.id, x => !x.vince && x.bersaglio[k] === vit && viviA(x).includes(me) && viviA(x).includes(vit) ? uccidi(x, me) : null); }, 'btn'));
  } else if (mioMorto && !a.vince) out.push(h('div', { class: 'envelope current' }, h('h3', {}, 'Sei fuori'),
    h('p', { class: 'sub' }, `Ti ha fatto fuori ${mioMorto.da} con la parola «${mioMorto.parola}». Adesso fai il tifo e non dire niente a nessuno.`)));
  else if (!gioca) out.push(h('p', { class: 'small' }, 'Non sei in questa partita.'));
  if (morti.length) out.push(h('div', { class: 'box' }, h('h3', {}, 'Cimitero'), h('div', { class: 'list' }, morti.map(m => h('div', { class: 'item' },
    h('b', {}, m.chi), h('span', {}, a.vince ? `fatto fuori da ${m.da} con «${m.parola}»` : 'fatto fuori alle ' + new Date(m.t).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' })))))));
  out.push(h('details', { class: 'box ricetta' }, h('summary', {}, h('h3', {}, 'Regole')), ...REGOLE_ASSASSINO.map(r => h('p', { class: 'small' }, r)),
    h('div', { class: 'row' }, morti.length ? conferma('assu', 'Annulla l’ultima uccisione', () => cambiaAssassino(a.id, x => (x.morti || []).length === morti.length ? annullaUltima(x) : null).then(ok => { if (ok && a.vince) togliPunti('a' + a.id); })) : null,
      conferma('assx', 'Chiudi la partita', () => { if (morti.length) segnaPunti('a' + a.id, 'Parola assassina', puntiAssassino(a)); setCampo('assassino', null); }))));
  return out;
}

// Parole vietate: chi spiega vede la carta e preme i pulsanti; la squadra avversaria vede la carta per controllare
function chiudiTurnoTaboo(g) {
  const sq = g.sq; const giro = [...g.giro]; giro[sq]++;
  // si finisce a parità di turni: se la squadra 1 raggiunge l'obiettivo, la 2 ha ancora il suo turno
  let fase = 'pronti', v = null;
  const pari = sq === 1; // comincia sempre la squadra 1: chi salta il turno non conta
  if (pari && Math.max(...g.punti) >= g.obiettivo && g.punti[0] !== g.punti[1]) { fase = 'fine'; v = g.punti[0] > g.punti[1] ? 0 : 1; }
  setGioco({ ...g, giro, sq: 1 - sq, fase, turno: null, vince: v, ultimo: { sq, ...g.turno } });
}
function screenTaboo(g) {
  const out = []; const chi = spiega(g); const io = chi === me; const mia = Object.values(g.squadre).findIndex(s => s.includes(me));
  const nomeSq = i => 'Squadra ' + (i + 1);
  out.push(h('div', { class: 'box tally' }, h('h3', {}, 'Parole vietate · si vince a ' + g.obiettivo),
    ...[0, 1].map(i => h('div', {}, h('span', { class: i === mia ? 'mine' : null }, nomeSq(i) + ': ' + g.squadre[i].join(', ')), h('span', { class: 'count' }, String(g.punti[i])),
      h('div', { class: 'bar' }, h('i', { style: `width:${Math.min(100, Math.max(0, g.punti[i]) / g.obiettivo * 100)}%` }))))));
  if (g.fase === 'pronti') {
    const u = g.ultimo;
    out.push(h('div', { class: 'box gold' }, h('h3', {}, 'Tocca a ' + nomeSq(g.sq)), h('h2', {}, chi + ' spiega'),
      u ? h('p', { class: 'small' }, `Turno prima: ${nomeSq(u.sq)} +${u.ok || 0} indovinate, −${u.no || 0} vietate, ${u.pass || 0} passate.`) : null,
      h('p', { class: 'sub' }, `${g.durata} secondi per far indovinare più parole possibili alla tua squadra senza dire la parola né quelle vietate (nemmeno pezzi o traduzioni). Indovinata +1, vietata −1, passo gratis. L’altra squadra vede la carta e controlla.`)));
    if (io) out.push(h('button', { class: 'btn big', onclick: () => setGioco({ ...g, fase: 'turno', turno: { fine: Date.now() + g.durata * 1000, ok: 0, no: 0, pass: 0 } }) }, 'Via! Parte il tempo'));
    else out.push(h('p', { class: 'small' }, 'Il tempo parte quando ' + chi + ' preme «Via» sul suo telefono.'),
      conferma('tsalta', chi + ' non c’è: passa al prossimo', () => setGioco({ ...g, giro: g.giro.map((x, i) => i === g.sq ? x + 1 : x) })));
  }
  if (g.fase === 'turno') {
    const t = g.turno; const left = t.fine - Date.now(); const [parola, vietate] = cartaTaboo(g);
    const vede = io || (mia !== -1 && mia !== g.sq) || !g.players.includes(me);
    out.push(h('div', { class: 'box' }, h('h3', {}, chi + ' spiega · ' + nomeSq(g.sq)),
      h('p', { class: 'winner', style: 'font-size:44px' }, h('span', { 'data-end': String(t.fine), 'data-s': '1' }, Math.max(0, Math.ceil(left / 1000)) + ' s')),
      h('p', { class: 'small' }, `In questo turno: +${t.ok} · −${t.no} · ${t.pass} passate`)));
    if (vede) out.push(h('div', { class: 'envelope current reveal' }, h('p', { class: 'winner' }, parola),
      h('h3', {}, 'Non puoi dire'), h('ol', { class: 'nomi', style: 'list-style:none;padding:0;font-size:20px' }, vietate.map(v => h('li', {}, v)))));
    else out.push(h('div', { class: 'box' }, h('h2', {}, 'Indovina!'), h('p', { class: 'sub' }, 'Sei nella squadra di ' + chi + ': ascolta e grida la risposta.')));
    const premi = (campo, d) => setGioco({ ...g, pos: g.pos + 1, punti: g.punti.map((x, i) => i === g.sq ? x + d : x), turno: { ...t, [campo]: t[campo] + 1 } });
    if (io && left > 0) out.push(h('div', { class: 'row' },
      h('button', { class: 'btn danger', style: 'flex:1', onclick: () => premi('no', -1) }, 'Vietata −1'),
      h('button', { class: 'btn ghost', style: 'flex:1', onclick: () => premi('pass', 0) }, 'Passo'),
      h('button', { class: 'btn big', style: 'flex:2', onclick: () => premi('ok', 1) }, 'Indovinata +1')));
    tick(true);
  }
  if (g.fase === 'fine') {
    out.push(h('div', { class: 'envelope current reveal' }, h('h3', {}, 'Vince'), h('p', { class: 'winner' }, nomeSq(g.vince)),
      h('p', { class: 'sub' }, g.squadre[g.vince].join(', ') + ` · ${g.punti[g.vince]} a ${g.punti[1 - g.vince]}. Due punti a testa nel torneo.`)));
    out.push(h('button', { class: 'btn big', onclick: () => setGioco(nuovoTaboo(g.players, me, { durata: g.durata, obiettivo: g.obiettivo })) }, 'Rivincita, squadre nuove'));
  }
  out.push(fineBox(g));
  return out;
}

const REGOLE_BARCELLONA = [['Indovinata', 'beve chi è di turno'], ['Una sopra (numero detto +1)', 'beve il giocatore successivo'], ['Una sotto (numero detto −1)', 'beve il giocatore precedente'], ['Fante', 'chi è di turno beve doppio'],
  ['Donna', 'beve chi ha bevuto per ultimo'], ['Re', 'bevono tutti tranne chi è di turno'], ['Asso', 'bevono tutti'], ['Jolly', 'chi è di turno sceglie chi beve']];
var regoleBar = false;
function screenRegoleBarcellona() {
  return [h('div', { class: 'box' }, h('h3', {}, 'Gioco con le carte'), h('h2', {}, 'Il Barcellona'),
      h('p', { class: 'sub' }, 'Serve un mazzo di carte con i jolly e da bere. Più si è, meglio è. Bevete responsabilmente: un sorso, non un bicchiere; chi non beve alcol beve acqua o succo.')),
    h('div', { class: 'box' }, h('h3', {}, 'Come si gioca'), h('ol', { class: 'nomi', style: 'font-size:16px' },
      h('li', {}, 'Si ripassa cosa fa ogni carta. A ogni partita si possono aggiungere regole nuove.'),
      h('li', {}, 'Si sceglie il mazziere, che decide il verso del giro.'),
      h('li', {}, 'Chi è di turno dice un numero da 2 a 10; il mazziere scopre la prima carta del mazzo e si fa quello che dice la carta.'),
      h('li', {}, 'Si continua il giro fino a esaurimento scorte.'))),
    h('div', { class: 'box' }, h('h3', {}, 'Cosa fa ogni carta'), h('div', { class: 'list' }, REGOLE_BARCELLONA.map(([a, b]) => h('div', { class: 'item' }, h('b', {}, a), h('span', {}, b))))),
    h('div', { class: 'box' }, h('h3', {}, 'Casi dubbi'), h('ul', { class: 'nomi', style: 'font-size:15px' },
      h('li', {}, 'Se la carta non è il numero detto né quella sopra o sotto, non beve nessuno.'),
      h('li', {}, 'Donna: se l’ultima carta ha fatto bere tutti, bevono di nuovo tutti. Se nessuno ha ancora bevuto, si salvano tutti.'),
      h('li', {}, 'Fante, Donna, Re, Asso e Jolly valgono sempre, qualunque numero sia stato detto.'))),
    h('button', { class: 'btn big', onclick: () => { regoleBar = false; render(); } }, 'Torna ai giochi')];
}

/* ---------- installa come app ---------- */
// Android/Chrome: il browser offre l'installazione e noi mostriamo il bottone. iPhone: si fa da Condividi.
var richiestaInstalla = null;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); richiestaInstalla = e; render(); });
addEventListener('appinstalled', () => { richiestaInstalla = null; save('installa', 'fatto'); render(); });
function boxInstalla() {
  const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  if (standalone || load('installa') || tab === 'regia') return null;
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const istruzioni = ios ? 'In Safari tocca Condividi (il quadrato con la freccia in su), poi «Aggiungi alla schermata Home». Aprila dall’icona e tocca di nuovo il tuo nome.'
    : 'Dal menu del browser (i tre puntini in alto) scegli «Installa app» o «Aggiungi a schermata Home».';
  return h('div', { class: 'striscia' },
    h('p', { class: 'small' }, h('strong', {}, 'Mettila sul telefono: '), 'si apre a schermo intero dall’icona, senza cercare il link.'),
    richiestaInstalla ? null : h('p', { class: 'small' }, istruzioni),
    h('div', { class: 'row' },
      richiestaInstalla ? h('button', { class: 'btn', style: 'flex:2', onclick: async () => { const r = richiestaInstalla; richiestaInstalla = null; r.prompt(); try { if ((await r.userChoice).outcome === 'accepted') save('installa', 'fatto'); } catch {} render(); } }, 'Installa') : null,
      h('button', { class: 'btn ghost', style: 'flex:1', onclick: () => { save('installa', 'no'); render(); } }, richiestaInstalla ? 'Non ora' : 'Ok, chiudi')));
}

// consigli per l'outfit della sera del 31 (la villa è nel 1989): [maschio, femmina]
const OUTFIT = {
  moretti: ['Camicia chiara con le maniche arrotolate, gilet o maglione scuro, pantaloni scuri. Una penna nel taschino.', 'Camicetta chiara con le maniche arrotolate, gonna o pantaloni scuri, capelli raccolti. Una penna nel taschino.'],
  cantu: ['Camicia bianca e pantaloni scuri, un grembiule da cucina e uno strofinaccio sulla spalla.', 'Maglia o camicetta bianca e pantaloni scuri, un grembiule da cucina e uno strofinaccio sulla spalla, capelli raccolti.'],
  bellini: ['Camicia bianca, cravatta, pantaloni eleganti. Un’agenda o un quaderno sempre in mano e una penna.', 'Camicetta, gonna o pantaloni eleganti, capelli in ordine. Un’agenda o un quaderno sempre in mano e una penna.'],
  cugino: ['Jeans, camicia a quadri o colorata, giacca di jeans o di pelle se ce l’hai, occhiali da sole.', 'Jeans, camicia colorata o di jeans, orecchini grandi, capelli voluminosi, occhiali da sole.'],
  erede: ['Il tuo vestito più elegante: giacca scura, camicia bianca, sciarpa o cravatta, capelli col gel. Occhiali da sole.', 'Il tuo vestito più elegante, collana o perle, una sciarpa sulle spalle. Occhiali da sole.'],
  dellavalle: ['Abito scuro, camicia bianca, cravatta o papillon, tutti gli anelli e l’orologio più vistoso che hai.', 'Vestito lungo o nero elegante, tutti i gioielli che hai, una sciarpa o uno scialle sulle spalle.'],
  rinaldi: ['Camicia, maglione con lo scollo a V o gilet, pantaloni scuri, occhiali. Una borsa o una cartella di pelle.', 'Camicetta e maglioncino o giacca, pantaloni o gonna sobri, occhiali. Una borsa o una cartella di pelle.'],
  pozzi: ['Maglione pesante o camicia di flanella, pantaloni da lavoro, un berretto o un cappello.', 'Maglione pesante o camicia di flanella, pantaloni da lavoro, un fazzoletto in testa.'],
  sardi: ['Giacca o cappotto lungo, camicia stropicciata, un taccuino e una penna dietro l’orecchio.', 'Giacca o cappotto lungo, maglione, un taccuino e una penna dietro l’orecchio.'],
  bonetti: ['Camicia lucida o colorata aperta sul collo, giacca scura, capelli col gel.', 'Il vestito più luccicante che hai, rossetto rosso, orecchini grandi.'],
  ferrero: ['Abito scuro e cravatta, una cartellina di fogli sotto il braccio.', 'Giacca e pantaloni o gonna scuri, camicetta, una cartellina di fogli sotto il braccio.'],
  gatti: ['Vestiti scuri e comodi, un gilet o una giacca con tante tasche, il telefono in mano come macchina fotografica.', 'Vestiti scuri e comodi, un gilet o una giacca con tante tasche, il telefono in mano come macchina fotografica.'],
  bassi: ['Abito scuro e cravatta, una sciarpa bianca, rossa o verde a tracolla come fascia da sindaco.', 'Giacca scura e camicetta, una sciarpa bianca, rossa o verde a tracolla come fascia da sindaca.']
};
function boxOutfit(id, sesso) {
  const o = OUTFIT[id]; if (!o) return null;
  return h('div', { class: 'box' }, h('h3', {}, 'Consigli per l’outfit · sera del 31'),
    h('p', {}, o[sesso === 'F' ? 1 : 0]),
    h('p', { class: 'small' }, 'Basta quello che hai già nell’armadio: niente da comprare.'));
}
/* ---------- app chiusa fino all'apertura ---------- */
// aperta giovedì 17 dicembre 2026 alle 10:00 ora italiana (UTC+1): Marco ha anticipato l apertura il 17/12 (prima era il 19)
const APERTURA = Date.UTC(2026, 11, 17, 9, 0);
const chiusa = () => Date.now() < APERTURA && !admin;
function contoTesto() {
  const t = Math.max(0, APERTURA - Date.now()); const s = Math.floor(t / 1000);
  const d = Math.floor(s / 86400), o = Math.floor(s % 86400 / 3600), m = Math.floor(s % 3600 / 60), x = s % 60;
  return [[d, 'giorni', 'giorno'], [o, 'ore', 'ora'], [m, 'minuti', 'minuto'], [x, 'secondi', 'secondo']];
}
function contoBox() {
  return h('div', { id: 'conto', style: 'display:grid;grid-template-columns:repeat(4,1fr);gap:8px;text-align:center' },
    contoTesto().map(([n, pl, sg]) => h('div', { style: 'background:rgba(23,28,54,.1);border-radius:12px;padding:10px 4px' },
      h('b', { style: 'display:block;font-size:30px;font-variant-numeric:tabular-nums;color:inherit' }, String(n).padStart(2, '0')),
      h('small', {}, n === 1 ? sg : pl))));
}
function boxNotifiche() {
  if (!('Notification' in window)) {
    const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
    return ios ? h('p', { class: 'small' }, 'Su iPhone l’avviso arriva solo se prima installi l’app nella schermata Home (vedi sopra) e la riapri da lì.') : null;
  }
  if (Notification.permission === 'granted') return h('p', { class: 'small' }, 'Avviso attivo: se il telefono ha l’app aperta o appena chiusa, ti arriva una notifica con il tuo personaggio. Per sicurezza, giovedì mattina aprila tu.');
  if (Notification.permission === 'denied') return h('p', { class: 'small' }, 'Le notifiche sono bloccate per questa app: giovedì mattina aprila tu.');
  return h('button', { class: 'btn ghost', onclick: async () => { try { await Notification.requestPermission(); } catch {} render(); } }, 'Avvisami quando si apre');
}
function screenAttesa() {
  return [
    h('div', { class: 'box gold', id: 'attesa', style: 'text-align:center' },
      h('p', { class: 'eyebrow', style: 'color:inherit;opacity:.75' }, 'Ciao ' + me),
      h('h2', {}, 'Si apre giovedì 17 dicembre alle 10:00'),
      contoBox(),
      h('p', { class: 'sub' }, 'Quel giorno scopri chi sei nel giallo del 31: due settimane per pensare a un outfit adatto al personaggio.')),
    h('div', { class: 'box' }, h('h3', {}, 'Avvisami'), boxNotifiche())];
}
// all'apertura il primo telefono che si collega assegna i personaggi (stessa assegnazione fissa della regia)
let assegnando = false;
function assegnaSeServe() {
  const g = state.giallo;
  if (assegnando || Date.now() < APERTURA || g.assign.length || !state.people.includes('Ih')) return;
  assegnando = true;
  patchGiallo({ narrator: 'Ih', assign: assignCharacters(state.people, GIALLO.order, 'Ih') }).finally(() => { assegnando = false; });
}
// registro di chi è entrato: chi ha scelto il nome, l'ultimo accesso e se ha visto il personaggio (una scrittura per apertura)
let presenzaScritta = null;
function segnaPresenza() {
  if (!me || !state.people.includes(me)) return;
  const a = state.giallo.assign.find(x => x.p === me);
  const visto = !!(a && load('rivelato') === me + ':' + a.c);
  const p = state.presenze[me] || {};
  const chiave = me + (visto ? ':v' : '');
  if (presenzaScritta === chiave) return;
  presenzaScritta = chiave;
  const ora = Date.now(); const dati = { ultimo: ora };
  if (!p.primo) dati.primo = ora;
  if (visto && !p.visto) dati.visto = ora;
  updateDoc(stateRef, Object.fromEntries(Object.entries(dati).map(([k, v]) => ['presenze.' + me + '.' + k, v]))).catch(() => { presenzaScritta = null; });
}
function boxPresenze() {
  const quando = t => t ? new Date(t).toLocaleString('it-IT', { weekday: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : '';
  const dentro = state.people.filter(n => state.presenze[n]);
  return h('div', { class: 'box' }, h('h3', {}, 'Chi è entrato nell’app'),
    h('p', { class: 'sub' }, `${dentro.length} su ${state.people.length}. Conta dal 17/12: chi era entrato prima compare alla prossima apertura.`),
    h('div', { class: 'list' }, state.people.map(n => { const p = state.presenze[n];
      return h('div', { class: 'item' }, h('b', {}, n),
        h('span', {}, !p ? 'Non ancora entrato' : (n === state.giallo.narrator ? 'Entrato (narratore)' : p.visto ? 'Ha visto il personaggio' : 'Entrato, personaggio non ancora visto') + ' · ultimo accesso ' + quando(p.ultimo))); })));
}

// rivelazione del personaggio, una volta sola per telefono
function showRivela() {
  const g = state.giallo; const old = document.getElementById('rivela');
  const a = me && !chiusa() && g.assign.find(x => x.p === me);
  const key = a ? me + ':' + a.c : null;
  if (!a || load('rivelato') === key || document.getElementById('chiamata') || g.round > 0 || g.call) { old?.remove(); return; }
  if (old) return;
  const x = pers(a);
  const ok = () => { save('rivelato', key); document.getElementById('rivela')?.remove(); go('giallo'); segnaPresenza(); };
  const el = h('div', { id: 'rivela', role: 'alertdialog', style: 'position:fixed;inset:0;z-index:46;background:#171C36;display:flex;align-items:flex-start;overflow-y:auto;justify-content:center;padding:calc(24px + env(safe-area-inset-top,0px)) max(20px, env(safe-area-inset-right,0px)) calc(24px + env(safe-area-inset-bottom,0px)) max(20px, env(safe-area-inset-left,0px))' },
    h('div', { class: 'wrap reveal', style: 'text-align:center;gap:18px;margin:auto 0' },
      h('p', { class: 'eyebrow' }, 'Si apre! · Delitto a Villa Ferraris'),
      ritratto(x.key),
      h('h1', {}, 'Sei ', h('em', {}, x.name)),
      h('p', { style: 'font-size:19px;line-height:1.5' }, x.role),
      OUTFIT[a.c] ? h('div', { class: 'box', style: 'text-align:left' }, h('h3', {}, 'Come vestirti la sera del 31'), h('p', {}, OUTFIT[a.c][x.sesso === 'F' ? 1 : 0]),
        h('p', { class: 'small' }, 'Basta quello che hai già nell’armadio: niente da comprare.')) : null,
      h('p', { class: 'sub' }, 'Il consiglio resta nella scheda Giallo. Il resto lo scopri la sera del 31.'),
      h('button', { class: 'btn big', onclick: ok }, 'Vedi la mia scheda')));
  document.body.append(el);
  try { navigator.vibrate && navigator.vibrate([300, 120, 300, 120, 500]); } catch {}
  if ('Notification' in window && Notification.permission === 'granted' && load('notificato') !== key) {
    save('notificato', key);
    const opts = { body: 'Si apre! Sei ' + x.name + ', ' + x.role.charAt(0).toLowerCase() + x.role.slice(1) + '.', icon: 'icone/icona-192-v2.png', tag: 'apertura' };
    (navigator.serviceWorker ? navigator.serviceWorker.ready.then(r => r.showNotification('Capodanno 2027', opts)) : Promise.reject())
      .catch(() => { try { new Notification('Capodanno 2027', opts); } catch {} });
  }
}
// conto alla rovescia: aggiorna i numeri ogni secondo e alle 9:00 apre da solo
let eraChiusa = chiusa();
setInterval(() => {
  const c = document.getElementById('conto'); if (c) c.replaceWith(contoBox());
  const ora = chiusa(); if (eraChiusa && !ora) { eraChiusa = false; if (tab !== 'chi' && tab !== 'regia') tab = HOME; render(); }
  eraChiusa = ora;
}, 1000);

/* ---------- impaginazione ---------- */
const NOMI_TAB = { squadra: 'Cena dei mondi', giallo: 'Giallo', oscar: 'Oscar', giochi: 'Giochi', regia: 'Regia' };
// icone a tratto della barra in basso, stesso inchiostro dei disegni (svg fissi, niente dati utente)
const ICONE_TAB = {
  squadra: '<circle cx="12" cy="12" r="8.5"/><path d="M12 3.5 C8.5 7 8.5 17 12 20.5 M12 3.5 C15.5 7 15.5 17 12 20.5 M3.8 9.5 L20.2 9.5 M3.8 14.5 L20.2 14.5"/>',
  // sagoma del cadavere col gesso, come nei film: braccia in su, gambe aperte, un po' storta
  giallo: '<g transform="rotate(-78 12 12)" stroke-width="1.7"><circle cx="12" cy="3.9" r="2.3"/><path d="M10.6 6.8 L6.2 4.4 L5.3 5.9 L9.6 9.2 L9.3 13.6 L6.4 20.2 L8 21 L11.5 15.4 L12.5 15.4 L15.2 18.6 L13.6 21.2 L15.2 21.8 L17.2 18.6 L14.7 13.6 L14.4 9.2 L18.9 7.6 L18.4 6 L13.4 6.8 Z"/></g>',
  oscar: '<path d="M3.5 7 L20.5 7 L20.5 18 L3.5 18 Z"/><path d="M3.5 7 L12 13 L20.5 7"/><circle cx="12" cy="13" r="2.2" fill="currentColor"/>',
  giochi: '<path d="M6 4.5 L14 4.5 L14 19.5 L6 19.5 Z" transform="rotate(-10 10 12)"/><path d="M10 5 L18 5 L18 20 L10 20 Z" fill="var(--paper)"/><path d="M14 10.5 C12.5 9 11.6 11 14 13.6 C16.4 11 15.5 9 14 10.5 Z" fill="currentColor" stroke-width="1"/>',
  regia: '<circle cx="12" cy="12" r="3"/><path d="M12 3 L12 6 M12 18 L12 21 M3 12 L6 12 M18 12 L21 12 M5.6 5.6 L7.8 7.8 M16.2 16.2 L18.4 18.4 M5.6 18.4 L7.8 16.2 M16.2 7.8 L18.4 5.6"/>'
};
const iconaTab = id => { const sp = document.createElement('span'); sp.className = 'icona';
  sp.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${ICONE_TAB[id] || ''}</svg>`; return sp; };
// spunta a penna sulle voci scelte: si disegna da sola solo la prima volta che compare, poi resta ferma
const spunteViste = new Set();
function spunteAPenna(root) {
  const ora = new Set();
  for (const el of root.querySelectorAll('button.nominee[data-k][aria-pressed="true"]')) {
    const k = el.dataset.k; ora.add(k);
    const sp = document.createElement('span'); sp.className = 'spunta' + (spunteViste.has(k) ? '' : ' nuova');
    sp.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.5 13 C5.5 14.5 7.5 16.5 9 19 C12 12.5 15.5 8 21 4.5" pathLength="1"/></svg>';
    const dove = el.closest('.spesa') && el.querySelector('span');
    dove ? dove.prepend(sp) : el.append(sp);
  }
  spunteViste.clear(); ora.forEach(k => spunteViste.add(k));
}
// etichette in macchina da scrivere: ogni pezzo tra i «·» resta intero, così non vanno a capo a metà
function etichetteIntere(root) {
  for (const el of root.querySelectorAll('h3')) {
    if (el.children.length || !el.textContent.includes(' · ')) continue;
    const parti = el.textContent.split(' · ');
    el.replaceChildren(...parti.flatMap((t, i) => [i ? ' · ' : null, h('span', { class: 'seg' }, t)]).filter(Boolean));
  }
}
// aggiornamento arrivato da un altro telefono: se hai il dito su un pulsante aspetta che lo lasci, se no il tocco si perde
let premuto = 0, inAttesa = false;
addEventListener('pointerdown', () => { premuto = Date.now(); }, true);
for (const e of ['pointerup', 'pointercancel']) addEventListener(e, () => setTimeout(() => { premuto = 0; if (inAttesa) { inAttesa = false; render(); } }, 60), true);
// il tocco è arrivato a segno: da qui le scritture del pulsante ridisegnano subito
addEventListener('click', () => { premuto = 0; if (inAttesa) setTimeout(() => { if (inAttesa) { inAttesa = false; render(); } }, 0); }, true);
// menu a tendina aperto: si ridisegna dopo la scelta
addEventListener('focusout', e => { if (e.target.tagName === 'SELECT' && inAttesa) setTimeout(() => { if (inAttesa) { inAttesa = false; ridisegna(); } }, 0); }, true);
let attesaMenu = null;
// doppio tocco: se sotto il dito è comparso un altro pulsante, il secondo tocco non vale (se no salta le conferme)
let ultimoClic = { t: 0 };
addEventListener('click', e => {
  const b = e.target.closest?.('button'); if (!b || !e.detail) return;
  const u = ultimoClic, testo = b.textContent;
  if (Date.now() - u.t < 450 && testo !== u.testo && Math.hypot(e.clientX - u.x, e.clientY - u.y) < 24) { e.stopImmediatePropagation(); e.preventDefault(); return; }
  ultimoClic = { t: Date.now(), x: e.clientX, y: e.clientY, testo };
}, true);
function ridisegna() {
  if (document.activeElement?.tagName === 'SELECT') { inAttesa = true; if (!attesaMenu) attesaMenu = setTimeout(() => { attesaMenu = null; if (document.activeElement?.tagName === 'SELECT') document.activeElement.blur(); }, 15000); return; }
  if (premuto && Date.now() - premuto < 1500) { inAttesa = true; return; } render(); }
// quello che stavi facendo resta com'è: ricette aperte, testo a metà, telefonata in ascolto
function conserva(app, nuovi) {
  const prima = [...app.querySelectorAll('details[open] > summary')].map(x => x.textContent);
  const campi = [...app.querySelectorAll('input[id]')].map(x => [x.id, x.value]);
  const att = app.contains(document.activeElement) && document.activeElement.id && document.activeElement.tagName === 'INPUT' ? document.activeElement : null;
  const cursore = att && [att.id, att.selectionStart, att.selectionEnd];
  const suoni = [...app.querySelectorAll('audio')].filter(a => !a.paused);
  const box = document.createElement('div'); box.append(...nuovi);
  for (const d of box.querySelectorAll('details:not([open])')) if (prima.includes(d.querySelector('summary')?.textContent)) d.open = true;
  for (const [id, v] of campi) { const x = box.querySelector('#' + id); if (x && v) x.value = v; }
  for (const a of suoni) [...box.querySelectorAll('audio')].find(x => x.getAttribute('src') === a.getAttribute('src'))?.replaceWith(a);
  app.replaceChildren(...box.childNodes);
  const x = cursore && document.getElementById(cursore[0]); if (x) { x.focus({ preventScroll: true }); try { x.setSelectionRange(cursore[1], cursore[2]); } catch {} }
}
function render() {
  const app = document.getElementById('app'); const nav = document.getElementById('tabs');
  const dis = document.createElement('div'); dis.innerHTML = DISEGNI[SOLO ? 'giallo' : (!me ? 'chi' : tab)] || DISEGNI.chi; // disegni fissi del repo, niente dati utente
  // nelle schede l'intestazione si stringe: disegno piccolo a sinistra e nome della scheda; quella grande resta per «Chi sei?» e l'attesa
  const compatta = !SOLO && me && configured && loaded && tab !== 'chi' && !chiusa() && NOMI_TAB[tab];
  const nonSonoIo = me && tab !== 'chi' ? h('p', { class: 'small' }, 'Sei ', h('strong', {}, me), ' · ',
      h('button', { class: 'btn ghost', style: 'padding:4px 10px;min-height:32px;font-size:13px', onclick: () => { me = null; save('me', null); flow = null; votoLetto = ''; save('voto', null); cartaAperta = false; assAperta = false; suspect = null; setup = null; go('chi'); } }, 'Non sono io')) : null;
  const head = compatta
    ? h('header', { class: 'compatta' }, dis.firstChild, h('div', { class: 'testa' },
        h('p', { class: 'eyebrow' }, 'Capodanno 2027 · Isola'), h('h1', {}, NOMI_TAB[tab]), nonSonoIo))
    : h('header', {}, dis.firstChild, h('p', { class: 'eyebrow' }, SOLO ? 'Cena con delitto' : 'Isola Sant’Antonio · 30.12 – 1.1'),
    SOLO ? h('h1', {}, 'Delitto ', h('em', {}, 'a Villa Ferraris')) : h('h1', {}, 'Capodanno ', h('em', {}, '2027')), nonSonoIo);
  let body;
  if (!configured) body = [h('div', { class: 'warn' }, 'App non ancora collegata a Firebase: incolla la configurazione in config.js (vedi LEGGIMI).')];
  else if (!loaded) body = [h('p', { class: 'sub' }, 'Caricamento…')];
  else if (SOLO && !['chi', 'giallo', 'regia'].includes(tab)) { tab = me ? 'giallo' : 'chi'; body = me ? (chiusa() ? screenAttesa() : screenGiallo()) : screenChi(); }
  else if (tab === 'chi' || (!me && tab !== 'regia')) body = screenChi();
  else if (chiusa() && tab !== 'regia') body = screenAttesa();
  else body = { squadra: screenSquadra, giallo: screenGiallo, oscar: screenOscar, giochi: screenGiochi, regia: screenRegia }[tab]();
  if (configured && loaded) { const bi = boxInstalla(); if (bi) body = [...body, bi]; }
  if (configured && loaded) { assegnaSeServe(); segnaPresenza(); }
  const foot = !admin && tab !== 'regia' && configured ? h('button', { class: 'btn ghost', style: 'align-self:center;font-size:13px;min-height:36px;padding:6px 14px;opacity:.7', onclick: () => go('regia') }, 'Area organizzatore') : null;
  conserva(app, [head, ...body, foot].filter(Boolean));
  mostraAvviso(); ricordaVoto();
  // barra in basso
  const tabs = SOLO ? [['giallo', 'Giallo']] : [['squadra', 'Cena dei mondi'], ['giallo', 'Giallo'], ['oscar', 'Oscar'], ['giochi', 'Giochi']];
  if (admin) tabs.push(['regia', 'Regia']);
  ordineTab = tabs.map(t => t[0]);
  nav.style.setProperty('--n', tabs.length);
  nav.replaceChildren(...tabs.map(([id, label]) => h('button', { 'aria-current': tab === id ? 'page' : null, onclick: () => { const da = ordineTab.indexOf(tab), a = ordineTab.indexOf(id); go(me || id === 'regia' ? id : 'chi'); if (me && da >= 0 && a >= 0 && da !== a) animaEntrata(a - da); } }, iconaTab(id), h('span', {}, label))),
    tabs.length > 1 ? h('div', { class: 'puntini', 'aria-hidden': 'true' }, tabs.map(([id]) => h('i', { class: tab === id ? 'on' : null }))) : null);
  etichetteIntere(app); spunteAPenna(app);
  nav.hidden = !configured || (loaded && chiusa());
  avanzaGioco();
  showCall();
  showTelefonata();
  showMissione();
  showMossa();
  showTavola();
  showAllarme();
  showRivela();
}
// scorrendo col dito a destra o a sinistra si passa alla scheda accanto (stesso ordine della barra in basso)
let ordineTab = [];
let tocco = null;
function swipeAttivo(e) {
  if (!me || !configured || !loaded || chiusa() || SOLO) return false;
  if (document.getElementById('tabs').hidden || document.querySelector('[role=alertdialog]')) return false;
  if (e.touches.length !== 1) return false;
  const x = e.touches[0].clientX;
  if (x < 24 || x > innerWidth - 24) return false; // bordi: lasciati al «indietro» del telefono
  return !(e.target.closest && e.target.closest('input,textarea,select,[contenteditable],.no-swipe'));
}
addEventListener('touchstart', e => {
  tocco = swipeAttivo(e) ? { x: e.touches[0].clientX, y: e.touches[0].clientY, t: Date.now() } : null;
}, { passive: true });
addEventListener('touchend', e => {
  if (!tocco) return; const t0 = tocco; tocco = null;
  const p = e.changedTouches[0]; const dx = p.clientX - t0.x; const dy = p.clientY - t0.y;
  if (Date.now() - t0.t > 700 || Math.abs(dx) < 70 || Math.abs(dx) < Math.abs(dy) * 1.8) return;
  if (getSelection && String(getSelection()).length) return;
  const i = ordineTab.indexOf(tab); if (i < 0) return;
  const j = i + (dx < 0 ? 1 : -1); if (j < 0 || j >= ordineTab.length) return;
  go(ordineTab[j]); animaEntrata(dx < 0 ? 1 : -1);
}, { passive: true });
// la scheda nuova entra dal lato verso cui ci si sposta (dir > 0: da destra)
function animaEntrata(dir) {
  const app = document.getElementById('app');
  app.classList.remove('entra-dx', 'entra-sx'); void app.offsetWidth;
  app.classList.add(dir > 0 ? 'entra-dx' : 'entra-sx');
}
addEventListener('touchcancel', () => { tocco = null; }, { passive: true });

// orologio della villa: parte col «Via!» alle 19:20 e va a metà velocità (1 minuto della villa = 2 minuti veri)
function mosseAttive(g) { return !!(g && g.via && g.round === 0 && !g.allarme); }
function minVilla(g) { return 20 + Math.floor(Math.max(0, Date.now() - g.via) / 120000); }
function oraVilla(g) { return '19:' + String(Math.min(59, minVilla(g))).padStart(2, '0'); }
function mioIdMosse() {
  const g = state.giallo; if (!me || !g) return null;
  if (me === g.narrator) return 'ottavio';
  const a = g.assign.find(x => x.p === me); return a && GIALLO.mosse[a.c] ? a.c : null;
}
function testoMossa(id, t) { if (id === 'ottavio') return altri(t); const a = state.giallo.assign.find(x => x.c === id); return a ? genere(t, pers(a).sesso, id) : t; }
function boxMosse(id) {
  const g = state.giallo; const now = minVilla(g); const M = GIALLO.mosse[id];
  const next = M.findIndex(([m]) => m > now); const cur = next === -1 ? M.length - 1 : next - 1;
  return h('div', { class: 'box gold', id: 'mosse-box' }, h('h3', {}, 'Orologio della villa'),
    h('p', { class: 'big-dish', style: 'font-variant-numeric:tabular-nums' }, oraVilla(g)),
    h('p', { class: 'small' }, 'Va a metà velocità: un minuto della villa sono due minuti veri. Gli orari sono quelli della tua busta; quando tocca a te il telefono ti avvisa.'),
    h('div', { class: 'list' }, M.map(([m, t], i) => h('div', { class: 'item', style: i < cur ? 'opacity:.45' : i === cur ? 'border-left:3px solid var(--wine);padding-left:8px' : '' },
      h('b', {}, '19:' + String(m).padStart(2, '0')), h('span', {}, testoMossa(id, t))))));
}
function showMossa() {
  const g = state.giallo; const old = document.getElementById('mossa');
  const id = mosseAttive(g) && mioIdMosse();
  const M = id && GIALLO.mosse[id]; const now = id ? minVilla(g) : 0;
  const due = M ? M.filter(([m]) => m <= now).pop() : null;
  const key = due && 'mossa:' + g.via + ':' + due[0];
  // chi non ha guardato il telefono vede anche i passi saltati, in ordine
  const saltati = due ? M.filter(([m]) => m < due[0] && !load('mossa:' + g.via + ':' + m)) : [];
  if (!due || load(key) || g.call?.to === me || document.getElementById('chiamata') || document.getElementById('missione')) { old?.remove(); return; }
  if (old && old.dataset.k === key) return;
  old?.remove();
  const ok = () => { M.filter(([m]) => m <= due[0]).forEach(([m]) => save('mossa:' + g.via + ':' + m, '1')); document.getElementById('mossa')?.remove(); render(); };
  const el = h('div', { id: 'mossa', 'data-k': key, role: 'alertdialog', style: 'position:fixed;inset:0;z-index:44;background:#171C36;display:flex;align-items:flex-start;overflow-y:auto;justify-content:center;padding:calc(24px + env(safe-area-inset-top,0px)) max(20px, env(safe-area-inset-right,0px)) calc(24px + env(safe-area-inset-bottom,0px)) max(20px, env(safe-area-inset-left,0px))' },
    h('div', { class: 'wrap reveal', style: 'text-align:center;gap:20px;margin:auto 0' },
      h('p', { class: 'eyebrow' }, 'Orologio della villa · solo per te'),
      h('h1', {}, 'Sono le ', h('em', {}, '19:' + String(due[0]).padStart(2, '0'))),
      saltati.length ? h('div', { class: 'list', style: 'text-align:left' }, h('p', { class: 'eyebrow' }, 'Non avevi ancora visto'), saltati.map(([m, t]) => h('p', { style: 'font-size:16px;line-height:1.45' }, h('b', {}, '19:' + String(m).padStart(2, '0') + ' '), testoMossa(id, t))), h('p', { class: 'eyebrow' }, 'Adesso')) : null,
      h('p', { style: 'font-size:19px;line-height:1.5' }, testoMossa(id, due[1])),
      h('button', { class: 'btn big', onclick: ok }, 'Ok, vado')));
  document.body.append(el);
  try { navigator.vibrate && navigator.vibrate([200, 100, 200, 100, 200]); } catch {}
}
// durante le mosse lo schermo resta acceso (dove il telefono lo permette): se si blocca, l'avviso non arriva
let sveglia = null;
async function schermoAcceso(si) {
  try {
    if (!si) { sveglia?.release(); sveglia = null; return; }
    if (sveglia || document.hidden || !navigator.wakeLock) return;
    sveglia = 'attesa'; const w = await navigator.wakeLock.request('screen'); w.addEventListener('release', () => { sveglia = null; }); sveglia = w;
  } catch { sveglia = null; }
}
// aggiorna orologio e avvisi senza ridisegnare tutto (così non si chiudono menu e campi aperti)
setInterval(() => {
  const g = state.giallo; schermoAcceso(mosseAttive(g)); if (!mosseAttive(g)) { document.getElementById('mossa')?.remove(); return; }
  const box = document.getElementById('mosse-box'); const id = mioIdMosse();
  if (box && id) box.replaceWith(boxMosse(id));
  const reg = document.getElementById('ora-regia'); if (reg) reg.textContent = 'Orologio della villa: ' + oraVilla(g) + ' · riparti da capo';
  showMossa();
}, 2000);
// avviso privato al colpevole durante l'aperitivo: non gli dice ancora che è il colpevole
function passiMissione() {
  return h('ol', { style: 'text-align:left;margin:0;padding-left:22px;display:flex;flex-direction:column;gap:10px' },
        h('li', {}, 'Adesso: nell’ingresso, sulla poltrona, c’è la borsa del medico. Senza farti vedere, svuota la boccetta nella fialetta che hai in tasca e rimetti la boccetta, vuota, nella borsa. Poi torna in salotto.'),
        h('li', {}, 'Quando Ottavio dà il via parte l’orologio della villa sul telefono: ti avvisa a ogni ora qui sotto. 19:23: vai nel bagno della zona notte (oltre la porta scorrevole) e aspetta. Verso le 19:25 suona il campanello: aspetta di sentir chiudere la porta di casa e poi quella del salotto.'),
        h('li', {}, '19:26: prima ascolta. Se nell’ingresso o sulle scale c’è qualcuno, aspetta in bagno che se ne vada (hai tempo fino alle 19:27: alle 19:28 passa Della Valle). Quando è vuoto, versa la fialetta nel bicchierino sul vassoio in cima alle scale e torna subito nella zona notte.'),
        h('li', {}, '19:27: chiuditi nello sgabuzzino, nascondi la fialetta e aspetta al buio, senza farti sentire.'),
        h('li', {}, '19:34: scendi nello studio (il maestro sarà già «morto»), prendi la Stella, lascia la vetrina aperta e torna nello sgabuzzino.'),
        h('li', {}, 'All’allarme: lascia passare chi corre giù dal salotto, entra nel salotto vuoto e nascondi la Stella sotto il fagiano impagliato. Poi, appena senti rientrare dalla porta di casa quelli che erano fuori, unisciti a loro e scendi insieme. Se ti chiedono: eri in camera a incartare il regalo per il maestro.'));
}
function showMissione() {
  const g = state.giallo; const old = document.getElementById('missione');
  const due = g && g.task && g.task.to === me && !g.call && g.round === 0 && load('task') !== String(g.task.at) && !document.getElementById('chiamata');
  if (!due) { old?.remove(); return; }
  if (old) return;
  const el = h('div', { id: 'missione', role: 'alertdialog', style: 'position:fixed;inset:0;z-index:45;background:#171C36;display:flex;align-items:flex-start;overflow-y:auto;justify-content:center;padding:calc(24px + env(safe-area-inset-top,0px)) max(20px, env(safe-area-inset-right,0px)) calc(24px + env(safe-area-inset-bottom,0px)) max(20px, env(safe-area-inset-left,0px))' },
    h('div', { class: 'wrap reveal', style: 'text-align:center;gap:20px;margin:auto 0' },
      h('p', { class: 'eyebrow' }, 'Solo per te · non dirlo a nessuno'),
      h('h1', {}, 'Una ', h('em', {}, 'missione')),
      h('div', { style: 'font-size:18px;line-height:1.45' }, passiMissione()),
      h('button', { class: 'btn big', onclick: () => { save('task', String(g.task.at)); document.getElementById('missione')?.remove(); patchGiallo({ 'task.done': Date.now() }); } }, 'Fatto: boccetta svuotata, sono in salotto')));
  document.body.append(el);
  try { navigator.vibrate && navigator.vibrate([200, 100, 200]); } catch {}
}
function showTavola() {
  const t = state.tavola; const old = document.getElementById('tavola');
  const due = t && Date.now() - t.at < 15 * 60000 && load('tavola') !== String(t.at) && !document.getElementById('chiamata') && !document.getElementById('missione');
  if (!due) { old?.remove(); return; }
  if (old) return;
  const ok = () => { save('tavola', String(t.at)); document.getElementById('tavola')?.remove(); };
  const el = h('div', { id: 'tavola', role: 'alertdialog', style: 'position:fixed;inset:0;z-index:40;background:#171C36;display:flex;align-items:center;justify-content:center;padding:calc(24px + env(safe-area-inset-top,0px)) max(20px, env(safe-area-inset-right,0px)) calc(24px + env(safe-area-inset-bottom,0px)) max(20px, env(safe-area-inset-left,0px))' },
    h('div', { class: 'wrap reveal', style: 'text-align:center;gap:20px' },
      h('p', { class: 'eyebrow' }, 'Per tutti'),
      h('h1', {}, 'A ', h('em', {}, 'tavola!')),
      h('p', { style: 'font-size:19px;line-height:1.5' }, 'È pronto: tornate in salone e sedetevi.'),
      h('button', { class: 'btn big', onclick: ok }, 'Arrivo')));
  document.body.append(el);
  try { navigator.vibrate && navigator.vibrate([300, 120, 300]); } catch {}
}
function showAllarme() {
  const g = state.giallo; const old = document.getElementById('allarme');
  const killer = g && g.assign.find(a => a.c === GIALLO.culprit);
  const vistoAllarme = g && g.allarme && String(g.call ? g.call.at : g.allarme.at);
  const due = g && g.allarme && g.round === 0 && me && me !== g.narrator && !(g.call && g.call.to === me) && g.assign.some(a => a.p === me)
    && Date.now() - g.allarme.at < 10 * 60000 && load('allarme') !== vistoAllarme;
  if (!due) { old?.remove(); return; }
  if (old) return;
  const ugi = killer && killer.p === me;
  const ok = () => { save('allarme', vistoAllarme); document.getElementById('allarme')?.remove(); };
  const el = h('div', { id: 'allarme', role: 'alertdialog', style: 'position:fixed;inset:0;z-index:48;background:#171C36;display:flex;align-items:center;justify-content:center;padding:calc(24px + env(safe-area-inset-top,0px)) max(20px, env(safe-area-inset-right,0px)) calc(24px + env(safe-area-inset-bottom,0px)) max(20px, env(safe-area-inset-left,0px))' },
    h('div', { class: 'wrap reveal', style: 'text-align:center;gap:20px' },
      h('p', { class: 'eyebrow' }, 'Villa Ferraris'),
      h('h1', {}, 'Il maestro ', h('em', {}, 'è morto!')),
      h('p', { style: 'font-size:19px;line-height:1.5' }, ugi ? 'Lascia passare chi corre giù dal salotto, entra nel salotto vuoto e nascondi la Stella sotto il fagiano. Poi scendi insieme a chi rientra da fuori.' : 'Correte tutti giù nello studio, adesso. Chi è fuori rientra dalla porta di casa.'),
      h('button', { class: 'btn big', onclick: ok }, ugi ? 'Ok' : 'Corro')));
  document.body.append(el);
  try { navigator.vibrate && navigator.vibrate([500, 150, 500, 150, 500]); } catch {}
}
// telefonate dei personaggi che non sono alla festa: arrivano quando si sblocca il loro giro
function telefonateDi(id) { return (GIALLO.calls || []).filter(t => t.to === id && t.round <= (state.giallo.round || 0)); }
function telefonateFatte() { return (GIALLO.calls || []).filter(t => t.numero && load('chiamato:' + t.id) === String(state.giallo.via || 'prova')); }
// prima del suo giro Gianni non risponde: parte la segreteria
const SEGRETERIA = { autista: 'Casa Pozzi. Risponde la segreteria telefonica. Sono andato alla guardia medica, torno presto. Richiamate dopo le nove e un quarto. Grazie.' };
var chiamataManuale = null, numeroComposto = '', esitoNumero = '', telefonoAperto = false;
function boxTelefono() {
  const g = state.giallo; const n = numeroComposto;
  const fmt = n.replace(/^(\d{4})(\d{0,2})(\d{0,2})(\d{0,2})$/, (m, a, b, c2, d) => [a, b, c2, d].filter(Boolean).join(' '));
  const tasto = k => h('button', { class: 'btn ghost', style: 'min-height:52px;font-size:22px', onclick: () => { if (numeroComposto.length < 12) numeroComposto += k; esitoNumero = ''; render(); } }, k);
  const chiama = () => {
    const t = (GIALLO.calls || []).find(x => x.numero && x.numero === numeroComposto);
    if (!t) esitoNumero = 'Tu-tu-tu… Il numero selezionato è inesistente.';
    else if ((g.round || 0) < t.round && SEGRETERIA[t.id]) { esitoNumero = ''; numeroComposto = ''; chiamataManuale = { id: t.id + '-segreteria', from: t.from, uscita: true, nota: 'Hai composto il numero di ' + t.from.split(' ')[0] + '.', text: SEGRETERIA[t.id] }; showTelefonata(); return; }
    else if ((g.round || 0) < t.round) esitoNumero = 'Squilla a vuoto: non risponde nessuno. Riprova più tardi.';
    else { esitoNumero = ''; numeroComposto = ''; chiamataManuale = t; showTelefonata(); return; }
    render();
  };
  return h('details', { class: 'box ricetta', open: telefonoAperto, ontoggle: e => { telefonoAperto = e.target.open; } }, h('summary', {}, h('h3', {}, 'Telefono della villa'), h('span', { class: 'small' }, 'Se trovi un numero, chiamalo da qui')),
    h('p', { class: 'winner', style: 'font-size:30px;min-height:40px;letter-spacing:2px;text-align:center' }, fmt || '…'),
    h('div', { style: 'display:grid;grid-template-columns:repeat(3,1fr);gap:8px' }, ...['1', '2', '3', '4', '5', '6', '7', '8', '9'].map(tasto),
      h('button', { class: 'btn ghost', style: 'min-height:52px', onclick: () => { numeroComposto = numeroComposto.slice(0, -1); esitoNumero = ''; render(); } }, '⌫'), tasto('0'),
      h('button', { class: 'btn', style: 'min-height:52px', disabled: numeroComposto.length < 6 || null, onclick: chiama }, 'Chiama')),
    esitoNumero ? h('p', { class: 'sub', style: 'text-align:center' }, esitoNumero) : null);
}
var squillo = null;
function suona(on) {
  try {
    if (!on) { squillo?.stop(); squillo = null; return; }
    if (squillo) return;
    const ac = new (window.AudioContext || window.webkitAudioContext)(); const gn = ac.createGain(); gn.gain.value = 0; gn.connect(ac.destination);
    [425, 450].forEach(f => { const o = ac.createOscillator(); o.frequency.value = f; o.connect(gn); o.start(); });
    const t0 = ac.currentTime; for (let i = 0; i < 30; i++) { gn.gain.setValueAtTime(.12, t0 + i * 3); gn.gain.setValueAtTime(0, t0 + i * 3 + 1); }
    squillo = { stop: () => ac.close() };
  } catch {}
}
function showTelefonata() {
  const g = state.giallo; const old = document.getElementById('telefonata');
  const a = g && g.assign.find(x => x.p === me); const c = a && GIALLO.characters.find(x => x.id === a.c);
  const k = x => 'tel:' + x.id + ':' + (g.call ? g.call.at : ''); const t = chiamataManuale || (c && !g.solved && telefonateDi(c.id).find(x => load(k(x)) !== 'ok'));
  if (!t || document.getElementById('chiamata') || document.getElementById('allarme')) { if (old && !old.dataset.aperta) { old.remove(); suona(false); } return; }
  if (old) return;
  const x = pers(a);
  const chiudi = () => { save(k(t), 'ok'); if (t.numero) save('chiamato:' + t.id, String(state.giallo.via || 'prova')); chiamataManuale = null; suona(false); document.getElementById('telefonata')?.remove(); render(); };
  const testo = h('div', { style: 'display:flex;flex-direction:column;gap:14px' },
    h('button', { class: 'btn big', onclick: ev => { suona(false); const el = document.getElementById('telefonata'); el.dataset.aperta = '1';
      const au = new Audio('./telefonate/' + t.id + '.mp3'); au.play().catch(() => {});
      ev.target.replaceWith(h('p', { style: 'font-size:17px;line-height:1.5;text-align:left' }, '«' + genere(t.text, x.sesso, c.id) + '»'),
        h('button', { class: 'btn big', onclick: () => { au.pause(); chiudi(); } }, 'Riaggancia')); } }, t.uscita ? 'Chiama ' + t.from.split(' ')[0] : 'Rispondi'));
  const el = h('div', { id: 'telefonata', role: 'alertdialog', style: 'position:fixed;inset:0;z-index:48;background:#171C36;display:flex;align-items:flex-start;justify-content:center;overflow:auto;padding:calc(24px + env(safe-area-inset-top,0px)) max(20px, env(safe-area-inset-right,0px)) calc(24px + env(safe-area-inset-bottom,0px)) max(20px, env(safe-area-inset-left,0px))' },
    h('div', { class: 'wrap reveal', style: 'text-align:center;gap:16px;margin:auto 0' },
      h('p', { class: 'eyebrow' }, t.uscita ? 'Solo per te · chiami tu' : 'Solo per te · chiamata in arrivo'),
      h('h1', {}, t.from.split(' ').slice(0, -1).join(' ') + ' ', h('em', {}, t.from.split(' ').slice(-1)[0])),
      h('p', { class: 'sub' }, t.uscita ? genere(t.nota, x.sesso, c.id) + ' Poi decidi tu se farla sentire agli altri.' : t.role + '. Rispondi: poi decidi tu se farla sentire agli altri.'), testo));
  document.body.append(el); if (!t.uscita) suona(true);
  try { navigator.vibrate && navigator.vibrate([800, 400, 800, 400, 800, 400, 800]); } catch {}
}
function showCall() {
  const g = state.giallo; const old = document.getElementById('chiamata');
  const due = g && g.call && g.round === 0 && !g.allarme && g.call.to === me && load('call') !== String(g.call.at);
  if (!due) { old?.remove(); return; }
  if (old) return;
  const el = h('div', { id: 'chiamata', role: 'alertdialog', style: 'position:fixed;inset:0;z-index:50;background:#171C36;display:flex;align-items:center;justify-content:center;padding:calc(24px + env(safe-area-inset-top,0px)) max(20px, env(safe-area-inset-right,0px)) calc(24px + env(safe-area-inset-bottom,0px)) max(20px, env(safe-area-inset-left,0px))' },
    h('div', { class: 'wrap reveal', style: 'text-align:center;gap:20px' },
      h('p', { class: 'eyebrow' }, 'Solo per te · Villa Ferraris'),
      h('h1', {}, 'Ti chiamano ', h('em', {}, 'nello studio')),
      h('p', { style: 'font-size:19px;line-height:1.5' }, state.sesso[me] === 'F' ? GIALLO.ottavio.call.replace(/\bda solo\b/g, 'da sola') : GIALLO.ottavio.call),
      h('button', { class: 'btn big', onclick: () => { save('call', String(g.call.at)); document.getElementById('chiamata')?.remove(); go('giallo'); } }, 'Ci vado')));
  document.body.append(el);
  try { navigator.vibrate && navigator.vibrate([400, 150, 400, 150, 400]); } catch {}
}
// dopo il giallo: dalle 00:07 del 1° gennaio Lucia richiama Lollot, una volta sola (glielo aveva promesso nella telefonata del giro 2)
const LUCIA = { per: 'Lollot', ora: Date.parse('2027-01-01T00:07:00+01:00'), audio: './telefonate/lucia-mezzanotte-2.mp3', prova: new URLSearchParams(location.search).has('lucia'),
  text: 'Amore, sono io, Lucia. Te l’avevo promesso che ti richiamavo dopo mezzanotte. Buon anno, amore. Qui in redazione stanno stappando, ma io avevo voglia di sentire solo te. Ho saputo com’è finita alla villa e ho tirato un sospiro di sollievo: tu stai bene, e a me basta questo. Da quella sera di maggio a New York penso a te tutti i giorni, anche quando dovrei lavorare. Quest’anno voglio svegliarmi con te, ballare in cucina con te, e portarti a pranzo da mia madre, che non vede l’ora di conoscerti. Adesso torna dai tuoi amici, brinda anche per me, e copriti bene se esci a vedere i fuochi. Ti mando un bacio, anzi mille. Buon anno. Ti amo, amore mio.' };
let luciaAudio = null, luciaProvata = false;
function preparaLucia() { // l'audio si scarica prima, così a mezzanotte parte anche con poca rete
  if (luciaAudio || !(LUCIA.prova || me === LUCIA.per) || load('lucia') === 'ok') return;
  luciaAudio = LUCIA.audio;
  fetch(LUCIA.audio).then(r => { if (!r.ok) throw 0; return r.blob(); }).then(b => {
    luciaAudio = URL.createObjectURL(b);
    if (me === LUCIA.per && !LUCIA.prova) updateDoc(stateRef, { ['presenze.' + me + '.lucia2']: Date.now() }).catch(() => {});
  }).catch(() => { setTimeout(() => { luciaAudio = null; }, 15000); });
}
function showLucia() {
  if (!configured || !loaded) return;
  preparaLucia();
  const old = document.getElementById('lucia');
  const due = LUCIA.prova ? !luciaProvata : me === LUCIA.per && Date.now() >= LUCIA.ora && load('lucia') !== 'ok';
  if (!due) { if (old) { old.remove(); suona(false); } return; }
  if (old || document.querySelector('[role=alertdialog]')) return;
  let au = null;
  const parti = () => { au?.pause(); au = new Audio(luciaAudio || LUCIA.audio); au.play().catch(() => {}); };
  const chiudi = () => { au?.pause(); if (LUCIA.prova) luciaProvata = true; else save('lucia', 'ok'); suona(false); document.getElementById('lucia')?.remove(); render(); };
  const rispondi = h('button', { class: 'btn big', onclick: () => { suona(false); parti();
    rispondi.replaceWith(h('p', { style: 'font-size:17px;line-height:1.5;text-align:left' }, '«' + LUCIA.text + '»'),
      h('button', { class: 'btn big', onclick: chiudi }, 'Riaggancia'), h('button', { class: 'btn ghost', onclick: parti }, 'Riascolta')); } }, 'Rispondi');
  document.body.append(h('div', { id: 'lucia', role: 'alertdialog', style: 'position:fixed;inset:0;z-index:49;background:#171C36;display:flex;align-items:flex-start;justify-content:center;overflow:auto;padding:calc(24px + env(safe-area-inset-top,0px)) max(20px, env(safe-area-inset-right,0px)) calc(24px + env(safe-area-inset-bottom,0px)) max(20px, env(safe-area-inset-left,0px))' },
    h('div', { class: 'wrap reveal', style: 'text-align:center;gap:16px;margin:auto 0' },
      h('p', { class: 'eyebrow' }, 'Solo per te · chiamata in arrivo'),
      h('h1', {}, 'Lucia ', h('em', {}, 'Sardi')),
      h('p', { class: 'sub' }, 'La tua fidanzata. Te l’aveva detto che richiamava dopo mezzanotte.'),
      h('div', { style: 'display:flex;flex-direction:column;gap:14px' }, rispondi))));
  suona(true);
  try { navigator.vibrate && navigator.vibrate([800, 400, 800, 400, 800, 400, 800]); } catch {}
}
setInterval(showLucia, 1000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) showLucia(); });
// la regia si apre aggiungendo #regia all'indirizzo
if (location.hash === '#regia') tab = 'regia';
window.addEventListener('hashchange', () => { if (location.hash === '#regia') go('regia'); });
render();
