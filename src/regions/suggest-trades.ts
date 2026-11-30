/**
 * Guess which trades a company offers from its map category and its name.
 * Only returns labels that exist in TRADE_OPTIONS; returns [] when unsure.
 */
import { TRADE_OPTIONS } from "./country-data";

type Rule = { match: RegExp; trades: string[] };

// Keywords cover OSM craft/shop values (English) and common German trade words in names.
const RULES: Rule[] = [
  { match: /electric|elektr/i, trades: ["Electrical Systems & Smart Home"] },
  { match: /plumb|hvac|heating|heizung|sanit[aä]r|klempner|installateur/i, trades: ["Plumbing, Heating & HVAC"] },
  { match: /\bgas\b|wasserinstall/i, trades: ["Gas & Water Installation"] },
  { match: /k[aä]lte|klima|refrigerat|air.?condition/i, trades: ["Refrigeration, Air Conditioning & Cooling Systems"] },
  { match: /w[aä]rmepumpe|heat.?pump|wallbox|ladestation/i, trades: ["EV Charging Station & Heat Pump Installation"] },
  { match: /chimney|schornstein/i, trades: ["Chimney Sweeping & Energy Auditing"] },
  { match: /solar|photovolta|\bpv\b/i, trades: ["Solar & Photovoltaic (PV) Installation"] },
  { match: /mason|maurer|hochbau|\bbau\b|bauunternehm|construction|builder/i, trades: ["Structural Building & Masonry"] },
  { match: /beton|concrete|bricklay/i, trades: ["Bricklaying & Concrete"] },
  { match: /carpent|zimmer|holzbau/i, trades: ["Carpentry & Timber Framing"] },
  { match: /roof|dach/i, trades: ["Roofing & Waterproofing"] },
  { match: /scaffold|ger[uü]st/i, trades: ["Scaffolding Services"] },
  { match: /demoli|abbruch|abriss|tiefbau|erdbau|excavat/i, trades: ["Demolition, Excavation & Groundworks"] },
  { match: /fassade|facade/i, trades: ["Facade & Exterior Renovation"] },
  { match: /metal|schlosser|metallbau|stahlbau|blacksmith|welder/i, trades: ["Metalworking, Gates & Fencing"] },
  { match: /glas|glaz|window|fenster/i, trades: ["Glazing & Window Engineering"] },
  { match: /tiler|tiling|fliese/i, trades: ["Tiling, Mosaics & Natural Stone"] },
  { match: /drywall|trockenbau|stuck|plaster|verputz/i, trades: ["Drywall, Insulation & Plastering"] },
  { match: /paint|maler|lackier/i, trades: ["Painting, Decorating & Facades"] },
  { match: /floor|boden|parkett|carpet/i, trades: ["Flooring, Parquet & Carpeting"] },
  { match: /joiner|tischler|schreiner|cabinet/i, trades: ["Joinery, Custom Cabinetry & Doors"] },
  { match: /cleaning|reinigung/i, trades: ["Building Cleaning & Property Services"] },
  { match: /garten|garden|landscap/i, trades: ["Landscaping, Patios & Gardening"] },
  { match: /handyman|hausmeister/i, trades: ["General Handyman & Assembly Services"] },
  { match: /stonemason|steinmetz/i, trades: ["Stonemasonry & Monument Restoration"] },
  { match: /spengler|sheet.?metal|klempnerei/i, trades: ["Sheet Metal Work & Exterior Roof Drainage"] },
  { match: /insulat|d[aä]mm/i, trades: ["Thermal, Cold & Sound Insulation"] },
  { match: /kamin|ofenbau|fireplace|stove/i, trades: ["Tile Stove & Fireplace Construction"] },
  { match: /brunnen|well.?drill|geotherm/i, trades: ["Well Drilling & Geothermal Exploration"] },
  { match: /estrich|screed/i, trades: ["Screed & Floor Substrate Laying"] },
  { match: /locksmith|schl[uü]ssel|sicherheitstechnik/i, trades: ["Locksmith Services & Home Security Systems"] },
  { match: /asbest|schadstoff/i, trades: ["Asbestos & Hazardous Material Remediation"] },
  { match: /facility|geb[aä]udemanagement/i, trades: ["Facility Management & Maintenance"] },
  { match: /logisti|baustoff|spedition/i, trades: ["Construction Logistics & Material Supply"] },
  { match: /security|wachschutz|sicherheitsdienst|bewachung/i, trades: ["Site Security & Access Control"] },
  { match: /baumaschin|machinery|plant.?hire|kran|crane|bagger/i, trades: ["Heavy Machinery & Plant Hire"] },
  { match: /recycl|entsorg|waste|container/i, trades: ["Waste Disposal & Recycling"] },
  { match: /bauaufsicht|pr[uü]fingenieur|building.?control|inspect/i, trades: ["Building Control & Inspection Services"] },
];

const VALID = new Set<string>(TRADE_OPTIONS);

export function suggestTradesForCompany(company: { name?: string; category?: string }): string[] {
  const text = `${company.category ?? ""} ${company.name ?? ""}`;
  const out: string[] = [];
  for (const rule of RULES) {
    if (!rule.match.test(text)) continue;
    for (const t of rule.trades) if (VALID.has(t) && !out.includes(t)) out.push(t);
  }
  return out;
}
