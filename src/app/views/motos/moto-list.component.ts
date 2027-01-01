import { ChangeDetectorRef, Component, DestroyRef, afterNextRender, computed, inject, signal } from "@angular/core";
import { Title } from "@angular/platform-browser";
import { ActivatedRoute, Router } from "@angular/router";
import { SellVehicleComponent } from "@/app/shared/sell-vehicle/sell-vehicle.component";
import { MotoCardComponent } from "./moto-card.component";
import { MotoHeroComponent } from "./moto-hero.component";
import { MotoNoticeComponent } from "./moto-notice.component";
import { MOTO_PATH, MotoKind } from "./moto.model";
import { MotoOrder, MotoStore, PAGE } from "./moto.store";

const TOP_BRANDS = 7;

/** La versión de TypeScript del proyecto todavía no lo declara */
type ViewTransitionDocument = Document & {
  startViewTransition?: (change: () => void) => { ready: Promise<void>; finished: Promise<void> };
};

@Component({
  selector: "app-moto-list",
  standalone: true,
  imports: [MotoCardComponent, MotoHeroComponent, MotoNoticeComponent, SellVehicleComponent],
  templateUrl: "./moto-list.component.html",
})
export class MotoListComponent {
  private readonly changes = inject(ChangeDetectorRef);
  readonly kind = kindOf(inject(ActivatedRoute));
  readonly list = inject(MotoStore).list(this.kind);

  readonly shown = computed(() => this.list.results().slice(0, this.list.limit()));
  readonly topBrands = computed(() => this.list.brands().slice(0, TOP_BRANDS));
  readonly moreBrands = computed(() => this.list.brands().slice(TOP_BRANDS).sort((a, b) => a.name.localeCompare(b.name)));
  readonly isMoreBrand = computed(() => this.moreBrands().some(({ name }) => name === this.list.brand()));
  /** Mientras se reordenan, cada tarjeta tiene nombre propio y viaja a su nuevo lugar */
  readonly moving = signal(false);

  readonly orders: { value: MotoOrder; label: string }[] = [
    { value: "recent", label: "Últimas publicadas" },
    { value: "price-asc", label: "Menor precio" },
    { value: "price-desc", label: "Mayor precio" },
    ...(this.kind === "used" ? [{ value: "km" as const, label: "Menos kilómetros" }] : []),
    { value: "year", label: "Año más reciente" },
  ];

  constructor() {
    const title = inject(Title);
    const before = title.getTitle();
    title.setTitle(this.kind === "used" ? "Motos seminuevas en venta | JL" : "Motos nuevas 0 km | JL");
    inject(DestroyRef).onDestroy(() => title.setTitle(before));

    // Al volver de una moto se conservan filtros y posición
    const from = inject(Router).getCurrentNavigation()?.previousNavigation?.finalUrl?.toString() ?? "";
    if (from.startsWith(`${MOTO_PATH[this.kind]}/`)) {
      afterNextRender(() => window.scrollTo({ top: this.list.scrollY, behavior: "instant" }));
    } else {
      this.list.clear();
      this.list.order.set("recent");
    }
    this.list.load();
  }

  toNotice(event: Event): void {
    event.preventDefault();
    document.getElementById("aviso")?.scrollIntoView();
  }

  rememberPlace(): void {
    this.list.scrollY = window.scrollY;
  }

  onSearch(text: string): void {
    this.list.query.set(text);
    this.list.limit.set(PAGE);
  }

  setBrand(name: string): void {
    this.rearrange(() => this.list.brand.update((current) => (current === name ? "" : name)));
  }

  setRange(value: string): void {
    this.rearrange(() => this.list.range.set(Number(value)));
  }

  setOrder(value: string): void {
    this.rearrange(() => this.list.order.set(value as MotoOrder));
  }

  clear(): void {
    this.rearrange(() => this.list.clear());
  }

  more(): void {
    this.list.limit.update((limit) => limit + PAGE);
  }

  private rearrange(change: () => void): void {
    const apply = () => {
      change();
      this.list.limit.set(PAGE);
      this.changes.detectChanges();
    };
    const page = document as ViewTransitionDocument;
    if (!page.startViewTransition || matchMedia("(prefers-reduced-motion: reduce)").matches) {
      apply();
      return;
    }
    this.moving.set(true);
    this.changes.detectChanges();
    const transition = page.startViewTransition(apply);
    transition.ready.catch(() => {}); // otra elección la interrumpió
    transition.finished.finally(() => this.moving.set(false));
  }
}

/** El tipo viene en la ruta principal: "used-motorcycles" o "new-motorcycles" */
export function kindOf(route: ActivatedRoute): MotoKind {
  return route.snapshot.pathFromRoot.find(({ data }) => data["kind"])!.data["kind"];
}
