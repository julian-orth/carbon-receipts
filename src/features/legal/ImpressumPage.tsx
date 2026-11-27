import { Link } from 'react-router'
import { EmailAddress, Field, LegalPage } from './LegalPage'

const LINK =
  'rounded-sm underline underline-offset-4 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none'

export function ImpressumPage() {
  return (
    <LegalPage title="Impressum" required={['name', 'email']}>
      <section>
        <h2>Anbieter</h2>
        <p>
          <Field name="name" />
        </p>
      </section>
      <section>
        <h2>Kontakt</h2>
        <p>
          E-Mail: <EmailAddress />
          <br />
          Website:{' '}
          <a
            href="https://julianorth.de"
            target="_blank"
            rel="noreferrer noopener"
            className={LINK}
          >
            julianorth.de
            <span className="sr-only"> (öffnet in neuem Tab)</span>
          </a>
        </p>
      </section>
      <section>
        <h2>Über dieses Projekt</h2>
        <p>
          Carbon Receipts ist ein privates Portfolio-Projekt ohne kommerzielle Absicht. Die
          Emissionsfaktoren stammen aus den auf der Seite „Datenbasis“ genannten Studien; sie sind
          ein fester Stand und ersetzen keine verbindliche Klimabilanz.
        </p>
      </section>
      <section>
        <h2>Haftung für Inhalte</h2>
        <p>
          Die Inhalte wurden mit Sorgfalt erstellt. Für die Richtigkeit, Vollständigkeit und
          Aktualität, insbesondere der berechneten CO₂-Werte, wird keine Gewähr übernommen. Die
          Positionen auf deinen Belegen liest eine KI aus; sie kann sich irren. Prüfe die Ergebnisse
          deshalb, bevor du dich auf sie verlässt.
        </p>
      </section>
      <section>
        <h2>Haftung für Links</h2>
        <p>
          Diese Seite enthält Links zu externen Websites, auf deren Inhalte ich keinen Einfluss
          habe. Verantwortlich dafür sind die jeweiligen Anbieter. Wird mir eine Rechtsverletzung
          bekannt, entferne ich den betroffenen Link.
        </p>
      </section>
      <section>
        <h2>Urheberrecht und Marken</h2>
        <p>
          Eigene Texte und Gestaltung dieser Seite unterliegen dem deutschen Urheberrecht. Die
          Rechte an den zitierten Studien liegen bei ihren Herausgebern. Genannte Händler-, Produkt-
          und Markennamen gehören ihren jeweiligen Inhabern; Carbon Receipts steht mit ihnen in
          keiner Verbindung.
        </p>
      </section>
      <section>
        <h2>Verfügbarkeit</h2>
        <p>
          Die App ist kostenlos und läuft auf kostenlosen Tarifen externer Dienste. Es besteht kein
          Anspruch darauf, dass sie jederzeit erreichbar ist oder dauerhaft weiterbetrieben wird.
        </p>
      </section>
      <section>
        <h2>Datenschutz</h2>
        <p>
          Wie mit deinen Daten umgegangen wird, steht in der{' '}
          <Link to="/datenschutz" className={LINK}>
            Datenschutzerklärung
          </Link>
          .
        </p>
      </section>
    </LegalPage>
  )
}
