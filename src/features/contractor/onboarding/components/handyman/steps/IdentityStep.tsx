import { UiText, translateUi, useUiLanguage } from "@/i18n/ui";
/**
 * IdentityStep — Step 1 of the Handyman onboarding wizard.
 * Collects first name, last name and company name with automatic lookup.
 */
import { CheckCircle2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import {
  CARD_CLS,
  HEADER_CLS,
} from "@/features/contractor/onboarding/components/onboarding-constants";
import { CompanyAutocomplete } from "@/features/contractor/onboarding/components/CompanyAutocomplete";
import { type CompanySuggestion } from "@/regions";

interface Props {
  firstName: string;
  lastName: string;
  businessName: string;
  vatId: string;
  registerNumber: string;
  setVatId: (v: string) => void;
  setRegisterNumber: (v: string) => void;
  selectedCompany?: CompanySuggestion | null;
  errors: Record<string, string>;
  touched: Record<string, boolean>;
  onTouch: (k: string) => void;
  setFirstName: (v: string) => void;
  setLastName: (v: string) => void;
  setBusinessName: (v: string) => void;
  onSelectCompany?: (company: CompanySuggestion) => void;
}

export function IdentityStep({
  firstName,
  lastName,
  businessName,
  vatId,
  registerNumber,
  setVatId,
  setRegisterNumber,
  selectedCompany,
  errors,
  touched,
  onTouch,
  setFirstName,
  setLastName,
  setBusinessName,
  onSelectCompany,
}: Props) {
  useUiLanguage();
  return (
    <section id="identity" className={CARD_CLS}>
      <h2 className={HEADER_CLS}><UiText source={"Identity"} /></h2>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="firstName" className="text-white">
            <UiText source={"First name"} /><span className="text-orange">*</span>
          </Label>
          <Input
            id="firstName"
            name="firstName"
            autoComplete="given-name"
            required
            minLength={2}
            maxLength={60}
            value={firstName}
            onChange={(e) => setFirstName(e.target.value)}
            onBlur={() => onTouch("firstName")}
            className={cn(
              "intake-input mt-2",
              touched.firstName && errors.firstName && "border-orange/70 ring-1 ring-orange/40",
            )}
          />
          {touched.firstName && errors.firstName && (
            <p className="mt-1 text-[11px] font-medium text-orange">{errors.firstName}</p>
          )}
        </div>
        <div>
          <Label htmlFor="lastName" className="text-white">
            <UiText source={"Last name"} /><span className="text-orange">*</span>
          </Label>
          <Input
            id="lastName"
            name="lastName"
            autoComplete="family-name"
            required
            minLength={2}
            maxLength={60}
            value={lastName}
            onChange={(e) => setLastName(e.target.value)}
            onBlur={() => onTouch("lastName")}
            className={cn(
              "intake-input mt-2",
              touched.lastName && errors.lastName && "border-orange/70 ring-1 ring-orange/40",
            )}
          />
          {touched.lastName && errors.lastName && (
            <p className="mt-1 text-[11px] font-medium text-orange">{errors.lastName}</p>
          )}
        </div>
      </div>
      <div>
        <Label htmlFor="businessName" className="text-white">
          <UiText source={"Business / company name"} /></Label>
        <CompanyAutocomplete
          id="businessName"
          value={businessName}
          onChange={(val) => {
            setBusinessName(val);
          }}
          onSelectCompany={onSelectCompany}
          placeholder={translateUi("e.g. Müller Bau GmbH")}
        />
        {selectedCompany ? (
          <p className="mt-1.5 flex items-center gap-1.5 text-xs text-emerald-400">
            <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
            <span><UiText source={"Address details auto-filled for Step 3 (Service area)"} /></span>
          </p>
        ) : (
          <p className="mt-1.5 text-[11px] text-white/40">
            <UiText source={"Start typing to search registered businesses or type a custom company name."} /></p>
        )}
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="vatId" className="text-white">
            <UiText source={"VAT ID (USt-IdNr, optional)"} /></Label>
          <Input
            id="vatId"
            name="vatId"
            maxLength={20}
            placeholder={translateUi("DE123456789")}
            value={vatId}
            onChange={(e) => setVatId(e.target.value)}
            className="intake-input mt-2"
          />
        </div>
        <div>
          <Label htmlFor="registerNumber" className="text-white">
            <UiText source={"Commercial register no. (optional)"} /></Label>
          <Input
            id="registerNumber"
            name="registerNumber"
            maxLength={80}
            placeholder={translateUi("HRB 12345, Amtsgericht Mannheim")}
            value={registerNumber}
            onChange={(e) => setRegisterNumber(e.target.value)}
            className="intake-input mt-2"
          />
        </div>
      </div>
      <p className="text-[11px] text-white/40">
        <UiText source={"Used automatically on your profile imprint and your invoices. You can change it later."} /></p>
    </section>
  );
}
