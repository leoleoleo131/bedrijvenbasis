# Reserveringen vergaderruimte: Google Sheet koppelen

De kalender op `/vergaderruimte/` schrijft elke reservering in een Google Sheet.
Die sheet is meteen de administratie: wie, welk bedrijf, e-mail, wanneer.
Dubbel boeken kan niet (de sheet wordt gecontroleerd vóór elke nieuwe rij), en
zowel de boeker als info@bedrijvenbasis.nl krijgen automatisch een mail.

## Eenmalig instellen (± 3 minuten)

1. Maak een nieuwe Google Sheet, bijv. **"Reserveringen vergaderruimte De Basis"**
   (met het Google-account dat de mails mag versturen).
2. In de sheet: **Extensies → Apps Script**.
3. Verwijder de voorbeeldcode, plak de inhoud van `Code.gs`, klik **Opslaan**.
4. Kies bovenin de functie **setup** en klik **▶ Uitvoeren** → geef toestemming
   (Google vraagt om toegang tot de sheet en om mail te versturen).
   Het tabblad "Reserveringen" verschijnt met kolomkoppen.
5. **Implementeren → Nieuwe implementatie** → tandwiel → **Web-app**
   - Uitvoeren als: **Ik**
   - Wie heeft toegang: **Iedereen**
   → **Implementeren** → kopieer de **web-app-URL** (eindigt op `/exec`).
6. Plak die URL in `data/reserveren.ts` bij `apiUrl`, commit en push → site bouwt opnieuw.

## Dagelijks gebruik

| Wat | Hoe |
|---|---|
| Reservering annuleren | Zet de kolom **Status** op `geannuleerd` → slot is direct weer vrij |
| Handmatig iemand inplannen | Voeg een rij toe (Datum `2026-12-03`, Van `10:00`, Tot `12:00`, Status `bevestigd`) |
| Dag blokkeren | Rij toevoegen van `09:00` tot `17:00` met naam "Geblokkeerd" |
| Periode/tijden wijzigen | Pas `data/reserveren.ts` én `CONFIG` bovenin `Code.gs` aan (gelijk houden) |

## Na een wijziging in Code.gs

Implementeren → **Implementaties beheren** → potlood → Versie: **Nieuwe versie** → Implementeren.
De URL blijft dan hetzelfde.
