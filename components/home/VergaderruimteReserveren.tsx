import Link from 'next/link'
import BookingCalendar from '@/components/ui/BookingCalendar'

export default function VergaderruimteReserveren() {
  return (
    <section id="reserveren" className="section-padding bg-surface scroll-mt-20">
      <div className="container-basis">
        <div className="text-center max-w-2xl mx-auto mb-8">
          <h2 className="text-3xl font-bold mb-3">Wanneer wil je de vergaderruimte gebruiken?</h2>
          <p className="text-muted">
            Moderne vergaderruimte van 35 m² voor maximaal 16 personen, met scherm, hybride camera,
            koffie en thee. Kies een dag en tijd, vul drie velden in en je bent klaar.{' '}
            <Link href="/vergaderruimte/" className="underline underline-offset-4 text-black">
              Meer over de ruimte
            </Link>
          </p>
        </div>
        <BookingCalendar />
      </div>
    </section>
  )
}
