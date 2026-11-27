'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, Check, Loader2 } from 'lucide-react'
import { reserveren as cfg, prijsVoor, euro } from '@/data/reserveren'

type Bezet = { datum: string; van: number; tot: number }
type Status = 'idle' | 'versturen' | 'klaar' | 'fout'

const MAANDEN = ['januari', 'februari', 'maart', 'april', 'mei', 'juni', 'juli', 'augustus', 'september', 'oktober', 'november', 'december']
const DAGEN_KORT = ['ma', 'di', 'wo', 'do', 'vr', 'za', 'zo']
const DAGEN = ['zondag', 'maandag', 'dinsdag', 'woensdag', 'donderdag', 'vrijdag', 'zaterdag']

const isGeconfigureerd = !!cfg.apiUrl && !cfg.apiUrl.includes('PLACEHOLDER')
const isDemo = !isGeconfigureerd && process.env.NODE_ENV === 'development'

const pad = (n: number) => String(n).padStart(2, '0')
const iso = (y: number, m: number, d: number) => `${y}-${pad(m + 1)}-${pad(d)}`
const uur = (h: number) => `${pad(h)}:00`
const vandaagIso = () => {
  const n = new Date()
  return iso(n.getFullYear(), n.getMonth(), n.getDate())
}
const weekdag = (s: string) => {
  const [y, m, d] = s.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay()
}
const mooieDatum = (s: string) => {
  const [y, m, d] = s.split('-').map(Number)
  return `${DAGEN[weekdag(s)]} ${d} ${MAANDEN[m - 1]}${y !== new Date().getFullYear() ? ' ' + y : ''}`
}

// Offset van Europe/Amsterdam op een datum, bijv. '+01:00' (winter) of '+02:00' (zomer)
const amsOffset = (d: string) => {
  const [y, m, dd] = d.split('-').map(Number)
  const naam = new Intl.DateTimeFormat('en-US', { timeZone: 'Europe/Amsterdam', timeZoneName: 'shortOffset' })
    .formatToParts(new Date(Date.UTC(y, m - 1, dd, 12))).find(p => p.type === 'timeZoneName')?.value || 'GMT+1'
  const [, teken = '+', h = '1', min = '0'] = naam.match(/GMT([+-])?(\d+)?(?::(\d+))?/) || []
  return `${teken}${pad(Number(h))}:${pad(Number(min))}`
}

const ADRES = 'Mr. P.J. Troelstraweg 149, 8919 AA Leeuwarden'
const TITEL = 'Vergaderruimte De Basis'

function agendaLinks(d: string, van: number, tot: number) {
  const off = amsOffset(d)
  const start = `${d}T${uur(van)}:00${off}`
  const eind = `${d}T${uur(tot)}:00${off}`
  const kort = d.replace(/-/g, '')
  const google = 'https://calendar.google.com/calendar/render?action=TEMPLATE'
    + `&text=${encodeURIComponent(TITEL)}&dates=${kort}T${pad(van)}0000/${kort}T${pad(tot)}0000`
    + `&ctz=Europe/Amsterdam&location=${encodeURIComponent(ADRES)}`
  const outlookQs = `subject=${encodeURIComponent(TITEL)}&startdt=${encodeURIComponent(start)}&enddt=${encodeURIComponent(eind)}`
    + `&location=${encodeURIComponent(ADRES)}&path=%2Fcalendar%2Faction%2Fcompose&rru=addevent`
  const utc = (t: string) => new Date(t).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '')
  const ics = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//De Basis//Reserveren//NL', 'BEGIN:VEVENT',
    `UID:${kort}-${van}-${Date.now()}@bedrijvenbasis.nl`, `DTSTAMP:${utc(new Date().toISOString())}`,
    `DTSTART:${utc(start)}`, `DTEND:${utc(eind)}`, `SUMMARY:${TITEL}`, `LOCATION:${ADRES.replace(/,/g, '\\,')}`,
    'END:VEVENT', 'END:VCALENDAR',
  ].join('\r\n')
  return {
    google,
    outlook: `https://outlook.office.com/calendar/0/deeplink/compose?${outlookQs}`,
    ics: `data:text/calendar;charset=utf-8,${encodeURIComponent(ics)}`,
  }
}

// Overzicht van één dag: welke uren vrij, gereserveerd, voorbij of van jou zijn
function DagBalk({ datum, bezet, keuze, eigenLabel }: {
  datum: string; bezet: Bezet[]; keuze?: { van: number; tot: number }; eigenLabel?: string
}) {
  const vandaag = vandaagIso()
  const nuUur = new Date().getHours()
  const uren = Array.from({ length: cfg.eindUur - cfg.beginUur }, (_, i) => cfg.beginUur + i)
  const isKeuze = (h: number) => !!keuze && h >= keuze.van && h < keuze.tot
  return (
    <div>
      <div className="grid gap-[3px]" style={{ gridTemplateColumns: `repeat(${uren.length}, minmax(0, 1fr))` }}>
        {uren.map(h => {
          const eigen = isKeuze(h)
          const bz = !eigen && bezet.some(b => b.datum === datum && h >= b.van && h < b.tot)
          const voorbij = !eigen && !bz && datum === vandaag && h <= nuUur
          return (
            <div key={h}
              title={`${uur(h)} tot ${uur(h + 1)}: ${eigen ? (eigenLabel || 'jouw keuze') : bz ? 'gereserveerd' : voorbij ? 'voorbij' : 'vrij'}`}
              className={[
                'h-7 rounded-[4px] border',
                eigen ? 'bg-primary border-primary'
                  : bz ? 'bg-black/70 border-black/70'
                  : voorbij ? 'bg-black/5 border-transparent'
                  : 'bg-white border-black/10',
              ].join(' ')}
            />
          )
        })}
      </div>
      <div className="grid text-[10px] text-muted mt-1" style={{ gridTemplateColumns: `repeat(${uren.length}, minmax(0, 1fr))` }}>
        {uren.map(h => <span key={h}>{h}</span>)}
      </div>
      <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-muted mt-2">
        <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-sm bg-white border border-black/20" />Vrij</span>
        <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-sm bg-black/70" />Gereserveerd</span>
        {keuze && <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-sm bg-primary" />{eigenLabel || 'Jouw keuze'}</span>}
      </div>
    </div>
  )
}

// Demo-opslag voor lokaal testen zolang de Apps Script-URL nog niet is ingevuld
const demoKey = 'debasis-demo-boekingen'
const demoLezen = (): Bezet[] => {
  try { return JSON.parse(localStorage.getItem(demoKey) || '[]') } catch { return [] }
}

async function haalBezet(): Promise<Bezet[]> {
  if (isDemo) return demoLezen()
  const res = await fetch(cfg.apiUrl, { cache: 'no-store' })
  const data = await res.json()
  return data.ok ? data.bezet : []
}

async function verstuur(body: Record<string, unknown>): Promise<{ ok: boolean; fout?: string; code?: string }> {
  if (isDemo) {
    await new Promise(r => setTimeout(r, 600))
    const lijst = demoLezen()
    const van = body.van as number
    const tot = van + (body.uren as number)
    if (lijst.some(b => b.datum === body.datum && van < b.tot && tot > b.van)) return { ok: false, fout: 'Dit tijdslot is net gereserveerd.', code: 'bezet' }
    localStorage.setItem(demoKey, JSON.stringify([...lijst, { datum: body.datum, van, tot }]))
    return { ok: true }
  }
  // text/plain voorkomt een CORS-preflight richting Google Apps Script
  const res = await fetch(cfg.apiUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify(body),
  })
  return res.json()
}

export default function BookingCalendar() {
  const startMaand = useMemo(() => {
    const vandaag = vandaagIso()
    const basis = vandaag > cfg.vanaf ? vandaag : cfg.vanaf
    const [y, m] = basis.split('-').map(Number)
    return { y, m: m - 1 }
  }, [])

  const [maand, setMaand] = useState(startMaand)
  const [bezet, setBezet] = useState<Bezet[]>([])
  const [laden, setLaden] = useState(true)
  const [datum, setDatum] = useState<string | null>(null)
  const [uren, setUren] = useState<number>(cfg.duurOpties[0])
  const [van, setVan] = useState<number | null>(null)
  const [status, setStatus] = useState<Status>('idle')
  const [melding, setMelding] = useState('')
  // Standaard huurder; wie geen kantoor huurt, zet het vinkje om
  const [huurder, setHuurder] = useState(true)
  const [metMail, setMetMail] = useState(false)
  const [geboektDoor, setGeboektDoor] = useState('')

  const laadBezet = () => {
    setLaden(true)
    haalBezet().then(setBezet).catch(() => setBezet([])).finally(() => setLaden(false))
  }
  const tijdRef = useRef<HTMLDivElement>(null)
  const kaartRef = useRef<HTMLDivElement>(null)
  const [gemount, setGemount] = useState(false)
  useEffect(() => { setGemount(true); laadBezet() }, [])

  const vandaag = vandaagIso()
  const nuUur = new Date().getHours()

  const vrijeStarts = (d: string, duur: number) => {
    const starts: number[] = []
    for (let h = cfg.beginUur; h + duur <= cfg.eindUur; h++) {
      if (d === vandaag && h <= nuUur) continue
      const botst = bezet.some(b => b.datum === d && h < b.tot && h + duur > b.van)
      if (!botst) starts.push(h)
    }
    return starts
  }

  const dagOpen = (d: string) =>
    d >= cfg.vanaf && d <= cfg.tot && d >= vandaag &&
    cfg.dagen.includes(weekdag(d)) && !cfg.gesloten.includes(d)

  // Kalenderraster (maandag eerst)
  const cellen = useMemo(() => {
    const eerste = new Date(maand.y, maand.m, 1)
    const offset = (eerste.getDay() + 6) % 7
    const aantal = new Date(maand.y, maand.m + 1, 0).getDate()
    const lijst: (string | null)[] = Array(offset).fill(null)
    for (let d = 1; d <= aantal; d++) lijst.push(iso(maand.y, maand.m, d))
    return lijst
  }, [maand])

  const maandIso = (y: number, m: number) => iso(y, m, 1).slice(0, 7)
  const kanTerug = maandIso(maand.y, maand.m) > cfg.vanaf.slice(0, 7) && maandIso(maand.y, maand.m) > vandaag.slice(0, 7)
  const kanVerder = maandIso(maand.y, maand.m) < cfg.tot.slice(0, 7)
  const wissel = (stap: number) => {
    const n = new Date(maand.y, maand.m + stap, 1)
    setMaand({ y: n.getFullYear(), m: n.getMonth() })
  }

  const kiesDatum = (d: string) => {
    setDatum(d); setVan(null); setMelding(''); setStatus('idle')
    // Op mobiel staan de tijden onder de kalender: er even naartoe scrollen
    if (window.innerWidth < 768) setTimeout(() => tijdRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50)
  }
  const kiesUren = (u: number) => {
    setUren(u)
    if (van !== null && datum && !vrijeStarts(datum, u).includes(van)) setVan(null)
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!datum || van === null) return
    const f = new FormData(e.currentTarget)
    const naam = String(f.get('naam') || '').trim()
    const bedrijf = String(f.get('bedrijf') || '').trim()
    if (!naam || !bedrijf) { setMelding('Vul je naam en bedrijfsnaam in.'); return }
    setGeboektDoor(bedrijf)
    setMetMail(!!String(f.get('email') || '').trim())
    setStatus('versturen')
    setMelding('')
    try {
      const r = await verstuur({
        datum, van, uren,
        naam, bedrijf, email: f.get('email'), website: f.get('website'), huurder,
        factuur: huurder ? '' : f.get('factuur'),
      })
      if (r.ok) {
        setStatus('klaar')
        laadBezet()
        setTimeout(() => kaartRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 50)
      } else {
        setStatus('fout')
        setMelding(r.fout || 'Er ging iets mis.')
        if (r.code === 'bezet') { setVan(null); laadBezet() }
      }
    } catch {
      setStatus('fout')
      setMelding('Geen verbinding. Probeer het opnieuw of bel (+31) 58 203 00 88.')
    }
  }

  // Datums hangen af van 'vandaag' in de browser: pas na mount renderen (statische export)
  if (!gemount) {
    return <div className="bg-white rounded-card shadow-card max-w-4xl mx-auto h-[420px] flex items-center justify-center"><Loader2 className="animate-spin text-muted" size={20} /></div>
  }

  if (status === 'klaar' && datum && van !== null) {
    return (
      <div ref={kaartRef} className="bg-white rounded-card shadow-card p-8 md:p-12 text-center max-w-xl mx-auto scroll-mt-24">
        <div className="w-14 h-14 rounded-full bg-primary flex items-center justify-center mx-auto mb-5">
          <Check size={28} strokeWidth={3} />
        </div>
        <h3 className="text-2xl font-bold mb-2">Gereserveerd!</h3>
        <p className="text-muted mb-1">
          {mooieDatum(datum)}, {uur(van)} tot {uur(van + uren)} uur
        </p>
        <p className="text-muted text-sm mb-6">{metMail ? 'Je ontvangt ook een bevestiging per e-mail.' : 'Hij staat in de agenda. Tot dan!'}</p>

        <div className="text-left bg-surface/60 rounded-btn p-4 mb-6">
          <p className="text-xs font-medium uppercase tracking-wide text-muted mb-3">Zo ziet {mooieDatum(datum).split(' ')[0]} er nu uit</p>
          <DagBalk datum={datum} bezet={bezet} keuze={{ van, tot: van + uren }} eigenLabel={`Jij (${geboektDoor})`} />
        </div>

        {(() => {
          const l = agendaLinks(datum, van, van + uren)
          const knop = 'inline-flex items-center justify-center px-4 py-2 rounded-btn border border-black/10 bg-white text-sm font-medium hover:border-black transition-colors'
          return (
            <div className="mb-8">
              <p className="text-sm font-medium mb-3">Zet hem in je agenda</p>
              <div className="flex flex-wrap justify-center gap-2">
                <a href={l.google} target="_blank" rel="noopener noreferrer" className={knop}>Google Agenda</a>
                <a href={l.outlook} target="_blank" rel="noopener noreferrer" className={knop}>Outlook</a>
                <a href={l.ics} download="vergaderruimte-de-basis.ics" className={knop}>Apple / .ics</a>
              </div>
            </div>
          )
        })()}

        <button
          type="button"
          onClick={() => { setStatus('idle'); setVan(null); setDatum(null) }}
          className="text-sm font-medium underline underline-offset-4"
        >
          Nog een reservering maken
        </button>
      </div>
    )
  }

  const starts = datum ? vrijeStarts(datum, uren) : []

  return (
    <div className="bg-white rounded-card shadow-card overflow-hidden max-w-4xl mx-auto">
      {cfg.huurderGratis && (
        <details className="group bg-primary text-black text-sm px-4 py-2.5">
          <summary className="list-none cursor-pointer text-center font-medium [&::-webkit-details-marker]:hidden">
            {cfg.huurderTekst}<span className="font-bold">*</span>{' '}
            <span className="text-xs underline underline-offset-2 group-open:hidden">voorwaarden</span>
          </summary>
          <p className="text-xs text-black/80 text-center max-w-xl mx-auto mt-2">
            <span className="font-semibold">* Voorwaarden:</span> {cfg.huurderVoorwaarden}
          </p>
        </details>
      )}

      <div className="grid md:grid-cols-[1.1fr_1fr]">
        {/* Stap 1: datum */}
        <div className="p-5 md:p-8 md:border-r border-black/5">
          <p className="text-xs font-medium uppercase tracking-wide text-muted mb-4">1. Kies een dag</p>
          <div className="flex items-center justify-between mb-4">
            <button
              type="button" onClick={() => wissel(-1)} disabled={!kanTerug}
              aria-label="Vorige maand"
              className="w-9 h-9 rounded-full flex items-center justify-center hover:bg-surface disabled:opacity-25 disabled:hover:bg-transparent"
            >
              <ChevronLeft size={18} />
            </button>
            <p className="font-bold capitalize">{MAANDEN[maand.m]} {maand.y}</p>
            <button
              type="button" onClick={() => wissel(1)} disabled={!kanVerder}
              aria-label="Volgende maand"
              className="w-9 h-9 rounded-full flex items-center justify-center hover:bg-surface disabled:opacity-25 disabled:hover:bg-transparent"
            >
              <ChevronRight size={18} />
            </button>
          </div>

          <div className="grid grid-cols-7 gap-1 text-center text-xs text-muted mb-1">
            {DAGEN_KORT.map(d => <div key={d} className="py-1">{d}</div>)}
          </div>
          <div className="grid grid-cols-7 gap-1">
            {cellen.map((d, i) => {
              if (!d) return <div key={`leeg-${i}`} />
              const open = dagOpen(d)
              const vol = open && !laden && vrijeStarts(d, cfg.duurOpties[0]).length === 0
              const kiesbaar = open && !vol
              const actief = d === datum
              return (
                <button
                  key={d}
                  type="button"
                  disabled={!kiesbaar}
                  onClick={() => kiesDatum(d)}
                  aria-pressed={actief}
                  aria-label={mooieDatum(d)}
                  className={[
                    'aspect-square rounded-btn text-sm transition-colors',
                    actief ? 'bg-black text-white font-bold'
                      : kiesbaar ? 'bg-surface hover:bg-primary font-medium'
                      : 'text-black/20 cursor-default',
                    vol ? 'line-through' : '',
                  ].join(' ')}
                >
                  {Number(d.slice(8))}
                </button>
              )
            })}
          </div>
          <p className="text-xs text-muted mt-4">Maandag t/m vrijdag, van {uur(cfg.beginUur)} tot {uur(cfg.eindUur)} uur.</p>
        </div>

        {/* Stap 2 + 3: tijd en gegevens */}
        <div ref={tijdRef} className="p-5 md:p-8 bg-surface/50 border-t md:border-t-0 border-black/5 scroll-mt-24">
          {!datum ? (
            <div className="h-full min-h-40 flex items-center justify-center text-center text-sm text-muted">
              {laden ? <Loader2 className="animate-spin" size={20} /> : 'Kies links een dag om de vrije tijden te zien.'}
            </div>
          ) : (
            <>
              <p className="text-xs font-medium uppercase tracking-wide text-muted mb-1">2. Kies een tijd</p>
              <p className="font-bold mb-4 first-letter:uppercase">{mooieDatum(datum)}</p>

              <div className="inline-flex bg-white rounded-btn p-1 mb-4 border border-black/5" role="group" aria-label="Duur">
                {cfg.duurOpties.map(u => (
                  <button
                    key={u} type="button" onClick={() => kiesUren(u)} aria-pressed={uren === u}
                    className={`px-4 py-1.5 rounded-[7px] text-sm font-medium transition-colors ${uren === u ? 'bg-black text-white' : 'hover:bg-surface'}`}
                  >
                    {u === cfg.eindUur - cfg.beginUur ? 'Hele dag' : `${u} uur`}
                  </button>
                ))}
              </div>

              {starts.length === 0 ? (
                <p className="text-sm text-muted mb-4">Geen vrije tijden voor {uren} uur op deze dag.</p>
              ) : (
                <div className="grid grid-cols-3 gap-2 mb-6">
                  {starts.map(h => (
                    <button
                      key={h} type="button" onClick={() => { setVan(h); setMelding('') }} aria-pressed={van === h}
                      className={`py-2 rounded-btn text-sm font-medium border transition-colors ${van === h ? 'bg-primary border-primary' : 'bg-white border-black/10 hover:border-black'}`}
                    >
                      {uur(h)}
                    </button>
                  ))}
                </div>
              )}

              <div className="mb-6">
                <p className="text-xs font-medium uppercase tracking-wide text-muted mb-2">Bezetting deze dag</p>
                <DagBalk datum={datum} bezet={bezet} keuze={van !== null ? { van, tot: van + uren } : undefined} />
              </div>

              {van !== null && (
                <form onSubmit={onSubmit} className="space-y-3">
                  <p className="text-xs font-medium uppercase tracking-wide text-muted">3. Jouw gegevens</p>
                  <fieldset className="space-y-2">
                    <legend className="sr-only">Huur je een kantoor bij de Basis?</legend>
                    {[
                      { waarde: true, tekst: 'Ik huur een kantoor bij de Basis' },
                      { waarde: false, tekst: 'Ik huur geen kantoor bij de Basis' },
                    ].map(o => (
                      <label key={String(o.waarde)} className="flex items-center gap-2 text-sm cursor-pointer select-none">
                        <input type="checkbox" name="huurder"
                          checked={huurder === o.waarde}
                          onChange={() => { setHuurder(o.waarde); setMelding('') }}
                          className="w-4 h-4 accent-black" />
                        {o.tekst}{o.waarde && cfg.huurderGratis ? <span className="font-bold">*</span> : null}
                      </label>
                    ))}
                  </fieldset>
                  {(
                    <>
                      <input name="naam" required autoComplete="name" placeholder="Naam" aria-label="Naam"
                        className="w-full bg-white border border-black/10 rounded-btn px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary" />
                      <input name="bedrijf" required autoComplete="organization" placeholder="Bedrijfsnaam" aria-label="Bedrijfsnaam"
                        className="w-full bg-white border border-black/10 rounded-btn px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary" />
                      <input name="email" type="email" required={huurder === false} autoComplete="email"
                        placeholder={huurder ? 'E-mailadres (optioneel, voor een bevestiging)' : 'E-mailadres'} aria-label="E-mailadres"
                        className="w-full bg-white border border-black/10 rounded-btn px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary" />
                      {huurder === false && (
                        <textarea name="factuur" required rows={3} autoComplete="street-address"
                          placeholder="Factuurgegevens: adres, postcode en plaats (en eventueel btw-nummer)"
                          aria-label="Factuurgegevens"
                          className="w-full bg-white border border-black/10 rounded-btn px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary" />
                      )}
                    </>
                  )}
                  <input name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />

                  {melding && <p className="text-sm text-red-600">{melding}</p>}

                  <button
                    type="submit" disabled={status === 'versturen'}
                    className="w-full inline-flex items-center justify-center gap-2 px-6 py-3 bg-primary rounded-btn font-medium text-sm hover:bg-primary-hover transition-colors disabled:opacity-60"
                  >
                    {status === 'versturen' && <Loader2 size={16} className="animate-spin" />}
                    Reserveer {uur(van)} tot {uur(van + uren)}{huurder !== null ? (prijsVoor(uren, huurder) === 0 ? ', gratis' : `, ${euro(prijsVoor(uren, huurder))} excl. btw`) : ''}
                  </button>
                </form>
              )}
            </>
          )}
        </div>
      </div>
      <p className="text-[11px] text-center text-muted px-4 py-2.5 border-t border-black/5">
        Tarieven excl. btw:{' '}
        {cfg.tarieven.map((t, i) => (
          <span key={t.label}>{i > 0 ? ' · ' : ''}{t.label} €{t.prijs}</span>
        ))}
        . Huurders: 1 en 2 uur gratis, dagdeel en hele dag {cfg.huurderKorting}% korting.
      </p>
      {isDemo && (
        <p className="text-[11px] text-center text-muted py-2 border-t border-black/5">Demo-modus: reserveringen worden alleen lokaal opgeslagen tot de Apps Script-URL is ingevuld.</p>
      )}
    </div>
  )
}
