/* Dati del percorso. Coordinate [latitudine, longitudine].
   k: can = luogo dei Vangeli canonici · apo = solo apocrifi o tradizione · hist = fonte storica
   p: priorità (1 = sempre visibile, 4 = solo con molto zoom) · lp: posizione etichetta (r l t b) */

const PHASES = {
  nat: 'Annuncio e Natività',
  esi: 'Magi, esilio e ritorno',
  naz: 'Gli anni nascosti',
  min: 'Il ministero',
  pas: 'La Passione',
  ris: 'Risurrezione e Ascensione'
};

const STATIONS = {
  /* ---- mappa principale ---- */
  nazareth:   { map: 'main', n: 'Nazareth', la: 32.700, lo: 35.300, k: 'can', p: 1, lp: 'l' },
  ainkarem:   { map: 'main', n: 'Ain Karem', la: 31.7655, lo: 35.1635, k: 'can', p: 3, lp: 'l' },
  bethlehem:  { map: 'main', n: 'Betlemme', la: 31.704, lo: 35.207, k: 'can', p: 1, lp: 'l' },
  shepherds:  { map: 'main', n: 'Campo dei Pastori', la: 31.7055, lo: 35.2270, k: 'can', p: 3, lp: 'b' },
  rachel:     { map: 'main', n: 'Tomba di Rachele', la: 31.7189, lo: 35.2024, k: 'can', p: 4, lp: 'l' },
  herodium:   { map: 'main', n: 'Herodion', la: 31.6657, lo: 35.2411, k: 'hist', p: 3, lp: 'b' },
  jerusalem:  { map: 'main', n: 'Gerusalemme', la: 31.778, lo: 35.235, k: 'can', p: 1, lp: 'r' },
  bethany:    { map: 'main', n: 'Betania', la: 31.771, lo: 35.263, k: 'can', p: 3, lp: 'r' },
  jericho:    { map: 'main', n: 'Gerico', la: 31.857, lo: 35.444, k: 'can', p: 2, lp: 'r' },
  bethanyjordan: { map: 'main', n: 'Betania oltre il Giordano', la: 31.837, lo: 35.552, k: 'can', p: 3, lp: 'r' },
  temptation: { map: 'main', n: 'Deserto di Giuda', la: 31.880, lo: 35.430, k: 'can', p: 3, lp: 'l' },
  beeroth:    { map: 'main', n: 'Beeroth (al-Bireh)', la: 31.91, lo: 35.21, k: 'apo', p: 3, lp: 'l' },
  ephraim:    { map: 'main', n: 'Efraim', la: 31.953, lo: 35.300, k: 'can', p: 3, lp: 'r' },
  sychar:     { map: 'main', n: 'Sicar (pozzo di Giacobbe)', la: 32.213, lo: 35.285, k: 'can', p: 2, lp: 'r' },
  cana:       { map: 'main', n: 'Cana', la: 32.747, lo: 35.340, k: 'can', p: 2, lp: 'r' },
  khirbetqana:{ map: 'main', n: 'Khirbet Qana (ipotesi)', la: 32.850, lo: 35.290, k: 'can', p: 4, lp: 'l' },
  nain:       { map: 'main', n: 'Nain', la: 32.633, lo: 35.350, k: 'can', p: 3, lp: 'r' },
  tabor:      { map: 'main', n: 'Monte Tabor', la: 32.687, lo: 35.390, k: 'can', p: 2, lp: 'r' },
  magdala:    { map: 'main', n: 'Magdala', la: 32.826, lo: 35.516, k: 'can', p: 3, lp: 'l' },
  capernaum:  { map: 'main', n: 'Cafarnao', la: 32.881, lo: 35.575, k: 'can', p: 1, lp: 'r' },
  tabgha:     { map: 'main', n: 'Tabga · Monte delle Beatitudini', la: 32.880, lo: 35.552, k: 'can', p: 3, lp: 'l' },
  bethsaida:  { map: 'main', n: 'Betsaida', la: 32.907, lo: 35.630, k: 'can', p: 3, lp: 'r' },
  kursi:      { map: 'main', n: 'Gerasa · Kursi', la: 32.822, lo: 35.658, k: 'can', p: 3, lp: 'r' },
  tyre:       { map: 'main', n: 'Tiro', la: 33.27, lo: 35.20, k: 'can', p: 2, lp: 'l' },
  sidon:      { map: 'main', n: 'Sidone', la: 33.56, lo: 35.37, k: 'can', p: 2, lp: 'l' },
  caesareaphilippi: { map: 'main', n: 'Cesarea di Filippo', la: 33.248, lo: 35.693, k: 'can', p: 2, lp: 'r' },
  hermon:     { map: 'main', n: 'Monte Ermon', la: 33.416, lo: 35.857, k: 'can', p: 4, lp: 'r' },
  gaza:       { map: 'main', n: 'Gaza', la: 31.50, lo: 34.467, k: 'apo', p: 2, lp: 'l' },
  rafah:      { map: 'main', n: 'Rafah', la: 31.29, lo: 34.25, k: 'apo', p: 3, lp: 'b' },
  arish:      { map: 'main', n: 'Rinocorura (El-Arish)', la: 31.13, lo: 33.80, k: 'apo', p: 3, lp: 'b' },
  pelusium:   { map: 'main', n: 'Pelusio', la: 31.04, lo: 32.55, k: 'apo', p: 2, lp: 'b' },
  tellbasta:  { map: 'main', n: 'Tell Basta (Bubasti)', la: 30.57, lo: 31.51, k: 'apo', p: 3, lp: 'r' },
  samannud:   { map: 'main', n: 'Samannud', la: 30.96, lo: 31.24, k: 'apo', p: 4, lp: 'l' },
  wadinatrun: { map: 'main', n: 'Wadi Natrun', la: 30.40, lo: 30.30, k: 'apo', p: 3, lp: 'r' },
  matariyya:  { map: 'main', n: 'Matarea · Eliopoli', la: 30.13, lo: 31.31, k: 'apo', p: 3, lp: 'r' },
  babylon:    { map: 'main', n: 'Vecchio Cairo (Babilonia)', la: 30.005, lo: 31.23, k: 'apo', p: 2, lp: 'l' },
  maadi:      { map: 'main', n: 'Maadi', la: 29.96, lo: 31.27, k: 'apo', p: 4, lp: 'r' },
  memphis:    { map: 'main', n: 'Menfi', la: 29.85, lo: 31.25, k: 'apo', p: 4, lp: 'l' },
  bahnasa:    { map: 'main', n: 'Bahnasa', la: 28.55, lo: 30.66, k: 'apo', p: 3, lp: 'l' },
  gebeltair:  { map: 'main', n: 'Gebel al-Tair', la: 28.20, lo: 30.84, k: 'apo', p: 3, lp: 'r' },
  ashmunein:  { map: 'main', n: 'Ashmunein · Ermopoli (Sotinen?)', la: 27.78, lo: 30.80, k: 'apo', p: 3, lp: 'l' },
  muharraq:   { map: 'main', n: 'Al-Muharraq · Qusqam', la: 27.40, lo: 30.80, k: 'apo', p: 2, lp: 'l' },
  qubeibeh:   { map: 'main', n: 'Emmaus? el-Qubeibeh', la: 31.8399, lo: 35.1368, k: 'can', p: 3, lp: 'l' },
  abughosh:   { map: 'main', n: 'Emmaus? Abu Ghosh', la: 31.8074, lo: 35.1080, k: 'can', p: 3, lp: 'l' },
  nicopolis:  { map: 'main', n: 'Emmaus? Nicopoli (Amwas)', la: 31.8393, lo: 34.9895, k: 'can', p: 3, lp: 'l' },
  edgepersia: { map: 'main', n: 'Dalla Persia e da Babilonia', la: 33.0, lo: 36.33, k: 'apo', p: 9, lp: 'l' },
  edgearabia: { map: 'main', n: 'Dall’Arabia (Saba, Nabatea)', la: 30.7, lo: 36.33, k: 'apo', p: 9, lp: 'l' },
  edgereturn: { map: 'main', n: '«Per un’altra strada»', la: 31.95, lo: 36.33, k: 'can', p: 9, lp: 'l' },

  /* ---- Gerusalemme ---- */
  'j-cenacle':   { map: 'jer', n: 'Cenacolo (Monte Sion)', la: 31.7705, lo: 35.2297, k: 'can', p: 1, lp: 'l' },
  'j-gethsemane':{ map: 'jer', n: 'Getsemani', la: 31.7790, lo: 35.2412, k: 'can', p: 1, lp: 'l' },
  'j-annas':     { map: 'jer', n: 'Casa di Anna (ipotesi)', la: 31.7738, lo: 35.2318, k: 'can', p: 1, lp: 'r' },
  'j-caiaphas':  { map: 'jer', n: 'Palazzo di Caifa (S. Pietro in Gallicantu)', la: 31.7704, lo: 35.2354, k: 'can', p: 1, lp: 'r' },
  'j-antonia':   { map: 'jer', n: 'Fortezza Antonia (Pretorio, ipotesi B)', la: 31.7800, lo: 35.2340, k: 'can', p: 1, lp: 'r' },
  'j-palace':    { map: 'jer', n: 'Palazzo di Erode (Pretorio, ipotesi A)', la: 31.7767, lo: 35.2282, k: 'can', p: 1, lp: 'l' },
  'j-antipas':   { map: 'jer', n: 'Palazzo di Erode Antipa (ipotesi)', la: 31.7765, lo: 35.2312, k: 'can', p: 1, lp: 'r' },
  'j-temple':    { map: 'jer', n: 'Tempio', la: 31.7780, lo: 35.2358, k: 'can', p: 1, lp: 'r' },
  'j-golgotha':  { map: 'jer', n: 'Golgota e Santo Sepolcro', la: 31.7784, lo: 35.2297, k: 'can', p: 1, lp: 'l' },
  'j-gardentomb':{ map: 'jer', n: 'Tomba del Giardino (ipotesi)', la: 31.7833, lo: 35.2302, k: 'apo', p: 2, lp: 'r' },
  'j-olives':    { map: 'jer', n: 'Monte degli Ulivi · Ascensione', la: 31.7786, lo: 35.2456, k: 'can', p: 1, lp: 'b' },
  'j-bethphage': { map: 'jer', n: 'Betfage', la: 31.7770, lo: 35.2480, k: 'can', p: 1, lp: 'l' },
  'j-bethany':   { map: 'jer', n: 'verso Betania ›', la: 31.7728, lo: 35.2497, k: 'can', p: 1, lp: 'l' }
};

const ROUTES = {
  /* ---- mappa principale ---- */
  visit:   { map: 'main', ph: 'nat', kind: 'hyp', pts: [[32.70,35.30],[32.45,35.24],[32.21,35.25],[31.95,35.20],[31.7655,35.1635]] },
  census:  { map: 'main', ph: 'nat', kind: 'hyp', pts: [[32.70,35.30],[32.60,35.42],[32.50,35.50],[32.20,35.56],[31.95,35.50],[31.857,35.444],[31.80,35.33],[31.778,35.235],[31.704,35.207]] },
  present: { map: 'main', ph: 'nat', kind: 'hyp', pts: [[31.704,35.207],[31.74,35.22],[31.778,35.235]] },
  magi1:   { map: 'main', ph: 'esi', kind: 'apo', pts: [[33.0,36.33],[32.6,36.05],[32.15,35.80],[31.90,35.55],[31.857,35.44],[31.80,35.33],[31.778,35.235]] },
  magi2:   { map: 'main', ph: 'esi', kind: 'apo', pts: [[30.7,36.33],[31.0,36.05],[31.45,35.80],[31.75,35.62],[31.82,35.50],[31.80,35.33],[31.778,35.235]] },
  magi3:   { map: 'main', ph: 'esi', kind: 'hyp', pts: [[31.778,35.235],[31.74,35.22],[31.704,35.207]] },
  magiret: { map: 'main', ph: 'esi', kind: 'hyp', pts: [[31.704,35.207],[31.74,35.32],[31.82,35.50],[31.9,35.75],[31.95,36.33]] },
  flight:  { map: 'main', ph: 'esi', kind: 'hyp', pts: [[31.704,35.207],[31.62,34.95],[31.55,34.70],[31.50,34.467],[31.29,34.25],[31.13,33.80],[31.07,33.2],[31.04,32.55]] },
  egypt:   { map: 'main', ph: 'esi', kind: 'apo', pts: [[31.04,32.55],[30.85,32.0],[30.57,31.51],[30.96,31.24],[30.8,30.8],[30.40,30.30],[30.2,30.85],[30.13,31.31],[30.005,31.23],[29.96,31.27],[29.85,31.25],[29.5,31.2],[28.8,31.0],[28.55,30.66],[28.20,30.84],[27.78,30.80],[27.40,30.80]] },
  return:  { map: 'main', ph: 'esi', kind: 'hyp', pts: [[31.04,32.55],[31.13,33.80],[31.29,34.25],[31.50,34.467],[31.80,34.65],[32.05,34.75],[32.50,34.89],[32.6,35.1],[32.70,35.30]] },
  twelve:  { map: 'main', ph: 'naz', kind: 'hyp', pts: [[32.70,35.30],[32.45,35.24],[32.21,35.27],[31.91,35.21],[31.778,35.235]] },
  bapt:    { map: 'main', ph: 'min', kind: 'hyp', pts: [[32.70,35.30],[32.62,35.42],[32.45,35.52],[32.15,35.55],[31.95,35.53],[31.837,35.552]] },
  tempt:   { map: 'main', ph: 'min', kind: 'hyp', pts: [[31.837,35.552],[31.86,35.50],[31.880,35.43]] },
  tocana:  { map: 'main', ph: 'min', kind: 'hyp', pts: [[31.837,35.552],[32.2,35.53],[32.5,35.45],[32.747,35.34]] },
  n2c:     { map: 'main', ph: 'min', kind: 'hyp', pts: [[32.70,35.30],[32.78,35.40],[32.84,35.50],[32.881,35.575]] },
  lake:    { map: 'main', ph: 'min', kind: 'can', pts: [[32.881,35.575],[32.86,35.62],[32.822,35.658]] },
  samaria: { map: 'main', ph: 'min', kind: 'hyp', pts: [[31.778,35.235],[32.0,35.25],[32.213,35.285],[32.5,35.35],[32.747,35.34]] },
  north:   { map: 'main', ph: 'min', kind: 'hyp', pts: [[32.881,35.575],[33.0,35.45],[33.27,35.20],[33.56,35.37],[33.40,35.62],[33.248,35.693]] },
  tabor:   { map: 'main', ph: 'min', kind: 'hyp', pts: [[33.248,35.693],[33.0,35.60],[32.82,35.50],[32.687,35.39]] },
  last:    { map: 'main', ph: 'min', kind: 'hyp', pts: [[32.881,35.575],[32.6,35.52],[32.3,35.50],[32.0,35.48],[31.857,35.444],[31.80,35.33],[31.771,35.263]] },
  em1:     { map: 'main', ph: 'ris', kind: 'hyp', pts: [[31.778,35.235],[31.82,35.19],[31.8399,35.1368]] },
  em2:     { map: 'main', ph: 'ris', kind: 'hyp', pts: [[31.778,35.235],[31.80,35.17],[31.8074,35.1080]] },
  em3:     { map: 'main', ph: 'ris', kind: 'hyp', pts: [[31.778,35.235],[31.80,35.10],[31.82,35.00],[31.8393,34.9895]] },
  galilee: { map: 'main', ph: 'ris', kind: 'hyp', pts: [[31.778,35.235],[32.21,35.28],[32.70,35.30],[32.85,35.48],[32.880,35.552]] },

  /* ---- Gerusalemme ---- */
  'j-entry':  { map: 'jer', ph: 'pas', kind: 'can', pts: [[31.7770,35.2480],[31.7780,35.2445],[31.7788,35.2410],[31.7785,35.2385],[31.7780,35.2358]] },
  'j-geth':   { map: 'jer', ph: 'pas', kind: 'can', pts: [[31.7705,35.2297],[31.7695,35.2335],[31.7712,35.2385],[31.7752,35.2408],[31.7790,35.2412]] },
  'j-annas':  { map: 'jer', ph: 'pas', kind: 'can', pts: [[31.7790,35.2412],[31.7752,35.2402],[31.7742,35.2345],[31.7738,35.2318],[31.7722,35.2335],[31.7704,35.2354]] },
  'j-pilate': { map: 'jer', ph: 'pas', kind: 'can', pts: [[31.7704,35.2354],[31.7722,35.2322],[31.7745,35.2300],[31.7767,35.2282]] },
  'j-antipas':{ map: 'jer', ph: 'pas', kind: 'can', pts: [[31.7767,35.2282],[31.7766,35.2300],[31.7765,35.2312]] },
  'j-dolorosa':   { map: 'jer', ph: 'pas', kind: 'hyp', pts: [[31.7800,35.2340],[31.7798,35.2325],[31.7791,35.2312],[31.7784,35.2297]] },
  'j-dolorosa-b': { map: 'jer', ph: 'pas', kind: 'hyp', pts: [[31.7767,35.2282],[31.7774,35.2288],[31.7784,35.2297]] },
  'j-ascension':  { map: 'jer', ph: 'ris', kind: 'hyp', pts: [[31.7705,35.2297],[31.7712,35.2380],[31.7752,35.2425],[31.7786,35.2456]] }
};

/* Ogni episodio: ph periodo · map mappa · st stazioni · rt percorsi · t testo · a apocrifi · n nota sul luogo
   can / apo: riferimenti · alt: bottone verso la mappa di Gerusalemme · apoOnly: episodio presente solo negli apocrifi o nella tradizione */
const EPISODES = [
  { ph: 'nat', title: 'L’Annunciazione', place: 'Nazareth', map: 'main', st: ['nazareth'], rt: [],
    t: 'A Nazareth, piccolo villaggio della Galilea, l’angelo Gabriele annuncia a Maria che concepirà Gesù. Anche a Giuseppe, suo promesso sposo, l’angelo parla in sogno.',
    a: 'Il Protovangelo di Giacomo colloca il primo annuncio presso la fonte, mentre Maria attinge acqua, e il secondo in casa, mentre fila la porpora per il velo del Tempio. La tradizione greco-ortodossa venera la fonte nella chiesa di San Gabriele.',
    can: ['Lc 1,26-38', 'Mt 1,18-25'], apo: ['Protovangelo di Giacomo 11-14'] },

  { ph: 'nat', title: 'La Visitazione', place: 'Ain Karem, monti di Giuda', map: 'main', st: ['nazareth', 'ainkarem'], rt: ['visit'],
    t: 'Maria parte «in fretta» verso la regione montuosa della Giudea, in casa di Zaccaria ed Elisabetta, e vi resta circa tre mesi. La tradizione identifica il luogo con Ain Karem, a ovest di Gerusalemme.',
    a: 'Il Protovangelo di Giacomo (c. 12) ricorda la visita a Elisabetta; più avanti (c. 22) sarà ancora Elisabetta a cercare scampo sui monti con il piccolo Giovanni.',
    n: 'Luca scrive soltanto «in una città di Giuda»: il nome Ain Karem viene dalla tradizione.',
    can: ['Lc 1,39-56'], apo: ['Protovangelo di Giacomo 12; 22'] },

  { ph: 'nat', title: 'Verso Betlemme', place: 'Nazareth → Betlemme', map: 'main', st: ['nazareth', 'bethlehem'], rt: ['census'],
    t: 'Per il censimento ordinato da Cesare Augusto, Giuseppe, della casa di Davide, sale con Maria incinta dalla Galilea alla «città di Davide», Betlemme: oltre cento chilometri a piedi o con una cavalcatura.',
    a: 'Nel Protovangelo Maria cavalca un asino; Giuseppe vede due popoli, uno in lacrime e uno in festa. A tre miglia da Betlemme Maria sente giungere il parto e Giuseppe la porta in una grotta.',
    n: 'I testi non dicono per dove passarono. Qui è tracciata la via della Valle del Giordano, che gli ebrei preferivano per evitare la Samaria.',
    can: ['Lc 2,1-5'], apo: ['Protovangelo di Giacomo 17-18'] },

  { ph: 'nat', title: 'La nascita a Betlemme', place: 'Betlemme', map: 'main', st: ['bethlehem'], rt: [],
    t: 'Maria dà alla luce Gesù e lo depone in una mangiatoia, perché non c’era posto nell’alloggio. Matteo parlerà poi di una «casa» (Mt 2,11).',
    a: 'Per il Protovangelo il parto avviene in una grotta: Giuseppe cerca una levatrice, una nube luminosa copre la grotta e Salomè, che dubita della verginità di Maria, ha la mano inaridita e poi guarita. Lo Pseudo-Matteo aggiunge il bue e l’asino che adorano il bambino. Già Giustino (Dialogo 78) e Origene (Contro Celso I,51) conoscono la grotta, oggi sotto la Basilica della Natività.',
    can: ['Lc 2,6-7', 'Mt 1,25; 2,1'], apo: ['Protovangelo di Giacomo 18-20', 'Pseudo-Matteo 13-14'] },

  { ph: 'nat', title: 'I pastori', place: 'Campo dei Pastori', map: 'main', st: ['bethlehem', 'shepherds'], rt: [],
    t: 'Un angelo annuncia ai pastori che vegliano il gregge di notte la nascita del Salvatore. Essi vanno senza indugio a Betlemme e poi riferiscono ciò che hanno visto.',
    n: 'La tradizione localizza i pastori a Beit Sahour, a est di Betlemme. La Bibbia ricorda anche «Migdal Eder», la torre del gregge, vicino alla città (Gen 35,21; Mi 4,8).',
    can: ['Lc 2,8-20'], apo: [] },

  { ph: 'nat', title: 'La Presentazione al Tempio', place: 'Betlemme → Gerusalemme', map: 'main', st: ['bethlehem', 'jerusalem'], rt: ['present'], alt: 'jer',
    t: 'Dopo otto giorni la circoncisione e il nome di Gesù; al quarantesimo giorno Maria e Giuseppe portano il bambino al Tempio, a una decina di chilometri da Betlemme, per la purificazione e l’offerta di due tortore. Il vecchio Simeone e la profetessa Anna lo riconoscono.',
    a: 'Il Protovangelo (c. 24) fa di Simeone il sacerdote scelto al posto di Zaccaria. Lo Pseudo-Matteo rielabora circoncisione e presentazione con particolari propri.',
    n: 'Dopo la presentazione Luca fa tornare la famiglia a Nazareth (2,39), mentre Matteo racconta Magi e fuga. La tradizione li concilia così: presentazione, poi Magi e fuga, poi Nazareth.',
    can: ['Lc 2,21-39'], apo: ['Protovangelo di Giacomo 24', 'Pseudo-Matteo 15-16'] },

  { ph: 'esi', title: 'Erode e i Magi', place: 'Gerusalemme', map: 'main', st: ['jerusalem', 'edgepersia', 'edgearabia'], rt: ['magi1', 'magi2'],
    t: 'Magi «da oriente» arrivano a Gerusalemme e chiedono dove sia il re dei Giudei appena nato. Erode il Grande, turbato, consulta sacerdoti e scribi, che indicano Betlemme (Mi 5,1), e manda i Magi a cercare il bambino perché gli riferiscano.',
    a: 'Matteo non dice quanti fossero né da dove venissero: «magi» era il nome dei sacerdoti iranici, e si pensò a Persia, Babilonia, Arabia. L’Evangelo armeno dell’infanzia (intorno al 500) li chiama Melkon re dei Persiani, Gaspar re dell’India e Baldassarre re degli Arabi. Il Vangelo arabo dell’infanzia (c. 7) li fa giungere a Gerusalemme secondo una profezia di Zoroastro; la Leggenda di Afroditiano li presenta come ambasciatori persiani.',
    n: 'Le due rotte da est sono solo indicative: nessun testo le descrive.',
    can: ['Mt 2,1-8'], apo: ['Evangelo armeno dell’infanzia', 'Vangelo arabo dell’infanzia 7', 'Leggenda di Afroditiano'] },

  { ph: 'esi', title: 'I Magi a Betlemme', place: 'Gerusalemme → Betlemme', map: 'main', st: ['jerusalem', 'bethlehem', 'edgereturn'], rt: ['magi3', 'magiret'],
    t: 'La stella li precede fino a fermarsi sul luogo dove si trova il bambino. Entrati nella casa, i Magi si prostrano e offrono oro, incenso e mirra; avvertiti in sogno di non tornare da Erode, ripartono «per un’altra strada».',
    a: 'Nel Protovangelo (c. 21) la stella si ferma sopra la grotta. Nel Vangelo arabo (c. 7) Maria dona ai Magi una delle fasce del bambino: tornati in patria, la gettano nel fuoco e questo non la consuma.',
    n: 'Il percorso di ritorno verso est è una ricostruzione.',
    can: ['Mt 2,9-12'], apo: ['Protovangelo di Giacomo 21', 'Vangelo arabo dell’infanzia 7'] },

  { ph: 'esi', title: 'La fuga in Egitto', place: 'Betlemme → Pelusio', map: 'main', st: ['bethlehem', 'gaza', 'rafah', 'arish', 'pelusium'], rt: ['flight'],
    t: 'Un angelo avverte Giuseppe in sogno: di notte parte con il bambino e la madre per l’Egitto, fuori dal regno di Erode e sede di una vasta comunità ebraica. Matteo vi legge il compimento di Os 11,1: «Dall’Egitto ho chiamato mio figlio».',
    a: 'Lo Pseudo-Matteo arricchisce la traversata del deserto: i draghi usciti da una grotta si inchinano, leoni e leopardi accompagnano la famiglia, una palma si china per dare i datteri a Maria e fa sgorgare una sorgente. Al c. 22 Gesù accorcia il cammino: trenta giorni in uno.',
    n: 'Il percorso lungo la costa (Gaza, Rafah, El-Arish, Pelusio) è quello della tradizione copta e della Via Maris; Matteo non lo descrive.',
    can: ['Mt 2,13-15'], apo: ['Pseudo-Matteo 18-22'] },

  { ph: 'esi', title: 'La strage degli innocenti', place: 'Betlemme', map: 'main', st: ['jerusalem', 'bethlehem', 'rachel'], rt: [],
    t: 'Accortosi di essere stato beffato dai Magi, Erode manda a uccidere tutti i bambini di Betlemme e dei dintorni dai due anni in giù. Matteo cita Ger 31,15: «Rachele piange i suoi figli». La tomba di Rachele si trova all’ingresso settentrionale di Betlemme.',
    a: 'Nel Protovangelo Elisabetta fugge sui monti con Giovanni e il monte si apre per nasconderli; Erode fa uccidere nel Tempio il sacerdote Zaccaria, che non rivela dove sia il figlio.',
    can: ['Mt 2,16-18'], apo: ['Protovangelo di Giacomo 22-24'] },

  { ph: 'esi', title: 'In Egitto: le tappe', place: 'Dal Delta all’Alto Egitto', map: 'main', apoOnly: true,
    st: ['pelusium', 'tellbasta', 'samannud', 'wadinatrun', 'matariyya', 'babylon', 'maadi', 'memphis', 'bahnasa', 'gebeltair', 'ashmunein', 'muharraq'], rt: ['egypt'],
    t: 'Matteo non dice dove abitò la famiglia. Gli apocrifi e la tradizione copta riempiono il silenzio con un itinerario di una ventina di tappe, dal Delta alla Valle del Nilo, fino ad Al-Muharraq, la «seconda Betlemme», dove la famiglia sarebbe rimasta circa sei mesi prima dell’annuncio della morte di Erode.',
    a: 'A Tell Basta la sorgente e l’accoglienza ostile; a Wadi Natrun un pozzo fatto sgorgare da Gesù; a Matarea (Eliopoli) e a Menfi il Vangelo arabo dell’infanzia pone altre soste; al Vecchio Cairo la grotta sotto la chiesa di Abu Serga. A Sotinen, nella regione di Ermopoli, lo Pseudo-Matteo racconta la caduta degli idoli del tempio e la conversione del governatore Afrodisio. A Gebel al-Tair si venera una grotta nella chiesa della Vergine.',
    n: 'Le identificazioni sono tradizionali. Per Sotinen si pensa a Ermopoli (Ashmunein), ma resta incerto; l’ordine delle tappe varia tra le fonti.',
    can: ['Mt 2,13-15; 2,19'], apo: ['Pseudo-Matteo 22-24', 'Vangelo arabo dell’infanzia 24-25', 'Tradizione copta'] },

  { ph: 'esi', title: 'La morte di Erode e il ritorno', place: 'Egitto → Nazareth', map: 'main', st: ['pelusium', 'gaza', 'jericho', 'herodium', 'nazareth'], rt: ['return'],
    t: 'Morto Erode (4 a.C.), un angelo ordina a Giuseppe di tornare in terra d’Israele. Ma in Giudea regna Archelao, figlio di Erode: avvertito in sogno, Giuseppe si ritira in Galilea, nella tetrarchia di Erode Antipa, e si stabilisce a Nazareth.',
    n: 'Secondo Giuseppe Flavio Erode morì a Gerico e fu sepolto all’Herodion, a sud-est di Betlemme. Il ritorno lungo la costa, evitando la Giudea, è una ricostruzione.',
    can: ['Mt 2,19-23', 'Lc 2,39'], apo: [] },

  { ph: 'naz', title: 'Gli anni a Nazareth', place: 'Nazareth', map: 'main', st: ['nazareth'], rt: [],
    t: 'Gesù cresce a Nazareth «pieno di sapienza», sottomesso ai genitori. I compaesani lo chiameranno «il figlio del carpentiere» (Mt 13,55).',
    a: 'Il Vangelo dell’infanzia di Tommaso (II secolo) racconta episodi dai cinque ai dodici anni: gli uccellini d’argilla che prendono il volo di sabato, i maestri che non riescono a istruirlo, le guarigioni. È fantasia devota, ma è il più antico testo che riempia questi anni.',
    can: ['Lc 2,40; 2,51-52', 'Mt 13,54-56'], apo: ['Vangelo dell’infanzia di Tommaso 2-15'] },

  { ph: 'naz', title: 'Il dodicenne nel Tempio', place: 'Nazareth → Gerusalemme', map: 'main', st: ['nazareth', 'beeroth', 'jerusalem'], rt: ['twelve'],
    t: 'A dodici anni Gesù sale con i genitori a Gerusalemme per la Pasqua e vi resta. Maria e Giuseppe, dopo un giorno di cammino, lo cercano tra i parenti e tornano indietro: lo ritrovano dopo tre giorni nel Tempio, in mezzo ai dottori.',
    a: 'Il Vangelo dell’infanzia di Tommaso (c. 19) riprende il racconto di Luca quasi parola per parola.',
    n: 'La tradizione pone la prima sosta a Beeroth (al-Bireh), circa 15 km a nord di Gerusalemme.',
    can: ['Lc 2,41-52'], apo: ['Vangelo dell’infanzia di Tommaso 19'] },

  { ph: 'min', title: 'Il Battesimo', place: 'Il Giordano', map: 'main', st: ['nazareth', 'bethanyjordan'], rt: ['bapt'],
    t: 'Verso i trent’anni Gesù lascia la Galilea e si fa battezzare da Giovanni nel Giordano: il cielo si apre, lo Spirito scende come una colomba e una voce lo proclama Figlio. Giovanni colloca il luogo a «Betania, al di là del Giordano».',
    a: 'Nei frammenti del Vangelo degli Ebioniti, citati da Epifanio, una grande luce brilla intorno al luogo; nel Vangelo degli Ebrei è lo Spirito a rivolgersi a Gesù.',
    n: 'La tradizione indica Wadi al-Kharrar, sulla sponda giordana, e Qasr al-Yahud, su quella opposta.',
    can: ['Mt 3,13-17', 'Mc 1,9-11', 'Lc 3,21-22', 'Gv 1,28-34'], apo: ['Vangelo degli Ebioniti', 'Vangelo degli Ebrei'] },

  { ph: 'min', title: 'Le tentazioni nel deserto', place: 'Deserto di Giuda', map: 'main', st: ['bethanyjordan', 'temptation'], rt: ['tempt'],
    t: 'Spinto dallo Spirito nel deserto, Gesù digiuna quaranta giorni ed è tentato da Satana, che lo porta anche sul pinnacolo del Tempio e su un alto monte. La tradizione cristiana pone il deserto presso Gerico, sul monte della Quarantena.',
    a: 'Un frammento del Vangelo degli Ebrei, citato da Origene, racconta che lo Spirito, «madre» di Gesù, lo prese per uno dei capelli e lo portò sul grande monte Tabor.',
    can: ['Mt 4,1-11', 'Mc 1,12-13', 'Lc 4,1-13'], apo: ['Vangelo degli Ebrei'] },

  { ph: 'min', title: 'Cana: il primo segno', place: 'Cana di Galilea', map: 'main', st: ['bethanyjordan', 'cana', 'khirbetqana'], rt: ['tocana'],
    t: 'Alle nozze di Cana, quando manca il vino, Maria interviene e Gesù cambia l’acqua in vino: è «l’inizio dei segni» (Gv 2,11). Poi scende a Cafarnao con la madre e i discepoli.',
    n: 'Cana è identificata con Kafr Kanna, il luogo venerato dalla tradizione, oppure con Khirbet Qana, più a nord, dove gli scavi hanno trovato resti del I secolo.',
    can: ['Gv 2,1-12'], apo: [] },

  { ph: 'min', title: 'Il rifiuto di Nazareth e la nuova base a Cafarnao', place: 'Nazareth → Cafarnao', map: 'main', st: ['nazareth', 'capernaum'], rt: ['n2c'],
    t: 'Nella sinagoga di Nazareth Gesù legge il rotolo di Isaia e dice che si compie oggi; i concittadini lo scacciano. Si stabilisce allora a Cafarnao, sul lago, che diventa la sua base (Mt 4,13; 9,1).',
    n: 'La tradizione ricorda il rifiuto al Monte del Precipizio, a sud di Nazareth.',
    can: ['Lc 4,16-31', 'Mt 4,13-17', 'Mc 1,21-34'], apo: [] },

  { ph: 'min', title: 'La chiamata dei discepoli', place: 'Lago di Galilea', map: 'main', st: ['capernaum', 'bethsaida', 'magdala'], rt: [],
    t: 'Sulle rive del lago Gesù chiama Simone e Andrea, Giacomo e Giovanni, pescatori di Cafarnao e Betsaida; poi Matteo, seduto al banco delle imposte, e i Dodici. Con loro ci sono alcune donne, tra cui Maria di Magdala.',
    a: 'I vangeli apocrifi «dei detti», come il Vangelo di Tommaso, non contengono itinerari: Gesù vi parla, ma non si sposta.',
    can: ['Mc 1,16-20; 2,13-14', 'Lc 5,1-11; 8,1-3', 'Gv 1,35-51'], apo: ['Vangelo di Tommaso (detti)'] },

  { ph: 'min', title: 'Le Beatitudini e i pani', place: 'Tabga e dintorni', map: 'main', st: ['capernaum', 'tabgha', 'bethsaida'], rt: [],
    t: 'Sulle alture sopra il lago Gesù proclama le Beatitudini e il discorso della montagna (Luca lo colloca «in un luogo pianeggiante»). Nei pressi avviene la moltiplicazione dei pani e dei pesci per cinquemila persone, in un luogo deserto vicino a Betsaida (Lc 9,10).',
    n: 'La tradizione localizza le Beatitudini sul colle sopra Tabga e la moltiplicazione a Tabga, sulla riva nord-occidentale.',
    can: ['Mt 5-7', 'Lc 6,17-49', 'Mc 6,30-44', 'Gv 6,1-15'], apo: [] },

  { ph: 'min', title: 'I miracoli attorno al lago', place: 'Galilea e Decapoli', map: 'main', st: ['capernaum', 'kursi', 'nain', 'magdala'], rt: ['lake'],
    t: 'La tempesta calmata, l’indemoniato della Decapoli (Gerasa, Gadara o Kursi, secondo i manoscritti), la figlia di Giairo a Cafarnao, il figlio della vedova a Nain, Gesù che cammina sulle acque verso la barca dei discepoli.',
    can: ['Mc 4,35-5,43', 'Mt 14,22-33', 'Lc 7,11-17'], apo: [] },

  { ph: 'min', title: 'La Samaritana', place: 'Sicar, in Samaria', map: 'main', st: ['jerusalem', 'sychar', 'cana'], rt: ['samaria'],
    t: 'Tornando dalla Giudea alla Galilea Gesù «doveva» attraversare la Samaria. Stanco, si siede presso il pozzo di Giacobbe a Sicar e parla con una donna samaritana; gli abitanti lo ospitano per due giorni.',
    can: ['Gv 4,1-54'], apo: [] },

  { ph: 'min', title: 'Gerusalemme: le feste', place: 'Gerusalemme', map: 'main', st: ['jerusalem'], rt: [], alt: 'jer',
    t: 'Il Vangelo di Giovanni racconta più salite a Gerusalemme: la Pasqua con la cacciata dei venditori e il colloquio con Nicodemo (Gv 2-3), la piscina di Betesda (5), la festa delle Capanne con il cieco guarito alla piscina di Siloe (7-9), la Dedicazione (10). I sinottici ricordano invece un solo soggiorno, l’ultimo.',
    a: 'Nicodemo ricompare nel Vangelo di Nicodemo (Atti di Pilato), dove testimonia in favore di Gesù davanti a Pilato.',
    can: ['Gv 2,13-3,21', 'Gv 5', 'Gv 7-10'], apo: ['Atti di Pilato (Vangelo di Nicodemo)'] },

  { ph: 'min', title: 'Verso nord: Tiro, Sidone, Cesarea di Filippo', place: 'Fenicia e Decapoli', map: 'main', st: ['capernaum', 'tyre', 'sidon', 'caesareaphilippi'], rt: ['north'],
    t: 'Fuori dai confini giudaici: Gesù si ritira nella regione di Tiro e Sidone, dove guarisce la figlia di una donna siro-fenicia, attraversa la Decapoli e giunge a Cesarea di Filippo, alle sorgenti del Giordano. Qui Pietro confessa: «Tu sei il Cristo».',
    can: ['Mt 15,21-39; 16,13-20', 'Mc 7,24-8,10; 8,27-30'], apo: [] },

  { ph: 'min', title: 'La Trasfigurazione', place: 'Il «monte alto»', map: 'main', st: ['caesareaphilippi', 'tabor', 'hermon'], rt: ['tabor'],
    t: 'Sei giorni dopo la confessione di Pietro, Gesù sale su un «alto monte» con Pietro, Giacomo e Giovanni e appare trasfigurato accanto a Mosè ed Elia.',
    a: 'L’Apocalisse di Pietro (II secolo) mostra ai discepoli Mosè ed Elia sul monte santo, in una scena affine.',
    n: 'Dal IV secolo la tradizione identifica il monte con il Tabor; altri pensano all’Ermon, vicino a Cesarea di Filippo.',
    can: ['Mt 17,1-9', 'Mc 9,2-10', 'Lc 9,28-36', '2 Pt 1,16-18'], apo: ['Apocalisse di Pietro'] },

  { ph: 'min', title: 'L’ultimo viaggio verso Gerusalemme', place: 'Perea, Gerico, Betania', map: 'main', st: ['capernaum', 'ephraim', 'jericho', 'bethany', 'jerusalem'], rt: ['last'],
    t: 'Luca apre la lunga salita: Gesù «prende la ferma decisione di mettersi in cammino verso Gerusalemme» (Lc 9,51). A Betania risuscita Lazzaro; si ritira poi a Efraim; a Gerico guarisce il cieco Bartimeo e ospita Zaccheo, quindi sale a Betania sei giorni prima della Pasqua.',
    n: 'Il tracciato attraverso la valle del Giordano è una ricostruzione: Luca parla di Samaria e Galilea, Marco della Perea.',
    can: ['Lc 9,51-19,28', 'Gv 11,1-12,1', 'Mc 10,46-52'], apo: [] },

  { ph: 'pas', title: 'L’ingresso a Gerusalemme', place: 'Betfage → Tempio', map: 'jer', st: ['j-bethany', 'j-bethphage', 'j-temple'], rt: ['j-entry'],
    t: 'Da Betfage, sul Monte degli Ulivi, Gesù entra a Gerusalemme su un asino, tra la folla che stende mantelli e rami. Nei giorni seguenti scaccia i venditori dal Tempio e vi insegna; la sera si ritira a Betania.',
    can: ['Mt 21,1-17', 'Mc 11,1-19', 'Lc 19,28-48', 'Gv 12,12-19'], apo: [] },

  { ph: 'pas', title: 'L’Ultima Cena', place: 'Il Cenacolo, Monte Sion', map: 'jer', st: ['j-cenacle'], rt: [],
    t: 'Il giovedì sera Gesù celebra la Pasqua con i Dodici in una «grande sala al piano superiore» (Mc 14,15): istituisce l’Eucaristia e lava i piedi ai discepoli. La tradizione colloca la sala sul Monte Sion.',
    can: ['Mc 14,12-26', 'Lc 22,7-38', 'Gv 13'], apo: [] },

  { ph: 'pas', title: 'Il Getsemani', place: 'Monte degli Ulivi', map: 'jer', st: ['j-cenacle', 'j-gethsemane'], rt: ['j-geth'],
    t: 'Dopo l’inno, Gesù attraversa il torrente Cedron e giunge al Getsemani, il «frantoio», sul Monte degli Ulivi: l’agonia, il bacio di Giuda, l’arresto.',
    can: ['Mc 14,26-52', 'Gv 18,1-12'], apo: [] },

  { ph: 'pas', title: 'Davanti ad Anna e a Caifa', place: 'Città alta', map: 'jer', st: ['j-gethsemane', 'j-annas', 'j-caiaphas'], rt: ['j-annas'],
    t: 'Legato, Gesù è condotto prima da Anna, suocero di Caifa, e poi alla casa del sommo sacerdote Caifa, dove il Sinedrio lo dichiara reo di morte per bestemmia. Nel cortile Pietro lo rinnega tre volte.',
    n: 'Per il palazzo di Caifa si indicano oggi San Pietro in Gallicantu e il Monte Sion; la posizione della casa di Anna è congetturale.',
    can: ['Gv 18,12-27', 'Mt 26,57-75', 'Mc 14,53-72'], apo: [] },

  { ph: 'pas', title: 'Davanti a Pilato e a Erode Antipa', place: 'Il Pretorio', map: 'jer', st: ['j-caiaphas', 'j-palace', 'j-antipas', 'j-antonia'], rt: ['j-pilate', 'j-antipas'],
    t: 'All’alba Gesù è portato al pretorio da Pilato, che non trova colpe e, saputo che è galileo, lo manda da Erode Antipa (Lc 23,6-12). Rimandato a Pilato, è flagellato, deriso e condannato.',
    a: 'Nel Vangelo di Pietro (II secolo) è Erode Antipa, non Pilato, a ordinare la condanna, mentre Pilato si lava le mani. Gli Atti di Pilato (Vangelo di Nicodemo) ampliano il processo con testimoni a favore di Gesù.',
    n: 'Il pretorio è la fortezza Antonia per la tradizione della Via Dolorosa, il palazzo di Erode per molti studiosi: sulla mappa sono segnati entrambi.',
    can: ['Lc 23,1-25', 'Gv 18,28-19,16', 'Mt 27,1-26'], apo: ['Vangelo di Pietro 1-5', 'Atti di Pilato 1-9'] },

  { ph: 'pas', title: 'La via del Calvario', place: 'Dal Pretorio al Golgota', map: 'jer', st: ['j-antonia', 'j-palace', 'j-golgotha'], rt: ['j-dolorosa', 'j-dolorosa-b'],
    t: 'Gesù porta la croce, aiutato da Simone di Cirene, ed esce dalla città fino al Golgota, «luogo del cranio». La Via Dolorosa tradizionale parte dalla fortezza Antonia; se il pretorio era il palazzo di Erode, il cammino era più breve.',
    a: 'Veronica compare solo in apocrifi tardi, come la Cura sanitatis Tiberii e la Vendetta del Salvatore: da lì nasce la tradizione medievale della sesta stazione.',
    can: ['Mc 15,20-22', 'Lc 23,26-32', 'Gv 19,16-17'], apo: ['Cura sanitatis Tiberii', 'Vendetta del Salvatore'] },

  { ph: 'pas', title: 'Crocifissione e sepoltura', place: 'Golgota', map: 'jer', st: ['j-golgotha', 'j-gardentomb'], rt: [],
    t: 'Gesù è crocifisso al Golgota e muore nel pomeriggio. Giuseppe d’Arimatea e Nicodemo lo depongono in un sepolcro nuovo scavato nella roccia, in un giardino vicino al luogo della crocifissione.',
    a: 'Nel Vangelo di Pietro la croce stessa parla; negli Atti di Pilato (c. 12) i sacerdoti imprigionano Giuseppe d’Arimatea, poi liberato dal Risorto. La seconda parte del Vangelo di Nicodemo, la Discesa agli inferi, racconta come Cristo scenda agli inferi per liberare i giusti, a cominciare da Adamo.',
    n: 'Il luogo venerato è la basilica del Santo Sepolcro; una minoranza di studiosi preferisce la Tomba del Giardino, a nord della Porta di Damasco.',
    can: ['Mc 15,22-47', 'Gv 19,17-42'], apo: ['Vangelo di Pietro 10-13', 'Atti di Pilato 12', 'Discesa agli inferi (Nicodemo II)'] },

  { ph: 'ris', title: 'La Risurrezione', place: 'Il sepolcro', map: 'jer', st: ['j-golgotha', 'j-cenacle'], rt: [],
    t: 'All’alba del primo giorno le donne trovano il sepolcro vuoto; Maria di Magdala incontra il Risorto nel giardino, Pietro e Giovanni corrono alla tomba. La sera Gesù appare ai discepoli, a porte chiuse.',
    a: 'Il Vangelo di Pietro è l’unico racconto antico che descrive l’uscita dal sepolcro: due esseri luminosi scendono dal cielo, la pietra rotola da sola, tre uomini escono dalla tomba, seguiti da una croce che parla.',
    can: ['Mt 28,1-10', 'Mc 16,1-8', 'Lc 24,1-12', 'Gv 20,1-23'], apo: ['Vangelo di Pietro 35-44'] },

  { ph: 'ris', title: 'I discepoli di Emmaus', place: 'Da Gerusalemme a Emmaus', map: 'main', st: ['jerusalem', 'qubeibeh', 'abughosh', 'nicopolis'], rt: ['em1', 'em2', 'em3'],
    t: 'Nel pomeriggio di Pasqua due discepoli, Cleopa e un compagno, vanno da Gerusalemme a Emmaus. Strada facendo Gesù si affianca a loro; lo riconoscono allo spezzare del pane e tornano subito a Gerusalemme.',
    n: 'Luca dà 60 stadi (circa 11 km), ma alcuni manoscritti leggono 160. Con 60 stadi si propongono el-Qubeibeh e Abu Ghosh; con 160, Emmaus-Nicopoli (Amwas), a circa 30 km.',
    can: ['Lc 24,13-35'], apo: [] },

  { ph: 'ris', title: 'In Galilea', place: 'Lago di Tiberiade e un monte', map: 'main', st: ['jerusalem', 'tabgha'], rt: ['galilee'],
    t: 'Il Risorto precede i discepoli in Galilea: sul lago di Tiberiade prepara il pesce sulla brace e riabilita Pietro (Gv 21); su un monte affida la missione: «Andate e fate discepoli tutti i popoli» (Mt 28,16-20).',
    a: 'Il Vangelo di Pietro si interrompe proprio mentre Pietro, Andrea e Levi tornano a pescare sul mare di Tiberiade. Negli Atti di Pilato (c. 14) tre galilei, Finees, Adas e Aggeo, testimoniano di aver visto Gesù con i discepoli sul monte Mamilch, in Galilea.',
    n: 'La tradizione pone l’apparizione sul lago a Tabga (Mensa Christi, Primato di Pietro). Il monte Mamilch non è identificabile.',
    can: ['Mt 28,16-20', 'Mc 16,7', 'Gv 21'], apo: ['Vangelo di Pietro 59-60', 'Atti di Pilato 14'] },

  { ph: 'ris', title: 'L’Ascensione', place: 'Monte degli Ulivi', map: 'jer', st: ['j-cenacle', 'j-olives', 'j-bethany'], rt: ['j-ascension'],
    t: 'Dopo quaranta giorni Gesù conduce i discepoli verso Betania e, benedicendoli, è elevato al cielo. Gli Atti pongono la scena sul Monte degli Ulivi, a «un cammino di un sabato» da Gerusalemme (circa un chilometro); i discepoli tornano in città a pregare.',
    a: 'Gli Atti di Pilato (c. 14) riportano la testimonianza dei tre galilei: hanno visto Gesù seduto con i discepoli sul monte Mamilch e poi elevato in cielo.',
    can: ['Lc 24,50-53', 'At 1,1-12'], apo: ['Atti di Pilato 14'] }
];

/* Regioni per i bottoni rapidi: [lat min, lon min, lat max, lon max] */
const REGIONS = [
  { id: 'tutto', n: 'Tutta la mappa', box: null },
  { id: 'egitto', n: 'Egitto', box: [27.2, 30.0, 31.7, 33.0] },
  { id: 'terrasanta', n: 'Terra Santa', box: [31.2, 34.8, 33.6, 36.2] },
  { id: 'galilea', n: 'Galilea', box: [32.6, 35.0, 33.1, 35.9] }
];
