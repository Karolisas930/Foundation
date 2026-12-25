import { UiText, translateUi, useUiLanguage } from "@/i18n/ui";
/**
 * BusinessForm — corporate / B2B contractor onboarding.
 * All field labels use proper corporate titles (no i18n key placeholders).
 */
import { FormEvent, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { checkCompanyTaken } from "@/lib/company-duplicate.functions";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { FormShell } from "@/components/shared/FormShell";
import { persistOnboardingProfile } from "@/components/shared/shared";
import { CompanyLookup } from "./CompanyLookup";
import { supabase } from "@/integrations/supabase/client";
import { buildLegalInfo, mergeLegalInfo } from "@/lib/company-legal";

const TEAM_SIZE_OPTIONS = ["1", "2 – 5", "6 – 10", "11 – 20", "21 – 50", "50+"];

export function BusinessForm() {
  useUiLanguage();
  const navigate = useNavigate();
  const checkTaken = useServerFn(checkCompanyTaken);
  const [submitting, setSubmitting] = useState(false);
  const [companyName, setCompanyName] = useState("");
  const [details, setDetails] = useState({ headquartersStreetAddress: "", headquartersCity: "", headquartersPostalCode: "", corporateEmail: "", companyPhone: "" });

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fd = new FormData(event.currentTarget);
    const profile = {
      legalCompanyName: String(fd.get("legalCompanyName") ?? "").trim(),
      commercialRegistryNumber: String(fd.get("commercialRegistryNumber") ?? "").trim(),
      taxId: String(fd.get("taxId") ?? "").trim(),
      vatId: String(fd.get("vatId") ?? "").trim(),
      managingDirectorFirstName: String(fd.get("managingDirectorFirstName") ?? "").trim(),
      managingDirectorLastName: String(fd.get("managingDirectorLastName") ?? "").trim(),
      corporateEmail: String(fd.get("corporateEmail") ?? "")
        .trim()
        .toLowerCase(),
      companyPhone: String(fd.get("companyPhone") ?? "").trim(),
      teamSize: String(fd.get("teamSize") ?? "").trim(),
      headquartersCity: String(fd.get("headquartersCity") ?? "").trim(),
      headquartersPostalCode: String(fd.get("headquartersPostalCode") ?? "").trim(),
      headquartersStreetAddress: String(fd.get("headquartersStreetAddress") ?? "").trim(),
    };
    if (!profile.legalCompanyName || !profile.taxId) {
      toast.error("Legal company name and Tax ID are required.");
      return;
    }
    if (!profile.corporateEmail || !profile.companyPhone) {
      toast.error("Corporate contact details are required.");
      return;
    }
    setSubmitting(true);
    try {
      const { data: me } = await supabase.auth.getUser();
      const res = await checkTaken({
        data: { vatId: profile.vatId, register: profile.commercialRegistryNumber, excludeUserId: me?.user?.id ?? null },
      });
      if (res.taken) {
        toast.error("This company is already registered on HANDWERK. If you work there, ask your company administrator to invite you.", { duration: 10000 });
        setSubmitting(false);
        return;
      }
    } catch {
      /* check unavailable: don't block sign-up */
    }
    persistOnboardingProfile("business", profile);
    try {
      const { data: u } = await supabase.auth.getUser();
      const uid = u?.user?.id;
      if (uid) {
        const director = `${profile.managingDirectorFirstName} ${profile.managingDirectorLastName}`.trim();
        const { data: existing } = await supabase.from("profiles").select("legal_info").eq("id", uid).maybeSingle();
        await supabase.from("profiles").upsert(
          {
            id: uid,
            company_name: profile.legalCompanyName,
            phone: profile.companyPhone || null,
            city: profile.headquartersCity || null,
            postal_code: profile.headquartersPostalCode || null,
            address_line1: profile.headquartersStreetAddress || null,
            legal_info: mergeLegalInfo((existing as { legal_info?: unknown } | null)?.legal_info, buildLegalInfo({
              companyName: profile.legalCompanyName,
              directorName: director,
              vatId: profile.vatId,
              register: profile.commercialRegistryNumber,
              taxNumber: profile.taxId,
              address: profile.headquartersStreetAddress,
              postalCode: profile.headquartersPostalCode,
              city: profile.headquartersCity,
              email: profile.corporateEmail,
              phone: profile.companyPhone,
            })),
          } as never,
          { onConflict: "id" },
        );
      }
    } catch (err) {
      console.error("[business onboarding] profile save failed", err);
    }
    toast.success("Corporate profile saved.");
    await navigate({ to: "/contractor/profile", replace: true });
  }

  return (
    <FormShell
      eyebrow="Profile · Corporate"
      title={translateUi("Business onboarding")}
      subtitle={translateUi("Register your company so corporate jobs, fleet, and supplier accounts can be linked to your team.")}
    >
      <form onSubmit={onSubmit} className="space-y-6">
        <section>
          <h2 className="font-display text-base font-semibold text-navy">
            <UiText source={"Commercial Business Identity"} /></h2>
          <div className="mt-3 space-y-4">
            <div>
              <Label htmlFor="legalCompanyName"><UiText source={"Legal Company Name"} /></Label>
              <CompanyLookup
                id="legalCompanyName"
                name="legalCompanyName"
                value={companyName}
                onChange={setCompanyName}
                onSelect={(company) => setDetails((current) => ({
                  headquartersStreetAddress: [company.street, company.houseNumber].filter(Boolean).join(" ") || current.headquartersStreetAddress,
                  headquartersCity: company.city || current.headquartersCity,
                  headquartersPostalCode: company.postalCode || current.headquartersPostalCode,
                  corporateEmail: company.email || current.corporateEmail,
                  companyPhone: company.phone || current.companyPhone,
                }))}
                required
                maxLength={160}
              />
            </div>
            <div>
              <Label htmlFor="commercialRegistryNumber"><UiText source={"Commercial Registry Number"} /></Label>
              <Input
                id="commercialRegistryNumber"
                name="commercialRegistryNumber"
                maxLength={80}
                placeholder={translateUi("e.g. HRB 12345 Amtsgericht Mannheim")}
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label htmlFor="taxId"><UiText source={"Tax ID"} /></Label>
                <Input id="taxId" name="taxId" required maxLength={40} />
              </div>
              <div>
                <Label htmlFor="vatId"><UiText source={"EU VAT ID (optional)"} /></Label>
                <Input id="vatId" name="vatId" maxLength={40} placeholder={translateUi("DE123456789")} />
              </div>
            </div>
          </div>
        </section>

        <section>
          <h2 className="font-display text-base font-semibold text-navy">
            <UiText source={"Authorized Management Contact"} /></h2>
          <div className="mt-3 space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label htmlFor="managingDirectorFirstName"><UiText source={"Managing Director First Name"} /></Label>
                <Input
                  id="managingDirectorFirstName"
                  name="managingDirectorFirstName"
                  required
                  maxLength={60}
                />
              </div>
              <div>
                <Label htmlFor="managingDirectorLastName"><UiText source={"Managing Director Last Name"} /></Label>
                <Input
                  id="managingDirectorLastName"
                  name="managingDirectorLastName"
                  required
                  maxLength={60}
                />
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label htmlFor="corporateEmail"><UiText source={"Corporate Email Address"} /></Label>
                <Input
                  id="corporateEmail"
                  name="corporateEmail"
                  value={details.corporateEmail}
                  onChange={(event) => setDetails((current) => ({ ...current, corporateEmail: event.target.value }))}
                  type="email"
                  required
                  maxLength={254}
                />
              </div>
              <div>
                <Label htmlFor="companyPhone"><UiText source={"Company Phone Number"} /></Label>
                <Input id="companyPhone" name="companyPhone" type="tel" required maxLength={30} value={details.companyPhone} onChange={(event) => setDetails((current) => ({ ...current, companyPhone: event.target.value }))} />
              </div>
            </div>
            <div>
              <Label htmlFor="teamSize"><UiText source={"Initial Staff Slots"} /></Label>
              <select
                id="teamSize"
                name="teamSize"
                defaultValue=""
                className="mt-1 h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
              >
                <option value="" disabled>
                  <UiText source={"Select team size…"} /></option>
                {TEAM_SIZE_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </section>

        <section>
          <h2 className="font-display text-base font-semibold text-navy"><UiText source={"Headquarters"} /></h2>
          <div className="mt-3">
            <Label htmlFor="headquartersStreetAddress"><UiText source={"Street address"} /></Label>
            <Input id="headquartersStreetAddress" name="headquartersStreetAddress" autoComplete="street-address" maxLength={200} value={details.headquartersStreetAddress} onChange={(event) => setDetails((current) => ({ ...current, headquartersStreetAddress: event.target.value }))} />
          </div>
          <div className="mt-3 grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="headquartersPostalCode"><UiText source={"Postal Code"} /></Label>
              <Input
                id="headquartersPostalCode"
                name="headquartersPostalCode"
                value={details.headquartersPostalCode}
                onChange={(event) => setDetails((current) => ({ ...current, headquartersPostalCode: event.target.value }))}
                inputMode="numeric"
                maxLength={10}
              />
            </div>
            <div>
              <Label htmlFor="headquartersCity"><UiText source={"City"} /></Label>
              <Input id="headquartersCity" name="headquartersCity" maxLength={120} value={details.headquartersCity} onChange={(event) => setDetails((current) => ({ ...current, headquartersCity: event.target.value }))} />
            </div>
          </div>
        </section>

        <Button
          type="submit"
          disabled={submitting}
          className="w-full bg-orange text-white hover:bg-orange/90"
        >
          {submitting ? translateUi("Saving…") : translateUi("Register company & enter dashboard")}
        </Button>
      </form>
    </FormShell>
  );
}

export default BusinessForm;
