/* Anno liturgico → punto della storia (rito romano e ambrosiano).
   at(data, rito) restituisce { v, ep, f, season, detail }: v = numero di tappa (0-based) + avanzamento (0..1) lungo la tappa.
   Il calendario è calcolato (Pasqua, Avvento, Quaresima…); l'abbinamento fra giorno liturgico e tappa segue i racconti
   che la liturgia proclama in quei giorni: è un'approssimazione di lettura, non un lezionario completo. */
(function () {
  const DAY = 864e5, U = (y, m, d) => new Date(Date.UTC(y, m, d)), add = (d, n) => new Date(d.getTime() + n * DAY), dn = d => Math.round(d.getTime() / DAY);
  const sunOnOrAfter = d => add(d, (7 - d.getUTCDay()) % 7);
  const ROM = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII'];
  const lerp = (x, x0, x1, v0, v1) => x1 <= x0 ? v0 : v0 + (v1 - v0) * Math.max(0, Math.min(1, (x - x0) / (x1 - x0)));
  function easter(y) {
    const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3),
      h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451),
      mo = Math.floor((h + l - 7 * m + 114) / 31), da = ((h + l - 7 * m + 114) % 31) + 1;
    return U(y, mo - 1, da);
  }
  function at0(date, rite) {
    const amb = rite === 'ambrosiano', y = date.getUTCFullYear(), m = date.getUTCMonth(), dd = date.getUTCDate(), wd = date.getUTCDay(), x = dn(date);
    const E = dn(easter(y)), adv = dn(amb ? sunOnOrAfter(U(y, 10, 12)) : sunOnOrAfter(U(y, 10, 27)));
    const R = (v, season, detail) => { v = Math.max(0, Math.min(36.99, v)); const ep = Math.floor(v); return { v, ep, f: v - ep, season, detail: detail || '' }; };
    const holy = amb ? 'Settimana Autentica' : 'Settimana Santa';
    if (x >= adv) {                                              // Avvento e Natale (fino al 31 dicembre)
      if (m === 11 && dd === 25) return R(3.9, 'Tempo di Natale', 'Natale del Signore');
      if (m === 11 && dd === 28) return R(9.5, 'Tempo di Natale', 'Santi Innocenti martiri');
      if (m === 11 && dd >= 26 && wd === 0) return R(8.7, 'Tempo di Natale', 'Santa Famiglia: la fuga in Egitto');
      if (m === 11 && dd === 26) return R(4.7, 'Tempo di Natale', 'Santo Stefano: i pastori a Betlemme');
      if (m === 11 && dd >= 27) return R(5.0, 'Tempo di Natale', 'Ottava di Natale: la Santa Famiglia a Betlemme');
      const w = Math.floor((x - adv) / 7) + 1, season = ROM[w] + ' settimana di Avvento';
      if (m === 11 && dd >= 17) {
        const pre = amb ? 'Ferie prenatalizie' : 'Dal 17 dicembre';
        if (amb && wd === 0) return R(0.95, season, 'Domenica dell’Incarnazione: l’Annunciazione');
        if (dd <= 19) return R(0.5, season, pre + ': Nazareth, Maria e Giuseppe');
        if (dd === 20) return R(0.95, season, pre + ': l’Annunciazione');
        if (dd === 21) return R(1.3, season, pre + ': la Visitazione');
        if (dd <= 23) return R(1.7, season, pre + ': Maria da Elisabetta');
        return R(2.6, season, pre + ': verso Betlemme');
      }
      return R(lerp(x, adv, dn(U(y, 11, 16)), 0, 0.45), season, 'L’attesa: la storia comincia a Nazareth');
    }
    if (m === 0 && dd === 1) return R(5.2, 'Tempo di Natale', 'Maria Madre di Dio');
    if (m === 0 && dd >= 2 && dd <= 5) return R(5.4, 'Tempo di Natale', 'La Santa Famiglia a Betlemme');
    if (m === 0 && dd === 6) return R(7.9, 'Tempo di Natale', 'Epifania del Signore: i Magi');
    const bx = dn(sunOnOrAfter(U(y, 0, 7)));
    if (x < bx) return R(lerp(x, dn(U(y, 0, 7)), bx - 1, 8.0, 12.95), 'Tempo di Natale', 'Dopo l’Epifania: Egitto e ritorno');
    if (x === bx) return R(14.6, 'Battesimo del Signore', 'Il Battesimo al Giordano');
    if (m === 1 && dd === 2) return R(5.85, 'Presentazione del Signore', 'Candelora: Gesù al Tempio');
    const lent = amb ? E - 42 : E - 46;
    if (x < lent) return R(lerp(x, bx + 1, lent - 1, 16.0, 21.0), amb ? 'Tempo dopo l’Epifania' : 'Tempo ordinario', 'Il ministero in Galilea');
    if (x < E - 42) return R(15.3, 'Quaresima', x === lent ? 'Mercoledì delle Ceneri: il deserto' : 'Dopo le Ceneri: il deserto');
    if (x < E - 7) {                                             // Quaresima: ogni settimana resta sul fatto della domenica
      const A = amb ? [[15.6, 'le tentazioni nel deserto'], [21.6, 'la Samaritana al pozzo'], [22.5, 'Gerusalemme: le feste'], [22.8, 'Gerusalemme: il cieco nato'], [25.8, 'Betania: Lazzaro']]
                    : [[15.6, 'le tentazioni nel deserto'], [24.5, 'la Trasfigurazione'], [21.6, 'la Samaritana al pozzo'], [22.8, 'Gerusalemme: il cieco nato'], [25.8, 'Betania: Lazzaro']];
      const k = Math.max(0, Math.min(4, Math.floor((x - (E - 42)) / 7)));
      return R(A[k][0], ROM[k + 1] + ' settimana di Quaresima', 'Vangelo della domenica: ' + A[k][1]);
    }
    if (x === E - 7) return R(26.9, 'Domenica delle Palme', 'L’ingresso a Gerusalemme');
    if (x < E - 3) return R(lerp(x, E - 6, E - 4, 26.95, 27.3), holy, 'Gerusalemme: il Tempio');
    if (x === E - 3) return R(28.0, holy, 'Giovedì Santo: Cenacolo e Getsemani');
    if (x === E - 2) return R(32.6, holy, 'Venerdì Santo: la Passione');
    if (x === E - 1) return R(33.0, holy, 'Sabato Santo: il sepolcro');
    if (x === E) return R(33.7, 'Pasqua di Risurrezione', 'La Risurrezione');
    if (x <= E + 7) return R(lerp(x, E + 1, E + 7, 34.05, 35.0), 'Ottava di Pasqua', 'Il Risorto: la via di Emmaus');
    if (x < E + 39) return R(lerp(x, E + 8, E + 38, 35.0, 36.0), 'Tempo di Pasqua', 'Il Risorto in Galilea e a Gerusalemme');
    if (x === E + 39) return R(36.9, 'Tempo di Pasqua', 'Ascensione del Signore');
    if (x < E + 49) return R(36.99, 'Tempo di Pasqua', 'In attesa dello Spirito, nel Cenacolo');
    if (x === E + 49) return R(36.99, 'Pentecoste', 'Il Cenacolo: la Chiesa nasce');
    const ck = adv - 7;
    if (x < ck) return R(lerp(x, E + 50, ck - 1, 17.0, 26.0), amb ? 'Tempo dopo Pentecoste' : 'Tempo ordinario', 'Il ministero: dalla Galilea a Gerusalemme');
    if (x === ck) return R(32.8, 'Cristo Re dell’universo', 'Il Re sulla croce');
    return R(lerp(x, ck + 1, adv - 1, 26.0, 27.0), amb ? 'Tempo dopo Pentecoste' : 'Tempo ordinario', 'Ultima settimana: Gerusalemme');
  }
  /* Perché in quel giorno il pallino sta lì: due righe di spiegazione, scelte in base al racconto che la liturgia proclama */
  const WHY = [
    [/Domenica dell’Incarnazione/, 'Si legge l’Annunciazione: a Nazareth l’angelo annuncia a Maria la nascita di Gesù.'],
    [/Nazareth, Maria e Giuseppe/, 'Il Natale è vicino: Maria e Giuseppe sono ancora a Nazareth, in attesa.'],
    [/l’Annunciazione$/, 'Si legge l’Annunciazione: a Nazareth l’angelo annuncia a Maria la nascita di Gesù.'],
    [/la Visitazione/, 'Si legge la Visitazione: Maria va a piedi in Giudea, dalla cugina Elisabetta.'],
    [/Maria da Elisabetta/, 'La liturgia resta con Maria presso Elisabetta, in Giudea, fino alla nascita di Giovanni Battista.'],
    [/verso Betlemme/, 'Alla vigilia di Natale Maria e Giuseppe sono in viaggio verso Betlemme per il censimento.'],
    [/L’attesa/, 'In Avvento si attende il Natale: il racconto riparte da Nazareth, prima dell’Annunciazione.'],
    [/Natale del Signore/, 'A Natale si celebra la nascita di Gesù: il pallino è a Betlemme.'],
    [/Santi Innocenti/, 'Si ricordano i bambini uccisi da Erode: il racconto è alla strage di Betlemme.'],
    [/Santa Famiglia: la fuga/, 'Festa della Santa Famiglia: il Vangelo racconta la fuga in Egitto, lontano da Erode.'],
    [/Santo Stefano/, 'Il giorno dopo Natale la liturgia resta a Betlemme, con i pastori alla mangiatoia.'],
    [/Ottava di Natale/, 'Nell’ottava di Natale la Santa Famiglia è ancora a Betlemme, prima dell’arrivo dei Magi.'],
    [/Maria Madre di Dio/, 'Si celebra Maria Madre di Dio: il racconto è a Betlemme, con il Bambino.'],
    [/La Santa Famiglia a Betlemme/, 'Il tempo di Natale continua: la Santa Famiglia è ancora a Betlemme.'],
    [/Epifania/, 'All’Epifania arrivano i Magi a Betlemme: adorano il Bambino e portano i doni.'],
    [/Dopo l’Epifania/, 'Il racconto va avanti: la minaccia di Erode, la fuga in Egitto e il ritorno a Nazareth.'],
    [/Il Battesimo al Giordano/, 'Nel Battesimo del Signore Gesù si fa battezzare da Giovanni nel Giordano.'],
    [/Candelora/, 'Quaranta giorni dopo il Natale Gesù è presentato al Tempio di Gerusalemme.'],
    [/ministero in Galilea/, 'Si legge l’inizio del ministero di Gesù: il pallino è in Galilea, intorno al lago.'],
    [/il deserto/, 'La Quaresima comincia con i quaranta giorni di Gesù nel deserto.'],
    [/Vangelo della domenica: (.*)$/, null],
    [/ingresso a Gerusalemme/, 'Domenica delle Palme: Gesù entra a Gerusalemme, accolto dalla folla.'],
    [/Gerusalemme: il Tempio/, 'Prima del Triduo si leggono gli ultimi insegnamenti di Gesù nel Tempio.'],
    [/Giovedì Santo/, 'Giovedì Santo: l’Ultima Cena nel Cenacolo, poi la preghiera nel Getsemani.'],
    [/Venerdì Santo/, 'Venerdì Santo: la Passione, dai processi al Calvario e alla croce.'],
    [/Sabato Santo/, 'Sabato Santo: Gesù è nel sepolcro e la Chiesa attende la Risurrezione.'],
    [/La Risurrezione/, 'A Pasqua si proclama la Risurrezione: il sepolcro è vuoto.'],
    [/Emmaus/, 'Nell’ottava di Pasqua si leggono le apparizioni del Risorto, come quella di Emmaus.'],
    [/Galilea e a Gerusalemme/, 'Nel tempo pasquale il Risorto appare ai discepoli, in Galilea e a Gerusalemme.'],
    [/Ascensione/, 'All’Ascensione Gesù sale al cielo davanti ai discepoli.'],
    [/In attesa dello Spirito/, 'I discepoli attendono lo Spirito Santo nel Cenacolo, a Gerusalemme.'],
    [/Cenacolo: la Chiesa nasce/, 'A Pentecoste lo Spirito scende sui discepoli nel Cenacolo: nasce la Chiesa.'],
    [/dalla Galilea a Gerusalemme/, 'Nel resto dell’anno si legge il cammino di Gesù dalla Galilea a Gerusalemme.'],
    [/Il Re sulla croce/, 'A Cristo Re si legge il Vangelo della croce: il Re è sul Calvario.'],
    [/Ultima settimana/, 'A fine anno si leggono gli ultimi discorsi di Gesù a Gerusalemme.']
  ];
  function at(date, rite) {
    const r = at0(date, rite);
    for (const [re, txt] of WHY) { const m = re.exec(r.detail); if (m) { r.why = txt || ('Il pallino resta dove porta il Vangelo della domenica: ' + m[1] + '.'); break; } }
    if (!r.why) r.why = '';
    return r;
  }
  window.LITURGIA = { at, easter };
})();
