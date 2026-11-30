import { Link } from 'react-router'
import { EmailAddress, Field, LegalPage } from './LegalPage'

export function PrivacyPage() {
  return (
    <LegalPage title="Datenschutz" required={['name', 'email', 'hostingRegion']}>
      <p>
        Hier steht, welche Daten Carbon Receipts verarbeitet, wozu, bei wem und wie du sie wieder
        loswirst. Kurz: Es gibt keine Werbung, kein Tracking und keine Weitergabe zu anderen
        Zwecken.
      </p>

      <p className="text-sm text-muted-foreground">Stand: November 2026</p>

      <section>
        <h2>Verantwortlich</h2>
        <p>
          <Field name="name" />
          <br />
          E-Mail: <EmailAddress />
        </p>
      </section>

      <section>
        <h2>Welche Daten verarbeitet werden</h2>
        <ul>
          <li>
            <strong>Konto:</strong> deine E-Mail-Adresse für die Anmeldung per Login-Link und, wenn
            du ihn angibst, dein Anzeigename.
          </li>
          <li>
            <strong>Belege:</strong> deine Fotos und ihre Dateinamen, Händler, Datum, die Positionen
            mit Mengen, Preisen und CO₂-Werten, deine Korrekturen und dein Monatsziel.
          </li>
          <li>
            <strong>Gelernte Zuordnungen:</strong> welche Kategorie und Menge du für ein Produkt
            bestätigt hast, damit du das nicht erneut korrigieren musst.
          </li>
          <li>
            <strong>Angaben zur Verarbeitung:</strong> Status eines Belegs, Fehlergrund, genutzter
            KI-Dienst und wie viele Analysen du an einem Tag verbraucht hast (Tageslimit).
          </li>
          <li>
            <strong>Technische Daten:</strong> Server- und Anmelde-Protokolle der Anbieter, etwa mit
            IP-Adresse, Zeitpunkt und Konto-Kennung.
          </li>
        </ul>
        <p>
          Rechtsgrundlage ist die Bereitstellung der App für dich (Art. 6 Abs. 1 lit. b DSGVO) und
          der sichere Betrieb (Art. 6 Abs. 1 lit. f DSGVO). Du bist nicht verpflichtet, Daten
          anzugeben; ohne E-Mail-Adresse gibt es aber kein eigenes Konto.
        </p>
      </section>

      <section>
        <h2>An wen Daten gehen</h2>
        <ul>
          <li>
            <strong>Supabase</strong> betreibt Datenbank, Anmeldung, Foto-Speicher und die
            Server-Funktionen und verschickt die Login-Links. Datenbank und Fotos liegen in der
            Region <Field name="hostingRegion" />.
          </li>
          <li>
            <strong>Vercel</strong> liefert die Webseite aus und protokolliert dabei Zugriffe.
          </li>
          <li>
            <strong>Google (Gemini API)</strong> liest dein Belegfoto und liefert die erkannten
            Positionen. Nach Googles Nutzungsbedingungen werden Eingaben für Nutzer im Europäischen
            Wirtschaftsraum nicht zur Verbesserung der Produkte verwendet, aber befristet
            protokolliert, um Missbrauch zu erkennen.
          </li>
          <li>
            <strong>Groq</strong> übernimmt das, wenn Gemini nicht verfügbar ist. Laut Groq werden
            Eingaben standardmäßig nicht gespeichert; zur Fehlersuche oder bei Missbrauchsverdacht
            können sie bis zu 30 Tage protokolliert werden.
          </li>
        </ul>
        <p>
          An die KI-Dienste geht das Foto, nicht deine E-Mail-Adresse. Was auf dem Foto steht, wird
          aber mit übertragen, etwa Kartenziffern oder Kundennummern. Schneide oder decke solche
          Angaben vorher ab und lade keine Dokumente mit sensiblen Daten hoch.
        </p>
        <p>
          Die Anbieter haben ihren Sitz außerhalb der EU oder gehören zu Unternehmen mit Sitz dort,
          vor allem in den USA. Daten können deshalb auch dann in solche Länder gelangen, wenn sie
          in Frankfurt gespeichert sind.
        </p>
        <p>Die CO₂-Werte berechnet die App selbst. Daten werden nicht verkauft.</p>
      </section>

      <section>
        <h2>Wenn du mir schreibst</h2>
        <p>
          Deine E-Mail und die Angaben darin verwende ich nur, um zu antworten (Art. 6 Abs. 1 lit. f
          DSGVO), und lösche sie, wenn die Anfrage erledigt ist und keine Pflicht zur Aufbewahrung
          besteht.
        </p>
      </section>

      <section>
        <h2>Cookies und Browser-Speicher</h2>
        <p>
          Es gibt keine Tracking- oder Werbe-Cookies. Im Speicher deines Browsers liegen nur: deine
          Anmeldung, deine Wahl für hell oder dunkel und während der Anmeldung die Seite, zu der du
          danach zurückkehrst. Das ist für die von dir gewünschten Funktionen erforderlich (§ 25
          Abs. 2 Nr. 2 TDDDG). Schriften werden von dieser Seite selbst geladen.
        </p>
      </section>

      <section>
        <h2>Anonyme Auswertung der Nutzung</h2>
        <p>
          Für den Betrieb und zum Verbessern der App werden Zahlen zusammengefasst: wie viele Konten
          es gibt, wie oft die Demo und die Anmeldung genutzt werden, wie viele Belege pro Tag
          analysiert werden, welcher KI-Dienst dabei lief, wie oft Analysen scheitern und warum, wie
          oft korrigiert wird und welcher Anteil der Positionen einen CO₂e-Wert bekommt. Die
          Auswertung zeigt nur Summen: keine Namen, E-Mail-Adressen, IP-Adressen, Kennungen oder
          Beleginhalte. Bei Verteilungen werden kleine Gruppen (unter 5) ausgeblendet. Dafür wird
          kein Tracking-Dienst eingesetzt; die Zahlen entstehen aus den oben beschriebenen Daten.
          Das Demo-Konto wird getrennt gezählt. Rechtsgrundlage ist der sichere Betrieb und die
          Verbesserung der App (Art. 6 Abs. 1 lit. f DSGVO).
        </p>
        <p>
          Zur Fehlersuche sieht der Betreiber außerdem eine Liste der letzten Uploads: je Zeile
          Zeitpunkt, Ergebnis, Fehlerart, KI-Dienst und Modell, Anzahl der Positionen und ob es das
          Demo-Konto war. Namen, Kennungen, Händler, Dateinamen oder Inhalte stehen dort nicht.
        </p>
      </section>

      <section>
        <h2>Wie lange Daten gespeichert werden</h2>
        <p>
          Bis du sie löschst. Einzelne Belege kannst du jederzeit entfernen. Unter{' '}
          <Link to="/konto" className="underline underline-offset-4">
            Konto
          </Link>{' '}
          löschst du dein Konto mit allen Belegen, Fotos, Positionen, gelernten Zuordnungen und
          Zielen dauerhaft. Protokolle der Anbieter können noch bis zum Ablauf ihrer
          Aufbewahrungsfristen bestehen bleiben.
        </p>
      </section>

      <section>
        <h2>Deine Rechte</h2>
        <p>
          Du hast das Recht auf Auskunft, Berichtigung, Löschung, Einschränkung der Verarbeitung,
          Datenübertragbarkeit und Widerspruch sowie auf Beschwerde bei einer Aufsichtsbehörde.
          Verarbeitungen auf Grundlage berechtigter Interessen kannst du aus Gründen widersprechen,
          die sich aus deiner besonderen Situation ergeben. Unter „Konto“ lädst du deine
          Kontoangaben, Belege, Positionen und Ziele als Datei herunter. Fotos, gelernte Zuordnungen
          und Nutzungszähler sind darin nicht enthalten; die bekommst du auf Anfrage an die oben
          genannte E-Mail-Adresse.
        </p>
      </section>

      <section>
        <h2>Demo-Konto</h2>
        <p>
          Das Demo-Konto wird von allen Besuchern geteilt und ist mit Beispieldaten gefüllt. Was du
          dort eingibst oder hochlädst, können andere Besucher sehen. Gib dort keine persönlichen
          Daten ein und lade keine echten Belege hoch.
        </p>
      </section>
    </LegalPage>
  )
}
