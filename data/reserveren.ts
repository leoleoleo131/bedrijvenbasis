// Instellingen voor het reserveren van de vergaderruimte.
// Alles wat je wilt aanpassen (periode, tijden, duur) staat hier.

export const reserveren = {
  // URL van de Google Apps Script web-app (zie apps-script/README.md).
  // Leeg = de kalender toont alleen de beschikbaarheid, reserveren gaat dan niet.
  apiUrl: 'https://script.google.com/macros/s/AKfycbyRFHgnFS0S-lHA3Hj5taPuUguj3CixYm3vIpNr-zBfIL2OKEmVCROZQ2zATUBCHqg/exec',

  // Periode waarin geboekt kan worden (inclusief). Formaat JJJJ-MM-DD.
  vanaf: '2026-12-01',
  tot: '2027-02-28',

  // Tarieven (excl. btw), klein getoond onder de kalender
  tarieven: [
    { label: '2 uur', prijs: 35 },
    { label: 'Dagdeel (4 uur)', prijs: 65 },
    { label: 'Hele dag (8 uur)', prijs: 120 },
  ],

  // Huurders: momenteel één blok van max. 2 uur gratis
  huurderGratis: true,
  huurderTekst: 'Huurder van de Basis? Momenteel één blok van max. 2 uur gratis.',
  huurderVoorwaarden:
    'Gratis geldt voor één blok van maximaal 2 uur per keer. Twee of meer blokken achter elkaar zijn niet toegestaan als gratis gebruik: die worden wel gefactureerd volgens het tarief.',

  // Openingstijden vergaderruimte (hele uren). Laatste blok eindigt om `eindUur`.
  beginUur: 9,
  eindUur: 17,

  // Werkdagen: 1 = maandag … 5 = vrijdag (6 = za, 0 = zo)
  dagen: [1, 2, 3, 4, 5],

  // Te kiezen duur in uren
  duurOpties: [1, 2, 4, 8],

  // Gesloten dagen
  gesloten: ['2026-12-24', '2026-12-25', '2026-12-26', '2026-12-31', '2027-01-01'],
}

export type ReserverenConfig = typeof reserveren
