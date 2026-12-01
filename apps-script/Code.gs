/**
 * Reserveringen vergaderruimte De Basis
 *
 * Deze code hoort in een Google Sheet: Extensies → Apps Script → plak dit bestand.
 * Daarna: Implementeren → Nieuwe implementatie → Web-app
 *   Uitvoeren als: Ik  ·  Toegang: Iedereen
 * De web-app-URL komt in data/reserveren.ts (apiUrl).
 *
 * Annuleren: zet in de kolom "Status" het woord "geannuleerd". Het tijdslot komt
 * dan direct weer vrij op de website.
 */

// Instellingen (houd gelijk aan data/reserveren.ts)
var CONFIG = {
  vanaf: '2026-11-01',
  tot: '2027-02-28',
  beginUur: 9,
  eindUur: 17,
  dagen: [1, 2, 3, 4, 5],
  duurOpties: [1, 2, 4, 8],
  gesloten: ['2026-12-24', '2026-12-25', '2026-12-26', '2026-12-31', '2027-01-01'],
  maxActiefPerEmail: 3,            // max. aantal openstaande reserveringen per e-mailadres
  eigenaarEmail: 'info@bedrijvenbasis.nl',
  kopieEmail: 'leo@kooistra.com', // krijgt elke nieuwe reservering ook (bcc)
  afzenderNaam: 'De Basis Leeuwarden',
};

var TABBLAD = 'Reserveringen';
var KOLOMMEN = ['Aangemaakt', 'Datum', 'Dag', 'Van', 'Tot', 'Uren', 'Naam', 'Bedrijf', 'E-mail', 'Status', 'Opmerking', 'Huurder', 'Factuurgegevens'];
var DAGNAMEN = ['zondag', 'maandag', 'dinsdag', 'woensdag', 'donderdag', 'vrijdag', 'zaterdag'];
var MAANDEN = ['januari', 'februari', 'maart', 'april', 'mei', 'juni', 'juli', 'augustus', 'september', 'oktober', 'november', 'december'];

// Eenmalig handmatig draaien (▶ in de editor) om het tabblad netjes op te zetten.
function setup() {
  var sh = blad_();
  SpreadsheetApp.getActive().toast('Tabblad "' + TABBLAD + '" staat klaar.');
  return sh.getName();
}

// GET → bezette tijdsloten { ok, bezet: [{datum, van, tot}] }
function doGet() {
  var rijen = actieveRijen_();
  var bezet = rijen.map(function (r) { return { datum: r.datum, van: r.van, tot: r.tot }; });
  return json_({ ok: true, bezet: bezet });
}

// POST (text/plain JSON) → nieuwe reservering
function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(15000);
  } catch (err) {
    return json_({ ok: false, fout: 'Het is even druk. Probeer het over een paar seconden opnieuw.' });
  }

  try {
    var d = JSON.parse((e && e.postData && e.postData.contents) || '{}');

    // Honeypot tegen spambots
    if (d.website) return json_({ ok: true });

    var naam = schoon_(d.naam, 100);
    var bedrijf = schoon_(d.bedrijf, 120);
    var email = schoon_(d.email, 160).toLowerCase();
    var datum = String(d.datum || '');
    var van = parseInt(d.van, 10);
    var uren = parseInt(d.uren, 10);
    var huurder = d.huurder === true;
    var factuur = huurder ? '' : schoon_(d.factuur, 300);

    if (!naam) return fout_('Vul je naam in.');
    if (!bedrijf) return fout_('Vul je bedrijfsnaam in.');
    if (!huurder && !factuur) return fout_('Vul je factuurgegevens in.');
    if (!huurder && !email) return fout_('Vul je e-mailadres in.');
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return fout_('Dit e-mailadres klopt niet.');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(datum)) return fout_('Ongeldige datum.');
    if (datum < CONFIG.vanaf || datum > CONFIG.tot) return fout_('Deze datum valt buiten de reserveerperiode.');
    if (CONFIG.gesloten.indexOf(datum) !== -1) return fout_('De vergaderruimte is op deze dag gesloten.');
    var dag = weekdag_(datum);
    if (CONFIG.dagen.indexOf(dag) === -1) return fout_('Op deze dag kan niet gereserveerd worden.');
    if (CONFIG.duurOpties.indexOf(uren) === -1) return fout_('Kies 1, 2 of 4 uur of de hele dag.');
    if (isNaN(van) || van < CONFIG.beginUur || van + uren > CONFIG.eindUur) return fout_('Dit tijdstip is niet beschikbaar.');
    if (datum < vandaag_()) return fout_('Deze datum is al voorbij.');
    if (datum === vandaag_() && van <= parseInt(Utilities.formatDate(new Date(), 'Europe/Amsterdam', 'H'), 10)) return fout_('Dit tijdstip is al voorbij.');

    var tot = van + uren;
    var rijen = actieveRijen_();

    var overlap = rijen.some(function (r) {
      return r.datum === datum && van < r.tot && tot > r.van;
    });
    if (overlap) return fout_('Net te laat, dit tijdslot is zojuist gereserveerd. Kies een ander tijdstip.', 'bezet');

    var vanafVandaag = vandaag_();
    var actiefVoorEmail = email ? rijen.filter(function (r) { return r.email === email && r.datum >= vanafVandaag; }).length : 0;
    if (actiefVoorEmail >= CONFIG.maxActiefPerEmail) {
      return fout_('Je hebt al ' + actiefVoorEmail + ' reserveringen open staan. Neem contact op als je meer wilt reserveren.');
    }

    var vanTxt = uur_(van), totTxt = uur_(tot);
    blad_().appendRow([
      Utilities.formatDate(new Date(), 'Europe/Amsterdam', 'yyyy-MM-dd HH:mm'),
      datum, DAGNAMEN[dag], vanTxt, totTxt, uren, naam, bedrijf, email, 'bevestigd', '', huurder ? 'ja' : 'nee', factuur,
    ]);

    mails_({ naam: naam, bedrijf: bedrijf, email: email, datum: datum, dag: dag, van: vanTxt, tot: totTxt, uren: uren, huurder: huurder, factuur: factuur });

    return json_({ ok: true });
  } catch (err) {
    return json_({ ok: false, fout: 'Er ging iets mis. Probeer het opnieuw of bel (+31) 58 203 00 88.' });
  } finally {
    lock.releaseLock();
  }
}

// Helpers

function blad_() {
  var ss = SpreadsheetApp.getActive();
  var sh = ss.getSheetByName(TABBLAD);
  if (!sh) {
    sh = ss.insertSheet(TABBLAD, 0);
    sh.getRange(1, 1, 1, KOLOMMEN.length).setValues([KOLOMMEN]).setFontWeight('bold').setBackground('#FEDF0B');
    sh.setFrozenRows(1);
    sh.getRange('A:F').setNumberFormat('@'); // als tekst bewaren, geen datum-conversie
    sh.setColumnWidths(1, KOLOMMEN.length, 130);
    var regel = SpreadsheetApp.newDataValidation().requireValueInList(['bevestigd', 'geannuleerd'], true).build();
    sh.getRange('J2:J').setDataValidation(regel);
  }
  // Nieuwe kolommen achteraan in bestaande sheets ook een kop geven
  if (sh.getRange(1, KOLOMMEN.length).getValue() !== KOLOMMEN[KOLOMMEN.length - 1]) {
    sh.getRange(1, 1, 1, KOLOMMEN.length).setValues([KOLOMMEN]).setFontWeight('bold').setBackground('#FEDF0B');
  }
  return sh;
}

function actieveRijen_() {
  var sh = blad_();
  var n = sh.getLastRow() - 1;
  if (n < 1) return [];
  var waarden = sh.getRange(2, 1, n, KOLOMMEN.length).getDisplayValues();
  return waarden
    .map(function (r) {
      return {
        datum: String(r[1]).trim(),
        van: parseInt(r[3], 10),
        tot: parseInt(r[4], 10),
        email: String(r[8]).trim().toLowerCase(),
        status: String(r[9]).trim().toLowerCase(),
      };
    })
    .filter(function (r) { return r.datum && !isNaN(r.van) && !isNaN(r.tot) && r.status !== 'geannuleerd'; });
}

function mails_(r) {
  var datumNl = DAGNAMEN[r.dag] + ' ' + parseInt(r.datum.slice(8, 10), 10) + ' ' + MAANDEN[parseInt(r.datum.slice(5, 7), 10) - 1] + ' ' + r.datum.slice(0, 4);
  var wanneer = datumNl + ', ' + r.van + ' tot ' + r.tot + ' uur';
  var prijs = r.huurder && r.uren <= 2
    ? 'Gratis voor huurders (één blok van max. 2 uur). Twee of meer blokken achter elkaar worden gefactureerd met 50% huurderskorting.'
    : r.huurder && r.uren === 4 ? '€42,50 excl. btw (dagdeel, 50% huurderskorting). Dit wordt verrekend op je factuur.'
    : r.huurder ? '€80 excl. btw (hele dag, 50% huurderskorting). Dit wordt verrekend op je factuur.'
    : r.uren <= 1 ? '€25 excl. btw (1 uur). Je ontvangt hiervoor een factuur.'
    : r.uren <= 2 ? '€45 excl. btw (2 uur). Je ontvangt hiervoor een factuur.'
    : r.uren === 4 ? '€85 excl. btw (dagdeel). Je ontvangt hiervoor een factuur.'
    : '€160 excl. btw (hele dag). Je ontvangt hiervoor een factuur.';

  var gcal = 'https://calendar.google.com/calendar/render?action=TEMPLATE'
    + '&text=' + encodeURIComponent('Vergaderruimte De Basis')
    + '&dates=' + r.datum.replace(/-/g, '') + 'T' + r.van.replace(':', '') + '00/' + r.datum.replace(/-/g, '') + 'T' + r.tot.replace(':', '') + '00'
    + '&ctz=Europe/Amsterdam'
    + '&location=' + encodeURIComponent('Mr. P.J. Troelstraweg 149, 8919 AA Leeuwarden');

  var p = r.datum.split('-');
  var off = Utilities.formatDate(new Date(Date.UTC(+p[0], +p[1] - 1, +p[2], 12)), 'Europe/Amsterdam', 'XXX');
  var outlook = 'https://outlook.office.com/calendar/0/deeplink/compose?path=%2Fcalendar%2Faction%2Fcompose&rru=addevent'
    + '&subject=' + encodeURIComponent('Vergaderruimte De Basis')
    + '&startdt=' + encodeURIComponent(r.datum + 'T' + r.van + ':00' + off)
    + '&enddt=' + encodeURIComponent(r.datum + 'T' + r.tot + ':00' + off)
    + '&location=' + encodeURIComponent('Mr. P.J. Troelstraweg 149, 8919 AA Leeuwarden');

  var html =
    '<div style="font-family:Arial,sans-serif;font-size:15px;color:#111;line-height:1.5">' +
    '<p>Hoi ' + esc_(r.naam || r.bedrijf) + ',</p>' +
    '<p>Je reservering van de vergaderruimte staat vast:</p>' +
    '<table style="border-collapse:collapse;margin:12px 0">' +
    rij_('Wanneer', wanneer) + rij_('Bedrijf', r.bedrijf) + rij_('Prijs', prijs) +
    rij_('Adres', 'Mr. P.J. Troelstraweg 149, 8919 AA Leeuwarden') +
    '</table>' +
    '<p>Loop na de hoofdingang de lange gang in; aan het einde bij de kantine is de vergaderruimte direct rechts. Koffie, thee en water staan klaar. Parkeren is gratis.</p>' +
    '<p>Zet in je agenda: <a href="' + gcal + '" style="color:#111;font-weight:bold">Google Agenda</a> · <a href="' + outlook + '" style="color:#111;font-weight:bold">Outlook</a></p>' +
    '<p>Kun je toch niet? Antwoord dan even op deze mail, dan geven we het tijdslot weer vrij.</p>' +
    '<p>Tot dan!<br>De Basis Leeuwarden<br>(+31) 58 203 00 88</p></div>';

  if (r.email) MailApp.sendEmail({
    to: r.email,
    subject: 'Bevestiging vergaderruimte De Basis: ' + wanneer,
    htmlBody: html,
    name: CONFIG.afzenderNaam,
    replyTo: CONFIG.eigenaarEmail,
  });

  var melding = {
    to: CONFIG.eigenaarEmail,
    subject: 'Nieuwe reservering vergaderruimte: ' + wanneer,
    htmlBody: '<div style="font-family:Arial,sans-serif;font-size:15px">' +
      '<table style="border-collapse:collapse">' +
      rij_('Wanneer', wanneer) + rij_('Naam', r.naam) + rij_('Bedrijf', r.bedrijf) + rij_('E-mail', r.email) + rij_('Huurder', r.huurder ? 'ja' : 'nee') +
      (r.factuur ? rij_('Factuurgegevens', r.factuur) : '') +
      '</table><p><a href="' + SpreadsheetApp.getActive().getUrl() + '">Open het overzicht</a></p></div>',
    name: 'Reserveringen website',
  };
  if (r.email) melding.replyTo = r.email;
  if (CONFIG.kopieEmail) melding.bcc = CONFIG.kopieEmail;
  MailApp.sendEmail(melding);
}

function rij_(k, v) {
  return '<tr><td style="padding:4px 16px 4px 0;color:#747474">' + k + '</td><td style="padding:4px 0"><strong>' + esc_(v) + '</strong></td></tr>';
}
function esc_(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
function schoon_(s, max) { return String(s || '').replace(/[\r\n\t]+/g, ' ').replace(/^[=+\-@]+/, '').trim().slice(0, max); }
function uur_(h) { return (h < 10 ? '0' : '') + h + ':00'; }
function weekdag_(iso) { var p = iso.split('-'); return new Date(Date.UTC(+p[0], +p[1] - 1, +p[2])).getUTCDay(); }
function vandaag_() { return Utilities.formatDate(new Date(), 'Europe/Amsterdam', 'yyyy-MM-dd'); }
function fout_(msg, code) { return json_({ ok: false, fout: msg, code: code || 'ongeldig' }); }
function json_(obj) { return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON); }
