import Image from 'next/image'
import { Star } from 'lucide-react'
import Button from '@/components/ui/Button'
import { units } from '@/data/units'
import { reserveren } from '@/data/reserveren'

// Prijs en maten komen uit data/units.ts, zodat de hero altijd klopt met wat er vrij is
const vrij = units.filter(u => u.status === 'beschikbaar')
const vanafPrijs = vrij.length ? Math.min(...vrij.map(u => u.prijs)) : null
const kleinste = vrij.length ? Math.min(...vrij.map(u => u.oppervlakte)) : null
const grootste = vrij.length ? Math.max(...vrij.map(u => u.oppervlakte)) : null

// Gratis-actie vergaderruimte tonen zolang de actieperiode loopt (site bouwt wekelijks opnieuw)
const actieLoopt = reserveren.gratis && new Date().toISOString().slice(0, 10) <= reserveren.tot

export default function Hero() {
  return (
    <section className="relative min-h-[600px] md:min-h-[680px] flex items-center">
      <Image
        src="/images/pand.webp"
        alt="Bedrijfsverzamelgebouw de Basis aan de Mr. P.J. Troelstraweg in Leeuwarden"
        fill
        className="object-cover object-[70%_center]"
        priority
      />
      {/* Donker aan de tekstkant, het pand rechts blijft zichtbaar */}
      <div className="absolute inset-0 bg-gradient-to-r from-black/85 via-black/60 to-black/10" />
      <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent md:hidden" />

      <div className="relative container-basis text-white py-16">
        <div className="flex items-center gap-2 mb-6 text-sm text-white/90">
          <span className="flex gap-0.5" aria-hidden="true">
            {[0, 1, 2, 3, 4].map(i => <Star key={i} size={14} className="fill-primary text-primary" />)}
          </span>
          Meer dan 20 bedrijven werken al op de Basis
        </div>

        <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold max-w-2xl leading-[1.08] tracking-tight mb-6">
          Kantoorruimte huren in Leeuwarden.{' '}
          <span className="text-primary">Eén prijs, alles inbegrepen.</span>
        </h1>

        <p className="text-lg text-white/85 max-w-xl mb-8">
          {vanafPrijs && kleinste && grootste ? (
            <>
              Nu vrij: kantoren van {kleinste} tot {grootste} m², vanaf €{vanafPrijs} per maand excl. btw.{' '}
            </>
          ) : null}
          WiFi, energie en schoonmaak zitten erin. Gratis parkeren en 24/7 toegang met je eigen sleutel.
        </p>

        <div className="flex flex-col sm:flex-row gap-4">
          <Button href="/kantoren/" variant="primary">Bekijk vrije kantoren</Button>
          {actieLoopt ? (
            <Button href="/vergaderruimte/#reserveren" variant="ghost-light" className="gap-2">
              Vergaderruimte gratis proberen
              <span className="text-[11px] font-semibold uppercase tracking-wide bg-primary text-black rounded px-1.5 py-0.5">
                t/m feb
              </span>
            </Button>
          ) : (
            <Button href="/vergaderruimte/" variant="ghost-light">Reserveer vergaderruimte</Button>
          )}
        </div>
      </div>
    </section>
  )
}
