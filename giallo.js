// Il giallo del 31. I testi (personaggi, segreti, indizi, telefonate, copione, soluzione) non stanno più nel codice:
// sono in Firestore e arrivano al telefono solo quando le regole li lasciano leggere (vedi firestore.rules).
// Qui restano il titolo e le funzioni che rimettono insieme i documenti letti nell'oggetto GIALLO usato dall'app.
export const GIALLO = {
  title: 'Delitto a Villa Ferraris', setting: '', rules: [], chiamataStudio: '',
  characters: [], order: [], callOrder: [], cast: {}, rooms: [], prep: [], script: [], ottavio: null, calls: [], mosse: {},
  culprit: undefined, solution: ''
};
// riferimenti agli ALTRI personaggi, quando a interpretarli è una ragazza (dal documento giallo/pubblico)
export const RIF_F = {};
const FEM = {};
export const femminile = (id, t) => (FEM[id] || []).reduce((x, [a, b]) => x.split(a).join(b), t);

// Firestore non accetta array dentro array: nei documenti quelli interni sono salvati come { _a: [...] }
export const srotola = x => Array.isArray(x) ? x.map(srotola)
  : x && typeof x === 'object' && x.constructor === Object
    ? (Object.keys(x).length === 1 && Array.isArray(x._a) ? x._a.map(srotola) : Object.fromEntries(Object.entries(x).map(([k, v]) => [k, srotola(v)])))
    : x;

const svuota = o => Object.keys(o).forEach(k => delete o[k]);
// d = { pubblico, regia, soluzione, mio, indizi: { 'id-n': testo }, telefonate: { id: telefonata } }
export function componi(d) {
  const p = d.pubblico || {}, r = d.regia || {}, s = d.soluzione || {}, m = d.mio;
  svuota(RIF_F); Object.assign(RIF_F, p.rifF || {});
  svuota(FEM); Object.assign(FEM, r.fem || {}); if (m) FEM[m.id] = m.fem || [];
  GIALLO.setting = p.setting || ''; GIALLO.rules = p.rules || []; GIALLO.chiamataStudio = p.chiamataStudio || '';
  const dove = r.dove || {};
  GIALLO.characters = Object.entries(p.personaggi || {}).map(([id, x]) => ({ id, name: x.name, role: x.role, where: dove[id] || '', clues: [] }));
  if (m) {
    let c = GIALLO.characters.find(x => x.id === m.id);
    if (!c) { c = { id: m.id, name: '', role: '' }; GIALLO.characters.push(c); }
    Object.assign(c, m, { clues: Array.from({ length: m.indizi || 0 }, (_, i) => (d.indizi || {})[m.id + '-' + (i + 1)]) });
  }
  GIALLO.order = r.order || []; GIALLO.callOrder = r.callOrder || []; GIALLO.cast = r.cast || {};
  GIALLO.rooms = r.rooms || []; GIALLO.prep = r.prep || []; GIALLO.script = r.script || []; GIALLO.ottavio = r.ottavio || null;
  GIALLO.mosse = { ...(r.mosse || {}) }; if (m && m.mosse) GIALLO.mosse[m.id] = m.mosse;
  GIALLO.culprit = s.culprit || r.culprit; GIALLO.solution = s.solution || r.solution || '';
  const tel = d.telefonate || {}; const base = r.calls || [];
  GIALLO.calls = [...base.map(t => ({ ...t, ...(tel[t.id] || {}) })), ...Object.values(tel).filter(t => !base.some(b => b.id === t.id))];
}
