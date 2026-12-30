// Dati fissi e funzioni pure (niente rete, niente pagina): testabili da sole.

export const MENUS = [
  { id: 'antipasto-primo', country: 'Spagna e Grecia', course: 'Antipasto e primo', dish: 'Un antipasto spagnolo e un primo greco: li scegliete voi tra tre proposte ciascuno' },
  { id: 'secondo-dolce',   country: 'India e Francia', course: 'Secondo e dolce',   dish: 'Un secondo indiano e un dolce francese: li scegliete voi tra le proposte' }
];

// Le 4 portate: ogni squadra, dopo il sorteggio, sceglie un piatto per ciascuna delle sue due portate.
export const PORTATE = [
  { id: 'antipasto', menu: 'antipasto-primo', label: 'Antipasto', country: 'Spagna' },
  { id: 'primo',     menu: 'antipasto-primo', label: 'Primo',     country: 'Grecia' },
  { id: 'secondo',   menu: 'secondo-dolce',   label: 'Secondo',   country: 'India' },
  { id: 'dolce',     menu: 'secondo-dolce',   label: 'Dolce',     country: 'Francia' }
];

// Un solo forno in casa: lo usano solo kritharaki, tarte tatin e macarons (forno: true).
export const DISHES = [
  { id: 'pancontomate', menu: 'antipasto-primo', slot: 'antipasto', country: 'Spagna', label: 'Pan con tomate e jamón', desc: 'Pane tostato strofinato con aglio e pomodoro, olio e prosciutto crudo. Il più veloce: 20 minuti.' },
  { id: 'bravas',       menu: 'antipasto-primo', slot: 'antipasto', country: 'Spagna', label: 'Patatas bravas con alioli', desc: 'Patate a cubetti croccanti con salsa piccante al pimentón e maionese all’aglio. In padella.' },
  { id: 'gambas',       menu: 'antipasto-primo', slot: 'antipasto', country: 'Spagna', label: 'Gambas al ajillo', desc: 'Gamberi in padella con tanto aglio, olio e peperoncino, da tirare su col pane. 30 minuti.' },
  { id: 'kritharoto',   menu: 'antipasto-primo', slot: 'primo', country: 'Grecia', label: 'Kritharaki al forno con feta, pomodorini e olive', forno: true, desc: 'Risoni cotti in teglia con pomodorini, cipolla rossa, olive Kalamata e un panetto intero di feta al centro, che diventa cremosa e si mescola davanti a tutti. 50 minuti, usa il forno.' },
  { id: 'curry',        menu: 'secondo-dolce', slot: 'secondo', country: 'India',  label: 'Pollo al curry con riso basmati', desc: 'Pollo al curry con latte di cocco, servito sul riso basmati. Delicato, 1 ora.' },
  { id: 'butter',       menu: 'secondo-dolce', slot: 'secondo', country: 'India',  label: 'Butter chicken con riso basmati', desc: 'Pollo marinato nello yogurt in salsa di pomodoro, burro e panna. Il più famoso, 1 ora e un quarto.' },
  { id: 'chana',        menu: 'secondo-dolce', slot: 'secondo', country: 'India',  label: 'Chana masala con riso basmati', desc: 'Ceci in salsa di pomodoro speziata, vegetariano. Il più semplice, 45 minuti.' },
  { id: 'crepes',       menu: 'secondo-dolce', slot: 'dolce', country: 'Francia', label: 'Crêpes', desc: 'Con crema spalmabile o zucchero e limone, fatte al momento. 1 ora più mezz’ora di riposo.' },
  { id: 'mousse',       menu: 'secondo-dolce', slot: 'dolce', country: 'Francia', label: 'Mousse au chocolat', desc: 'Solo cioccolato fondente, uova e zucchero. 30 minuti di lavoro, ma almeno 3 ore in frigo: va fatta per prima.' },
  { id: 'tatin',        menu: 'secondo-dolce', slot: 'dolce', country: 'Francia', label: 'Tarte tatin', forno: true, desc: 'Torta di mele caramellate rovesciata, con la pasta sfoglia. Usa il forno per 30 minuti.' },
  { id: 'macarons',     menu: 'secondo-dolce', slot: 'dolce', country: 'Francia', label: 'Macarons al cioccolato bianco', forno: true, desc: 'Gusci di mandorle con ganache al cioccolato bianco, 24 pezzi. Si fanno nel primo pomeriggio: farciti, devono stare 6 ore in frigo.' }
];
export const dishById = id => DISHES.find(d => d.id === id);
// Piatti scelti (scelte = { antipasto: id, ... }); con una portata non ancora scelta restano tutte le proposte di quella portata.
export const chosenDishes = (scelte = {}) => PORTATE.flatMap(p => scelte[p.id] && dishById(scelte[p.id]) ? [dishById(scelte[p.id])] : DISHES.filter(d => d.slot === p.id));

// Spesa alla Metro per ogni piatto, dosi per 6 porzioni (in 8 dopo il pranzo: porzioni più piccole).
export const SPESA = {
  pancontomate: [['Mini baguette METRO Chef, 6 x 140 g', '1 conf. (3,39 € + IVA)'], ['Pomodoro ciliegino IGP, vassoio 300 g', '1 (2,59 € + IVA): in tutto 3 vassoi, 2 sono per i kritharaki'], ['Aglio', 'dalla spesa comune (Eurospin)'], ['Olio extravergine', 'dalla spesa comune'], ['Sale grosso', 'da casa']],
  bravas: [['Patate, rete 2 kg', '1 (2,89 € + IVA)'], ['Paprika affumicata (pimentón) o dolce', 'da casa: alla Metro non c’è'], ['Peperoncino in polvere', 'da casa'], ['Passata METRO Chef, brik 1 kg', '1 (1,25 € + IVA)'], ['Maionese METRO Chef classica, squeeze 875 ml', '1 (3,59 € + IVA)'], ['Aceto di vino bianco aro 1 l', '1 (0,87 € + IVA), o da casa'], ['Limoni di Siracusa IGP, rete 1 kg', '1 (2,29 € + IVA)'], ['Aglio', 'dalla spesa comune (Eurospin)'], ['Olio extravergine', 'dalla spesa comune']],
  gambas: [['Gamberi argentini sgusciati e devenati 10/30 surgelati 1 kg', '1 (15,29 € + IVA): ne servono 750 g'], ['Aglio e peperoncino', 'dalla spesa comune (Eurospin)'], ['Prezzemolo, vassoio 30 g', '1 (1,29 € + IVA), o quello di Marco'], ['Limoni di Siracusa IGP, rete 1 kg', '1 (2,29 € + IVA)'], ['Mini baguette METRO Chef, 6 x 140 g', '1 conf. (3,39 € + IVA)'], ['Olio extravergine', 'dalla spesa comune']],
  kritharoto: [['Risoni Barilla n.26 500 g', '1 (0,89 € + IVA)'], ['Feta a panetto', '400 g: sul sito c’è solo a cubetti, si cerca al banco; altrimenti 3 OLYMPUS Feta a cubetti 150 g (2,99 € + IVA l’una)'], ['Pomodoro ciliegino IGP, vassoio 300 g', '2 (2,59 € + IVA l’uno)'], ['Cipolle rosse di Medicina, rete 1 kg', '1 (1,59 € + IVA): ne serve una'], ['Olive nere denocciolate', '150 g, dalla spesa comune (vasetto VARIAGUSTO 350 g da Eurospin)'], ['Origano METRO Chef frantumato 115 g', '1 (4,39 € + IVA), o da casa'], ['Dado vegetale', '1 dado: da casa (alla Metro scatola da 60, 7,25 €)'], ['Olio extravergine', 'dalla spesa comune'], ['Vaschetta di alluminio da 6 porzioni', 'dalla spesa comune']],
  curry: [['Sovracosce di pollo disossate DEL CAMPO, 1,3 kg circa', '1 (6,10 €/kg + IVA)'], ['Riso basmati PRINCIPE 1 kg', '1 (4,55 € + IVA)'], ['Latte di cocco SAVE 400 ml', '2 (2,05 € + IVA l’uno)'], ['Pomodori pelati MUTTI 800 g', '1 (2,09 € + IVA)'], ['Curry in polvere CANNAMELA 400 g', '1 (6,58 € + IVA), o da casa'], ['Cipolle rosse di Medicina, rete 1 kg', '1 (1,59 € + IVA)'], ['Aglio', 'dalla spesa comune (Eurospin)'], ['Zenzero fresco', '1 radice, reparto frutta e verdura (4,39 €/kg + IVA)'], ['Coriandolo fresco, vassoio 30 g', '1 (1,29 € + IVA)'], ['Yogurt bianco VIPITENO 2 x 125 g', '1 (0,85 € + IVA)'], ['Limoni di Siracusa IGP, rete 1 kg', '1 (2,29 € + IVA)'], ['Olio di semi di girasole aro 1 l', '1 (1,89 € + IVA)']],
  butter: [['Sovracosce di pollo disossate DEL CAMPO, 1,3 kg circa', '1 (6,10 €/kg + IVA)'], ['Riso basmati PRINCIPE 1 kg', '1 (4,55 € + IVA)'], ['Yogurt bianco intero VIPITENO 500 g', '1 (1,89 € + IVA)'], ['Garam masala', 'da casa o supermercato: alla Metro non c’è'], ['Curry in polvere CANNAMELA 400 g', '1 (6,58 € + IVA), o da casa'], ['Paprika dolce', 'da casa: alla Metro non c’è'], ['Aglio', 'dalla spesa comune (Eurospin)'], ['Zenzero fresco', '1 radice, reparto frutta e verdura (4,39 €/kg + IVA)'], ['Cipolle rosse di Medicina, rete 1 kg', '1 (1,59 € + IVA)'], ['Passata METRO Chef, brik 1 kg', '1 (1,25 € + IVA)'], ['Burro', '125 g, dalla spesa comune'], ['Panna da cucina sterilgarda 200 ml', '1 (1,04 € + IVA)'], ['Zucchero', 'da casa'], ['Limoni di Siracusa IGP, rete 1 kg', '1 (2,29 € + IVA)'], ['Coriandolo fresco, vassoio 30 g', '1 (1,29 € + IVA), facoltativo'], ['Olio di semi di girasole aro 1 l', '1 (1,89 € + IVA)']],
  chana: [['Ceci aro, latta 400 g', '4 (0,69 € + IVA l’una)'], ['Riso basmati PRINCIPE 1 kg', '1 (4,55 € + IVA)'], ['Pomodori pelati MUTTI 800 g', '1 (2,09 € + IVA)'], ['Cipolle rosse di Medicina, rete 1 kg', '1 (1,59 € + IVA)'], ['Aglio', 'dalla spesa comune (Eurospin)'], ['Zenzero fresco', '1 radice, reparto frutta e verdura (4,39 €/kg + IVA)'], ['Garam masala', 'da casa o supermercato: alla Metro non c’è'], ['Cumino', 'da casa (alla Metro solo busta da 1 kg, 16,49 €)'], ['Curcuma', 'da casa (alla Metro barattolo da 420 g, 6,69 €)'], ['Peperoncino in polvere', 'da casa'], ['Limoni di Siracusa IGP, rete 1 kg', '1 (2,29 € + IVA)'], ['Coriandolo fresco, vassoio 30 g', '1 (1,29 € + IVA)'], ['Yogurt bianco VIPITENO 2 x 125 g', '1 (0,85 € + IVA), per servire'], ['Olio di semi di girasole aro 1 l', '1 (1,89 € + IVA)']],
  crepes: [['Uova L’uovo del Podere, 6 pezzi', '1 (1,89 € + IVA): ne servono 3'], ['Farina 00', '260 g, dalla spesa comune'], ['Latte', '520 ml, dalla spesa comune'], ['Burro', 'qualche noce, dalla spesa comune'], ['Zucchero', 'da casa'], ['Crema spalmabile nutella, vaso 750 g', '1 (6,05 € + IVA)'], ['Limoni di Siracusa IGP, rete 1 kg', '1 (2,29 € + IVA)']],
  mousse: [['Cioccolato fondente', '225 g: alla Metro solo da 800 g in su (gocce METRO Chef 800 g, 10,09 € + IVA), meglio 2-3 tavolette al supermercato'], ['Uova L’uovo del Podere, 6 pezzi', '1 (1,89 € + IVA): ne servono 5, freschissime'], ['Zucchero', 'da casa'], ['Burro', '25 g, dalla spesa comune']],
  tatin: [['Mele Golden Val di Non DOP, minicollo 2,3 kg', '1 (6,15 € + IVA): ne servono 6-7'], ['Zucchero', 'da casa'], ['Burro', '75 g, dalla spesa comune'], ['Pasta sfoglia rotonda aro 230 g', '1 (1,09 € + IVA)'], ['Cannella in polvere', 'da casa, facoltativa'], ['Limoni di Siracusa IGP, rete 1 kg', '1 (2,29 € + IVA)'], ['Gelato alla vaniglia G7 1,1 kg', '1 (6,99 € + IVA)']],
  // macarons: disponibilità e prezzi alla Metro non verificati. Le quantità bastano anche per la ricetta base di GialloZafferano
  macarons: [['Farina di mandorle finissima', '125 g (prendine 200). Se non c’è: mandorle pelate da frullare con lo zucchero a velo'], ['Zucchero a velo', '125 g (1 busta)'], ['Cioccolato bianco', '180 g (2 tavolette da 100 g)'], ['Panna fresca liquida', '90 ml (1 da 200 ml)'], ['Uova L’uovo del Podere, 6 pezzi', '1 (1,89 € + IVA): servono 2 albumi, 3 se ne rompete uno'], ['Zucchero semolato', '50 g, dalla spesa comune'], ['Burro', '12 g, dalla spesa comune'], ['Vanillina o bacca di vaniglia', '1, facoltativa'], ['Colorante alimentare in gel o polvere', '1, facoltativo (non liquido)'], ['Carta forno', '1 rotolo'], ['Sac à poche usa e getta', '1 conf., oppure sacchetti da freezer con l’angolo tagliato']]
};

// Spesa comune alla Metro il 30 mattina, prima del sorteggio (da lista-spesa-isola-30-12.md). Spunte condivise tra tutti i telefoni.
// L'ultimo valore di ogni voce è la sua chiave fissa per le spunte: non cambiarla e non riusarla. A una voce nuova dai una chiave nuova (es. 'n-burro').
export const COMUNE = [{"gruppo": "Freschi e surgelati", "voci": [["JUBATTI Macinato misto (bovino/suino) sottovuoto 1 kg circa", "2 conf. (9,99 €/kg + IVA)", "C31 ragù delle lasagne", "c0-0"], ["METRO Chef Prosciutto di Parma DOP affettato 250 g", "2 (9,99 € + IVA l'una)", "P31 piadine", "c0-1"], ["METRO CHEF Prosciutto cotto scelto affettato 250 g", "2 (4,25 € + IVA l'una)", "P31 piadine", "c0-2"], ["METRO Chef Stracchino 1 kg circa", "1 (7,45 €/kg + IVA)", "P31 piadine", "c0-3"], ["METRO Chef Grana padano DOP grattugiato 500 g", "1 (7,14 € + IVA)", "C31 lasagne", "c0-4"], ["METRO Chef Mascarpone 500 g", "2 (4,09 € + IVA l'uno)", "C31 tiramisù", "c0-5"], ["METRO Chef Latte intero UHT 1 l", "3 (1,00 € + IVA l'uno): il quarto litro c'è già", "C31 besciamella (2 l), colazioni, crêpes se scelte", "c0-6"], ["METRO Chef Vongole Pacifico chiare con guscio precotte surgelate 1 kg", "2 (2,99 € + IVA l'una)", "P1 spaghetti alle vongole", "c0-7"], ["METRO Chef Mix per soffritto tritato surgelato 1 kg", "1 (2,79 € + IVA)", "C31 ragù (ne servono circa 600 g)", "c0-8"], ["BELGRAVIA Insalata mista 1 busta 1 kg", "1 (4,19 € + IVA)", "P31 e P1", "c0-9"], ["METRO Chef Uova allevate a terra M, 10 pezzi", "1 conf. (3,09 € + IVA)", "C31 tiramisù (ne servono 6)", "c0-10"]]}, {"gruppo": "Frutta, verdura, dispensa", "voci": [["Mandarini Nadorcot, cassa 5 kg circa", "1 (2,99 €/kg + IVA)", "frutta", "c1-0"], ["Mele Royal Gala METRO CHEF, minicollo 2,3 kg circa", "1 (2,15 €/kg + IVA)", "frutta", "c1-1"], ["Piadine, pacco da 18 (sul sito Metro di Genova non compare: si cerca in negozio)", "1", "P31", "c1-2"], ["PIADINA SNACK Piadina classica, secchiello 1 kg", "1 (12,95 € + IVA)", "aperitivi", "c1-3"], ["AMICA Patatine classiche 500 g", "3 (4,25 € + IVA l'una)", "aperitivi", "c1-4"], ["METRO Chef Tortilla chips mild (nachos) 750 g", "2 (3,99 € + IVA l'una)", "aperitivi", "c1-5"], ["METRO Chef Salsa Dip al pomodoro mild, vaso 1 kg", "1 (4,49 € + IVA)", "aperitivi, con i nachos", "c1-6"], ["METRO Chef Pasta sfoglia per lasagne 1 kg", "1 (2,99 € + IVA)", "C31 lasagne", "c1-7"], ["METRO Chef Passata di pomodoro, brik 1 kg", "3 (1,25 € + IVA l'una)", "C31 ragù", "c1-8"], ["Barilla Farina di grano tenero tipo 00 1 kg", "1 (1,17 € + IVA)", "C31 besciamella", "c1-9"], ["BONOMI Savoiardi 400 g", "1 (2,25 € + IVA)", "C31 tiramisù", "c1-10"], ["Barilla Spaghetti n.5 500 g", "2 (0,86 € + IVA l'uno)", "P1", "c1-11"], ["METRO Chef Olio extravergine di oliva UE 1 l", "1 (6,29 € + IVA)", "tutto", "c1-12"], ["TEDESCO Biscotti frollini 1 kg", "1 (2,39 € + IVA)", "colazioni", "c1-13"], ["Pfanner Succo di frutta, brik 1 l", "3 (1,72 € + IVA l'uno)", "colazioni", "c1-14"]]}, {"gruppo": "Da Eurospin o da casa (alla Metro solo formati da ristorante)", "voci": [["Cacao amaro DOLCIANDO 250 g", "1 (3,49 €, Eurospin)", "C31 tiramisù", "c2-0"], ["Noce moscata in polvere DON JEREZ 45 g", "1 (0,89 €, Eurospin)", "C31 besciamella", "c2-1"], ["Peperoncini interi essiccati DON JEREZ 18 g", "1 (0,99 €, Eurospin)", "P1, C31", "c2-2"], ["Olive nere denocciolate VARIAGUSTO 350 g", "1 (0,99 €, Eurospin)", "C30 kritharaki", "c2-3"], ["Aglio bianco 200 g", "1 (1,49 €, Eurospin)", "P1, C31", "c2-4"], ["Vino bianco in brick 1 l", "1 (1,09 €, Eurospin)", "P1 vongole", "c2-5"], ["Burro PASCOLI ITALIANI 250 g", "1 (1,79 € in offerta, Eurospin) + 250 g di Marco", "C31 besciamella, cena dei mondi", "c2-6"], ["Lenticchie DELIZIE DAL SOLE, latta 400 g", "1 (0,49 €, Eurospin)", "C31", "c2-7"], ["Cotechino Modena IGP LA BOTTEGA DEL GUSTO 500 g", "1 (2,99 € in offerta, Eurospin)", "C31", "c2-8"], ["Prezzemolo", "1 mazzo", "P1: lo porta Marco", "c2-9"], ["Zucchero", "1 kg", "C31 tiramisù, caffè: da casa", "c2-10"], ["Sale fino e sale grosso", "1 + 1", "tutto: da casa", "c2-11"], ["Gin e Aperol 1 l", "avanzati da altre feste", "spritz e gin tonic", "c2-12"], ["Pastiglie lavastoviglie", "10", "le porta Marco", "c2-13"]]}, {"gruppo": "Bevande e casa", "voci": [["Spumante", "4 bottiglie", "Vedi extra facoltativi", "c3-0"], ["VALMARONE Prosecco DOC extra dry 75 cl (il più economico)", "1 cartone da 6 bottiglie (2,99 € + IVA a bottiglia, circa 22 € il cartone con IVA)", "Spritz: 4 bottiglie per i 2 l di aperitivo (Mazzolini + Aperol avanzato), 2 di scorta", "c3-1"], ["MAZZOLINI Aperitivo 11° 1 l", "1 bottiglia (5,65 € + IVA)", "Al posto dell'Aperol, per circa 16 spritz", "c3-2"], ["Soda o seltz", "1 l", "Spritz", "c3-3"], ["CAMATTI Amaro 20° 70 cl", "4 bottiglie (10,99 € + IVA l'una)", "Una serve anche per il giallo (il bicchierino di Ottavio)", "c3-4"], ["COCA COLA ZERO 1,5 l", "1 cassa da 6 bottiglie (1,34 € + IVA a bottiglia)", "", "c3-5"], ["SAN BENEDETTO Limonata 1,5 l", "2 bottiglie: alla Metro è a cartoni da 6 (0,57 € + IVA a bottiglia)", "Al posto della Schweppes limone", "c3-6"], ["RIOBA Acqua tonica 1 l", "3 bottiglie: alla Metro è a cartoni da 6 (4,14 € + IVA il cartone)", "Per il gin avanzato da altre feste", "c3-7"], ["CUKI Sacchetti per cubetti di ghiaccio, 70 pezzi", "1 conf. (6,30 € + IVA)", "Al posto del ghiaccio: si riempiono il 30 sera, freezer permettendo", "c3-8"], ["TUSCANY Maxi rotoli asciugatutto (scottex), conf. 6 rotoli", "1 conf. (4,79 € + IVA)", "Al posto di tovaglioli; piatti e bicchieri ci sono in casa", "c3-9"], ["CUKI Vaschette in alluminio R86G (6 porzioni), 10 pezzi", "1 conf. (6,69 € + IVA)", "2 per le lasagne del 31, 1 per i kritharaki al forno del 30, il resto di scorta; sono senza coperchio", "c3-10"], ["Carta igienica", "8 rotoli", "", "c3-11"], ["Sacchi immondizia", "per la differenziata", "Chiedi al padrone di casa come si divide", "c3-12"]]}];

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
    ['10:15', 'Partenza per la degustazione di vino delle 11 (circa 40 minuti di macchina, posto da definire)'],
    ['13:30', 'Pranzo a casa: piadine con crudo, cotto, stracchino e insalata'],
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

// Ricette per 6 porzioni (si mangia in 8, dopo il pranzo): ogni piatto è una delle proposte per le 4 portate della cena. Un solo forno: lo usano solo kritharaki e tarte tatin.
export const RICETTE = {
  pancontomate: { portata: 'Antipasto', tempo: '20 minuti', passi: [
    'Taglia il pane a fette di un dito e tostale: sulla piastra, nel tostapane o in padella. Non usare il forno, serve ai kritharaki.',
    'Strofina ogni fetta ancora calda con mezzo spicchio d’aglio crudo.',
    'Taglia i pomodorini a metà e strofinali sul pane schiacciandoli, 2 per fetta, finché resta solo la buccia in mano. In alternativa schiacciali con la forchetta in una ciotola con un pizzico di sale e spalma la polpa col cucchiaio.',
    'Sale grosso, un bel giro d’olio extravergine e sopra una fetta di crudo. Prepararli quando gli altri si siedono, se no il pane si ammolla.'] },
  curry: { portata: 'Secondo', tempo: '1 ora', passi: [
    'Marinata, se avete tempo anche al mattino: 900 g di pollo a pezzi con 3 cucchiai di yogurt, 1 cucchiaio di curry e sale. Almeno 20 minuti in frigo.',
    'In una pentola larga con olio di semi rosola 2 cipolle tritate per 8-10 minuti, finché sono dorate. Aggiungi 2 spicchi d’aglio e 2 cm di zenzero grattugiati e 1 cucchiaio e mezzo di curry (più mezzo cucchiaino di curcuma): 1 minuto, mescolando.',
    'Unisci il pollo e fallo colorare 5 minuti. Poi i pelati schiacciati e una lattina e mezza di latte di cocco (600 ml). Sale e 20-25 minuti a fuoco basso col coperchio socchiuso.',
    'Riso: sciacqua 400 g di basmati finché l’acqua è chiara, cuocilo con 600 ml d’acqua e sale a fuoco minimo col coperchio, 12 minuti, poi 5 di riposo senza aprire.',
    'Assaggia il curry, aggiusta di sale e succo di limone e servi sul riso con coriandolo tritato e un cucchiaio di yogurt.'] },
  bravas: { portata: 'Antipasto', tempo: '50 minuti', passi: [
    'Sbuccia 1,5 kg di patate e tagliale a cubetti di 2-3 cm. Sciacquale, asciugale bene con un canovaccio e condiscile con olio e sale.',
    'Cuocile in padella larga con un dito d’olio, a fuoco medio-alto, girandole spesso, in due giri se non ci stanno: 20-25 minuti. Non usare il forno se l’altra squadra fa la tarte tatin o voi i kritharaki.',
    'Salsa brava: in un pentolino scalda 3 cucchiai d’olio con 2 spicchi d’aglio schiacciati, aggiungi 1 cucchiaio di pimentón e mezzo cucchiaino di peperoncino (di più se vi piace forte), poi subito 250 g di passata, un goccio d’aceto e sale. 10 minuti a fuoco basso.',
    'Alioli veloce: mescola la maionese con 1 spicchio d’aglio grattugiato, un filo d’olio e qualche goccia di limone.',
    'Servi le patate calde in un piatto grande, con sopra la salsa brava a cucchiaiate e l’alioli a parte.'] },
  gambas: { portata: 'Antipasto', tempo: '30 minuti', passi: [
    'Se i gamberi sono surgelati, mettili a scongelare in frigo dal pomeriggio. Asciugali bene con la carta da cucina e salali.',
    'Sbuccia e affetta sottile 9-10 spicchi d’aglio. Trita il prezzemolo. Taglia le baguette a fette.',
    'In una padella larga (o due) scalda un bel dito d’olio a fuoco basso con l’aglio e 2-3 peperoncini spezzati, finché l’aglio è appena dorato: non deve bruciare.',
    'Alza la fiamma, butta i gamberi in un solo strato (in due giri se non ci stanno) e cuocili 2 minuti per lato, finché sono rosa.',
    'Spegni, aggiungi prezzemolo e qualche goccia di limone e porta in tavola nella padella, ancora sfrigolante, con il pane per fare la scarpetta nell’olio.'] },
  kritharoto: { portata: 'Primo', tempo: '50 minuti, di cui 40 in forno a 200 °C', passi: [
    'Accendi il forno a 200 °C. Prepara 1 litro di brodo con il dado e tienilo caldo.',
    'Nella vaschetta di alluminio metti 500 g di pomodorini tagliati a metà, la cipolla rossa a spicchi sottili, 150 g di olive, 2 cucchiai d’origano, sale, pepe e 4 cucchiai d’olio. Mescola.',
    'Metti i 2 panetti di feta interi al centro, con un filo d’olio e un pizzico d’origano sopra. Inforna per 15 minuti.',
    'Togli dal forno, versa i 500 g di risoni intorno alla feta (non sopra) e il brodo bollente. Mescola piano solo la pasta e rimetti in forno.',
    'Cuoci altri 20-25 minuti, girando la pasta una volta a metà, finché ha assorbito quasi tutto il liquido. Se si asciuga troppo, un mestolo d’acqua calda.',
    'Porta la vaschetta in tavola e rompi la feta mescolandola alla pasta davanti a tutti: deve venire cremosa.'] },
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
    'Il forno è uno solo: l’altra squadra ci fa i kritharaki, accordatevi. La tatin si può cuocere prima delle 19 e servire tiepida, oppure dopo che i kritharaki sono usciti.',
    'Sbuccia 6-7 mele, tagliale in quarti, togli il torsolo e bagnale con un po’ di limone.',
    'Caramello: in una teglia tonda da 24-26 cm che possa andare sul fuoco (oppure in una padella, poi versalo nella teglia) sciogli 150 g di zucchero a fuoco medio senza mescolare, finché è color nocciola. Aggiungi 75 g di burro a pezzi e mescola.',
    'Sistema i quarti di mela in piedi, stretti, sopra il caramello. Cuoci 10 minuti sul fuoco, finché le mele iniziano ad ammorbidirsi. Spolvera di cannella se vi piace.',
    'Copri con la sfoglia, rimbocca i bordi dentro la teglia e bucherellala. Forno a 190 °C per 25-30 minuti, finché è dorata.',
    'Lasciala riposare 5 minuti, poi rovesciala su un piatto grande con un colpo deciso (attenzione al caramello bollente). Servila tiepida con gelato o panna.'] },
  // gusci: blog.giallozafferano.it/ifornellidirosa/macarons-facili-e-veloci (meringa senza termometro); ganache e riposo: ricette.giallozafferano.it/Macarons.html
  macarons: { portata: 'Dolce', tempo: '2 ore e mezza, più 6 ore in frigo', passi: [
    'Si comincia appena tornati dal pranzo, non alle 17:30: per mangiarli alle 22 vanno farciti e in frigo entro le 16. Così il forno è libero anche per i kritharaki.',
    'Ganache, per prima: trita 180 g di cioccolato bianco. Scalda 90 ml di panna (con la vaniglia, se c’è) finché sta per bollire, versala sul cioccolato in tre volte mescolando, poi unisci 12 g di burro morbido. Pellicola a contatto e in frigo, finché è densa.',
    'Frulla insieme 100 g di farina di mandorle e 120 g di zucchero a velo, pochi secondi, poi setaccia due volte.',
    'Monta 2 albumi a temperatura ambiente (circa 70 g) con un pizzico di sale. Aggiungi 50 g di zucchero semolato in tre volte e continua finché la meringa è lucida e ferma. Il colorante va messo adesso.',
    'Unisci le polveri con la spatola, dal basso verso l’alto. Poi schiaccia l’impasto contro la ciotola finché è liscio e cade dalla spatola a nastro, lento. Fermati lì: se diventa liquido i gusci si allargano.',
    'Con la sac à poche fai 48 dischetti da 3-4 cm sulla carta forno, distanziati. Batti la teglia sul tavolo per togliere le bolle.',
    'Lasciali asciugare almeno 30 minuti, finché toccandoli non si appiccicano al dito. Non saltare questo passaggio, se no si crepano.',
    'Forno statico già caldo a 150 °C, 15 minuti, una teglia alla volta. Falli raffreddare del tutto prima di staccarli.',
    'Farcisci metà dei gusci con la ganache e chiudili con gli altri. In frigo, coperti, almeno 6 ore. Vengono circa 24 macarons, 4 a testa per 6.'] },
  crepes: { portata: 'Dolce', tempo: '1 ora, più 30 minuti di riposo dell’impasto', passi: [
    'Impasto, almeno mezz’ora prima: sbatti 3 uova con 260 g di farina, poi aggiungi 520 ml di latte a filo sbattendo finché è liscio. Unisci 1 cucchiaio e mezzo di zucchero, un pizzico di sale e 25 g di burro fuso. In frigo per 30 minuti.',
    'Scalda bene una padella antiaderente da 24 cm e ungila con un velo di burro, passato con la carta da cucina.',
    'Versa un mestolino d’impasto e ruota subito la padella per coprire il fondo.',
    'Dopo circa un minuto, quando i bordi si staccano, girala e cuoci 30 secondi dall’altra parte. Impilale su un piatto coperto: ne vengono circa 13.',
    'Farcisci al momento: crema spalmabile, oppure zucchero e succo di limone. Piega in quattro e servi.'] }
};
