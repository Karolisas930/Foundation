import { UiText, translateUi, useUiLanguage } from "@/i18n/ui";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/terms-of-service")({
  head: () => ({
    meta: [
      { title: translateUi("Terms of Service — Migration Guardian") },
      {
        name: "description",
        content: "The terms and conditions that govern your use of Migration Guardian.",
      },
      { property: "og:title", content: "Terms of Service — Migration Guardian" },
      {
        property: "og:description",
        content: "Terms of use, acceptable behavior, and liability for Migration Guardian.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "index,follow" },
    ],
  }),
  component: TermsPage,
});

function TermsPage() {
  useUiLanguage();
  const lastUpdated = "2026-07-23";

  return (
    <main className="mx-auto max-w-3xl px-6 py-16">
      <h1 className="text-3xl font-semibold tracking-tight text-foreground"><UiText source={"Terms of Service"} /></h1>
      <p className="mt-2 text-sm text-muted-foreground"><UiText source={"Last updated:"} /> {lastUpdated}</p>

      <section className="mt-8 space-y-4 text-sm leading-6 text-foreground">
        <h2 className="text-xl font-semibold"><UiText source={"1. Acceptance"} /></h2>
        <p>
          <UiText source={"By accessing or using Migration Guardian you agree to these terms. If you do not agree, do not use the service."} /></p>

        <h2 className="text-xl font-semibold"><UiText source={"2. Accounts"} /></h2>
        <p>
          <UiText source={"You are responsible for keeping credentials secure and for all activity under your account."} /></p>

        <h2 className="text-xl font-semibold"><UiText source={"3. Acceptable Use"} /></h2>
        <p>
          <UiText source={"Do not misuse the service, attempt to break security, submit malicious content, or violate applicable law."} /></p>

        <h2 className="text-xl font-semibold"><UiText source={"4. Content"} /></h2>
        <p>
          <UiText source={"You retain ownership of content you submit and grant us a limited license to host, process, and display it for the purpose of operating the service."} /></p>

        <h2 className="text-xl font-semibold"><UiText source={"5. Termination"} /></h2>
        <p>
          <UiText source={"We may suspend or terminate access for breach of these terms or to protect the service and its users."} /></p>

        <h2 className="text-xl font-semibold"><UiText source={"6. Disclaimer & Liability"} /></h2>
        <p>
          <UiText source={"The service is provided on an “as is” basis. To the extent permitted by law we exclude implied warranties and limit liability to the amounts paid for the service in the prior 12 months."} /></p>

        <h2 className="text-xl font-semibold"><UiText source={"7. Contact"} /></h2>
        <p><UiText source={"See the Impressum page for contact details."} /></p>
      </section>
    </main>
  );
}
