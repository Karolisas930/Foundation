import { UiText, translateUi, useUiLanguage } from "@/i18n/ui";
import { createFileRoute, Link } from "@tanstack/react-router";

export const Route = createFileRoute("/impressum")({
  head: () => ({
    meta: [
      { title: translateUi("Impressum — Handwerk BW") },
      {
        name: "description",
        content: "Anbieterkennzeichnung gemäß § 5 DDG (ehem. § 5 TMG) und § 18 MStV.",
      },
      { property: "og:title", content: "Impressum — Handwerk BW" },
      {
        property: "og:description",
        content: "Anbieterkennzeichnung gemäß § 5 DDG und § 18 MStV.",
      },
    ],
  }),
  component: ImpressumPage,
});

function ImpressumPage() {
  useUiLanguage();
  return (
    <div className="min-h-screen bg-navy-ink text-white">
      <div className="mx-auto max-w-3xl px-5 py-10 lg:py-14">
        <nav className="mb-8 text-xs text-white/50">
          <Link to="/" className="hover:text-orange">
            <UiText source={"← Zurück zur Startseite"} /></Link>
        </nav>

        <header>
          <p className="text-[11px] font-semibold uppercase tracking-widest text-orange">
            <UiText source={"Rechtliches"} /></p>
          <h1 className="mt-2 font-display text-3xl font-extrabold tracking-tight sm:text-4xl">
            <UiText source={"Impressum"} /></h1>
          <p className="mt-3 text-sm text-white/60">
            <UiText source={"Diese Seite wird vom Betreiber der Plattform gepflegt. Die folgenden Angaben sind ein Ausgangs-Template — vor der Veröffentlichung müssen sie durch die tatsächlichen Firmen- und Kontaktdaten ersetzt werden."} /></p>
        </header>

        <div className="mt-10 space-y-8 text-sm leading-relaxed text-white/80">
          <Section title={translateUi("Angaben gemäß § 5 DDG")}>
            <address className="not-italic">
              <UiText source={"HANDWERK GmbH"} /><br />
              <UiText source={"Musterstraße 1"} /><br />
              <UiText source={"68159 Mannheim"} /><br />
              <UiText source={"Deutschland"} /></address>
          </Section>

          <Section title={translateUi("Vertreten durch")}>
            <p><UiText source={"Geschäftsführung: [Vor- und Nachname]"} /></p>
          </Section>

          <Section title={translateUi("Kontakt")}>
            <p>
              <UiText source={"Telefon: [+49 …]"} /><br />
              <UiText source={"E-Mail:"} />{" "}
              <a href="mailto:kontakt@handwerk.app" className="text-orange hover:underline">
                kontakt@handwerk.app
              </a>
            </p>
          </Section>

          <Section title={translateUi("Registereintrag")}>
            <p>
              <UiText source={"Eintragung im Handelsregister"} /><br />
              <UiText source={"Registergericht: Amtsgericht Mannheim"} /><br />
              <UiText source={"Registernummer: HRB [XXXXX]"} /></p>
          </Section>

          <Section title={translateUi("Umsatzsteuer-ID")}>
            <p>
              <UiText source={"Umsatzsteuer-Identifikationsnummer gemäß § 27 a Umsatzsteuergesetz:"} /><br />
              <UiText source={"DE [XXXXXXXXX]"} /></p>
          </Section>

          <Section title={translateUi("Verantwortlich für den Inhalt nach § 18 Abs. 2 MStV")}>
            <p>
              <UiText source={"[Vor- und Nachname]"} /><br />
              <UiText source={"Musterstraße 1, 68159 Mannheim"} /></p>
          </Section>

          <Section title={translateUi("Streitschlichtung")}>
            <p>
              <UiText source={"Die Europäische Kommission stellt eine Plattform zur Online-Streitbeilegung (OS) bereit:"} />{" "}
              <a
                href="https://ec.europa.eu/consumers/odr"
                target="_blank"
                rel="noreferrer"
                className="text-orange hover:underline"
              >
                https://ec.europa.eu/consumers/odr
              </a>
              <UiText source={". Unsere E-Mail-Adresse finden Sie oben im Impressum."} /></p>
            <p className="mt-3">
              <UiText source={"Wir sind nicht bereit oder verpflichtet, an Streitbeilegungsverfahren vor einer Verbraucherschlichtungsstelle teilzunehmen."} /></p>
          </Section>

          <Section title={translateUi("Haftung für Inhalte")}>
            <p>
              <UiText source={"Als Diensteanbieter sind wir gemäß § 7 Abs. 1 DDG für eigene Inhalte auf diesen Seiten nach den allgemeinen Gesetzen verantwortlich. Nach §§ 8 bis 10 DDG sind wir als Diensteanbieter jedoch nicht verpflichtet, übermittelte oder gespeicherte fremde Informationen zu überwachen oder nach Umständen zu forschen, die auf eine rechtswidrige Tätigkeit hinweisen."} /></p>
          </Section>

          <Section title={translateUi("Haftung für Links")}>
            <p>
              <UiText source={"Unser Angebot enthält Links zu externen Websites Dritter, auf deren Inhalte wir keinen Einfluss haben. Deshalb können wir für diese fremden Inhalte auch keine Gewähr übernehmen. Für die Inhalte der verlinkten Seiten ist stets der jeweilige Anbieter oder Betreiber der Seiten verantwortlich."} /></p>
          </Section>

          <Section title={translateUi("Urheberrecht")}>
            <p>
              <UiText source={"Die durch die Seitenbetreiber erstellten Inhalte und Werke auf diesen Seiten unterliegen dem deutschen Urheberrecht. Die Vervielfältigung, Bearbeitung, Verbreitung und jede Art der Verwertung außerhalb der Grenzen des Urheberrechtes bedürfen der schriftlichen Zustimmung des jeweiligen Autors bzw. Erstellers."} /></p>
          </Section>
        </div>

        <p className="mt-12 text-xs text-white/40">
          <UiText source={"Diese Seite wird vom Anbieter gepflegt und stellt keine Rechtsberatung dar. Für die Richtigkeit und Vollständigkeit der Pflichtangaben ist der Anbieter selbst verantwortlich."} /></p>
      </div>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section>
      <h2 className="font-display text-lg font-extrabold text-white">{title}</h2>
      <div className="mt-2">{children}</div>
    </section>
  );
}
