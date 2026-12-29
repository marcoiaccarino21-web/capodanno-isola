// Dati fissi e funzioni pure (niente rete, niente pagina): testabili da sole.

export const MENUS = [
  { id: 'antipasto-primo', country: 'Spagna e Grecia', course: 'Antipasto e primo', dish: 'Un antipasto spagnolo e un primo greco: li scegliete voi tra tre proposte ciascuno' },
  { id: 'secondo-dolce',   country: 'India e Francia', course: 'Secondo e dolce',   dish: 'Un secondo indiano e un dolce francese: li scegliete voi tra tre proposte ciascuno' }
];

// Le 4 portate: ogni squadra, dopo il sorteggio, sceglie un piatto per ciascuna delle sue due portate.
export const PORTATE = [
  { id: 'antipasto', menu: 'antipasto-primo', label: 'Antipasto', country: 'Spagna' },
  { id: 'primo',     menu: 'antipasto-primo', label: 'Primo',     country: 'Grecia' },
  { id: 'secondo',   menu: 'secondo-dolce',   label: 'Secondo',   country: 'India' },
  { id: 'dolce',     menu: 'secondo-dolce',   label: 'Dolce',     country: 'Francia' }
];

// Un solo forno in casa: lo usano solo pastitsio e tarte tatin (forno: true).
export const DISHES = [
  { id: 'pancontomate', menu: 'antipasto-primo', slot: 'antipasto', country: 'Spagna', label: 'Pan con tomate e jamón', desc: 'Pane tostato strofinato con aglio e pomodoro, olio e prosciutto crudo. Il più veloce: 20 minuti.' },
  { id: 'bravas',       menu: 'antipasto-primo', slot: 'antipasto', country: 'Spagna', label: 'Patatas bravas con alioli', desc: 'Patate a cubetti croccanti con salsa piccante al pimentón e maionese all’aglio. In padella.' },
  { id: 'gambas',       menu: 'antipasto-primo', slot: 'antipasto', country: 'Spagna', label: 'Gambas al ajillo', desc: 'Gamberi in padella con tanto aglio, olio e peperoncino, da tirare su col pane. 30 minuti.' },
  { id: 'pastitsio',    menu: 'antipasto-primo', slot: 'primo', country: 'Grecia', label: 'Pastitsio', forno: true, desc: 'Pasta al forno greca: ragù alla cannella e besciamella. Il più lungo (2 ore) e usa il forno.' },
  { id: 'makaronia',    menu: 'antipasto-primo', slot: 'primo', country: 'Grecia', label: 'Makaronia me kima', desc: 'Spaghetti con ragù speziato alla greca (cannella, chiodi di garofano, vino rosso) e pecorino. In pentola, 1 ora e mezza.' },
  { id: 'kritharoto',   menu: 'antipasto-primo', slot: 'primo', country: 'Grecia', label: 'Kritharoto con feta', desc: 'Risoni cotti come un risotto con pomodoro e origano, mantecati con la feta. In pentola, 40 minuti.' },
  { id: 'curry',        menu: 'secondo-dolce', slot: 'secondo', country: 'India',  label: 'Pollo al curry con riso basmati', desc: 'Pollo al curry con latte di cocco, servito sul riso basmati. Delicato, 1 ora.' },
  { id: 'butter',       menu: 'secondo-dolce', slot: 'secondo', country: 'India',  label: 'Butter chicken con riso basmati', desc: 'Pollo marinato nello yogurt in salsa di pomodoro, burro e panna. Il più famoso, 1 ora e un quarto.' },
  { id: 'chana',        menu: 'secondo-dolce', slot: 'secondo', country: 'India',  label: 'Chana masala con riso basmati', desc: 'Ceci in salsa di pomodoro speziata, vegetariano. Il più semplice, 45 minuti.' },
  { id: 'crepes',       menu: 'secondo-dolce', slot: 'dolce', country: 'Francia', label: 'Crêpes', desc: 'Con crema spalmabile o zucchero e limone, fatte al momento. 1 ora più mezz’ora di riposo.' },
  { id: 'mousse',       menu: 'secondo-dolce', slot: 'dolce', country: 'Francia', label: 'Mousse au chocolat', desc: 'Solo cioccolato fondente, uova e zucchero. 30 minuti di lavoro, ma almeno 3 ore in frigo: va fatta per prima.' },
  { id: 'tatin',        menu: 'secondo-dolce', slot: 'dolce', country: 'Francia', label: 'Tarte tatin', forno: true, desc: 'Torta di mele caramellate rovesciata, con la pasta sfoglia. Usa il forno per 30 minuti.' }
];
export const dishById = id => DISHES.find(d => d.id === id);
// Piatti scelti (scelte = { antipasto: id, ... }); con una portata non ancora scelta restano tutte le proposte di quella portata.
export const chosenDishes = (scelte = {}) => PORTATE.flatMap(p => scelte[p.id] && dishById(scelte[p.id]) ? [dishById(scelte[p.id])] : DISHES.filter(d => d.slot === p.id));

// Spesa alla Metro per ogni piatto, dosi per 6 porzioni (in 8 dopo il pranzo: porzioni più piccole).
export const SPESA = {
  pancontomate: [['Pane casereccio (o 2 baguette)', '750 g'], ['Pomodori ramati ben maturi', '5'], ['Prosciutto crudo (serrano se c’è)', '200 g'], ['Aglio', '1 testa'], ['Olio extravergine', '1 bottiglia da 0,5 l'], ['Sale grosso', 'se manca in casa']],
  bravas: [['Patate a pasta gialla', '1,5 kg'], ['Pimentón (paprika affumicata) o paprika dolce', '1 barattolino'], ['Peperoncino in polvere', '1 barattolino'], ['Passata di pomodoro', '250 g'], ['Aceto di vino', 'se manca in casa'], ['Maionese', '1 vasetto da 250 g'], ['Aglio', '1 testa'], ['Limone', '1'], ['Olio extravergine', '1 bottiglia da 0,5 l']],
  gambas: [['Gamberi sgusciati, anche surgelati', '750 g'], ['Aglio', '1 testa grande'], ['Peperoncino secco', '1 confezione'], ['Prezzemolo', '1 mazzo'], ['Limone', '1'], ['Olio extravergine', '1 bottiglia da 0,5 l'], ['Baguette', '2']],
  pastitsio: [['Pasta lunga e grossa: bucatini, ziti o penne', '450 g'], ['Carne macinata mista', '500 g'], ['Cipolle', '2 piccole'], ['Aglio', '1 testa'], ['Passata di pomodoro', '400 g'], ['Concentrato di pomodoro', '1 tubetto'], ['Cannella in polvere', '1 barattolino'], ['Noce moscata', '1 barattolino'], ['Latte intero', '1 l (ne servono 750 ml)'], ['Burro', '125 g'], ['Farina 00', '500 g (ne servono 75 g)'], ['Uova', '2'], ['Grana o pecorino grattugiato', '150 g'], ['Olio extravergine', '1 bottiglia da 0,5 l']],
  makaronia: [['Spaghetti grossi', '500 g'], ['Carne macinata mista', '600 g'], ['Cipolle', '2 piccole'], ['Aglio', '1 testa'], ['Passata di pomodoro', '500 g'], ['Concentrato di pomodoro', '1 tubetto'], ['Vino rosso', '1 bottiglia (ne serve un bicchiere)'], ['Cannella in stecca o in polvere', '1 confezione'], ['Chiodi di garofano', '1 barattolino'], ['Alloro', '1 confezione'], ['Pecorino grattugiato', '150 g'], ['Burro', '40 g'], ['Olio extravergine', '1 bottiglia da 0,5 l']],
  kritharoto: [['Risoni (pasta a forma di riso)', '500 g'], ['Cipolle', '2 piccole'], ['Aglio', '1 testa'], ['Passata di pomodoro', '500 g'], ['Dado vegetale', '1 confezione'], ['Feta', '300 g'], ['Origano secco', '1 barattolino'], ['Burro', '40 g'], ['Olio extravergine', '1 bottiglia da 0,5 l']],
  curry: [['Pollo: sovracoscia o petto a pezzi', '900 g'], ['Riso basmati', '400 g'], ['Latte di cocco', '2 lattine da 400 ml (ne servono 1 e mezza)'], ['Pomodori pelati', '1 lattina da 400 g'], ['Curry in polvere (o pasta di curry)', '1 barattolino'], ['Curcuma', '1 barattolino, facoltativa'], ['Cipolle', '2'], ['Aglio', '1 testa'], ['Zenzero fresco', '1 radice'], ['Coriandolo', '1 mazzo'], ['Yogurt bianco', '1 vasetto da 200-250 g'], ['Limone', '1'], ['Olio di semi', '1 l']],
  butter: [['Sovracosce di pollo disossate', '900 g'], ['Riso basmati', '400 g'], ['Yogurt bianco intero', '200 g'], ['Garam masala', '1 barattolino'], ['Curry in polvere', '1 barattolino'], ['Paprika dolce', '1 barattolino'], ['Aglio', '1 testa'], ['Zenzero fresco', '1 radice'], ['Cipolle', '2 piccole'], ['Passata di pomodoro', '500 g'], ['Burro', '125 g'], ['Panna da cucina', '200 ml (ne servono 150)'], ['Zucchero o miele', 'se manca in casa'], ['Limone', '1'], ['Coriandolo', '1 mazzo, facoltativo'], ['Olio di semi', '1 l']],
  chana: [['Ceci lessati in scatola', '4 lattine da 400 g'], ['Riso basmati', '400 g'], ['Pomodori pelati', '2 lattine da 400 g (ne servono 1 e mezza)'], ['Cipolle', '2'], ['Aglio', '1 testa'], ['Zenzero fresco', '1 radice'], ['Garam masala', '1 barattolino'], ['Cumino in polvere (o semi)', '1 barattolino'], ['Curcuma', '1 barattolino'], ['Peperoncino in polvere', '1 barattolino'], ['Limone', '1'], ['Coriandolo', '1 mazzo'], ['Yogurt bianco', '200 g, per servire'], ['Olio di semi', '1 l']],
  crepes: [['Uova', '3'], ['Farina 00', '500 g (ne servono 260 g)'], ['Latte intero', '1 l (ne servono 520 ml)'], ['Burro', '125 g'], ['Zucchero', '500 g'], ['Crema spalmabile', '1 barattolo da 400 g'], ['Limoni', '2']],
  mousse: [['Cioccolato fondente al 60-70%', '225 g'], ['Uova freschissime', '5'], ['Zucchero', '500 g (ne servono 45 g)'], ['Burro', '25 g'], ['Lamponi o scaglie di cioccolato per decorare', 'facoltativi']],
  tatin: [['Mele golden o renette', '1,2 kg (6-7 mele)'], ['Zucchero', '500 g (ne servono 150 g)'], ['Burro', '125 g (ne servono 75 g)'], ['Pasta sfoglia rotonda', '1 rotolo'], ['Cannella in polvere', 'facoltativa'], ['Limone', '1'], ['Gelato alla vaniglia o panna da montare', '1 vaschetta da 500 g']]
};

// Spesa comune alla Metro il 30 mattina, prima del sorteggio (da lista-spesa-isola-30-12.md). Spunte condivise tra tutti i telefoni.
export const COMUNE = [{"gruppo": "Freschi e surgelati", "voci": [["JUBATTI Macinato misto (bovino/suino) sottovuoto 1 kg circa", "2 conf. (9,99 €/kg + IVA)", "C31 ragù delle lasagne"], ["Casa Modena Cotechino di Modena IGP 500 g", "1 (3,99 € + IVA)", "C31"], ["METRO Chef Prosciutto di Parma DOP affettato 250 g", "2 (9,99 € + IVA l'una)", "P31 piadine"], ["METRO CHEF Prosciutto cotto scelto affettato 250 g", "2 (4,25 € + IVA l'una)", "P31 piadine"], ["METRO Chef Stracchino 1 kg circa", "1 (7,45 €/kg + IVA)", "P31 piadine"], ["METRO Chef Grana padano DOP grattugiato 500 g", "1 (7,14 € + IVA)", "C31 lasagne"], ["METRO Chef Mascarpone 500 g", "2 (4,09 € + IVA l'uno)", "C31 tiramisù"], ["aro Burro 1 kg", "1 (5,99 € + IVA)", "C31 besciamella, colazioni"], ["METRO Chef Latte intero UHT 1 l", "6 (1,00 € + IVA l'uno)", "C31 besciamella (2,5 l), colazioni"], ["aro Yogurt frutti 20 x 125 g", "1 conf. (5,80 € + IVA)", "colazioni"], ["METRO Chef Uova allevate a terra M, 30 pezzi", "1 conf. (9,15 € + IVA)", "tiramisù (6), colazioni"], ["METRO Chef Vongole Pacifico chiare con guscio precotte surgelate 1 kg", "2 (2,99 € + IVA l'una)", "P1 spaghetti alle vongole"], ["BELGRAVIA Insalata mista 1 busta 1 kg", "1 (4,19 € + IVA)", "P31 e P1"]]}, {"gruppo": "Frutta, verdura, dispensa", "voci": [["Mandarini Nadorcot, cassa 5 kg circa", "1 (2,99 €/kg + IVA)", "frutta"], ["Arance Tarocco, rete 2 kg", "1 (4,49 € + IVA)", "frutta, fette per lo spritz"], ["Banane CHIQUITA, vassoio 900 g", "1 (2,99 € + IVA)", "frutta"], ["Mele Royal Gala METRO CHEF, minicollo 2,3 kg circa", "1 (2,15 €/kg + IVA)", "frutta"], ["Cipolle Rosse di Medicina, rete 1 kg", "1 (1,59 € + IVA)", "C31 ragù"], ["Carote METRO CHEF, vassoio 1 kg", "1 (1,69 € + IVA)", "C31 ragù"], ["Sedano Verde, busta 500 g", "1 (1,99 € + IVA)", "C31 ragù"], ["Piadine, pacco da 18 (sul sito Metro di Genova non compare: si cerca in negozio)", "1", "P31"], ["PIADINA SNACK Piadina classica, secchiello 1 kg", "1 (12,95 € + IVA)", "aperitivi"], ["AMICA Patatine classiche 500 g", "3 (4,25 € + IVA l'una)", "aperitivi"], ["METRO Chef Olive verdi denocciolate, vaso 720 g", "1 (2,59 € + IVA)", "aperitivi"], ["METRO Chef Grissini tradizionali 500 g", "1 (3,45 € + IVA)", "C31"], ["Barilla Pasta all'uovo per Lasagne 500 g", "2 (3,16 € + IVA l'una)", "C31 lasagne"], ["METRO Chef Passata di pomodoro, brik 1 kg", "3 (1,25 € + IVA l'una)", "C31 ragù"], ["MUTTI Doppio concentrato di pomodoro, latta 440 g", "1 (2,99 € + IVA), facoltativo", "C31 ragù"], ["Barilla Farina di grano tenero tipo 00 1 kg", "1 (1,17 € + IVA)", "C31 besciamella"], ["aro Lenticchie, latta 850 g (già cotte)", "1 (1,16 € + IVA)", "C31"], ["Biscottificio di Verona Savoiardi 500 g", "1 (2,95 € + IVA)", "C31 tiramisù"], ["LA MOLISANA Spaghetti 1 kg", "1 (2,19 € + IVA)", "P1"], ["METRO Chef Olio extravergine di oliva UE 1 l", "1 (6,29 € + IVA)", "tutto"], ["KIMBO Caffè macinato fresco 250 g", "3 (4,45 € + IVA l'uno)", "colazioni, dopo cena, tiramisù"], ["TEDESCO Biscotti frollini 1 kg", "1 (2,39 € + IVA)", "colazioni"], ["MULINO BIANCO Fette biscottate le dorate 630 g", "1 (3,49 € + IVA)", "colazioni"], ["Pfanner Succo di frutta, brik 1 l", "3 (1,72 € + IVA l'uno)", "colazioni"], ["RIOBA Zucchero bianco in bustine, 200 x 4 g", "1 (1,45 € + IVA)", "caffè, tiramisù"], ["GEMMA DI MARE Sale fino 1 kg", "1, se in casa manca (0,42 € + IVA)", "tutto"]]}, {"gruppo": "Da casa o da un altro negozio (alla Metro solo formati da ristorante)", "voci": [["Cacao amaro", "1 confezione piccola", "C31 tiramisù"], ["Marmellata e crema spalmabile", "1 + 1", "colazioni"], ["Tè e tisane", "1 + 1", ""], ["Aglio e peperoncino", "1 testa + 1", "P1, C31"], ["Noce moscata", "un pizzico", "C31 besciamella"], ["Vino bianco secco", "1 bottiglia", "P1 vongole"], ["Prezzemolo", "1 mazzo", "P1: lo porta Marco"]]}, {"gruppo": "Bevande e casa", "voci": [["Spumante", "4 bottiglie", "Vedi extra facoltativi"], ["VALMARONE Prosecco DOC extra dry 75 cl (il più economico)", "4 bottiglie: cartone da 6, eventualmente se ne prendono 6", "Per lo spritz"], ["Prosecco di fascia media per il brindisi: BISOL Valdobbiadene Prosecco Superiore DOCG Extra Dry 75 cl", "1 bottiglia (7,59 € + IVA)", "In più rispetto allo spumante"], ["MAZZOLINI Aperitivo 11° 2 l", "1 bottiglia (9,79 € + IVA)", "Al posto dell'Aperol, per lo spritz"], ["Soda o seltz", "1 l", "Spritz"], ["Gin da 1 l: LION HEART 37,5° o COLUMBUS London dry 38° (i meno cari)", "2 bottiglie", "Niente vodka"], ["CAMATTI Amaro 20° 70 cl", "4 bottiglie (10,99 € + IVA l'una)", "Una serve anche per il giallo (il bicchierino di Ottavio)"], ["COCA COLA ZERO 1,5 l", "1 cassa da 6 bottiglie (1,34 € + IVA a bottiglia)", ""], ["SAN BENEDETTO Limonata 1,5 l", "2 bottiglie: alla Metro è a cartoni da 6 (0,57 € + IVA a bottiglia)", "Al posto della Schweppes limone"], ["RIOBA Acqua tonica 1 l", "3 bottiglie: alla Metro è a cartoni da 6 (4,14 € + IVA il cartone)", ""], ["Ghiaccio", "2 sacchetti", ""], ["Bicchieri di plastica rigidi", "50 + 2 palline", "Beer pong, flip cup"], ["Piatti, bicchieri, tovaglioli", "per 4 pasti x 8", "Se in casa non bastano"], ["CUKI Vaschette in alluminio R86G (6 porzioni), 10 pezzi", "1 conf. (6,69 € + IVA)", "2 per le lasagne del 31, 1 per il pastitsio se scelto, il resto di scorta; sono senza coperchio"], ["Sacchetti gelo", "1 confezione", ""], ["Detersivo piatti, spugne, pastiglie lavastoviglie", "1 + 3 + 1", "Lavastoviglie: chiedi se c'è"], ["Carta igienica, scottex", "8 rotoli + 3", ""], ["Sacchi immondizia", "per la differenziata", "Chiedi al padrone di casa come si divide"]]}];

// Voci della spesa di squadra che compaiono anche nella spesa comune (stessa parola iniziale, singolare o plurale): da controllare alla cassa.
const parole = s => s.toLowerCase().replace(/[^a-zàèéìòù ]/g, ' ').split(/ +/).filter(Boolean);
const tronca = w => w.slice(0, -1);
const NON_DOPPI = /latte di cocco|olio di semi/i;
export function doppioni(voci) {
  const comuni = COMUNE.flatMap(g => g.voci.flatMap(v => parole(v[0]).map(tronca)));
  return voci.filter(([cosa]) => { const w = parole(cosa)[0]; return w && w.length >= 3 && !NON_DOPPI.test(cosa) && comuni.includes(tronca(w)); });
}

export const CATEGORIES = [
  { id: 'piatto',          label: 'Piatto più buono della cena dei mondi', kind: 'dish', note: 'Il piatto che ti è piaciuto di più, quello di cui avresti fatto il bis. Puoi votare anche quello della tua squadra: vince la squadra che l’ha cucinato.' },
  { id: 'detective',       label: 'Miglior detective del giallo', kind: 'auto', note: 'Non si vota: vince chi ha accusato per primo il colpevole' },
  { id: 'battuta',         label: 'Battuta del Capodanno', kind: 'person', note: 'Chi ha detto la frase che vi ha fatto ridere di più in questi tre giorni: quella che ripeterete per mesi.' },
  { id: 'assurdo',         label: 'Protagonista del momento più assurdo', kind: 'person', note: 'Chi è stato al centro della scena più surreale di questi tre giorni: una frase, una figuraccia, un’idea folle. Quella che racconterete ancora l’anno prossimo.' },
  { id: 'sveglia',         label: 'Il più lento a svegliarsi', kind: 'person', note: 'Chi ha fatto più fatica a ingranare dopo le nottate: ultimo ad alzarsi, a colazione con gli occhi chiusi, ancora in pigiama a pranzo.' },
  { id: 'brindisi',        label: 'Brindisi più bello', kind: 'person', note: 'Chi ha fatto il brindisi o il discorso più bello: a cena, a mezzanotte o quando meno ve lo aspettavate.' },
  { id: 'campione',        label: 'Campione di Isola', kind: 'torneo', note: 'Non si vota: vince chi ha fatto più punti nel torneo dei tre giorni (giochi dell’app, giallo, Bang!, Exploding Kittens e That’s Not a Hat).' }
];

export const PROGRAM = [
  { day: 'Prima di partire', title: 'Sorteggi e personaggi', rows: [
    ['Una settimana prima', 'Sorteggio di squadre e menu, assegnazione dei personaggi del giallo'],
    ['30 mattina', 'Ritrovo alle 9 alla Metro di Bolzaneto: spesa tutti insieme per i tre giorni']
  ]},
  { day: 'Mercoledì 30 dicembre', title: 'Giro del mondo', rows: [
    ['9:00', 'Spesa alla Metro di Bolzaneto, poi partenza per Isola'],
    ['12:00', 'Arrivo a Isola, si sistemano letti e bagagli'],
    ['13:00', 'Pranzo al ristorante'],
    ['Pomeriggio', 'Libero fino alle 17:30, poi ogni squadra cucina il suo menu'],
    ['20:00', 'Cena giro del mondo: due squadre, quattro Paesi in quattro portate'],
    ['Dopo', 'Giochi alcolici per chi vuole']
  ]},
  { day: 'Giovedì 31 dicembre', title: 'Delitto a Villa Ferraris', rows: [
    ['Mattina', 'Gita a Valenza (24 km, mezz’ora di macchina): centro, Duomo e vetrina della bottega orafa del MOD'],
    ['Pranzo', 'Piadine con crudo, cotto, stracchino e insalata'],
    ['Pomeriggio', 'Si preparano tutti insieme lasagne, lenticchie e tiramisù, poi ognuno si mette il cartellino del suo personaggio'],
    ['19:15', 'Aperitivo in piedi con patatine e stick di piadina, con i cartellini a tracolla: Ottavio Ferraris accoglie gli ospiti'],
    ['19:25', 'Discorso e brindisi di Ottavio, che poi si ritira nello studio; al suo «Via!» parte l’orologio della villa'],
    ['20:00', 'Ottavio viene trovato morto: comincia il giallo'],
    ['20:10', 'Giro 1 e primo sopralluogo; 20:35 buffet: lasagne, cotechino e lenticchie, resta in tavola tutta la sera'],
    ['21:10', 'Giro 2 e secondo sopralluogo; 21:40 pausa al buffet'],
    ['22:15', 'Giro 3 e caccia alla Stella; 22:40 ragionamenti'],
    ['23:00', 'Accuse dall’app, poi la soluzione e il tiramisù tutti insieme'],
    ['Mezzanotte', 'Countdown e brindisi'],
    ['Dopo', 'Party game e giochi alcolici']
  ]},
  { day: 'Venerdì 1° gennaio', title: 'Nessuna sveglia, gran finale', rows: [
    ['Mattina', 'Sveglia libera, colazione'],
    ['13:00', 'Pranzo: spaghetti alle vongole'],
    ['14:00', 'Gli Oscar del Capodanno: spoglio e premiazione'],
    ['14:45', 'Pulizie tutti insieme'],
    ['16:00', 'Partenza per il rientro']
  ]}
];

export function slug(s) {
  return String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60) || 'x';
}

export function shuffle(arr, rnd = Math.random) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

// Squadre a caso: tante quante i menu (5), o meno se i partecipanti sono meno di 5.
// I membri sono distribuiti a giro, così le squadre differiscono al massimo di una persona.
export function draw(people, rnd = Math.random) {
  const n = Math.min(MENUS.length, people.length);
  if (n === 0) return [];
  const menus = shuffle(MENUS, rnd).slice(0, n);
  const ppl = shuffle(people, rnd);
  const teams = menus.map(m => ({ menu: m.id, members: [] }));
  ppl.forEach((p, i) => teams[i % n].members.push(p));
  return teams;
}

export const menuById = id => MENUS.find(m => m.id === id);
export const teamOf = (teams, name) => (teams || []).find(t => t.members.includes(name));
export const teamLabel = t => 'Squadra ' + (menuById(t.menu)?.country ?? t.menu);

// Candidati per una categoria: mai se stessi, mai la propria squadra.
export function nominees(cat, voter, state) {
  if (cat.kind === 'dish') return chosenDishes(state.scelte).map(d => ({ value: d.id, label: d.label, sub: d.country }));
  if (cat.kind === 'team') {
    const mine = teamOf(state.teams, voter);
    return (state.teams || []).filter(t => t !== mine).map(t => ({ value: teamLabel(t), label: teamLabel(t), sub: t.members.join(', ') }));
  }
  const narr = cat.noNarrator && state.giallo ? state.giallo.narrator : null; // il narratore non è in gara per l'interpretazione
  return (state.people || []).filter(p => p !== voter && p !== narr).map(p => ({ value: p, label: p }));
}

// Categorie votabili: il piatto solo se le squadre sono state sorteggiate; il detective non si vota.
export const spoglioCategories = state => CATEGORIES.filter(c => c.kind !== 'dish' || (state.teams || []).length >= 1);
export const activeCategories = state => spoglioCategories(state).filter(c => c.kind !== 'auto' && c.kind !== 'torneo');

// Miglior detective: chi ha accusato per primo il colpevole (in ordine di orario dell'accusa).
export function detectives(accuse, culprit) {
  return (accuse || []).filter(a => a.suspect === culprit).sort((a, b) => String(a.at).localeCompare(String(b.at)));
}

// Nomination: i primi tre per voti, più chi è a pari merito con il terzo.
export function nominations(rows) {
  const soglia = rows.length > 3 ? rows[2][1] : 0;
  return rows.filter(r => r[1] >= soglia);
}

export function tally(ballots, catId) {
  const t = {};
  for (const b of ballots) { const v = b.votes && b.votes[catId]; if (v) t[v] = (t[v] || 0) + 1; }
  const rows = Object.entries(t).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  const top = rows.length ? rows[0][1] : 0;
  return { rows, top, winners: rows.filter(r => r[1] === top).map(r => r[0]) };
}

// Personaggi del giallo: si assegnano nell'ordine di importanza per la trama,
// così con meno di 13 persone restano comunque tutti gli indizi decisivi.
// Cast deciso da Marco (23/11): chi è in questa lista riceve sempre quel personaggio; gli altri a caso.
export const CAST = { Ugi: 'moretti', Marco: 'cantu', Isa: 'bellini', Lollot: 'cugino', Saolo: 'erede', Melvin: 'dellavalle', Clelia: 'rinaldi' };
export function assignCharacters(people, order, narrator, rnd = Math.random) {
  const ppl = people.filter(p => p !== narrator);
  const fissi = ppl.filter(p => CAST[p] && order.includes(CAST[p])).map(p => ({ p, c: CAST[p] }));
  const liberi = order.filter(c => !fissi.some(a => a.c === c));
  const altri = shuffle(ppl.filter(p => !fissi.some(a => a.p === p)), rnd).slice(0, liberi.length);
  return [...fissi, ...altri.map((p, i) => ({ p, c: liberi[i] }))];
}

// Ricette per 6 porzioni (si mangia in 8, dopo il pranzo): ogni piatto è una delle proposte per le 4 portate della cena. Un solo forno: lo usano solo pastitsio e tarte tatin.
export const RICETTE = {
  pancontomate: { portata: 'Antipasto', tempo: '20 minuti', passi: [
    'Taglia il pane a fette di un dito e tostale: sulla piastra, nel tostapane o in padella. Non usare il forno, serve al pastitsio.',
    'Strofina ogni fetta ancora calda con mezzo spicchio d’aglio crudo.',
    'Taglia i pomodori a metà e strofinali sul pane schiacciandoli, finché resta solo la buccia in mano. In alternativa grattugiali e spalma la polpa col cucchiaio.',
    'Sale grosso, un bel giro d’olio extravergine e sopra una fetta di crudo. Prepararli quando gli altri si siedono, se no il pane si ammolla.'] },
  pastitsio: { portata: 'Primo', tempo: '2 ore, di cui 45 minuti in forno a 180 °C', passi: [
    'Ragù: in una pentola larga soffriggi 2 cipolle tritate e 2 spicchi d’aglio nell’olio. Aggiungi i 500 g di carne e rosola a fuoco alto finché perde l’acqua.',
    'Unisci la passata, 1 cucchiaio di concentrato, mezzo cucchiaino abbondante di cannella, mezzo bicchiere d’acqua, sale e pepe. Cuoci 40 minuti a fuoco basso, deve restare denso.',
    'Besciamella: sciogli 75 g di burro, aggiungi 75 g di farina e mescola 1 minuto. Versa 750 ml di latte caldo a filo con la frusta e cuoci finché si addensa. Fuori dal fuoco: noce moscata, sale, metà del formaggio e, quando è tiepida, 1 uovo sbattuto.',
    'Pasta: cuocila molto al dente (metà del tempo della confezione), scolala e condiscila con 1 uovo sbattuto, una noce di burro e un pugno di formaggio.',
    'In una vaschetta di alluminio usa e getta da 6 porzioni, imburrata: metà pasta, tutto il ragù, l’altra metà della pasta, sopra la besciamella e il formaggio rimasto.',
    'Forno a 180 °C per 40-45 minuti, finché la crosta è dorata. Fallo riposare 15 minuti prima di tagliarlo a quadrati: si può infornare mentre si mangia l’antipasto.'] },
  curry: { portata: 'Secondo', tempo: '1 ora', passi: [
    'Marinata, se avete tempo anche al mattino: 900 g di pollo a pezzi con 3 cucchiai di yogurt, 1 cucchiaio di curry e sale. Almeno 20 minuti in frigo.',
    'In una pentola larga con olio di semi rosola 2 cipolle tritate per 8-10 minuti, finché sono dorate. Aggiungi 2 spicchi d’aglio e 2 cm di zenzero grattugiati e 1 cucchiaio e mezzo di curry (più mezzo cucchiaino di curcuma): 1 minuto, mescolando.',
    'Unisci il pollo e fallo colorare 5 minuti. Poi i pelati schiacciati e una lattina e mezza di latte di cocco (600 ml). Sale e 20-25 minuti a fuoco basso col coperchio socchiuso.',
    'Riso: sciacqua 400 g di basmati finché l’acqua è chiara, cuocilo con 600 ml d’acqua e sale a fuoco minimo col coperchio, 12 minuti, poi 5 di riposo senza aprire.',
    'Assaggia il curry, aggiusta di sale e succo di limone e servi sul riso con coriandolo tritato e un cucchiaio di yogurt.'] },
  bravas: { portata: 'Antipasto', tempo: '50 minuti', passi: [
    'Sbuccia 1,5 kg di patate e tagliale a cubetti di 2-3 cm. Sciacquale, asciugale bene con un canovaccio e condiscile con olio e sale.',
    'Cuocile in padella larga con un dito d’olio, a fuoco medio-alto, girandole spesso, in due giri se non ci stanno: 20-25 minuti. Non usare il forno se l’altra squadra fa la tarte tatin o voi il pastitsio.',
    'Salsa brava: in un pentolino scalda 3 cucchiai d’olio con 2 spicchi d’aglio schiacciati, aggiungi 1 cucchiaio di pimentón e mezzo cucchiaino di peperoncino (di più se vi piace forte), poi subito 250 g di passata, un goccio d’aceto e sale. 10 minuti a fuoco basso.',
    'Alioli veloce: mescola la maionese con 1 spicchio d’aglio grattugiato, un filo d’olio e qualche goccia di limone.',
    'Servi le patate calde in un piatto grande, con sopra la salsa brava a cucchiaiate e l’alioli a parte.'] },
  gambas: { portata: 'Antipasto', tempo: '30 minuti', passi: [
    'Se i gamberi sono surgelati, mettili a scongelare in frigo dal pomeriggio. Asciugali bene con la carta da cucina e salali.',
    'Sbuccia e affetta sottile 9-10 spicchi d’aglio. Trita il prezzemolo. Taglia le baguette a fette.',
    'In una padella larga (o due) scalda un bel dito d’olio a fuoco basso con l’aglio e 2-3 peperoncini spezzati, finché l’aglio è appena dorato: non deve bruciare.',
    'Alza la fiamma, butta i gamberi in un solo strato (in due giri se non ci stanno) e cuocili 2 minuti per lato, finché sono rosa.',
    'Spegni, aggiungi prezzemolo e qualche goccia di limone e porta in tavola nella padella, ancora sfrigolante, con il pane per fare la scarpetta nell’olio.'] },
  makaronia: { portata: 'Primo', tempo: '1 ora e mezza', passi: [
    'In una pentola larga soffriggi 2 cipolle tritate e 3 spicchi d’aglio nell’olio. Aggiungi 600 g di carne e rosola a fuoco alto finché perde l’acqua.',
    'Sfuma con un bicchiere di vino rosso. Poi 500 g di passata, 1 cucchiaio di concentrato, 1 stecca di cannella (o mezzo cucchiaino abbondante in polvere), 2 chiodi di garofano, 2 foglie d’alloro, sale, pepe e mezzo bicchiere d’acqua.',
    'Cuoci 1 ora a fuoco basso, mescolando ogni tanto: deve restare denso. Alla fine togli cannella, chiodi di garofano e alloro.',
    'Cuoci gli spaghetti in acqua salata, scolali e condiscili in pentola con il burro e un pugno di pecorino.',
    'Servi con il ragù sopra e altro pecorino a parte, come fanno in Grecia.'] },
  kritharoto: { portata: 'Primo', tempo: '40 minuti', passi: [
    'Prepara 1,1 litri di brodo con il dado e tienilo caldo.',
    'In una pentola larga soffriggi nell’olio 2 cipolle tritate e 2 spicchi d’aglio, 5 minuti.',
    'Aggiungi 500 g di risoni e tostali 2 minuti mescolando. Poi 500 g di passata e 1 cucchiaio d’origano.',
    'Cuoci come un risotto, aggiungendo il brodo un mestolo alla volta e mescolando spesso, per 12-15 minuti: devono restare cremosi, non asciutti.',
    'Spegni, manteca con il burro e metà della feta sbriciolata. Servi con il resto della feta sopra, un filo d’olio e un pizzico d’origano.'] },
  butter: { portata: 'Secondo', tempo: '1 ora e un quarto', passi: [
    'Marinata, almeno 30 minuti in frigo (anche dalla mattina): 900 g di pollo a pezzi con 200 g di yogurt, 2 spicchi d’aglio e 2 cm di zenzero grattugiati, 1 cucchiaio di garam masala, 1 di paprika, 1 cucchiaino di curry e sale.',
    'In una padella larga con un filo d’olio rosola il pollo (senza troppa marinata) a fuoco alto, in due giri, finché è colorato. Mettilo da parte.',
    'Nella stessa padella sciogli 75 g di burro e rosola 2 cipolle piccole tritate 8 minuti. Aggiungi 2 spicchi d’aglio, 1 cucchiaio di garam masala e 1 di paprika: 1 minuto.',
    'Versa 500 g di passata, 1 cucchiaino di zucchero e sale. 15 minuti a fuoco basso. Rimetti il pollo e cuoci altri 15 minuti.',
    'Riso: sciacqua 400 g di basmati finché l’acqua è chiara, cuocilo con 600 ml d’acqua e sale a fuoco minimo col coperchio, 12 minuti, poi 5 di riposo senza aprire.',
    'Alla fine aggiungi 150 ml di panna e il burro rimasto (circa 50 g), assaggia, aggiusta con sale e limone e servi sul riso, con coriandolo se vi piace.'] },
  chana: { portata: 'Secondo', tempo: '45 minuti', passi: [
    'In una pentola larga con olio di semi rosola 2 cipolle tritate per 10 minuti, finché sono dorate.',
    'Aggiungi 3 spicchi d’aglio e 3 cm di zenzero grattugiati, 1 cucchiaino e mezzo di cumino, 1 di curcuma, mezzo di peperoncino: 1 minuto, mescolando.',
    'Unisci una lattina e mezza di pelati schiacciati e cuoci 10 minuti. Poi le 4 lattine di ceci scolati e sciacquati, un bicchiere d’acqua e sale: 20 minuti a fuoco basso, schiacciando qualche cece col cucchiaio per addensare.',
    'Riso: sciacqua 400 g di basmati finché l’acqua è chiara, cuocilo con 600 ml d’acqua e sale a fuoco minimo col coperchio, 12 minuti, poi 5 di riposo senza aprire.',
    'Alla fine 1 cucchiaio di garam masala e il succo di mezzo limone. Servi sul riso con coriandolo tritato e un cucchiaio di yogurt.'] },
  mousse: { portata: 'Dolce', tempo: '30 minuti, più almeno 3 ore in frigo', passi: [
    'Va fatta per prima, appena si entra in cucina, così ha il tempo di rassodarsi. Servono uova freschissime, perché restano crude.',
    'Sciogli 225 g di cioccolato con 25 g di burro, a bagnomaria o nel microonde a colpi di 30 secondi. Lascialo intiepidire.',
    'Separa 5 uova. Unisci i tuorli al cioccolato uno alla volta, mescolando.',
    'Monta gli albumi con un pizzico di sale; quando sono spumosi aggiungi 45 g di zucchero e continua finché sono ben fermi.',
    'Unisci un terzo degli albumi al cioccolato mescolando deciso, poi il resto piano, dal basso verso l’alto, per non smontarli.',
    'Versa in 6 bicchierini o in una ciotola grande e metti in frigo almeno 3 ore. Decora con lamponi o scaglie di cioccolato.'] },
  tatin: { portata: 'Dolce', tempo: '1 ora e un quarto, di cui 30 minuti in forno a 190 °C', passi: [
    'Il forno è uno solo: se l’altra squadra fa il pastitsio, accordatevi. La tatin si può cuocere prima delle 19 e servire tiepida, oppure dopo che il pastitsio è uscito.',
    'Sbuccia 6-7 mele, tagliale in quarti, togli il torsolo e bagnale con un po’ di limone.',
    'Caramello: in una teglia tonda da 24-26 cm che possa andare sul fuoco (oppure in una padella, poi versalo nella teglia) sciogli 150 g di zucchero a fuoco medio senza mescolare, finché è color nocciola. Aggiungi 75 g di burro a pezzi e mescola.',
    'Sistema i quarti di mela in piedi, stretti, sopra il caramello. Cuoci 10 minuti sul fuoco, finché le mele iniziano ad ammorbidirsi. Spolvera di cannella se vi piace.',
    'Copri con la sfoglia, rimbocca i bordi dentro la teglia e bucherellala. Forno a 190 °C per 25-30 minuti, finché è dorata.',
    'Lasciala riposare 5 minuti, poi rovesciala su un piatto grande con un colpo deciso (attenzione al caramello bollente). Servila tiepida con gelato o panna.'] },
  crepes: { portata: 'Dolce', tempo: '1 ora, più 30 minuti di riposo dell’impasto', passi: [
    'Impasto, almeno mezz’ora prima: sbatti 3 uova con 260 g di farina, poi aggiungi 520 ml di latte a filo sbattendo finché è liscio. Unisci 1 cucchiaio e mezzo di zucchero, un pizzico di sale e 25 g di burro fuso. In frigo per 30 minuti.',
    'Scalda bene una padella antiaderente da 24 cm e ungila con un velo di burro, passato con la carta da cucina.',
    'Versa un mestolino d’impasto e ruota subito la padella per coprire il fondo.',
    'Dopo circa un minuto, quando i bordi si staccano, girala e cuoci 30 secondi dall’altra parte. Impilale su un piatto coperto: ne vengono circa 13.',
    'Farcisci al momento: crema spalmabile, oppure zucchero e succo di limone. Piega in quattro e servi.'] }
};
