// Instellingen voor het reserveren van de vergaderruimte.
// Alles wat je wilt aanpassen (periode, tijden, duur) staat hier.

export const reserveren = {
  // URL van de Google Apps Script web-app (zie apps-script/README.md).
  // Leeg = de kalender toont alleen de beschikbaarheid, reserveren gaat dan niet.
  apiUrl: 'https://script.google.com/macros/s/AKfycbyRFHgnFS0S-lHA3Hj5taPuUguj3CixYm3vIpNr-zBfIL2OKEmVCROZQ2zATUBCHqg/exec',

  // Periode waarin geboekt kan worden (inclusief). Formaat JJJJ-MM-DD.
  vanaf: '2026-11-01',
  tot: '2027-02-28',

  // Tarieven (excl. btw), klein getoond onder de kalender
  tarieven: [
    { label: '1 uur', prijs: 25 },
    { label: '2 uur', prijs: 45 },
    { label: 'Dagdeel (4 uur)', prijs: 85 },
    { label: 'Hele dag (8 uur)', prijs: 160 },
  ],

  // Huurders: 1 of 2 uur gratis, dagdeel en hele dag met korting
  huurderGratis: true,
  huurderKorting: 50, // procent, op dagdeel en hele dag
  huurderTekst: 'Huurder van de Basis? 1 of 2 uur is gratis, een dagdeel of hele dag krijg je 50% korting.',
  huurderVoorwaarden:
    'Gratis geldt voor één blok van maximaal 2 uur per keer. Twee of meer blokken achter elkaar tellen niet als gratis gebruik: die worden gefactureerd met 50% huurderskorting.',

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

// Prijs excl. btw voor een boeking. 0 = gratis.
export function prijsVoor(uren: number, huurder: boolean): number {
  const t = reserveren.tarieven
  const basis = uren <= 1 ? t[0].prijs : uren <= 2 ? t[1].prijs : uren <= 4 ? t[2].prijs : t[3].prijs
  if (!huurder) return basis
  if (reserveren.huurderGratis && uren <= 2) return 0
  return basis * (100 - reserveren.huurderKorting) / 100
}

export const euro = (n: number) =>
  '€' + (Number.isInteger(n) ? String(n) : n.toFixed(2).replace('.', ','))
