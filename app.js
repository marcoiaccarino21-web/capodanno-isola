import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js';
import { getFirestore, doc, collection, onSnapshot, setDoc, updateDoc, deleteDoc, getDocs, getDoc, writeBatch, serverTimestamp, increment, FieldPath, deleteField } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js';
import { getAuth, signInAnonymously, onAuthStateChanged } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js';
import { firebaseConfig } from './config.js';
import { MENUS, PORTATE, chosenDishes, COMUNE, doppioni, CATEGORIES, DISHES, SPESA, RICETTE, dishById, slug, draw, menuById, teamOf, teamLabel, nominees, activeCategories, spoglioCategories, detectives, tallyConteggi, nominations, assignCharacters } from './logic.js';
import { GIALLO, femminile, RIF_F, srotola, componi } from './giallo.js';
import { classifica, puntiImpostore, puntiLupus, puntiGiallo, PAROLE, nuovoImpostore, cartaImpostore, contaVoti, piuVotati, RUOLI, lupiConsigliati, nuovoLupus, ruoloDi, vivi, bersagliNotte, notteCompleta, risolviNotte, giornoCompleto, risolviGiorno, nuovaNotte, slugG, nuovoAssassino, viviA, uccidi, annullaUltima, puntiAssassino, nuovoTaboo, spiega, cartaTaboo, puntiTaboo } from './giochi.js';
// ?giallo nel link: app solo per la cena con delitto (niente programma, squadre e Oscar)
const SOLO = new URLSearchParams(location.search).has('giallo');
const HOME = SOLO ? 'giallo' : 'squadra';
if (SOLO) document.title = 'Delitto a Villa Ferraris';
import { NOMI, caricaRitratti } from './ritratti.js';
import { ACCESSORI, cartellino } from './accessori.js';

/* ---------- stato ---------- */
const NO_GIALLO = { assign: [], narrator: null, round: 0, accuse: false, solved: false, call: null, task: null, allarme: null, via: null };
let state = { people: [], teams: [], sesso: {}, votingOpen: false, opened: false, revealed: [], nominated: [], revealedAt: {}, presenter: null, presenterMode: 'staffetta', giallo: NO_GIALLO, tavola: null, gioco: null, assassino: null, torneo: {}, scelte: {}, spesa: {} };
let RITRATTI = {};
caricaRitratti().then(r => { RITRATTI = r; render(); }).catch(() => {});
let accuse = [];            // [{id, voter, suspect}]: tutte, solo per regia e narratore o dopo la soluzione
let miaAccusa = null;       // la mia accusa
let accuseFatte = [];       // slug di chi ha già accusato (senza dire chi)
let schede = [];            // slug di chi ha votato agli Oscar (i voti non si leggono)
let conteggi = null;        // totali dei voti, leggibili quando si aprono le buste
let nomiCollegati = {};     // slug -> { uid, nome }: solo per la regia
let loaded = false;
let me = load('me');
let adminOk = false;        // le regole riconoscono questo telefono come organizzatore
let admin = false;          // regia aperta su questo telefono
let tab = me ? HOME : 'chi';
let flow = null;            // voto in corso: {i, votes}
let confirm = null;         // conferme in pagina: 'draw' | 'open' | 'reset'
let error = '';

function load(k, store = localStorage) { try { return store.getItem('capo:' + k); } catch { return null; } }
function save(k, v, store = localStorage) { try { v == null ? store.removeItem('capo:' + k) : store.setItem('capo:' + k, v); } catch {} }

/* ---------- firebase ---------- */
const configured = !Object.values(firebaseConfig).some(v => String(v).includes('INCOLLA'));
let db = null, stateRef = null, uid = null, collegato = false;
let statoRaw = {}, assegn = null;
// ora del server: tutti i conti alla rovescia e gli orari condivisi usano questa, non l'orologio del telefono
let scarto = 0, orologioPronto = false;
const adesso = () => Date.now() + scarto;
// dati del giallo letti da Firestore (arrivano solo quando le regole lo permettono)
const dati = { pubblico: null, regia: null, soluzione: null, mio: null, indizi: {}, telefonate: {} };
function ricomponi() { componi(dati); render(); }
function componiStato() {
  const v = statoRaw;
  state = { people: v.people || [], teams: v.teams || [], sesso: v.sesso || {}, votingOpen: !!v.votingOpen, opened: !!v.opened, revealed: v.revealed || [], nominated: v.nominated || [], revealedAt: v.revealedAt || {}, presenter: v.presenter || null, presenterMode: v.presenterMode || 'staffetta', giallo: { ...NO_GIALLO, ...(v.giallo || {}), assign: (assegn && assegn.assign) || [], narrator: (assegn && assegn.narrator) || null }, tavola: v.tavola || null, gioco: v.gioco || null, assassino: v.assassino || null, torneo: v.torneo || {}, scelte: v.scelte || {}, spesa: v.spesa || {} };
}
if (configured) {
  const fbApp = initializeApp(firebaseConfig);
  db = getFirestore(fbApp);
  stateRef = doc(db, 'capodanno', 'stato');
  const auth = getAuth(fbApp);
  onAuthStateChanged(auth, user => {
    if (!user) return;
    if (uid === user.uid) return;
    uid = user.uid;
    avvia();
  });
  signInAnonymously(auth).catch(e => { error = 'Accesso a Firebase non riuscito (' + e.code + '). Controlla che l’accesso anonimo sia attivo.'; render(); });
}
function avvia() {
  sincronizzaOra(); setTimeout(() => { if (!orologioPronto) { orologioPronto = true; render(); } }, 4000);
  setInterval(sincronizzaOra, 30 * 60000);
  getDoc(doc(db, 'regia', 'accesso')).then(() => { adminOk = true; admin = load('admin') !== '0'; migra(); sincronizza(); render(); }).catch(() => {});
  onSnapshot(stateRef, snap => {
    statoRaw = snap.exists() ? snap.data() : {};
    componiStato();
    const primo = !loaded; loaded = true;
    if (me && !state.people.includes(me)) { me = null; save('me', null); collegato = false; if (tab !== 'regia') tab = 'chi'; }
    if (primo && me) verificaNome(me);
    migra();
    sincronizza();
    render();
  }, e => { error = 'Non riesco a leggere i dati: controlla le regole di Firestore. (' + e.code + ')'; render(); });
}
// una volta sola, dal telefono della regia: toglie dallo stato pubblico chi interpreta chi e il destinatario della missione,
// che le versioni precedenti salvavano lì, e li sposta in capodanno/assegnazione
let migrato = false;
async function migra() {
  const g = statoRaw.giallo || {};
  if (migrato || !adminOk || !loaded) return;
  if (!('assign' in g) && !('narrator' in g) && !(g.task && 'to' in g.task)) return;
  migrato = true;
  try {
    const s = await getDoc(doc(db, 'capodanno', 'assegnazione'));
    if (!s.exists() && g.assign && g.assign.length) await salvaAssegnazione(g.assign, g.narrator || null);
    const via = { 'giallo.assign': deleteField(), 'giallo.narrator': deleteField() };
    if (g.task && 'to' in g.task) via['giallo.task.to'] = deleteField();
    await updateDoc(stateRef, via);
  } catch { migrato = false; }
}
async function sincronizzaOra() {
  try {
    const ref = doc(db, 'orologio', uid); const t0 = Date.now();
    await setDoc(ref, { t: serverTimestamp() }); const t1 = Date.now();
    const s = await getDoc(ref); const t = s.data() && s.data().t;
    if (t) scarto = t.toMillis() - (t0 + t1) / 2;
  } catch {}
  if (!orologioPronto) { orologioPronto = true; render(); }
}

// ogni telefono è collegato a un nome: le regole danno a ciascuno solo il suo personaggio, i suoi indizi e la sua accusa
async function collega(p) {
  const s = slug(p); const b = writeBatch(db);
  b.set(doc(db, 'nomi', s), { uid, nome: p });
  b.set(doc(db, 'utenti', uid), { nome: p, slug: s });
  await b.commit();
}
async function verificaNome(p) {
  try { await collega(p); collegato = true; error = ''; }
  catch (e) {
    collegato = false;
    if (me === p) { me = null; save('me', null); tab = tab === 'regia' ? 'regia' : 'chi'; }
    error = 'Il nome ' + p + ' è già collegato a un altro telefono. Se sei tu, chiedi all’organizzatore di sbloccarlo.';
  }
  dimentica(); sincronizza(); render();
}
async function scollega() {
  if (!collegato || !me) return true;
  try { const b = writeBatch(db); b.delete(doc(db, 'nomi', slug(me))); b.delete(doc(db, 'utenti', uid)); await b.commit(); collegato = false; return true; }
  catch (e) { error = 'Dal 17 dicembre il nome resta collegato a questo telefono: per cambiarlo chiedi all’organizzatore.'; render(); return false; }
}

// ascolti e letture che dipendono da chi sei e da cosa ha sbloccato la regia; se le regole dicono di no, si riprova dopo
const ascolti = {}, letti = {}, falliti = {};
function ascolta(k, ref, cb) {
  if (ascolti[k] || Date.now() - (falliti[k] || 0) < 15000) return;
  ascolti[k] = onSnapshot(ref, cb, () => { stacca(k); falliti[k] = Date.now(); });
}
function stacca(k) { if (ascolti[k]) { ascolti[k](); delete ascolti[k]; } }
function leggi(k, ref, cb) {
  if (letti[k] || Date.now() - (falliti[k] || 0) < 15000) return;
  letti[k] = 'in corso';
  getDoc(ref).then(s => { letti[k] = 'ok'; if (s.exists()) { cb(srotola(s.data())); ricomponi(); } })
    .catch(() => { delete letti[k]; falliti[k] = Date.now(); });
}
// quando cambia il nome sul telefono si buttano i dati personali
function dimentica() {
  ['mio', 'miaAccusa', 'regia', 'soluzione', 'accuse'].forEach(stacca);
  Object.keys(letti).forEach(k => delete letti[k]); Object.keys(falliti).forEach(k => delete falliti[k]);
  dati.mio = null; dati.indizi = {}; dati.telefonate = {}; dati.regia = null; dati.soluzione = null; miaAccusa = null; accuse = [];
  componi(dati);
}
const aperta = () => adesso() >= APERTURA;
function sincronizza() {
  if (!uid || !db || !loaded) return;
  const g = state.giallo; const docDati = (k, ...p) => ascolta(k, doc(db, ...p), s => { dati[k] = s.exists() ? srotola(s.data()) : null; ricomponi(); });
  if (adminOk || aperta()) {
    docDati('pubblico', 'giallo', 'pubblico');
    ascolta('assegn', doc(db, 'capodanno', 'assegnazione'), s => { assegn = s.exists() ? s.data() : null; componiStato(); sincronizza(); render(); });
  }
  const narr = !!me && collegato && g.narrator === me;
  if (adminOk || narr) docDati('regia', 'giallo', 'regia');
  if (adminOk || narr || g.solved) docDati('soluzione', 'giallo', 'soluzione');
  // la mia scheda segreta
  const a = me && collegato && (adminOk || aperta()) && g.assign.find(x => x.p === me);
  if (dati.mio && (!a || dati.mio.id !== a.c)) { stacca('mio'); dati.mio = null; dati.indizi = {}; componi(dati); }
  if (a) docDati('mio', 'giallo_personaggi', a.c);
  const m = dati.mio;
  if (m) {
    for (let n = 1; n <= Math.min(g.round || 0, m.indizi || 0); n++) { const id = m.id + '-' + n; leggi('ind:' + id, doc(db, 'giallo_indizi', id), d => { dati.indizi[id] = d.text; }); }
    for (const t of m.telefonate || []) if (t.round <= (g.round || 0)) leggi('tel:' + t.id, doc(db, 'giallo_telefonate', t.id), d => { dati.telefonate[t.id] = d; });
  }
  if ((adminOk || narr) && dati.regia) for (const t of dati.regia.calls || []) leggi('tel:' + t.id, doc(db, 'giallo_telefonate', t.id), d => { dati.telefonate[t.id] = d; });
  for (const id of telefonateChiamate()) leggi('tel:' + id, doc(db, 'giallo_telefonate', id), d => { dati.telefonate[id] = d; });
  // accuse: la mia, quante ne sono state fatte, e tutte solo per regia e narratore o dopo la soluzione
  if (me && collegato) ascolta('miaAccusa', doc(db, 'accuse', slug(me)), s => { miaAccusa = s.exists() ? { id: s.id, ...s.data() } : null; render(); });
  ascolta('accuseFatte', collection(db, 'accuse_fatte'), snap => { accuseFatte = snap.docs.map(d => d.id); render(); });
  if (adminOk || narr || g.solved) ascolta('accuse', collection(db, 'accuse'), snap => { accuse = snap.docs.map(d => ({ id: d.id, ...d.data() })); render(); });
  // Oscar: chi ha votato, e i totali solo a buste aperte
  ascolta('schede', collection(db, 'schede'), snap => { schede = snap.docs.map(d => d.id); render(); });
  if (state.opened) ascolta('conteggi', doc(db, 'oscar', 'conteggi'), s => { conteggi = s.exists() ? s.data() : null; render(); });
  if (adminOk) ascolta('nomi', collection(db, 'nomi'), snap => { nomiCollegati = Object.fromEntries(snap.docs.map(d => [d.id, d.data()])); render(); });
}
setInterval(sincronizza, 5000);
function patchGiallo(g) { const { assign, narrator, ...resto } = g; return resto; }
async function patch(p) {
  if (p.giallo) p = { ...p, giallo: patchGiallo(p.giallo) }; // chi interpreta chi sta in capodanno/assegnazione
  try { await setDoc(stateRef, p, { merge: true }); error = ''; }
  catch (e) { error = 'Salvataggio non riuscito (' + e.code + '). Controlla la connessione e riprova.'; render(); }
}

// scelta dei piatti: un campo per portata, così due squadre che scelgono insieme non si sovrascrivono
async function scegli(portata, id) {
  try { await updateDoc(stateRef, { ['scelte.' + portata]: id }); error = ''; }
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
const go = t => { tab = t; confirm = null; flow = null; error = ''; render(); window.scrollTo(0, 0); };
const myBallot = () => me && schede.includes(slug(me));

/* ---------- schermate ---------- */
function screenChi() {
  if (!state.people.length) return [h('div', { class: 'box' }, h('h2', {}, 'Quasi pronti'),
    h('p', { class: 'sub' }, 'L’organizzatore sta preparando la lista dei partecipanti. Riapri tra poco.'))];
  return [h('div', { class: 'box' },
    h('h3', {}, 'Benvenuto'), h('h2', {}, 'Chi sei?'),
    h('p', { class: 'sub' }, 'Tocca il tuo nome: il telefono se lo ricorda.'),
    h('div', { class: 'names' }, state.people.map(p => h('button', { class: 'name', onclick: () => scegliNome(p) }, p))))];
}

async function scegliNome(p) {
  if (!uid) return;
  try { await collega(p); me = p; save('me', p); collegato = true; dimentica(); go(HOME); sincronizza(); }
  catch (e) { error = 'Il nome ' + p + ' è già collegato a un altro telefono. Se sei tu, chiedi all’organizzatore di sbloccarlo.'; render(); }
}

// spunte della spesa condivise tra tutti i telefoni: un campo per voce, così due persone che spuntano insieme non si sovrascrivono
async function spunta(k, v) {
  state.spesa = { ...state.spesa, [k]: v }; render();
  try { await updateDoc(stateRef, { ['spesa.' + k]: v }); error = ''; }
  catch (e) { error = 'Salvataggio non riuscito (' + e.code + '). Controlla la connessione e riprova.'; render(); }
}
const vocePresa = k => !!state.spesa[k];
function bottoneVoce(k, cosa, qt, onPresa) {
  const preso = vocePresa(k);
  return h('button', { class: 'nominee', 'aria-pressed': preso ? 'true' : 'false', onclick: () => { spunta(k, !preso); if (!preso && onPresa) onPresa(); } },
    h('span', {}, (preso ? '✓ ' : '') + cosa), h('small', {}, qt));
}

// spesa comune alla Metro, prima del sorteggio: aperta finché non ci sono le squadre
function boxComune() {
  const chiavi = COMUNE.flatMap((g, gi) => g.voci.map((v, i) => 'c' + gi + '-' + i));
  const presi = chiavi.filter(vocePresa).length;
  return h('details', { class: 'box ricetta', open: !state.teams.length },
    h('summary', {}, h('h3', {}, 'Spesa comune · Metro, 30 mattina'), h('strong', {}, presi + ' su ' + chiavi.length + ' nel carrello'),
      h('span', { class: 'small' }, 'Per tutti e tre i giorni. Le spunte le vedono tutti in tempo reale: dividetevi i reparti.')),
    COMUNE.map((g, gi) => [h('p', { class: 'squadra-piatto' }, g.gruppo),
      h('div', { class: 'spesa' }, g.voci.map(([cosa, qt, nota], i) => bottoneVoce('c' + gi + '-' + i, cosa, qt + (nota ? ' · ' + nota : ''))))]).flat());
}

// lista della spesa della squadra, piatto per piatto, con spunte condivise nella squadra
function boxSpesa(piatti) {
  const voci = piatti.flatMap(d => (SPESA[d.id] || []).map((v, i) => ({ k: 'd-' + d.id + '-' + i, v })));
  const presi = voci.filter(x => vocePresa(x.k)).length;
  const finita = () => { if (voci.every(x => vocePresa(x.k))) avvisoDoppi(piatti); };
  return h('div', { class: 'box' }, h('h3', {}, 'La spesa della tua squadra'),
    h('p', { class: 'small' }, `Tutto quello che serve ai piatti che avete scelto, dosi per 8. ${presi} su ${voci.length} nel carrello: le spunte le vede tutta la squadra. Quando avete preso tutto, l’app vi ricorda di controllare i doppioni con la spesa comune.`),
    piatti.map(d => [h('p', { class: 'squadra-piatto' }, d.label),
      h('div', { class: 'spesa' }, (SPESA[d.id] || []).map(([cosa, qt], i) => { const k = 'd-' + d.id + '-' + i; return bottoneVoce(k, cosa, qt, finita); }))]).flat());
}

// fine spesa di squadra: vibrazione e avviso a schermo intero sui doppioni
function avvisoDoppi(piatti) {
  if (document.getElementById('doppi')) return;
  const dop = piatti.flatMap(d => doppioni(SPESA[d.id] || []).map(([cosa]) => cosa));
  const chiudi = () => document.getElementById('doppi')?.remove();
  const el = h('div', { id: 'doppi', role: 'alertdialog', style: 'position:fixed;inset:0;z-index:47;background:#171C36;display:flex;overflow-y:auto;justify-content:center;padding:calc(24px + env(safe-area-inset-top,0px)) 20px calc(24px + env(safe-area-inset-bottom,0px))' },
    h('div', { class: 'wrap reveal', style: 'text-align:center;gap:18px;margin:auto 0' },
      h('div', { class: 'attenzione', 'aria-hidden': 'true' }, '!'),
      h('h1', {}, 'Spesa ', h('em', {}, 'finita')),
      h('p', { style: 'font-size:19px;line-height:1.5' }, 'Prima della cassa controllate di non aver comprato troppo o due volte la stessa cosa.'),
      dop.length ? h('div', { class: 'box', style: 'text-align:left' }, h('h3', {}, 'Ci sono anche nella spesa comune'),
        h('div', { class: 'list' }, [...new Set(dop)].map(x => h('div', { class: 'item', style: 'display:block' }, x))),
        h('p', { class: 'small' }, 'Se nel carrello comune ce n’è già abbastanza, lasciate sullo scaffale la vostra.')) : null,
      h('button', { class: 'btn big', onclick: chiudi }, 'Ok, controllato')));
  document.body.append(el);
  try { navigator.vibrate && navigator.vibrate([400, 150, 400, 150, 600]); } catch {}
}

// scelta del piatto per una portata della squadra: tre proposte, si può cambiare fino agli Oscar
function boxScelta(p) {
  const scelto = dishById(state.scelte[p.id]);
  const opzioni = DISHES.filter(d => d.slot === p.id);
  const altro = scelto && scelto.forno ? DISHES.find(d => d.forno && d.id !== scelto.id && state.scelte[d.slot] === d.id) : null;
  if (scelto && scegliendo !== p.id) return h('div', { class: 'box' }, h('h3', {}, p.label + ' · ' + p.country), h('p', { class: 'big-dish', style: 'font-size:24px' }, scelto.label),
    h('p', { class: 'sub' }, scelto.desc),
    altro ? h('p', { class: 'small' }, 'Il forno è uno solo e lo usa anche l’altra squadra (' + altro.label + '): mettetevi d’accordo sugli orari.') : null,
    state.votingOpen ? null : h('button', { class: 'btn ghost', onclick: () => { scegliendo = p.id; render(); } }, 'Cambia piatto'));
  return h('div', { class: 'box gold' }, h('h3', {}, p.label + ' · ' + p.country), h('h2', {}, 'Scegliete il piatto'),
    h('p', { class: 'sub' }, 'Decidete insieme: la scelta vale per tutta la squadra e la vedono tutti i compagni.'),
    h('div', { class: 'opzioni' }, opzioni.map(d => h('button', { class: 'nominee', 'aria-pressed': scelto && scelto.id === d.id ? 'true' : 'false', onclick: () => { scegliendo = null; scegli(p.id, d.id); } },
      h('b', {}, d.label), h('small', {}, d.desc + (d.forno ? ' Usa il forno.' : ''))))),
    scelto ? h('button', { class: 'btn ghost', onclick: () => { scegliendo = null; render(); } }, 'Tieni ' + scelto.label) : null);
}
let scegliendo = null;

function screenSquadra() {
  const out = [];
  if (!state.teams.length) {
    out.push(h('div', { class: 'box' }, h('h3', {}, 'Cena giro del mondo'), h('h2', {}, 'Squadre ancora da sorteggiare'),
      h('p', { class: 'sub' }, 'Il sorteggio si fa alla Metro il 30 mattina, dopo la spesa comune. Appena estratte, qui vedrai la tua squadra, cosa cucinare e la lista della spesa.')));
    out.push(boxComune());
    return out;
  }
  const t = teamOf(state.teams, me);
  if (t) {
    const m = menuById(t.menu); const mates = t.members.filter(x => x !== me);
    out.push(h('div', { class: 'box gold reveal' },
      h('h3', {}, 'La tua squadra · ' + m.course),
      h('p', { class: 'big-dish' }, m.country),
      h('p', { style: 'font-size:18px;font-weight:600' }, m.dish),
      h('p', { class: 'sub' }, mates.length ? 'Cucini con ' + mates.join(', ') : 'Cucini da solo: tutta la gloria è tua')));
    out.push(h('div', { class: 'box' }, h('h3', {}, 'Quando si cucina'),
      h('div', { class: 'list' },
        h('div', { class: 'item' }, h('b', {}, 'Mercoledì 30'), h('span', {}, 'Dalle 17:30 ai fornelli, con la tua squadra')),
        h('div', { class: 'item' }, h('b', {}, '20:00'), h('span', {}, 'A tavola: si servono le portate')))));
    const portate = PORTATE.filter(p => p.menu === t.menu);
    for (const p of portate) out.push(boxScelta(p));
    const piatti = portate.map(p => dishById(state.scelte[p.id])).filter(Boolean);
    if (piatti.length) out.push(boxSpesa(piatti));
    for (const d of piatti) { const r = RICETTE[d.id]; if (!r) continue;
      out.push(h('details', { class: 'box ricetta' }, h('summary', {}, h('h3', {}, 'Ricetta · ' + r.portata + ' · ' + d.country), h('strong', {}, d.label), h('span', { class: 'small' }, 'Per 8 · ' + r.tempo)),
        h('ol', {}, r.passi.map(x => h('li', {}, x))))); }
  } else if (me) {
    out.push(h('div', { class: 'box' }, h('p', { class: 'sub' }, 'Non sei in nessuna squadra: chiedi all’organizzatore di rifare il sorteggio.')));
  }
  out.push(boxComune());
  return out;
}

function screenOscar() {
  const cats = activeCategories(state);
  if (state.opened) return screenSpoglio(spoglioCategories(state));
  if (!state.votingOpen) return [h('div', { class: 'box' }, h('h3', {}, 'Gli Oscar del Capodanno'), h('h2', {}, 'Le urne sono chiuse'),
    h('p', { class: 'sub' }, 'Si vota il 1° gennaio. Le categorie:'),
    h('div', { class: 'list' }, CATEGORIES.map(c => h('div', { class: 'item' }, h('b', {}, c.kind === 'dish' ? 'Piatto' : c.kind === 'auto' ? 'Dalle accuse' : c.kind === 'torneo' ? 'Dal torneo' : 'Persona'), h('span', {}, c.label)))))];
  if (myBallot()) return [h('div', { class: 'box reveal' }, h('h3', {}, 'Scheda nell’urna'), h('h2', {}, 'Hai votato'),
    h('p', { class: 'sub' }, `Hanno votato ${schede.length} su ${state.people.length}. Le buste si aprono tutti insieme.`))];
  if (!flow) return [h('div', { class: 'box' }, h('h3', {}, 'Urne aperte'), h('h2', {}, 'Tocca a te, ' + me),
    h('p', { class: 'sub' }, `${cats.length} categorie, voto segreto. Non puoi votare te stesso né la tua squadra, e dopo aver imbucato non si cambia.`),
    h('button', { class: 'btn big', onclick: () => { flow = { i: 0, votes: {} }; render(); } }, 'Inizia a votare'))];
  if (flow.i < cats.length) {
    const c = cats[flow.i]; const pick = flow.votes[c.id];
    return [h('p', { class: 'step' }, `Categoria ${flow.i + 1} di ${cats.length}`),
      h('h2', { style: 'text-align:center' }, c.label), c.note ? h('p', { class: 'sub', style: 'text-align:center' }, c.note) : null,
      h('div', { class: 'nominees' }, nominees(c, me, state).map(n => h('button', { class: 'nominee', 'aria-pressed': pick === n.value ? 'true' : 'false',
        onclick: () => { flow.votes[c.id] = n.value; render(); } }, n.label, n.sub ? h('small', {}, n.sub) : null))),
      h('div', { class: 'row' },
        h('button', { class: 'btn ghost', style: 'flex:1', onclick: () => { if (flow.i === 0) flow = null; else flow.i--; render(); } }, 'Indietro'),
        h('button', { class: 'btn', style: 'flex:2', disabled: !pick, onclick: () => { flow.i++; render(); window.scrollTo(0, 0); } }, flow.i === cats.length - 1 ? 'Rivedi la scheda' : 'Avanti'))];
  }
  return [h('div', { class: 'box' }, h('h3', {}, 'La tua scheda'), h('h2', {}, 'Tutto giusto?'),
    h('div', { class: 'summary' }, cats.map(c => h('div', {}, h('span', { class: 'sub' }, c.label), h('span', {}, c.kind === 'dish' && dishById(flow.votes[c.id]) ? dishById(flow.votes[c.id]).label : flow.votes[c.id])))),
    h('button', { class: 'btn big', onclick: castVote }, 'Imbuca la scheda'),
    h('button', { class: 'btn ghost big', onclick: () => { flow.i = 0; render(); } }, 'Correggi'))];
}
// la scheda non si salva: si aggiunge un voto ai totali di ogni categoria e si segna solo che hai votato
async function castVote() {
  const voti = {}; const campi = [];
  for (const [c, v] of Object.entries(flow.votes)) if (v) { voti[c] = v; campi.push(new FieldPath('valori', c, v), increment(1)); }
  const b = writeBatch(db);
  b.set(doc(db, 'schede', slug(me)), {});
  b.update(doc(db, 'oscar', 'conteggi'), 'ultimo', voti, ...campi);
  try { await b.commit(); flow = null; render(); }
  catch (e) { error = 'La scheda non è stata salvata (' + e.code + '). Se avevi già votato non puoi rivotare.'; render(); }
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
  const t = tallyConteggi(conteggi, c.id);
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
  const e = esito(c);
  patch({ revealed: [...state.revealed, c.id], revealedAt: { ...state.revealedAt, [c.id]: new Date(adesso()).toISOString() }, presenter: prossimoPresentatore(e) });
}
// conti alla rovescia: aggiorna solo i numeri, e ridisegna quando una fase finisce
let ticker = null;
function tick(on) {
  if (on && !ticker) ticker = setInterval(() => {
    const els = document.querySelectorAll('[data-end]');
    if (!els.length || (tab !== 'oscar' && tab !== 'giochi')) return tick(false);
    for (const el of els) {
      const left = +el.dataset.end - adesso();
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
      ? (presenta() ? 'Le buste le vedi solo tu. Leggi ad alta voce categoria e nomination, poi guarda il vincitore e annuncialo. Poi ha 30 secondi per il discorso.' : 'Ascolta il presentatore: qui compare il vincitore appena lo annuncia.')
      : 'Tutte le statuette sono state consegnate.'))];
  let attivo = false;
  for (const c of cats) {
    const open = state.revealed.includes(c.id), nom = state.nominated.includes(c.id), cur = c === corrente;
    const e = esito(c);
    const kids = [h('h3', {}, c.label)];
    if (open) {
      const t0 = Date.parse(state.revealedAt[c.id] || 0) || 0, dt = adesso() - t0;
      {
        kids.push(h('p', { class: 'winner' }, e.vincitori.length ? e.vincitori.join(' e ') : c.kind === 'auto' ? 'Nessuno' : e.punti ? 'Nessun punto' : 'Nessun voto'));
        if (c.kind === 'auto') {
          kids.push(h('p', { class: 'sub' }, e.d.length ? 'Il primo ad accusare il colpevole, alle ' + ora(e.d[0]) + '.' : 'Nessuno ha accusato il colpevole.'));
          if (e.dopo.length) kids.push(h('p', { class: 'small' }, 'Dopo: ' + e.dopo.map(x => x.voter + ' (' + ora(x) + ')').join(', ')));
        } else {
          if (e.squadre.length) kids.push(h('p', { class: 'sub' }, 'Vince la squadra ' + e.squadre.map(x => (menuById(x.menu)?.country ?? '') + ' (' + x.members.join(', ') + ')').join(' e la squadra ')));
          else if (e.t.winners.length > 1) kids.push(h('p', { class: 'sub' }, 'Ex aequo: due statuette.'));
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
        h('p', { class: 'winner' }, e.vincitori.length ? e.vincitori.join(' e ') : c.kind === 'auto' ? 'Nessuno' : e.punti ? 'Nessun punto' : 'Nessun voto'),
        h('button', { class: 'btn', onclick: () => { sbircia = null; apriBusta(c); } }, 'Annunciato: parte il discorso'));
    } else if (nom && cur) {
      kids.push(h('p', { class: 'sub' }, 'Il presentatore ha aperto la busta: ascolta le nomination…'));
    } else if (cur && presenta()) {
      kids.push(c.note ? h('p', { class: 'small' }, c.note) : null, h('button', { class: 'btn', onclick: () => patch({ nominated: [...state.nominated, c.id] }) }, 'Apri la busta'));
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
  const c = charById(a.c) || { name: '', role: '' }, s = state.sesso[a.p], n = NOMI[a.c];
  return { name: s && n ? n[s][0] : c.name, role: s && n ? n[s][1] : c.role, key: s ? a.c + '-' + s : null, sesso: s };
}
function ritratto(key, cls) {
  const svg = key && RITRATTI[key];
  return svg ? h('img', { class: cls || 'ritratto', alt: '', src: 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg) }) : null;
}
const genere0 = (t, s, id) => !s ? t : s === 'F' ? femminile(id, t.replace(/un figlio o una figlia/g, 'una figlia')) : t.replace(/un figlio o una figlia/g, 'un figlio');
// accorda anche i riferimenti agli altri personaggi interpretati da ragazze (es. «il segretario» → «la segretaria»)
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
  '.galleria b{font-family:var(--display);font-size:14px;line-height:1.15}.galleria small{color:var(--faint);font-size:12px;line-height:1.2}.galleria .mine b{color:var(--gold)}' +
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
const myAccusa = () => me && miaAccusa;

function screenGiallo() {
  const g = state.giallo; const out = [];
  if (!dati.pubblico) return [h('div', { class: 'box' }, h('h3', {}, 'Cena con delitto · 31 sera'), h('h2', {}, GIALLO.title), h('p', { class: 'sub' }, 'Caricamento…'))];
  // prima del ritrovamento i giocatori non sanno ancora che Ottavio morirà
  const morto = !!g.call || g.round > 0;
  const prologo = GIALLO.setting.split(' Dopo il brindisi')[0];
  out.push(h('div', { class: 'box' }, h('h3', {}, 'Cena con delitto · 31 sera'), h('h2', {}, GIALLO.title), h('p', { class: 'sub' }, altri(morto ? GIALLO.setting : prologo))));
  if (!g.assign.length) {
    out.push(h('div', { class: 'box' }, h('p', { class: 'sub' }, 'I personaggi si assegnano da soli giovedì 17 dicembre alle 9:00: qui vedrai chi sei. Il resto lo scoprirai durante la serata.')));
    return out;
  }
  if (me && me === g.narrator) return [...out, ...screenNarratore()];
  const c = myChar();
  if (c && !c.goal) out.push(h('div', { class: 'box' }, h('p', { class: 'sub' }, 'Caricamento della tua scheda…')));
  else if (c) {
    const x = pers(state.giallo.assign.find(a => a.p === me));
    out.push(h('div', { class: 'box gold reveal' }, h('h3', {}, 'Il tuo personaggio · ' + x.role), h('p', { class: 'big-dish' }, x.name),
      h('p', {}, genere(c.intro, x.sesso, c.id)),
      h('p', { style: 'font-size:15px;font-weight:600' }, 'Porta a tracolla il cartellino che ti ha dato Ottavio. Scheda segreta della busta e telefono: non farli vedere a nessuno.')));
    if (c.carattere) out.push(boxCarattere(c.carattere));
    if (!morto) { const bo = boxOutfit(c.id, x.sesso); if (bo) out.push(bo); }
    if (g.call && g.call.to === me && !g.allarme && g.round === 0) out.push(h('div', { class: 'box gold' }, h('h3', {}, 'Nello studio'),
      h('p', {}, 'Quando trovi il maestro, premi qui e grida: «Il maestro è morto!»'),
      h('button', { class: 'btn big', onclick: () => updateDoc(stateRef, { 'giallo.allarme': { at: adesso() } }).catch(e => { error = 'Allarme non partito (' + e.code + '). Riprova.'; render(); }) }, 'Allarme!')));
    if (!morto) out.push(h('div', { class: 'box' }, h('p', { class: 'sub' }, 'Goditi l’aperitivo nei panni del tuo personaggio. Il resto arriva sul telefono durante la serata.')));
    if (mosseAttive(g) && GIALLO.mosse[c.id]) out.push(boxMosse(c.id));
    else if (!morto && g.round === 0 && !g.via) out.push(h('div', { class: 'box gold' }, h('h3', {}, 'L’ora che conta'),
      h('p', {}, 'Fino al discorso del maestro vale l’ora vera. Dal discorso in poi guarda solo il telefono: quando il maestro dà il via, qui parte l’orologio della villa (dalle 19:20, a metà velocità) e ti avvisa quando tocca a te. Dal via all’allarme ti muovi solo quando te lo dice l’orologio: niente bagno, niente giri per casa.')));
    if (!morto && g.task && c.missione) out.push(h('div', { class: 'box' }, h('h3', {}, 'La tua missione · non mostrarla'), h('div', { class: 'sub' }, passiMissione())));
    else {
      out.push(h('div', { class: 'box reveal' }, h('h3', {}, 'Il tuo segreto · non mostrarlo'), h('p', {}, genere(c.secret, x.sesso, c.id)),
        c.where ? h('h3', {}, 'Dove eri davvero · 19:20–19:35') : null, c.where ? h('p', {}, genere(c.where, x.sesso, c.id)) : null,
        h('h3', {}, 'Il tuo obiettivo'), h('p', {}, genere(c.goal, x.sesso, c.id))));
      const sbloccati = c.clues.slice(0, g.round).filter(Boolean);
      if (sbloccati.length) out.push(h('div', { class: 'box' }, h('h3', {}, sbloccati.length === 1 ? 'Il tuo indizio' : 'I tuoi indizi'),
        h('div', { class: 'list' }, sbloccati.map((t, i) => h('div', { class: 'item' + (i === sbloccati.length - 1 ? ' reveal' : '') }, h('b', {}, 'Giro ' + (i + 1)), h('span', {}, genere(t, x.sesso, c.id)))))));
      const tel = [...telefonateDi(c.id), ...telefonateFatte()];
      if (tel.length) out.push(h('div', { class: 'box' }, h('h3', {}, tel.length === 1 ? (tel[0].uscita ? 'La tua telefonata' : 'La telefonata che hai ricevuto') : 'Le tue telefonate'),
        ...tel.map(t => h('div', { style: 'display:flex;flex-direction:column;gap:6px' }, h('strong', {}, t.from + ' · ' + t.role),
          h('audio', { controls: true, preload: 'none', src: audioDi(t), style: 'width:100%' }),
          h('p', { class: 'small' }, '«' + genere(t.text, x.sesso, c.id) + '»')))));
      if (g.round >= 1 && !g.solved) out.push(boxTelefono());
    }
  } else if (me) {
    out.push(h('div', { class: 'box' }, h('p', { class: 'sub' }, 'Non hai un personaggio: chiedi all’organizzatore di rifare l’assegnazione.')));
  }
  if (c || (me && me === g.narrator)) out.push(boxCartina());
  if (g.accuse && !g.solved && me !== g.narrator) out.push(...boxAccusa()); // il narratore sa già chi è stato
  if (g.solved) out.push(...boxSoluzione());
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
  if (!O) return [h('div', { class: 'box' }, h('p', { class: 'sub' }, 'Caricamento del copione…'))];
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
        h('audio', { controls: true, preload: 'none', src: audioDi(t), style: 'width:100%' }), h('span', { class: 'small' }, '«' + t.text + '»'))); }))));
  out.push(boxCartina());
  out.push(boxStanze());
  const ca = g.assign.find(a => a.c === GIALLO.culprit); const who = ca?.p;
  out.push(h('div', { class: 'envelope' }, h('h3', {}, 'Solo per te · la soluzione'),
    h('p', { class: 'winner' }, (ca ? pers(ca).name : charById(GIALLO.culprit)?.name || '') + (who ? ' (' + who + ')' : '')), h('p', {}, altri(GIALLO.solution))));
  if (g.accuse || g.solved) out.push(...boxSoluzioneConteggio());
  out.push(h('div', { class: 'box' }, h('h3', {}, 'Gli ospiti della villa'), galleria(g.assign, false),
    h('div', { class: 'list' }, g.assign.map(a => { const x = pers(a); return h('div', { class: 'item' }, h('b', {}, a.p), h('span', {}, h('strong', {}, x.name + ': '), 'cartellino ' + ACCESSORI[a.c].cosa.toLowerCase() + (x.sesso === 'F' ? ' (versione F)' : ' (versione M)'))); }))));
  out.push(h('div', { class: 'box' }, h('h3', {}, 'Solo per te · chi era dove tra le 19:25 e le 19:35'),
    h('div', { class: 'list' }, g.assign.map(a => { const x = pers(a); return h('div', { class: 'item' }, h('b', {}, a.p), h('span', {}, h('strong', {}, x.role + ': '), genere(charById(a.c).where || '', x.sesso, a.c))); }))));
  return out;
}
const nomeDi = id => { const a = state.giallo.assign.find(x => x.c === id); return a ? pers(a).name : charById(id)?.name || ''; };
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
    h('p', { class: 'sub' }, `Hanno accusato ${accuseFatte.length} su ${state.giallo.assign.length}. La soluzione arriva tra poco.`))];
  const myId = state.giallo.assign.find(x => x.p === me)?.c;
  return [h('div', { class: 'box' }, h('h3', {}, 'Le accuse'), h('h2', {}, 'Chi ha ucciso Ottavio?'),
    h('p', { class: 'sub' }, 'Una sola accusa, segreta e definitiva.'),
    h('div', { class: 'nominees' }, state.giallo.assign.filter(a => a.c !== myId).map(a => { const x = pers(a);
      return h('button', { class: 'nominee', 'aria-pressed': suspect === a.c ? 'true' : 'false', onclick: () => { suspect = a.c; render(); } }, x.name, h('small', {}, x.role + ' · ' + a.p)); })),
    h('button', { class: 'btn big', disabled: !suspect, onclick: castAccusa }, 'Accusa'))];
}
async function castAccusa() {
  const b = writeBatch(db);
  b.set(doc(db, 'accuse', slug(me)), { voter: me, suspect, at: new Date(adesso()).toISOString() });
  b.set(doc(db, 'accuse_fatte', slug(me)), {});
  try { await b.commit(); suspect = null; render(); }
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
    // la regia la riconoscono le regole di Firestore dall'UID di questo telefono: niente codici nel browser
    const copia = () => { try { navigator.clipboard.writeText(uid); error = ''; } catch {} render(); };
    return [h('div', { class: 'box' }, h('h3', {}, 'Regia'), h('h2', {}, 'Solo per l’organizzatore'),
      adminOk ? h('button', { class: 'btn', onclick: () => { admin = true; save('admin', null); sincronizza(); render(); } }, 'Entra')
        : h('p', { class: 'sub' }, 'Questo telefono non è abilitato alla regia.'),
      uid ? h('p', { class: 'small' }, 'UID di questo telefono: ', h('strong', { style: 'overflow-wrap:anywhere;user-select:all' }, uid)) : null,
      uid && !adminOk ? h('button', { class: 'btn ghost', onclick: copia }, 'Copia l’UID') : null)];
  }
  const out = [];
  // a tavola: avviso a tutti i telefoni con l'app aperta
  const ultimo = state.tavola && adesso() - state.tavola.at < 30 * 60000;
  out.push(h('div', { class: 'box' }, h('h3', {}, 'A tavola'),
    h('p', { class: 'sub' }, 'Fa comparire a tutti un avviso a schermo intero e fa vibrare il telefono. Arriva a chi ha l’app aperta.'),
    ultimo ? h('p', { class: 'small' }, 'Ultimo avviso alle ' + new Date(state.tavola.at).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' }) + '.') : null,
    h('button', { class: 'btn', onclick: () => patch({ tavola: { at: adesso() } }) }, 'A tavola!')));
  // partecipanti
  const inp = h('input', { type: 'text', id: 'nuovo', placeholder: 'Nome (es. Giulia)', maxlength: '30', autocomplete: 'off' });
  const add = async () => { const n = inp.value.trim(); if (!n || state.people.some(p => slug(p) === slug(n))) { inp.value = ''; return; }
    await patch({ people: [...state.people, n] }); document.getElementById('nuovo')?.focus(); };
  inp.addEventListener('keydown', e => { if (e.key === 'Enter') add(); });
  const locked = state.teams.length > 0;
  out.push(h('div', { class: 'box' }, h('h3', {}, 'Partecipanti · ' + state.people.length),
    locked ? h('p', { class: 'small' }, 'Sorteggio fatto: per cambiare i nomi rifai il sorteggio.') : h('div', { class: 'row' }, inp, h('button', { class: 'btn', onclick: add }, 'Aggiungi')),
    state.people.length ? h('div', { class: 'row' }, state.people.map(p => h('span', { class: 'chip' }, p,
      h('span', { class: 'sx' }, ['M', 'F'].map(s => h('button', { 'aria-pressed': state.sesso[p] === s ? 'true' : 'false', 'aria-label': p + (s === 'M' ? ': maschio' : ': femmina'),
        onclick: () => patch({ sesso: { ...state.sesso, [p]: s } }) }, s))),
      locked ? null : h('button', { 'aria-label': 'Togli ' + p, onclick: () => patch({ people: state.people.filter(x => x !== p) }) }, '×'))))
      : h('p', { class: 'sub' }, 'Aggiungi i nomi: compariranno a tutti nella schermata “Chi sei?”.'),
    state.people.some(p => !state.sesso[p]) ? h('p', { class: 'small' }, 'Tocca M o F accanto a ogni nome: serve per il nome e il ritratto del personaggio nel giallo.') : null,
    boxCollegati()));
  // sorteggio
  if (!SOLO) out.push(h('div', { class: 'box' }, h('h3', {}, 'Sorteggio squadre e menu'),
    h('p', { class: 'sub' }, locked ? 'Squadre estratte: ognuno vede solo la sua squadra e il suo menu.' : `Con ${state.people.length} persone escono ${Math.min(MENUS.length, state.people.length)} squadre, ognuna con un menu.`),
    confirm === 'draw'
      ? h('div', { class: 'row' }, h('button', { class: 'btn', onclick: () => { confirm = null; patch({ teams: draw(state.people) }); azzeraScelte(); } }, locked ? 'Sì, rifai il sorteggio' : 'Sì, sorteggia'),
          h('button', { class: 'btn ghost', onclick: () => { confirm = null; render(); } }, 'Annulla'))
      : h('div', { class: 'row' },
          h('button', { class: 'btn', disabled: state.people.length < 2 || state.votingOpen, onclick: () => { confirm = 'draw'; render(); } }, locked ? 'Rifai il sorteggio' : 'Sorteggia adesso'),
          locked && !state.votingOpen ? h('button', { class: 'btn ghost', onclick: () => { patch({ teams: [] }); azzeraScelte(); } }, 'Annulla sorteggio') : null)));
  // giallo
  const g = state.giallo;
  const gBtns = [];
  if (confirm === 'gassign') gBtns.push(h('button', { class: 'btn', onclick: () => { confirm = null; salvaAssegnazione(assignCharacters(state.people, GIALLO.order, me, GIALLO.cast), me); } }, g.assign.length ? 'Sì, riassegna' : 'Sì, assegna'),
    h('button', { class: 'btn ghost', onclick: () => { confirm = null; render(); } }, 'Annulla'));
  else if (g.round === 0) gBtns.push(h('button', { class: 'btn', disabled: state.people.length < 3 || !me || !GIALLO.order.length, onclick: () => { confirm = 'gassign'; render(); } }, g.assign.length ? 'Riassegna i personaggi' : 'Assegna i personaggi'));
  const callee = GIALLO.callOrder.map(id => g.assign.find(a => a.c === id)).find(Boolean);
  if (g.assign.length && g.round === 0 && callee) gBtns.push(h('button', { class: g.call ? 'btn ghost' : 'btn', onclick: () => patch({ giallo: { ...g, call: { to: callee.p, at: adesso() } } }) },
    g.call ? 'Rimanda l’avviso a ' + callee.p : 'Manda ' + callee.p + ' nello studio'));
  if (g.call && g.round === 0 && !g.allarme) gBtns.push(h('button', { class: 'btn ghost', onclick: () => patch({ giallo: { ...g, allarme: { at: adesso() } } }) }, 'Dai tu l’allarme a tutti'));
  // durante l'aperitivo: il colpevole va a svuotare davvero la boccetta del medico
  const killer = g.assign.find(a => a.c === GIALLO.culprit);
  if (killer && g.round === 0 && !g.call) gBtns.push(h('button', { class: g.task ? 'btn ghost' : 'btn', onclick: () => patch({ giallo: { ...g, task: { at: adesso() } } }) },
    g.task ? 'Rimanda la missione a ' + killer.p : 'Manda ' + killer.p + ' a svuotare la boccetta'));
  const ugiPronta = !killer || (g.task && g.task.done);
  if (g.assign.length && g.round === 0 && !g.allarme && !g.via && !ugiPronta && confirm !== 'gvia') gBtns.push(
    h('button', { class: 'btn', disabled: true }, g.task ? 'Via! · aspetta che ' + killer.p + ' prema «Fatto»' : 'Via! · prima manda ' + killer.p + ' a svuotare la boccetta'),
    h('button', { class: 'btn ghost', onclick: () => { confirm = 'gvia'; render(); } }, 'Via lo stesso'));
  else if (g.assign.length && g.round === 0 && !g.allarme) gBtns.push(confirm === 'gvia'
    ? h('button', { class: 'btn', onclick: () => { confirm = null; patch({ giallo: { ...g, via: adesso() } }); } }, g.via ? 'Sì, riparti dalle 19:20' : 'Sì, via!')
    : h('button', { class: g.via ? 'btn ghost' : 'btn', onclick: () => { confirm = 'gvia'; render(); } }, g.via ? 'Orologio della villa: ' + oraVilla(g) + ' · riparti da capo' : 'Via! Partono le mosse'));
  if (g.assign.length && g.round < 3) gBtns.push(h('button', { class: g.round === 0 ? 'btn ghost' : 'btn', onclick: () => patch({ giallo: { ...g, round: g.round + 1 } }) }, 'Sblocca il giro ' + (g.round + 1)));
  if (g.round === 3 && !g.accuse) gBtns.push(h('button', { class: 'btn', onclick: () => patch({ giallo: { ...g, accuse: true } }) }, 'Apri le accuse'));
  if (g.accuse && !g.solved) gBtns.push(confirm === 'gsolve'
    ? h('button', { class: 'btn', onclick: () => { confirm = null; patch({ giallo: { ...g, solved: true } }); go('giallo'); } }, 'Sì, rivela la soluzione')
    : h('button', { class: 'btn', disabled: !accuseFatte.length, onclick: () => { confirm = 'gsolve'; render(); } }, 'Rivela la soluzione'));
  const accused = new Set(accuseFatte);
  const mancanoG = g.assign.filter(a => !accused.has(slug(a.p))).map(a => a.p);
  out.push(h('div', { class: 'box' }, h('h3', {}, 'Cena con delitto'),
    !me ? h('p', { class: 'small' }, 'Prima scegli il tuo nome in “Chi sei?”: sarai il narratore e non riceverai un personaggio.') : null,
    h('p', { class: 'sub' }, !g.assign.length ? `Assegnali da qui quando vuoi: i giocatori li vedono da giovedì 17 dicembre alle 9:00 (se non li hai assegnati, lo fa il tuo telefono quando apri l’app dopo quell’ora). Tu sei il narratore; per gli altri ${Math.max(0, state.people.length - (me ? 1 : 0))} servono ${Math.min(Math.max(0, state.people.length - (me ? 1 : 0)), GIALLO.order.length)} personaggi su ${GIALLO.order.length}.`
      : g.solved ? 'Soluzione rivelata.' : g.accuse ? `Accuse: ${accuseFatte.length} su ${g.assign.length}.` : g.round ? `Giro ${g.round} di 3 sbloccato.` : `${g.assign.length} personaggi assegnati: ognuno vede il suo nell’app.`),
    g.accuse && !g.solved && mancanoG.length ? h('p', { class: 'small' }, 'Mancano: ' + mancanoG.join(', ')) : null,
    g.assign.length ? h('p', { class: 'small' }, 'Narratore: ' + (g.narrator || '—') + '. La sera della cena segui il copione nella scheda Giallo e sblocca un giro a ogni portata.') : null,
    h('div', { class: 'row' }, gBtns)));
  // urne
  const voted = new Set(schede);
  const missing = state.people.filter(p => !voted.has(slug(p)));
  if (!SOLO) out.push(h('div', { class: 'box' }, h('h3', {}, 'Oscar'),
    h('div', { class: 'row', style: 'justify-content:space-between' }, h('span', {}, state.opened ? 'Buste aperte' : state.votingOpen ? 'Urne aperte' : 'Urne chiuse'),
      h('span', { class: 'count' }, `${schede.length} su ${state.people.length} schede`)),
    h('div', { class: 'meter' }, h('i', { style: `width:${state.people.length ? schede.length / state.people.length * 100 : 0}%` })),
    state.votingOpen && !state.opened && missing.length ? h('p', { class: 'small' }, 'Mancano: ' + missing.join(', ')) : null,
    !state.votingOpen && !state.opened ? h('button', { class: 'btn', disabled: state.people.length < 2, onclick: apriUrne }, 'Apri le urne') : null,
    state.votingOpen && !state.opened ? (confirm === 'open'
      ? h('div', { class: 'row' }, h('p', { class: 'sub' }, missing.length ? `Mancano ${missing.length} voti: chi non ha votato non potrà più farlo.` : 'Hanno votato tutti.'),
          h('button', { class: 'btn', onclick: () => { confirm = null; apriBuste(); go('oscar'); } }, 'Apri le buste'),
          h('button', { class: 'btn ghost', onclick: () => { confirm = null; render(); } }, 'Aspetta'))
      : h('button', { class: 'btn', disabled: !schede.length, onclick: () => { confirm = 'open'; render(); } }, 'Chiudi le urne e apri le buste')) : null,
    h('p', { class: 'small' }, 'Chi presenta la cerimonia'),
    h('div', { class: 'sx', style: 'align-self:flex-start;flex-wrap:wrap' }, [['staffetta', 'Staffetta'], ['fisso', 'Sempre lo stesso'], ['sorteggio', 'A sorte'], ['app', 'Tutti']].map(([v, l]) =>
      h('button', { 'aria-pressed': state.presenterMode === v ? 'true' : 'false', onclick: () => patch({ presenterMode: v }) }, l))),
    state.presenterMode !== 'app' ? h('label', { class: 'small' }, state.presenterMode === 'staffetta' ? 'Primo presentatore (poi presenta chi vince): ' : state.presenterMode === 'sorteggio' ? 'Primo presentatore (poi a sorte): ' : 'Presentatore: ',
      h('select', { onchange: ev => patch({ presenter: ev.target.value || null }) }, h('option', { value: '' }, '—'), state.people.map(p => h('option', { value: p, selected: state.presenter === p ? true : null }, p)))) : null,
    state.presenterMode !== 'app' ? h('button', { class: 'btn ghost', disabled: state.people.length < 2, onclick: () => { const l = state.people.filter(p => p !== state.giallo.narrator); patch({ presenter: l[Math.floor(Math.random() * l.length)] }); } }, 'Sorteggia il presentatore') : null,
    state.opened ? h('button', { class: 'btn', onclick: () => go('oscar') }, 'Vai allo spoglio') : null));
  // azzera
  out.push(h('div', { class: 'box' }, h('h3', {}, 'Azzera tutto'),
    h('p', { class: 'sub' }, 'Cancella schede, accuse, sorteggio, personaggi e stato delle urne. I partecipanti restano.'),
    confirm === 'reset'
      ? h('div', { class: 'row' }, h('button', { class: 'btn danger', onclick: resetAll }, 'Sì, azzera'), h('button', { class: 'btn ghost', onclick: () => { confirm = null; render(); } }, 'Annulla'))
      : h('button', { class: 'btn ghost', onclick: () => { confirm = 'reset'; render(); } }, 'Azzera')));
  out.push(boxDatiGiallo());
  out.push(h('button', { class: 'btn ghost', onclick: () => { admin = false; save('admin', '0'); render(); } }, 'Esci dalla regia'));
  return out;
}
// ogni nome è legato al primo telefono che lo sceglie: se qualcuno cambia telefono o browser, qui lo sblocchi
let daSbloccare = '';
function boxCollegati() {
  const presi = state.people.filter(p => nomiCollegati[slug(p)]);
  const sel = h('select', { onchange: ev => { daSbloccare = ev.target.value; render(); } }, h('option', { value: '' }, '—'),
    presi.map(p => h('option', { value: p, selected: daSbloccare === p ? true : null }, p)));
  return [h('p', { class: 'small' }, `Collegati a un telefono: ${presi.length} su ${state.people.length}` + (presi.length < state.people.length ? ' (mancano ' + state.people.filter(p => !presi.includes(p)).join(', ') + ')' : '') + '.'),
    presi.length ? h('div', { class: 'row' }, h('label', { class: 'small' }, 'Sblocca il nome di ', sel),
      daSbloccare ? conferma('sblocca', 'Sblocca', () => { const p = daSbloccare; daSbloccare = ''; deleteDoc(doc(db, 'nomi', slug(p))).catch(e => { error = 'Non sbloccato (' + e.code + ').'; render(); }); }) : null) : null];
}
// testi del giallo: si caricano una volta dal file giallo-dati.json (che non sta nel repository)
let caricamento = '';
function boxDatiGiallo() {
  const file = h('input', { type: 'file', accept: 'application/json,.json', style: 'max-width:100%' });
  file.addEventListener('change', async () => {
    const f = file.files[0]; if (!f) return;
    try {
      const tutti = Object.entries(JSON.parse(await f.text()));
      for (let i = 0; i < tutti.length; i += 10) {
        const b = writeBatch(db);
        for (const [k, v] of tutti.slice(i, i + 10)) b.set(doc(db, ...k.split('/')), v);
        caricamento = `Caricati ${Math.min(i + 10, tutti.length)} documenti su ${tutti.length}…`; render();
        await b.commit();
      }
      caricamento = `Fatto: ${tutti.length} documenti caricati.`;
    } catch (e) { caricamento = 'Caricamento non riuscito (' + (e.code || e.message) + ').'; }
    render();
  });
  return h('div', { class: 'box' }, h('h3', {}, 'Testi del giallo'),
    h('p', { class: 'sub' }, dati.regia ? 'Caricati in Firestore: personaggi, indizi, telefonate, copione e soluzione.' : 'Non ancora caricati: scegli il file giallo-dati.json.'),
    h('p', { class: 'small' }, 'Per correggere un testo modifica il file e ricaricalo: sostituisce i documenti con lo stesso nome.'),
    file, caricamento ? h('p', { class: 'small' }, caricamento) : null);
}
// urne: i voti finiscono solo nei totali; prima di aprire le buste si cancella l'ultima scheda arrivata
async function apriUrne() {
  const b = writeBatch(db);
  b.set(doc(db, 'oscar', 'conteggi'), { valori: {} }, { merge: true });
  b.update(stateRef, { votingOpen: true });
  try { await b.commit(); error = ''; } catch (e) { error = 'Urne non aperte (' + e.code + ').'; render(); }
}
async function apriBuste() {
  const b = writeBatch(db);
  b.set(doc(db, 'oscar', 'conteggi'), { ultimo: deleteField() }, { merge: true });
  b.update(stateRef, { opened: true, votingOpen: false });
  try { await b.commit(); error = ''; } catch (e) { error = 'Buste non aperte (' + e.code + ').'; render(); }
}
// chi interpreta chi: in un documento a parte, che i giocatori leggono solo dal 17 dicembre alle 9:00
function salvaAssegnazione(assign, narrator) {
  return setDoc(doc(db, 'capodanno', 'assegnazione'), { assign, narrator, narratoreSlug: narrator ? slug(narrator) : null, chi: Object.fromEntries(assign.map(a => [slug(a.p), a.c])) })
    .catch(e => { error = 'Assegnazione non salvata (' + e.code + ').'; render(); });
}
async function resetAll() {
  confirm = null;
  try {
    for (const c of ['schede', 'accuse', 'accuse_fatte']) { const snap = await getDocs(collection(db, c)); await Promise.all(snap.docs.map(d => deleteDoc(d.ref))); }
    await deleteDoc(doc(db, 'oscar', 'conteggi'));
    await salvaAssegnazione([], null);
    azzeraScelte(); await patch({ teams: [], votingOpen: false, opened: false, revealed: [], nominated: [], revealedAt: {}, presenter: null, giallo: NO_GIALLO, tavola: null });
  } catch (e) { error = 'Non sono riuscito ad azzerare (' + e.code + ').'; render(); }
}


/* ---------- giochi: impostore e lupus ---------- */
let setup = null;           // { tipo, sel: [nomi], opz }
let cartaAperta = false;    // carta personale mostrata (resta coperta finché non la tocchi)
let chiuso = '';            // fase già chiusa da questo telefono (evita scritture doppie)
async function setGioco(g) {
  try { await updateDoc(stateRef, { gioco: g }); error = ''; }
  catch (e) { error = 'Salvataggio non riuscito (' + e.code + '). Riprova.'; render(); }
}
async function setCampo(path, v) {
  try { await updateDoc(stateRef, { [path]: v }); error = ''; }
  catch (e) { error = 'Voto non salvato (' + e.code + '). Riprova.'; render(); }
}
// chiude in automatico la fase quando tutti hanno fatto la loro mossa: lo fa il primo telefono che se ne accorge
// scrive i punti del torneo di una partita finita, solo se mancano o sono cambiati
function segnaPunti(key, gioco, punti) {
  if (!punti || !stateRef) return;
  const ora = state.torneo?.auto?.[key];
  if (ora && JSON.stringify(ora.punti) === JSON.stringify(punti)) return;
  if (segnati[key] === JSON.stringify(punti)) return;
  segnati[key] = JSON.stringify(punti);
  updateDoc(stateRef, { ['torneo.auto.' + key]: { gioco, punti } }).catch(() => { delete segnati[key]; });
}
var segnati = {};
function avanzaGioco() {
  const gg = state.giallo;
  if (gg && gg.solved && accuse.length && GIALLO.culprit) segnaPunti('giallo', 'Giallo', puntiGiallo(accuse, (gg.assign.find(a => a.c === GIALLO.culprit) || {}).p, gg.narrator));
  if (state.assassino?.vince) segnaPunti('a' + state.assassino.id, 'Parola assassina', puntiAssassino(state.assassino));
  const g = state.gioco; if (!g) return;
  if (g.tipo === 'impostore' && g.fase === 'svelato') segnaPunti('i' + g.id, 'Impostore', puntiImpostore(g));
  if (g.tipo === 'lupus' && g.fase === 'fine') segnaPunti('l' + g.id, 'Lupus', puntiLupus(g));
  if (g.tipo === 'taboo' && g.fase === 'fine') segnaPunti('t' + g.id, 'Parole vietate', puntiTaboo(g));
  // fine del tempo: chiude chi spiega; se il suo telefono dorme, chiunque dopo 4 secondi
  if (g.tipo === 'taboo' && g.fase === 'turno' && g.turno && adesso() > g.turno.fine + (spiega(g) === me ? 0 : 4000)) {
    const kt = g.id + ':t:' + g.turno.fine; if (chiuso !== kt) { chiuso = kt; chiudiTurnoTaboo(g); } return;
  }
  const k = g.id + ':' + g.fase + ':' + (typeof g.turno === 'object' ? 0 : g.turno || 0);
  if (chiuso === k) return;
  if (g.tipo === 'lupus' && g.fase === 'notte' && notteCompleta(g)) { chiuso = k; setGioco(risolviNotte(g)); }
  else if (g.tipo === 'lupus' && g.fase === 'giorno' && giornoCompleto(g)) { chiuso = k; setGioco(risolviGiorno(g)); }
  else if (g.tipo === 'impostore' && g.fase === 'voto' && g.players.every(p => (g.voti || {})[slugG(p)])) { chiuso = k; setCampo('gioco.fase', 'svelato'); }
}
const nomiBtn = (lista, scelto, onpick, disabled) => h('div', { class: 'names' }, lista.map(p => h('button', { class: 'name', 'aria-pressed': scelto === p ? 'true' : 'false',
  style: scelto === p ? 'border-color:var(--gold);box-shadow:inset 0 0 0 1px var(--gold)' : null, disabled: disabled || null, onclick: () => onpick(p) }, p)));
const conferma = (id, label, azione, stile = 'btn ghost') => confirm === id
  ? h('div', { class: 'row' }, h('button', { class: 'btn danger', onclick: () => { confirm = null; azione(); } }, 'Sì, ' + label.toLowerCase()), h('button', { class: 'btn ghost', onclick: () => { confirm = null; render(); } }, 'Annulla'))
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

let ultimoGioco = null;
function screenGiochi() { const r = screenGiochiBase(); return setup || regoleBar || partita ? r : [...boxAssassino(), ...r]; }
function screenGiochiBase() {
  const g = state.gioco;
  if ((g && g.id) !== ultimoGioco) { ultimoGioco = g && g.id; cartaAperta = false; }
  if (g && g.tipo === 'impostore') return screenImpostore(g);
  if (g && g.tipo === 'lupus') return screenLupus(g);
  if (g && g.tipo === 'taboo') return screenTaboo(g);
  if (regoleBar) return screenRegoleBarcellona();
  if (partita) return screenPartita();
  if (setup) return screenSetup();
  return [h('div', { class: 'box' }, h('h3', {}, 'Giochi'), h('h2', {}, 'A cosa giochiamo?'),
      h('p', { class: 'sub' }, 'Chiunque può far partire una partita: ognuno gioca dal suo telefono. Una partita alla volta.')),
    h('button', { class: 'nominee', onclick: () => { setup = { tipo: 'impostore', sel: [...state.people], opz: { impostori: 1, modo: 'sa', indizio: true } }; render(); } },
      h('strong', { style: 'font-family:var(--display);font-size:22px' }, 'L’impostore'), h('small', {}, 'Tutti hanno la stessa parola tranne l’impostore. A turno dite una parola collegata, poi votate chi bluffa. Da 3 giocatori.')),
    h('button', { class: 'nominee', onclick: () => { setup = { tipo: 'lupus', sel: [...state.people], opz: { lupi: 0, veggente: true, guardia: true, medium: true } }; render(); } },
      h('strong', { style: 'font-family:var(--display);font-size:22px' }, 'Lupus in fabula'), h('small', {}, 'Lupi contro villaggio. Di notte i lupi sbranano, di giorno il villaggio vota chi giustiziare. L’app fa da narratore. Da 5 giocatori.')),
    h('button', { class: 'nominee', onclick: () => { setup = { tipo: 'taboo', sel: [...state.people], opz: { durata: 60, obiettivo: 20 } }; render(); } },
      h('strong', { style: 'font-family:var(--display);font-size:22px' }, 'Parole vietate'), h('small', {}, 'Due squadre, a tempo: fai indovinare la parola senza dire le 5 vietate. Chi spiega ha la carta sul telefono, gli avversari controllano. Da 4 giocatori.')),
    h('button', { class: 'nominee', onclick: () => { regoleBar = true; render(); } },
      h('strong', { style: 'font-family:var(--display);font-size:22px' }, 'Il Barcellona'), h('small', {}, 'Gioco alcolico con un mazzo di carte vero: qui ci sono le regole. Non conta per il torneo.')),
    state.assassino ? null : h('button', { class: 'nominee', onclick: () => { setup = { tipo: 'assassino', sel: [...state.people], opz: {} }; render(); } },
      h('strong', { style: 'font-family:var(--display);font-size:22px' }, 'Parola assassina'), h('small', {}, 'Dura tutto il weekend, in sottofondo. Ognuno ha una parola segreta e una vittima: se riesci a fargliela dire, è morta e ti prendi la sua parola e la sua vittima. Da 3 giocatori.')),
    ...boxTorneo()];
}
// giochi da tavolo del torneo: si registra chi ha giocato e chi ha vinto. Il Barcellona resta fuori dal torneo.
const GIOCHI_TAVOLO = [
  { id: 'Bang!', nota: 'Vince una fazione: segnate tutti i vincitori, anche se giocate a coppie (per esempio le due coppie di sceriffo e vice, o tutte le coppie di fuorilegge). Nessun limite di numero.' },
  { id: 'Exploding Kittens', nota: 'Vince chi resta in gioco per ultimo.' },
  { id: 'That’s Not a Hat', nota: 'Vince chi finisce con meno carte penalità; se siete pari, segnateli tutti.' }
];
const PUNTI_VITTORIA = 3;
var partita = null; // { gioco, giocatori: [], vincitori: [] }
var storicoAperto = false;
function screenPartita() {
  const p = partita; const info = GIOCHI_TAVOLO.find(x => x.id === p.gioco);
  const tocca = (lista, n) => { p[lista] = p[lista].includes(n) ? p[lista].filter(x => x !== n) : [...p[lista], n]; if (lista === 'giocatori') p.vincitori = p.vincitori.filter(x => p.giocatori.includes(x)); render(); };
  const nomi = (lista, chi) => h('div', { class: 'names' }, chi.map(n => h('button', { class: 'nominee', 'aria-pressed': p[lista].includes(n) ? 'true' : 'false', onclick: () => tocca(lista, n) }, h('span', {}, (p[lista].includes(n) ? '✓ ' : '') + n))));
  const ok = p.gioco && p.giocatori.length >= 2 && p.vincitori.length >= 1 && p.vincitori.length < p.giocatori.length && me;
  return [h('div', { class: 'box' }, h('h3', {}, 'Torneo · Campione di Isola'), h('h2', {}, 'Registra una partita'),
      h('p', { class: 'sub' }, `Chi vince prende ${PUNTI_VITTORIA} punti a testa nel torneo.`)),
    h('div', { class: 'box' }, h('h3', {}, '1. A cosa avete giocato'),
      h('div', { class: 'opzioni' }, GIOCHI_TAVOLO.map(x => h('button', { class: 'nominee', 'aria-pressed': p.gioco === x.id ? 'true' : 'false', onclick: () => { p.gioco = x.id; render(); } },
        h('b', {}, x.id), h('small', {}, x.nota))))),
    h('div', { class: 'box' }, h('h3', {}, '2. Chi ha giocato'), h('p', { class: 'small' }, p.giocatori.length + ' selezionati.'), nomi('giocatori', state.people)),
    p.giocatori.length >= 2 ? h('div', { class: 'box' }, h('h3', {}, '3. Chi ha vinto'), info ? h('p', { class: 'small' }, info.nota) : null, nomi('vincitori', p.giocatori)) : null,
    h('div', { class: 'row' }, h('button', { class: 'btn ghost', style: 'flex:1', onclick: () => { partita = null; render(); } }, 'Annulla'),
      h('button', { class: 'btn', style: 'flex:2', disabled: !ok || null, onclick: () => { const q = partita; partita = null;
        updateDoc(stateRef, { ['torneo.man.' + adesso()]: { gioco: q.gioco, chi: q.vincitori, pt: PUNTI_VITTORIA, giocatori: q.giocatori, da: me } }).catch(e => { error = 'Partita non salvata (' + e.code + ').'; render(); });
        render(); } }, 'Salva la partita'))];
}
function boxTorneo() {
  const rows = classifica(state.torneo, state.people); const top = rows.length ? rows[0][1] : 0;
  const out = [h('div', { class: 'box tally' }, h('h3', {}, 'Torneo · Campione di Isola'),
    h('p', { class: 'small' }, `Punti automatici da impostore (1 a chi vota giusto, 3 all’impostore che la fa franca), parola assassina (1 per vittima, 3 a chi vince), lupus (2 a chi vince, +1 se è vivo), parole vietate (2 a chi vince) e giallo (2 a chi accusa il colpevole, 3 al primo, 4 al colpevole se lo scopre meno di metà). Bang!, Exploding Kittens e That’s Not a Hat: ${PUNTI_VITTORIA} a chi vince, li registrate voi. Il Barcellona non conta. Chi è primo il 1° gennaio vince l’Oscar.`),
    ...rows.map(([n, k], i) => h('div', {}, h('span', { class: n === me ? 'mine' : null }, (i + 1) + '. ' + n), h('span', { class: 'count' }, k + (k === 1 ? ' punto' : ' punti')),
      h('div', { class: 'bar' }, h('i', { style: `width:${top ? Math.max(0, k) / top * 100 : 0}%` })))))];
  out.push(h('button', { class: 'btn', onclick: () => { partita = { gioco: null, giocatori: [], vincitori: [] }; render(); } }, 'Registra una partita'));
  const man = Object.entries(state.torneo?.man || {}).filter(([, m]) => m).sort((a, b) => b[0] - a[0]);
  const auto = Object.values(state.torneo?.auto || {});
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
      if (ass) { setup = null; assAperta = false; setCampo('assassino', nuovoAssassino(players, me)); return; }
      const g = tab_ ? nuovoTaboo(players, me, s.opz) : lup ? nuovoLupus(players, me, { ...s.opz, lupi: s.opz.lupi || lupiConsigliati(players.length) }) : nuovoImpostore(players, me, s.opz, (state.gioco && state.gioco.usate) || []);
      setup = null; cartaAperta = false; setGioco(g);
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
    const preso = top.length === 1 && g.impostori.includes(top[0]);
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
    out.push(h('button', { class: 'btn big', onclick: () => setGioco(nuovaNotte(g)) }, 'Cala la notte'));
  }
  if (g.fase === 'fine') {
    out.push(h('div', { class: 'envelope current reveal' }, h('h3', {}, 'Vincono'), h('p', { class: 'winner' }, g.vince === 'lupi' ? 'I lupi' : 'Il villaggio'),
      h('div', { class: 'list' }, g.players.map(p => h('div', { class: 'item' }, h('b', {}, RUOLI[ruoloDi(g, p)].nome), h('span', {}, p + (g.morti.includes(p) ? ' †' : '')))))));
    out.push(h('div', { class: 'box' }, h('h3', {}, 'Com’è andata'), h('ol', { class: 'nomi', style: 'font-size:15px' }, g.log.map(x => h('li', {}, x)))));
    out.push(h('button', { class: 'btn big', onclick: () => { cartaAperta = false; setGioco(nuovoLupus(g.players, me, g.opz)); } }, 'Rigioca, stessi giocatori'));
  }
  // se qualcuno si addormenta davvero
  if ((g.fase === 'notte' || g.fase === 'giorno') && gioca) out.push(conferma('gforza', 'Qualcuno non risponde: procedi senza', () => setGioco(g.fase === 'notte' ? risolviNotte(g) : risolviGiorno(g))));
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
    out.push(conferma('assk', a.bersaglio[k] + ' ha detto la parola', () => { assAperta = false; setCampo('assassino', uccidi(a, me)); }, 'btn'));
  } else if (mioMorto && !a.vince) out.push(h('div', { class: 'envelope current' }, h('h3', {}, 'Sei fuori'),
    h('p', { class: 'sub' }, `Ti ha fatto fuori ${mioMorto.da} con la parola «${mioMorto.parola}». Adesso fai il tifo e non dire niente a nessuno.`)));
  else if (!gioca) out.push(h('p', { class: 'small' }, 'Non sei in questa partita.'));
  if (morti.length) out.push(h('div', { class: 'box' }, h('h3', {}, 'Cimitero'), h('div', { class: 'list' }, morti.map(m => h('div', { class: 'item' },
    h('b', {}, m.chi), h('span', {}, a.vince ? `fatto fuori da ${m.da} con «${m.parola}»` : 'fatto fuori alle ' + new Date(m.t).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' })))))));
  out.push(h('details', { class: 'box ricetta' }, h('summary', {}, h('h3', {}, 'Regole')), ...REGOLE_ASSASSINO.map(r => h('p', { class: 'small' }, r)),
    h('div', { class: 'row' }, morti.length ? conferma('assu', 'Annulla l’ultima uccisione', () => setCampo('assassino', annullaUltima(a))) : null,
      conferma('assx', 'Chiudi la partita', () => setCampo('assassino', null)))));
  return out;
}

// Parole vietate: chi spiega vede la carta e preme i pulsanti; la squadra avversaria vede la carta per controllare
function chiudiTurnoTaboo(g) {
  const sq = g.sq; const giro = [...g.giro]; giro[sq]++;
  // si finisce a parità di turni: se la squadra 1 raggiunge l'obiettivo, la 2 ha ancora il suo turno
  let fase = 'pronti', v = null;
  const pari = giro[0] === giro[1];
  if (pari && Math.max(...g.punti) >= g.obiettivo && g.punti[0] !== g.punti[1]) { fase = 'fine'; v = g.punti[0] > g.punti[1] ? 0 : 1; }
  setGioco({ ...g, giro, sq: 1 - sq, fase, turno: null, vince: v, ultimo: { sq, ...g.turno } });
}
function screenTaboo(g) {
  const out = []; const chi = spiega(g); const io = chi === me; const mia = g.squadre.findIndex(s => s.includes(me));
  const nomeSq = i => 'Squadra ' + (i + 1);
  out.push(h('div', { class: 'box tally' }, h('h3', {}, 'Parole vietate · si vince a ' + g.obiettivo),
    ...[0, 1].map(i => h('div', {}, h('span', { class: i === mia ? 'mine' : null }, nomeSq(i) + ': ' + g.squadre[i].join(', ')), h('span', { class: 'count' }, String(g.punti[i])),
      h('div', { class: 'bar' }, h('i', { style: `width:${Math.min(100, Math.max(0, g.punti[i]) / g.obiettivo * 100)}%` }))))));
  if (g.fase === 'pronti') {
    const u = g.ultimo;
    out.push(h('div', { class: 'box gold' }, h('h3', {}, 'Tocca a ' + nomeSq(g.sq)), h('h2', {}, chi + ' spiega'),
      u ? h('p', { class: 'small' }, `Turno prima: ${nomeSq(u.sq)} +${u.ok || 0} indovinate, −${u.no || 0} vietate, ${u.pass || 0} passate.`) : null,
      h('p', { class: 'sub' }, `${g.durata} secondi per far indovinare più parole possibili alla tua squadra senza dire la parola né quelle vietate (nemmeno pezzi o traduzioni). Indovinata +1, vietata −1, passo gratis. L’altra squadra vede la carta e controlla.`)));
    if (io) out.push(h('button', { class: 'btn big', onclick: () => setGioco({ ...g, fase: 'turno', turno: { fine: adesso() + g.durata * 1000, ok: 0, no: 0, pass: 0 } }) }, 'Via! Parte il tempo'));
    else out.push(h('p', { class: 'small' }, 'Il tempo parte quando ' + chi + ' preme «Via» sul suo telefono.'),
      conferma('tsalta', chi + ' non c’è: passa al prossimo', () => setGioco({ ...g, giro: g.giro.map((x, i) => i === g.sq ? x + 1 : x) })));
  }
  if (g.fase === 'turno') {
    const t = g.turno; const left = t.fine - adesso(); const [parola, vietate] = cartaTaboo(g);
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
  const istruzioni = ios ? 'In Safari tocca Condividi (il quadrato con la freccia in su), poi «Aggiungi alla schermata Home».'
    : 'Dal menu del browser (i tre puntini in alto) scegli «Installa app» o «Aggiungi a schermata Home».';
  return h('div', { class: 'box' }, h('h3', {}, 'Mettila sul telefono'),
    h('p', { class: 'sub' }, 'Installala come un’app: si apre a schermo intero dall’icona, senza cercare il link.'),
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
// giovedì 17 dicembre 2026 alle 9:00 ora italiana (UTC+1): due settimane prima del giallo, per pensare all'outfit.
// Conta l'ora del server (adesso()), non quella del telefono; la stessa data è nelle regole di Firestore.
const APERTURA = Date.UTC(2026, 11, 17, 8, 0);
const chiusa = () => adesso() < APERTURA && !admin;
function contoTesto() {
  const t = Math.max(0, APERTURA - adesso()); const s = Math.floor(t / 1000);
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
      h('h2', {}, 'Si apre giovedì 17 dicembre alle 9:00'),
      contoBox(),
      h('p', { class: 'sub' }, 'Quel giorno scopri chi sei nel giallo del 31: due settimane per pensare a un outfit adatto al personaggio.')),
    h('div', { class: 'box' }, h('h3', {}, 'Avvisami'), boxNotifiche())];
}
// all'apertura, se la regia non li ha ancora assegnati, li assegna il telefono dell'organizzatore (stessa assegnazione fissa della regia)
let assegnando = false;
function assegnaSeServe() {
  const g = state.giallo;
  if (assegnando || !adminOk || !GIALLO.order.length || !ascolti.assegn || adesso() < APERTURA || g.assign.length || !state.people.includes('Ih')) return;
  assegnando = true;
  salvaAssegnazione(assignCharacters(state.people, GIALLO.order, 'Ih', GIALLO.cast), 'Ih').finally(() => { assegnando = false; });
}
// rivelazione del personaggio, una volta sola per telefono
function showRivela() {
  const g = state.giallo; const old = document.getElementById('rivela');
  const a = me && !chiusa() && dati.pubblico && g.assign.find(x => x.p === me);
  const key = a ? me + ':' + a.c : null;
  if (!a || load('rivelato') === key || document.getElementById('chiamata') || g.round > 0 || g.call) { old?.remove(); return; }
  if (old) return;
  const x = pers(a);
  const ok = () => { save('rivelato', key); document.getElementById('rivela')?.remove(); go('giallo'); };
  const el = h('div', { id: 'rivela', role: 'alertdialog', style: 'position:fixed;inset:0;z-index:46;background:#171C36;display:flex;align-items:flex-start;overflow-y:auto;justify-content:center;padding:calc(24px + env(safe-area-inset-top,0px)) max(20px, env(safe-area-inset-right,0px)) calc(24px + env(safe-area-inset-bottom,0px)) max(20px, env(safe-area-inset-left,0px))' },
    h('div', { class: 'wrap reveal', style: 'text-align:center;gap:18px;margin:auto 0' },
      h('p', { class: 'eyebrow' }, 'Si apre! · Delitto a Villa Ferraris'),
      ritratto(x.key),
      h('h1', {}, 'Sei ', h('em', {}, x.name)),
      h('p', { style: 'font-size:19px;line-height:1.5' }, x.role),
      OUTFIT[a.c] ? h('div', { class: 'box', style: 'text-align:left' }, h('h3', {}, 'Come vestirti la sera del 31'), h('p', {}, OUTFIT[a.c][x.sesso === 'F' ? 1 : 0]),
        h('p', { class: 'small' }, 'Hai due settimane. Basta quello che hai già nell’armadio: niente da comprare.')) : null,
      h('p', { class: 'sub' }, 'Il consiglio resta nella scheda Giallo. Il resto lo scopri la sera del 31.'),
      h('button', { class: 'btn big', onclick: ok }, 'Vedi la mia scheda')));
  document.body.append(el);
  try { navigator.vibrate && navigator.vibrate([300, 120, 300, 120, 500]); } catch {}
  if ('Notification' in window && Notification.permission === 'granted' && load('notificato') !== key) {
    save('notificato', key);
    const opts = { body: 'Si apre! Sei ' + x.name + ', ' + x.role.charAt(0).toLowerCase() + x.role.slice(1) + '.', icon: 'icone/icona-192.png', tag: 'apertura' };
    (navigator.serviceWorker ? navigator.serviceWorker.ready.then(r => r.showNotification('Capodanno a Isola', opts)) : Promise.reject())
      .catch(() => { try { new Notification('Capodanno a Isola', opts); } catch {} });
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
function render() {
  const app = document.getElementById('app'); const nav = document.getElementById('tabs');
  const head = h('header', {}, h('p', { class: 'eyebrow' }, SOLO ? 'Cena con delitto' : 'Isola Sant’Antonio · 30.12 – 1.1'),
    SOLO ? h('h1', {}, 'Delitto ', h('em', {}, 'a Villa Ferraris')) : h('h1', {}, 'Capodanno ', h('em', {}, 'a Isola')),
    me && tab !== 'chi' ? h('p', { class: 'small' }, 'Sei ', h('strong', {}, me), ' · ',
      h('button', { class: 'btn ghost', style: 'padding:4px 10px;min-height:32px;font-size:13px', onclick: async () => { if (!(await scollega())) return; me = null; save('me', null); dimentica(); go('chi'); } }, 'Non sono io')) : null);
  let body;
  if (!configured) body = [h('div', { class: 'warn' }, 'App non ancora collegata a Firebase: incolla la configurazione in config.js (vedi LEGGIMI).')];
  else if (!loaded || !orologioPronto) body = [h('p', { class: 'sub' }, 'Caricamento…')];
  else if (SOLO && !['chi', 'giallo', 'regia'].includes(tab)) { tab = me ? 'giallo' : 'chi'; body = me ? (chiusa() ? screenAttesa() : screenGiallo()) : screenChi(); }
  else if (tab === 'chi' || (!me && tab !== 'regia')) body = screenChi();
  else if (chiusa() && tab !== 'regia') body = screenAttesa();
  else body = { squadra: screenSquadra, giallo: screenGiallo, oscar: screenOscar, giochi: screenGiochi, regia: screenRegia }[tab]();
  if (configured && loaded && !orologioPronto) body = [h('p', { class: 'sub' }, 'Caricamento…')];
  if (configured && loaded && orologioPronto) { const bi = boxInstalla(); if (bi) body = body[0]?.id === 'attesa' ? [body[0], bi, ...body.slice(1)] : [bi, ...body]; }
  if (configured && loaded) assegnaSeServe();
  const foot = !admin && tab !== 'regia' && configured ? h('button', { class: 'btn ghost', style: 'align-self:center;font-size:13px;min-height:36px;padding:6px 14px;opacity:.7', onclick: () => go('regia') }, 'Area organizzatore') : null;
  app.replaceChildren(...[head, error ? h('p', { class: 'warn', role: 'alert' }, error) : null, ...body, foot].filter(Boolean));
  // barra in basso
  const tabs = SOLO ? [['giallo', 'Giallo']] : [['squadra', 'Cena dei mondi'], ['giallo', 'Giallo'], ['oscar', 'Oscar'], ['giochi', 'Giochi']];
  if (admin) tabs.push(['regia', 'Regia']);
  nav.style.setProperty('--n', tabs.length);
  nav.replaceChildren(...tabs.map(([id, label]) => h('button', { 'aria-current': tab === id ? 'page' : null, onclick: () => go(me || id === 'regia' ? id : 'chi') }, label)));
  nav.hidden = !configured || !loaded || !orologioPronto || chiusa();
  avanzaGioco();
  showCall();
  showTelefonata();
  showMissione();
  showMossa();
  showTavola();
  showAllarme();
  showRivela();
}
// orologio della villa: parte col «Via!» alle 19:20 e va a metà velocità (1 minuto della villa = 2 minuti veri)
function mosseAttive(g) { return !!(g && g.via && g.round === 0 && !g.allarme); }
function minVilla(g) { return 20 + Math.floor(Math.max(0, adesso() - g.via) / 120000); }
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
    h('div', { class: 'list' }, M.map(([m, t], i) => h('div', { class: 'item', style: i < cur ? 'opacity:.45' : i === cur ? 'border-left:3px solid #D9A93E;padding-left:8px' : '' },
      h('b', {}, '19:' + String(m).padStart(2, '0')), h('span', {}, testoMossa(id, t))))));
}
function showMossa() {
  const g = state.giallo; const old = document.getElementById('mossa');
  const id = mosseAttive(g) && mioIdMosse();
  const M = id && GIALLO.mosse[id]; const now = id ? minVilla(g) : 0;
  const due = M ? M.filter(([m]) => m <= now).pop() : null;
  const key = due && 'mossa:' + g.via + ':' + due[0];
  if (!due || load(key) || document.getElementById('chiamata') || document.getElementById('missione')) { old?.remove(); return; }
  if (old && old.dataset.k === key) return;
  old?.remove();
  const ok = () => { M.filter(([m]) => m <= due[0]).forEach(([m]) => save('mossa:' + g.via + ':' + m, '1')); document.getElementById('mossa')?.remove(); render(); };
  const el = h('div', { id: 'mossa', 'data-k': key, role: 'alertdialog', style: 'position:fixed;inset:0;z-index:44;background:#171C36;display:flex;align-items:flex-start;overflow-y:auto;justify-content:center;padding:calc(24px + env(safe-area-inset-top,0px)) max(20px, env(safe-area-inset-right,0px)) calc(24px + env(safe-area-inset-bottom,0px)) max(20px, env(safe-area-inset-left,0px))' },
    h('div', { class: 'wrap reveal', style: 'text-align:center;gap:20px;margin:auto 0' },
      h('p', { class: 'eyebrow' }, 'Orologio della villa · solo per te'),
      h('h1', {}, 'Sono le ', h('em', {}, '19:' + String(due[0]).padStart(2, '0'))),
      h('p', { style: 'font-size:19px;line-height:1.5' }, testoMossa(id, due[1])),
      h('button', { class: 'btn big', onclick: ok }, 'Ok, vado')));
  document.body.append(el);
  try { navigator.vibrate && navigator.vibrate([200, 100, 200, 100, 200]); } catch {}
}
// aggiorna orologio e avvisi senza ridisegnare tutto (così non si chiudono menu e campi aperti)
setInterval(() => {
  const g = state.giallo; if (!mosseAttive(g)) { document.getElementById('mossa')?.remove(); return; }
  const box = document.getElementById('mosse-box'); const id = mioIdMosse();
  if (box && id) box.replaceWith(boxMosse(id));
  showMossa();
}, 2000);
// avviso privato al colpevole durante l'aperitivo: i passi arrivano dalla sua scheda segreta e non gli dicono ancora che è il colpevole
function passiMissione() {
  const m = myChar(); const passi = (m && m.missione) || [];
  return h('ol', { style: 'text-align:left;margin:0;padding-left:22px;display:flex;flex-direction:column;gap:10px' }, passi.map(t => h('li', {}, t)));
}
function showMissione() {
  const g = state.giallo; const old = document.getElementById('missione');
  const mc = myChar();
  const due = g && g.task && mc && mc.missione && !g.call && g.round === 0 && load('task') !== String(g.task.at) && !document.getElementById('chiamata');
  if (!due) { old?.remove(); return; }
  if (old) return;
  const el = h('div', { id: 'missione', role: 'alertdialog', style: 'position:fixed;inset:0;z-index:45;background:#171C36;display:flex;align-items:flex-start;overflow-y:auto;justify-content:center;padding:calc(24px + env(safe-area-inset-top,0px)) max(20px, env(safe-area-inset-right,0px)) calc(24px + env(safe-area-inset-bottom,0px)) max(20px, env(safe-area-inset-left,0px))' },
    h('div', { class: 'wrap reveal', style: 'text-align:center;gap:20px;margin:auto 0' },
      h('p', { class: 'eyebrow' }, 'Solo per te · non dirlo a nessuno'),
      h('h1', {}, 'Una ', h('em', {}, 'missione')),
      h('div', { style: 'font-size:18px;line-height:1.45' }, passiMissione()),
      h('button', { class: 'btn big', onclick: () => { save('task', String(g.task.at)); document.getElementById('missione')?.remove(); updateDoc(stateRef, { 'giallo.task.done': adesso() }).catch(e => { error = 'Non salvato (' + e.code + '). Riprova.'; render(); }); } }, 'Fatto: boccetta svuotata, sono in salotto')));
  document.body.append(el);
  try { navigator.vibrate && navigator.vibrate([200, 100, 200]); } catch {}
}
function showTavola() {
  const t = state.tavola; const old = document.getElementById('tavola');
  const due = t && adesso() - t.at < 15 * 60000 && load('tavola') !== String(t.at) && !document.getElementById('chiamata') && !document.getElementById('missione');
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
  const due = g && g.allarme && me && me !== g.narrator && !(g.call && g.call.to === me) && g.assign.some(a => a.p === me)
    && adesso() - g.allarme.at < 10 * 60000 && load('allarme') !== String(g.allarme.at);
  if (!due) { old?.remove(); return; }
  if (old) return;
  const mc = myChar(); const ugi = mc && mc.allarme;
  const ok = () => { save('allarme', String(g.allarme.at)); document.getElementById('allarme')?.remove(); };
  const el = h('div', { id: 'allarme', role: 'alertdialog', style: 'position:fixed;inset:0;z-index:48;background:#171C36;display:flex;align-items:center;justify-content:center;padding:calc(24px + env(safe-area-inset-top,0px)) max(20px, env(safe-area-inset-right,0px)) calc(24px + env(safe-area-inset-bottom,0px)) max(20px, env(safe-area-inset-left,0px))' },
    h('div', { class: 'wrap reveal', style: 'text-align:center;gap:20px' },
      h('p', { class: 'eyebrow' }, 'Villa Ferraris'),
      h('h1', {}, 'Il maestro ', h('em', {}, 'è morto!')),
      h('p', { style: 'font-size:19px;line-height:1.5' }, ugi || 'Correte tutti giù nello studio, adesso. Chi è fuori rientra dalla porta di casa.'),
      h('button', { class: 'btn big', onclick: ok }, ugi ? 'Ok' : 'Corro')));
  document.body.append(el);
  try { navigator.vibrate && navigator.vibrate([500, 150, 500, 150, 500]); } catch {}
}
// telefonate dei personaggi che non sono alla festa: arrivano quando si sblocca il loro giro
function telefonateDi(id) { return (GIALLO.calls || []).filter(t => t.to === id && t.round <= (state.giallo.round || 0)); }
function telefonateFatte() { return (GIALLO.calls || []).filter(t => t.numero && load('chiamato:' + t.id) === '1'); }
// telefonate già fatte da questo telefono (si rileggono da Firestore dopo una ricarica)
function telefonateChiamate() { try { return Object.keys(localStorage).filter(k => k.startsWith('capo:chiamato:') && localStorage.getItem(k) === '1').map(k => k.slice(14)); } catch { return []; } }
// l'audio delle telefonate con indizi sta nel documento Firestore; la segreteria resta un file
const audioDi = t => t.audio || './telefonate/' + t.id + '.mp3';
// prima del suo giro Gianni non risponde: parte la segreteria
const SEGRETERIA = { autista: 'Casa Pozzi. Risponde la segreteria telefonica. In questo momento non posso rispondere. Richiamate più tardi. Grazie.' };
var chiamataManuale = null, numeroComposto = '', esitoNumero = '', telefonoAperto = false;
function boxTelefono() {
  const g = state.giallo; const n = numeroComposto;
  const fmt = n.replace(/^(\d{4})(\d{0,2})(\d{0,2})(\d{0,2})$/, (m, a, b, c2, d) => [a, b, c2, d].filter(Boolean).join(' '));
  const tasto = k => h('button', { class: 'btn ghost', style: 'min-height:52px;font-size:22px', onclick: () => { if (numeroComposto.length < 12) numeroComposto += k; esitoNumero = ''; render(); } }, k);
  // il numero si cerca in Firestore: si legge solo quello composto, e la telefonata solo dal suo giro
  const chiama = async () => {
    const num = numeroComposto; let t = null;
    try { const s = await getDoc(doc(db, 'giallo_numeri', num)); t = s.exists() ? s.data() : null; }
    catch { esitoNumero = 'Linea disturbata: riprova tra poco.'; render(); return; }
    const giro = state.giallo.round || 0;
    if (!t) esitoNumero = 'Tu-tu-tu… Il numero selezionato è inesistente.';
    else if (giro < t.round && SEGRETERIA[t.id]) { esitoNumero = ''; numeroComposto = ''; chiamataManuale = { id: t.id + '-segreteria', from: t.from, uscita: true, nota: 'Hai composto il numero di ' + t.from.split(' ')[0] + '.', text: SEGRETERIA[t.id] }; showTelefonata(); return; }
    else if (giro < t.round) esitoNumero = 'Squilla a vuoto: non risponde nessuno. Riprova più tardi.';
    else {
      try { const s = await getDoc(doc(db, 'giallo_telefonate', t.id)); dati.telefonate[t.id] = srotola(s.data()); componi(dati); }
      catch { esitoNumero = 'Squilla a vuoto: non risponde nessuno. Riprova più tardi.'; render(); return; }
      esitoNumero = ''; numeroComposto = ''; chiamataManuale = dati.telefonate[t.id]; showTelefonata(); return;
    }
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
  const chiudi = () => { save(k(t), 'ok'); if (t.numero) save('chiamato:' + t.id, '1'); chiamataManuale = null; suona(false); document.getElementById('telefonata')?.remove(); render(); };
  const testo = h('div', { style: 'display:flex;flex-direction:column;gap:14px' },
    h('button', { class: 'btn big', onclick: ev => { suona(false); const el = document.getElementById('telefonata'); el.dataset.aperta = '1';
      const au = new Audio(audioDi(t)); au.play().catch(() => {});
      ev.target.replaceWith(h('p', { style: 'font-size:17px;line-height:1.5;text-align:left' }, '«' + genere(t.text, x.sesso, c.id) + '»'),
        h('button', { class: 'btn big', onclick: () => { au.pause(); chiudi(); } }, 'Riaggancia')); } }, t.uscita ? 'Chiama ' + t.from.split(' ')[0] : 'Rispondi'));
  const el = h('div', { id: 'telefonata', role: 'alertdialog', style: 'position:fixed;inset:0;z-index:48;background:#171C36;display:flex;align-items:center;justify-content:center;overflow:auto;padding:calc(24px + env(safe-area-inset-top,0px)) max(20px, env(safe-area-inset-right,0px)) calc(24px + env(safe-area-inset-bottom,0px)) max(20px, env(safe-area-inset-left,0px))' },
    h('div', { class: 'wrap reveal', style: 'text-align:center;gap:16px' },
      h('p', { class: 'eyebrow' }, t.uscita ? 'Solo per te · chiami tu' : 'Solo per te · chiamata in arrivo'),
      h('h1', {}, t.from.split(' ').slice(0, -1).join(' ') + ' ', h('em', {}, t.from.split(' ').slice(-1)[0])),
      h('p', { class: 'sub' }, t.uscita ? genere(t.nota, x.sesso, c.id) + ' Poi decidi tu se farla sentire agli altri.' : t.role + '. Rispondi: poi decidi tu se farla sentire agli altri.'), testo));
  document.body.append(el); if (!t.uscita) suona(true);
  try { navigator.vibrate && navigator.vibrate([800, 400, 800, 400, 800, 400, 800]); } catch {}
}
function showCall() {
  const g = state.giallo; const old = document.getElementById('chiamata');
  const due = g && g.call && g.call.to === me && load('call') !== String(g.call.at);
  if (!due) { old?.remove(); return; }
  if (old) return;
  const el = h('div', { id: 'chiamata', role: 'alertdialog', style: 'position:fixed;inset:0;z-index:50;background:#171C36;display:flex;align-items:center;justify-content:center;padding:calc(24px + env(safe-area-inset-top,0px)) max(20px, env(safe-area-inset-right,0px)) calc(24px + env(safe-area-inset-bottom,0px)) max(20px, env(safe-area-inset-left,0px))' },
    h('div', { class: 'wrap reveal', style: 'text-align:center;gap:20px' },
      h('p', { class: 'eyebrow' }, 'Solo per te · Villa Ferraris'),
      h('h1', {}, 'Ti chiamano ', h('em', {}, 'nello studio')),
      h('p', { style: 'font-size:19px;line-height:1.5' }, GIALLO.chiamataStudio),
      h('button', { class: 'btn big', onclick: () => { save('call', String(g.call.at)); document.getElementById('chiamata')?.remove(); } }, 'Ci vado')));
  document.body.append(el);
  try { navigator.vibrate && navigator.vibrate([400, 150, 400, 150, 400]); } catch {}
}
// la regia si apre aggiungendo #regia all'indirizzo
if (location.hash === '#regia') tab = 'regia';
window.addEventListener('hashchange', () => { if (location.hash === '#regia') go('regia'); });
render();
