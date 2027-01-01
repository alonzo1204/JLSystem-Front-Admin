import { Injectable, computed, inject, signal } from "@angular/core";
import { VehicleService } from "@core/services/vehicle.service";
import { Moto, MotoKind, toMoto } from "./moto.model";

export type MotoOrder = "recent" | "price-asc" | "price-desc" | "km" | "year";

export interface PriceRange {
  label: string;
  min: number;
  max: number;
}

export const PAGE = 20;
const STALE_MS = 60_000;

const RANGES: Record<MotoKind, PriceRange[]> = {
  used: [
    { label: "Hasta S/ 5,000", min: 0, max: 5000 },
    { label: "S/ 5,000 a S/ 10,000", min: 5000, max: 10000 },
    { label: "S/ 10,000 a S/ 20,000", min: 10000, max: 20000 },
    { label: "Más de S/ 20,000", min: 20000, max: Infinity },
  ],
  new: [
    { label: "Hasta US$ 1,500", min: 0, max: 1500 },
    { label: "US$ 1,500 a US$ 2,500", min: 1500, max: 2500 },
    { label: "US$ 2,500 a US$ 4,000", min: 2500, max: 4000 },
    { label: "Más de US$ 4,000", min: 4000, max: Infinity },
  ],
};

const plain = (text: string) =>
  text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

const last = (value: number | null) => value ?? Infinity;

/** Una vitrina con sus filtros. Vive fuera de la página para conservarlos al volver del detalle */
export class MotoList {
  readonly items = signal<Moto[]>([]);
  readonly status = signal<"loading" | "ready" | "error">("loading");

  readonly query = signal("");
  readonly brand = signal("");
  readonly range = signal(-1);
  readonly order = signal<MotoOrder>("recent");
  readonly limit = signal(PAGE);
  /** Posición de la página al abrir una moto */
  scrollY = 0;

  readonly ranges: PriceRange[];
  private loadedAt = 0;

  /** Marcas de la más a la menos ofrecida */
  readonly brands = computed(() => {
    const counts = new Map<string, number>();
    for (const { brand } of this.items()) if (brand) counts.set(brand, (counts.get(brand) ?? 0) + 1);
    return [...counts].map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count);
  });

  readonly filtering = computed(() => !!(this.query().trim() || this.brand() || this.range() >= 0));

  readonly results = computed(() => {
    const words = plain(this.query()).split(/\s+/).filter(Boolean);
    const brand = this.brand();
    const range = this.ranges[this.range()];
    const found = this.items().filter((moto) => {
      const text = plain(`${moto.title} ${moto.place}`);
      return (
        (!brand || moto.brand === brand) &&
        (!range || (moto.price >= range.min && moto.price <= range.max)) &&
        words.every((word) => text.includes(word))
      );
    });
    switch (this.order()) {
      case "price-asc":
        return found.sort((a, b) => a.price - b.price);
      case "price-desc":
        return found.sort((a, b) => b.price - a.price);
      case "km":
        return found.sort((a, b) => (last(a.km) === last(b.km) ? 0 : last(a.km) - last(b.km)));
      case "year":
        return found.sort((a, b) => (b.year ?? 0) - (a.year ?? 0));
      default:
        return found;
    }
  });

  constructor(
    readonly kind: MotoKind,
    private readonly service: VehicleService
  ) {
    this.ranges = RANGES[kind];
  }

  load(): void {
    if (Date.now() - this.loadedAt < STALE_MS) return;
    const first = !this.loadedAt;
    if (first) this.status.set("loading");
    const request =
      this.kind === "used"
        ? this.service.getUsedPublicVehicleList()
        : this.service.getNewPublicVehicleList();
    request.subscribe({
      next: (vehicles) => {
        this.loadedAt = Date.now();
        this.items.set(vehicles.map((vehicle) => toMoto(vehicle, this.kind)));
        this.status.set("ready");
      },
      // Si ya había motos en pantalla, se quedan
      error: () => first && this.status.set("error"),
    });
  }

  clear(): void {
    this.query.set("");
    this.brand.set("");
    this.range.set(-1);
    this.limit.set(PAGE);
  }
}

@Injectable({ providedIn: "root" })
export class MotoStore {
  private readonly service = inject(VehicleService);
  private readonly lists: Record<MotoKind, MotoList> = {
    used: new MotoList("used", this.service),
    new: new MotoList("new", this.service),
  };

  /** Foto que se transforma en la del detalle, y de vuelta ("card-12", "hero-12") */
  readonly morph = signal("");

  list(kind: MotoKind): MotoList {
    return this.lists[kind];
  }
}
