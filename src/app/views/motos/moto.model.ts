import type { Vehicle } from "@/app/models/vehicle.model";

export type MotoKind = "used" | "new";

/** Moto lista para mostrarse: los datos se escribieron a mano durante años y no son parejos */
export interface Moto {
  id: number;
  kind: MotoKind;
  brand: string;
  model: string;
  year: number | null;
  title: string;
  /** Las usadas se publican en soles y las nuevas en dólares */
  price: number;
  priceText: string;
  otherPriceText: string;
  km: number | null;
  owners: number | null;
  place: string;
  payment: string;
  soat: boolean;
  inspection: boolean;
  maintenance: string | null;
  description: string;
  photos: string[];
  seller: string;
  recent: boolean;
}

export const MOTO_PATH: Record<MotoKind, string> = {
  used: "/used-motorcycles",
  new: "/new-motorcycles",
};

const RATE = 3.6;
const RECENT_MS = 21 * 24 * 60 * 60 * 1000;
const ACRONYMS = ["KTM", "TVS", "BMW", "JCH", "CFMOTO", "B52"];
const SMALL_WORDS = ["de", "del", "la", "las", "los", "el", "y"];

/** Sin espacios repetidos ni marcas invisibles de los textos copiados de WhatsApp */
const clean = (text?: string | null) =>
  (text ?? "").replace(/[\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, "").replace(/[^\S\n]+/g, " ").trim();

const capitalize = (text: string) =>
  text
    .toLowerCase()
    .split(" ")
    .map((word, i) => (i && SMALL_WORDS.includes(word) ? word : word.charAt(0).toUpperCase() + word.slice(1)))
    .join(" ");

const money = (value: number) =>
  value.toLocaleString("en-US", {
    minimumFractionDigits: Number.isInteger(value) ? 0 : 2,
    maximumFractionDigits: 2,
  });

export function brandName(raw?: string | null): string {
  const text = clean(raw);
  return ACRONYMS.find((name) => name === text.toUpperCase().replace(/\s/g, "")) ?? capitalize(text);
}

/** "Lima - Lima - Ate" → "Ate"; fuera de Lima agrega el departamento */
export function placeName(raw?: string | null): string {
  const parts = clean(raw).split(/\s+-\s+/).filter(Boolean).map(capitalize);
  const place = parts.at(-1) ?? "";
  const region = parts[0];
  return parts.length < 3 || ["Lima", "Callao", place].includes(region) ? place : `${place}, ${region}`;
}

export function toMoto(vehicle: Vehicle & { createdAt?: string }, kind: MotoKind, now = Date.now()): Moto {
  let brand = brandName(vehicle.brand);
  let model = clean(vehicle.model);
  // Registradas sin marca: "CF MOTO LITE 250 NK"
  const cf = !brand && /^cf\s*(moto)?\s+/i.exec(model);
  if (cf) {
    brand = "CFMOTO";
    model = model.slice(cf[0].length);
  }
  const year = Number(vehicle.year) || null;
  if (year) model = clean(model.replace(new RegExp(`\\b${year}\\b`), ""));

  const price = Number(vehicle.price) || 0;
  const soles = Math.ceil(price * RATE);
  const dollars = Math.ceil(price / RATE);

  return {
    id: vehicle.id!,
    kind,
    brand,
    model,
    year,
    title: [brand, model, year].filter(Boolean).join(" "),
    price,
    priceText: kind === "used" ? `S/ ${money(price)}` : `US$ ${money(price)}`,
    otherPriceText: kind === "used" ? `US$ ${money(dollars)}` : `S/ ${money(soles)}`,
    km: kind === "new" ? 0 : (vehicle.mileage ?? null),
    owners: vehicle.ownerCount || null,
    place: placeName(vehicle.district),
    payment: clean(vehicle.paymentMethod),
    soat: !!vehicle.soat,
    inspection: !!vehicle.technicalInspection,
    maintenance: kind === "used" ? vehicle.lastMaintenance || null : null,
    description: clean(vehicle.description),
    photos: (vehicle.imgUrls ?? []).filter(Boolean),
    seller: clean(vehicle.name),
    recent: kind === "used" && !!vehicle.createdAt && now - Date.parse(vehicle.createdAt) < RECENT_MS,
  };
}
