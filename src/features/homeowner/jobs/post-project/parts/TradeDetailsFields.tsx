import { UiText, translateUi, useUiLanguage } from "@/i18n/ui";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { Field } from "./Card";

type CapacityScope =
  | "Small Residential"
  | "Large Residential"
  | "Commercial / Industrial"
  | "1x Wallbox Unit"
  | "Multiple Charging Stations"
  | "Full Heat Pump Electrical Link"
  | "Minor Repair / Single Room"
  | "Complete Apartment Refit"
  | "Full House New Build Installation"
  | "Maintenance / Small Fix"
  | "Bathroom Renovation"
  | "Complete Heating System Replacement";

export type TradeDetails = {
  extensionLength?: string;
  extensionShape?: "Rectangular" | "L-shape" | "U-shape" | "Other";
  extensionFloors?: string;
  newBuildSize?: string;
  newBuildFloors?: string;
  newBuildType?: "Single-family" | "Multi-family";
  bathroomSize?: string;
  bathroomCount?: string;
  roofType?: "Flat" | "Pitched";
  roofArea?: string;
  kitchenSize?: string;
  kitchenType?: "Straight" | "L-shape" | "U-shape" | "Island" | "Other";
  surfaceArea?: string;
  linearMeters?: string;
  capacityScope?: CapacityScope;
  foundationSurfaceArea?: string;
  excavationVolume?: string;
  loftFloorArea?: string;
  newBuildLivingArea?: string;
};

const AREA_TRADES = new Set<string>([
  "Tiling, Mosaics & Natural Stone",
  "Drywall, Insulation & Plastering",
  "Painting, Decorating & Facades",
  "Flooring, Parquet & Carpeting",
  "Interior Finishing & Fit-Out",
  "Building Cleaning & Property Services",
  "Screed & Floor Substrate Laying",
  "Roofing & Waterproofing",
  "Facade & Exterior Renovation",
]);

const LINEAR_TRADES = new Set<string>([
  "Structural Building & Masonry",
  "Carpentry & Timber Framing",
  "Scaffolding Services",
  "Demolition, Excavation & Groundworks",
  "Metalworking, Gates & Fencing",
  "Concrete Core Drilling & Structural Cutting",
]);

const INFRASTRUCTURE_TRADES = new Set<string>([
  "Solar & Photovoltaic (PV) Installation",
  "EV Charging Station & Heat Pump Power Hookups",
  "Electrical Systems & Smart Home",
  "Plumbing, Heating & HVAC",
]);

const LINEAR_TRADE_CONFIG: Record<string, { label: string; suffix: string }> = {
  "Structural Building & Masonry": { get label() { return translateUi("Estimated Length / Dimensions"); }, suffix: "m / Lfdm" },
  "Carpentry & Timber Framing": { get label() { return translateUi("Estimated Length / Dimensions"); }, suffix: "m / Lfdm" },
  "Scaffolding Services": { get label() { return translateUi("Height / Surface area"); }, suffix: "m²" },
  "Demolition, Excavation & Groundworks": { get label() { return translateUi("Volume / Depth"); }, suffix: "m³" },
  "Metalworking, Gates & Fencing": { get label() { return translateUi("Estimated Length / Dimensions"); }, suffix: "m / Lfdm" },
  "Concrete Core Drilling & Structural Cutting": {
    get label() { return translateUi("Estimated Length / Dimensions"); },
    suffix: "m / Lfdm",
  },
};

const INFRASTRUCTURE_CONFIG: Record<
  string,
  { label: string; options: { value: CapacityScope; label: string }[] }
> = {
  "Solar & Photovoltaic (PV) Installation": {
    get label() { return translateUi("Project Scale / Capacity Scope"); },
    options: [
      { value: "Small Residential", get label() { return translateUi("Small Residential"); } },
      { value: "Large Residential", get label() { return translateUi("Large Residential"); } },
      { value: "Commercial / Industrial", get label() { return translateUi("Commercial / Industrial"); } },
    ],
  },
  "EV Charging Station & Heat Pump Power Hookups": {
    get label() { return translateUi("Installation Scope"); },
    options: [
      { value: "1x Wallbox Unit", get label() { return translateUi("1x Wallbox Unit"); } },
      { value: "Multiple Charging Stations", get label() { return translateUi("Multiple Charging Stations"); } },
      { value: "Full Heat Pump Electrical Link", get label() { return translateUi("Full Heat Pump Electrical Link"); } },
    ],
  },
  "Electrical Systems & Smart Home": {
    get label() { return translateUi("Project Scale"); },
    options: [
      { value: "Minor Repair / Single Room", get label() { return translateUi("Minor Repair / Single Room"); } },
      { value: "Complete Apartment Refit", get label() { return translateUi("Complete Apartment Refit"); } },
      { value: "Full House New Build Installation", get label() { return translateUi("Full House New Build Installation"); } },
    ],
  },
  "Plumbing, Heating & HVAC": {
    get label() { return translateUi("Project Scope"); },
    options: [
      { value: "Maintenance / Small Fix", get label() { return translateUi("Maintenance / Small Fix"); } },
      { value: "Bathroom Renovation", get label() { return translateUi("Bathroom Renovation"); } },
      {
        value: "Complete Heating System Replacement",
        get label() { return translateUi("Complete Heating System Replacement"); },
      },
    ],
  },
};

const wrapper =
  "rounded-xl border border-orange/25 bg-orange/5 p-4 space-y-4 animate-in fade-in-50 slide-in-from-top-1";
const darkWrapper =
  "rounded-xl border border-slate-800 bg-[#0f172a]/70 p-4 space-y-4 animate-in fade-in-50 slide-in-from-top-1 duration-200";

function MetricInput({
  id,
  label,
  suffix,
  value,
  onChange,
  placeholder,
  extraPad,
}: {
  id: string;
  label: string;
  suffix: string;
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
  extraPad?: boolean;
}) {
  return (
    <Field id={id} label={label}>
      <div className="relative">
        <Input
          id={id}
          inputMode="decimal"
          placeholder={placeholder}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className={cn("intake-input", extraPad ? "pr-16" : "pr-12")}
        />
        <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-sm font-medium text-slate-400">
          {suffix}
        </span>
      </div>
    </Field>
  );
}

function MetricsHeader() {
  useUiLanguage();
  return (
    <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-orange-glow">
      <UiText source={"Project metrics"} /></p>
  );
}

export function TradeDetailsFields({
  trade,
  details,
  update,
}: {
  trade: string;
  details: TradeDetails;
  update: (patch: Partial<TradeDetails>) => void;
}) {
  useUiLanguage();
  if (!trade) return null;

  if (AREA_TRADES.has(trade)) {
    return (
      <div className={darkWrapper}>
        <MetricsHeader />
        <MetricInput
          id="metric-area"
          label={translateUi("Estimated Surface Area")}
          suffix="m²"
          placeholder="e.g. 45"
          value={details.surfaceArea ?? ""}
          onChange={(v) => update({ surfaceArea: v })}
        />
      </div>
    );
  }

  if (LINEAR_TRADES.has(trade)) {
    const cfg = LINEAR_TRADE_CONFIG[trade] ?? {
      label: translateUi("Estimated Length / Dimensions"),
      suffix: "m / Lfdm",
    };
    return (
      <div className={darkWrapper}>
        <MetricsHeader />
        <MetricInput
          id="metric-length"
          label={cfg.label}
          suffix={cfg.suffix}
          placeholder="e.g. 25"
          extraPad={cfg.suffix.length > 4}
          value={details.linearMeters ?? ""}
          onChange={(v) => update({ linearMeters: v })}
        />
      </div>
    );
  }

  if (INFRASTRUCTURE_TRADES.has(trade)) {
    const cfg = INFRASTRUCTURE_CONFIG[trade] ?? {
      label: translateUi("Project Scale / Capacity Scope"),
      options: [
        { value: "Small Residential" as CapacityScope, label: translateUi("Small Residential") },
        { value: "Large Residential" as CapacityScope, label: translateUi("Large Residential") },
        { value: "Commercial / Industrial" as CapacityScope, label: translateUi("Commercial / Industrial") },
      ],
    };
    return (
      <div className={darkWrapper}>
        <MetricsHeader />
        <Field id="metric-scope" label={cfg.label}>
          <Select
            value={details.capacityScope}
            onValueChange={(v) => update({ capacityScope: v as CapacityScope })}
          >
            <SelectTrigger id="metric-scope" className="intake-input h-10">
              <SelectValue placeholder={translateUi("Select scope")} />
            </SelectTrigger>
            <SelectContent>
              {cfg.options.map((opt) => (
                <SelectItem key={opt.value} value={opt.value}>
                  {opt.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
      </div>
    );
  }

  if (trade === "Basement & Foundation Construction") {
    return (
      <div className={darkWrapper}>
        <MetricsHeader />
        <div className="grid gap-4 sm:grid-cols-2">
          <MetricInput
            id="metric-foundation-area"
            label={translateUi("Foundation Surface Area")}
            suffix="m²"
            placeholder="e.g. 120"
            value={details.foundationSurfaceArea ?? ""}
            onChange={(v) => update({ foundationSurfaceArea: v })}
          />
          <MetricInput
            id="metric-excavation-volume"
            label={translateUi("Excavation Volume / Depth")}
            suffix="m³"
            placeholder="e.g. 80"
            value={details.excavationVolume ?? ""}
            onChange={(v) => update({ excavationVolume: v })}
          />
        </div>
      </div>
    );
  }

  if (trade === "Loft Conversion & Attic Renovation") {
    return (
      <div className={darkWrapper}>
        <MetricsHeader />
        <MetricInput
          id="metric-loft-area"
          label={translateUi("Estimated Living/Floor Area")}
          suffix="m²"
          placeholder="e.g. 35"
          value={details.loftFloorArea ?? ""}
          onChange={(v) => update({ loftFloorArea: v })}
        />
      </div>
    );
  }

  if (trade === "New Build & Extension Specialist") {
    return (
      <div className={darkWrapper}>
        <MetricsHeader />
        <MetricInput
          id="metric-newbuild-area"
          label={translateUi("Total Planned Living Area")}
          suffix="m²"
          placeholder="e.g. 220"
          value={details.newBuildLivingArea ?? ""}
          onChange={(v) => update({ newBuildLivingArea: v })}
        />
      </div>
    );
  }

  if (trade === "House Extension") {
    return (
      <div className={wrapper}>
        <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-orange-glow">
          <UiText source={"Extension details"} /></p>
        <div className="grid gap-4 sm:grid-cols-3">
          <Field id="ext-length" label={translateUi("Length (m)")}>
            <Input
              id="ext-length"
              inputMode="decimal"
              placeholder="e.g. 6"
              value={details.extensionLength ?? ""}
              onChange={(e) => update({ extensionLength: e.target.value })}
              className="intake-input"
            />
          </Field>
          <Field id="ext-shape" label={translateUi("Shape")}>
            <Select
              value={details.extensionShape}
              onValueChange={(v) => update({ extensionShape: v as TradeDetails["extensionShape"] })}
            >
              <SelectTrigger id="ext-shape" className="intake-input h-10">
                <SelectValue placeholder={translateUi("Select shape")} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Rectangular"><UiText source={"Rectangular"} /></SelectItem>
                <SelectItem value="L-shape"><UiText source={"L-shape"} /></SelectItem>
                <SelectItem value="U-shape"><UiText source={"U-shape"} /></SelectItem>
                <SelectItem value="Other"><UiText source={"Other"} /></SelectItem>
              </SelectContent>
            </Select>
          </Field>
          <Field id="ext-floors" label={translateUi("Floors")}>
            <Input
              id="ext-floors"
              inputMode="numeric"
              placeholder="e.g. 2"
              value={details.extensionFloors ?? ""}
              onChange={(e) => update({ extensionFloors: e.target.value.replace(/\D/g, "") })}
              className="intake-input"
            />
          </Field>
        </div>
      </div>
    );
  }

  if (trade === "New Build") {
    return (
      <div className={wrapper}>
        <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-orange-glow">
          <UiText source={"New build details"} /></p>
        <div className="grid gap-4 sm:grid-cols-3">
          <Field id="nb-size" label={translateUi("Total size (m²)")}>
            <Input
              id="nb-size"
              inputMode="decimal"
              placeholder="e.g. 180"
              value={details.newBuildSize ?? ""}
              onChange={(e) => update({ newBuildSize: e.target.value })}
              className="intake-input"
            />
          </Field>
          <Field id="nb-floors" label={translateUi("Floors")}>
            <Input
              id="nb-floors"
              inputMode="numeric"
              placeholder="e.g. 2"
              value={details.newBuildFloors ?? ""}
              onChange={(e) => update({ newBuildFloors: e.target.value.replace(/\D/g, "") })}
              className="intake-input"
            />
          </Field>
          <Field id="nb-type" label={translateUi("Type")}>
            <Select
              value={details.newBuildType}
              onValueChange={(v) => update({ newBuildType: v as TradeDetails["newBuildType"] })}
            >
              <SelectTrigger id="nb-type" className="intake-input h-10">
                <SelectValue placeholder={translateUi("Select type")} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Single-family"><UiText source={"Single-family"} /></SelectItem>
                <SelectItem value="Multi-family"><UiText source={"Multi-family"} /></SelectItem>
              </SelectContent>
            </Select>
          </Field>
        </div>
      </div>
    );
  }

  if (trade === "Bathroom Renovation") {
    return (
      <div className={wrapper}>
        <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-orange-glow">
          <UiText source={"Bathroom details"} /></p>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field id="bath-size" label={translateUi("Size (m²)")}>
            <Input
              id="bath-size"
              inputMode="decimal"
              placeholder="e.g. 8"
              value={details.bathroomSize ?? ""}
              onChange={(e) => update({ bathroomSize: e.target.value })}
              className="intake-input"
            />
          </Field>
          <Field id="bath-count" label={translateUi("Number of bathrooms")}>
            <Input
              id="bath-count"
              inputMode="numeric"
              placeholder="e.g. 2"
              value={details.bathroomCount ?? ""}
              onChange={(e) => update({ bathroomCount: e.target.value.replace(/\D/g, "") })}
              className="intake-input"
            />
          </Field>
        </div>
      </div>
    );
  }

  if (trade === "Kitchen Renovation") {
    return (
      <div className={wrapper}>
        <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-orange-glow">
          <UiText source={"Kitchen details"} /></p>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field id="kit-size" label={translateUi("Size (m²)")}>
            <Input
              id="kit-size"
              inputMode="decimal"
              placeholder="e.g. 14"
              value={details.kitchenSize ?? ""}
              onChange={(e) => update({ kitchenSize: e.target.value })}
              className="intake-input"
            />
          </Field>
          <Field id="kit-type" label={translateUi("Layout type")}>
            <Select
              value={details.kitchenType}
              onValueChange={(v) => update({ kitchenType: v as TradeDetails["kitchenType"] })}
            >
              <SelectTrigger id="kit-type" className="intake-input h-10">
                <SelectValue placeholder={translateUi("Select layout")} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Straight"><UiText source={"Straight"} /></SelectItem>
                <SelectItem value="L-shape"><UiText source={"L-shape"} /></SelectItem>
                <SelectItem value="U-shape"><UiText source={"U-shape"} /></SelectItem>
                <SelectItem value="Island"><UiText source={"Island"} /></SelectItem>
                <SelectItem value="Other"><UiText source={"Other"} /></SelectItem>
              </SelectContent>
            </Select>
          </Field>
        </div>
      </div>
    );
  }

  return null;
}
