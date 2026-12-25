/* Spostamenti per ogni tappa (chiave = numero della tappa).
   actor: { who, c?:colore, from?:id stazione di partenza, legs:[...] }
   leg:   { r:'id percorso', rev?:true }  segue il tracciato disegnato
        | { to:'id stazione' }            linea diretta (con fattore 1,25 per i sentieri)
   m = modo: walk (a piedi, 3,8 km/h ≈ 30 km/giorno) · donkey (famiglia con asino, 2,8 km/h ≈ 22 km/giorno)
             caravan (carovana, 3,1 km/h ≈ 25 km/giorno) · boat (barca sul lago, 5 km/h)
   hyp:true = spostamento ricostruito dalla sequenza dei luoghi, non descritto in modo esplicito dai testi. */
const SPEED = { walk: 3.8, donkey: 2.8, caravan: 3.1, boat: 5 };
const MODE_TXT = { walk: 'a piedi', donkey: 'con l’asino', caravan: 'in carovana', boat: 'in barca' };
const DAY_H = 8;       // ore di cammino al giorno
const MOVES = {
  1:  { actors: [{ who: 'Maria', c: '#2f6fa3', from: 'nazareth', legs: [] }] },
  2:  { actors: [{ who: 'Maria', c: '#2f6fa3', legs: [{ r: 'visit', m: 'walk' }] }] },
  3:  { actors: [{ who: 'Maria e Giuseppe', c: '#2f6fa3', legs: [{ r: 'census', m: 'donkey' }] }] },
  4:  { actors: [{ who: 'Gesù, Maria e Giuseppe', c: '#2f6fa3', from: 'bethlehem', legs: [] }] },
  5:  { actors: [{ who: 'I pastori', c: '#5f8a2d', from: 'shepherds', legs: [{ to: 'bethlehem', m: 'walk', hyp: true }] }] },
  6:  { actors: [{ who: 'Gesù, Maria e Giuseppe', c: '#2f6fa3', legs: [{ r: 'present', m: 'donkey' }] }] },
  7:  { actors: [
        { who: 'Melchiorre e Gaspare, da Persia e Babilonia', c: '#8e44ad', legs: [{ r: 'magi1', m: 'caravan' }] },
        { who: 'Baldassarre, dall’Arabia', c: '#b5651d', legs: [{ r: 'magi2', m: 'caravan' }] }] },
  8:  { actors: [{ who: 'I Magi', c: '#8e44ad', legs: [{ r: 'magi3', m: 'caravan' }, { r: 'magiret', m: 'caravan' }] }] },
  9:  { actors: [{ who: 'Gesù, Maria e Giuseppe', c: '#2f6fa3', legs: [{ r: 'flight', m: 'donkey' }] }] },
  10: { actors: [{ who: 'I soldati di Erode (ricostruzione)', c: '#7a1f1f', from: 'jerusalem', legs: [{ r: 'hebN', rev: true, m: 'walk' }, { r: 'hebS', rev: true, m: 'walk' }] }] },
  11: { actors: [{ who: 'Gesù, Maria e Giuseppe', c: '#2f6fa3', legs: [{ r: 'egypt', m: 'donkey' }] }] },
  12: { actors: [{ who: 'Gesù, Maria e Giuseppe', c: '#2f6fa3', legs: [{ r: 'return', m: 'donkey' }] }] },
  13: { actors: [{ who: 'Gesù', from: 'nazareth', legs: [] }] },
  14: { actors: [
        { who: 'Gesù (a 12 anni)', into: 1, legs: [{ r: 'twelve', m: 'walk' }] },   // into: finché sale a Gerusalemme viaggia con la famiglia (un solo pallino)
        { who: 'Maria e Giuseppe', joint: 'Maria, Gesù e Giuseppe', c: '#2f6fa3', legs: [{ r: 'twelve', m: 'walk' }, { r: 'j2bee', m: 'walk', hyp: true }, { r: 'j2bee', rev: true, m: 'walk', hyp: true }] }] },
  15: { actors: [{ who: 'Gesù', legs: [{ r: 'bapt', m: 'walk' }] }] },
  16: { actors: [{ who: 'Gesù', legs: [{ r: 'tempt', m: 'walk' }] }] },
  17: { actors: [{ who: 'Gesù', legs: [{ r: 'tocana', m: 'walk' }] }] },
  18: { actors: [{ who: 'Gesù', legs: [{ r: 'n2c', m: 'walk' }] }] },
  19: { actors: [{ who: 'Gesù', from: 'capernaum', legs: [{ r: 'shoreN', m: 'walk' }, { r: 'shoreN', rev: true, m: 'walk' }, { r: 'shoreW', m: 'walk' }] }] },
  20: { actors: [{ who: 'Gesù', from: 'capernaum', legs: [{ to: 'tabgha', m: 'walk', hyp: true }, { to: 'capernaum', m: 'walk', hyp: true }, { r: 'shoreN', m: 'walk' }] }] },
  21: { actors: [{ who: 'Gesù', legs: [{ r: 'lake', m: 'boat' }, { r: 'kursi2nain', m: 'walk' }, { r: 'nain2mag', m: 'walk' }] }] },
  22: { actors: [{ who: 'Gesù', legs: [{ r: 'samaria', m: 'walk' }] }] },
  23: { actors: [{ who: 'Gesù', from: 'jerusalem', legs: [] }] },
  24: { actors: [{ who: 'Gesù e i discepoli', legs: [{ r: 'north', m: 'walk' }] }] },
  25: { actors: [{ who: 'Gesù e i discepoli', legs: [{ r: 'tabor', m: 'walk' }] }] },
  26: { actors: [{ who: 'Gesù e i discepoli', legs: [{ r: 'last', m: 'walk' }] }] },
  27: { actors: [{ who: 'Gesù', from: 'j-bethany', legs: [{ to: 'j-bethphage', m: 'walk', hyp: true }, { r: 'j-entry', m: 'donkey' }] }] },
  28: { actors: [{ who: 'Gesù e i discepoli', from: 'j-temple', legs: [{ r: 'j-sup', m: 'walk' }] }] },
  29: { actors: [{ who: 'Gesù e i discepoli', legs: [{ r: 'j-geth', m: 'walk' }] }] },
  30: { actors: [{ who: 'Gesù, arrestato', legs: [{ r: 'j-annas', m: 'walk' }] }] },
  31: { actors: [{ who: 'Gesù, condotto da Pilato', legs: [{ r: 'j-pilate', m: 'walk' }, { r: 'j-antipas', m: 'walk' }, { to: 'j-palace', m: 'walk', hyp: true }] }] },
  32: { actors: [
        { who: 'Via Crucis (ipotesi A: dal palazzo di Erode)', legs: [{ r: 'j-dolorosa-b', m: 'walk' }] },
        { who: 'Via Crucis (ipotesi B: dall’Antonia)', c: '#8a6d3b', legs: [{ r: 'j-dolorosa', m: 'walk' }] }] },
  33: { actors: [{ who: 'Giuseppe d’Arimatea e Nicodemo portano il corpo', c: '#555', from: 'j-golgotha', legs: [{ to: 'j-gardentomb', m: 'walk' }] }] },
  34: { actors: [{ who: 'Maria di Magdala', c: '#2f6fa3', from: 'j-gardentomb', legs: [{ to: 'j-cenacle', m: 'walk', hyp: true }] }] },
  35: { actors: [
        { who: 'Discepoli di Emmaus (el-Qubeibeh, 60 stadi)', c: '#2f6fa3', legs: [{ r: 'em1', m: 'walk' }, { r: 'em1', rev: true, m: 'walk' }] },
        { who: 'Discepoli di Emmaus (Abu Ghosh)', c: '#b5651d', legs: [{ r: 'em2', m: 'walk' }, { r: 'em2', rev: true, m: 'walk' }] },
        { who: 'Discepoli di Emmaus (Nicopoli, 160 stadi)', c: '#8e44ad', legs: [{ r: 'em3', m: 'walk' }, { r: 'em3', rev: true, m: 'walk' }] }] },
  36: { actors: [{ who: 'I discepoli', c: '#2f6fa3', legs: [{ r: 'galilee', m: 'walk' }] }] },
  37: { actors: [{ who: 'Gesù e i discepoli', legs: [{ r: 'j-ascension', m: 'walk' }, { to: 'j-bethany', m: 'walk', hyp: true }] }] }
};
