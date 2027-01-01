import { Component, DestroyRef, ElementRef, Input, afterNextRender, computed, inject, signal } from "@angular/core";
import { RouterLink } from "@angular/router";
import { MOTO_PATH, Moto } from "./moto.model";
import { MotoList, MotoStore } from "./moto.store";

const STRIPS = 5;
const SHOWN_MS = 4200;

/**
 * Portada con motos reales del catálogo.
 * Seminuevas: franjas con las últimas publicadas. Nuevas: modelos de estudio que entran rodando.
 */
@Component({
  selector: "app-moto-hero",
  standalone: true,
  imports: [RouterLink],
  templateUrl: "./moto-hero.component.html",
})
export class MotoHeroComponent {
  @Input({ required: true }) set list(list: MotoList) {
    this.source.set(list);
  }

  readonly store = inject(MotoStore);
  readonly source = signal<MotoList | null>(null);
  readonly paths = MOTO_PATH;

  readonly active = signal(0);
  readonly previous = signal(-1);
  /** El visitante eligió una: ya no cambia sola */
  private held = false;
  private hovered = false;
  private visible = false;

  readonly strips = computed(() =>
    (this.source()?.items() ?? []).filter((moto) => moto.photos.length).slice(0, STRIPS)
  );

  /** Fotos ya cargadas con formato apaisado: las cuadradas suelen ser afiches con texto */
  readonly studio = signal<Moto[]>([]);

  constructor() {
    const host = inject<ElementRef<HTMLElement>>(ElementRef);
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      const observer = new IntersectionObserver(([entry]) => (this.visible = entry.isIntersecting));
      observer.observe(host.nativeElement);
      const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
      const timer = calm ? 0 : window.setInterval(() => this.next(), SHOWN_MS);
      destroyRef.onDestroy(() => {
        observer.disconnect();
        clearInterval(timer);
      });
    });
  }

  /** Las de mayor precio primero */
  readonly candidates = computed(() => {
    const list = this.source();
    if (list?.kind !== "new") return [];
    return list
      .items()
      .filter((moto) => moto.photos.length)
      .sort((a, b) => b.price - a.price)
      .slice(0, 12);
  });

  onProbe(event: Event, moto: Moto): void {
    const { naturalWidth, naturalHeight } = event.target as HTMLImageElement;
    const ratio = naturalWidth / naturalHeight;
    if (ratio < 1.3 || ratio > 1.7) return;
    this.studio.update((motos) =>
      motos.length >= STRIPS || motos.some(({ id }) => id === moto.id)
        ? motos
        : [...motos, moto]
    );
  }

  show(index: number): void {
    this.held = true;
    this.go(index);
  }

  peek(event: PointerEvent, index: number): void {
    if (event.pointerType === "mouse") this.go(index);
  }

  toCatalog(event: Event): void {
    event.preventDefault();
    document.getElementById("catalogo")?.scrollIntoView();
  }

  hover(value: boolean): void {
    this.hovered = value;
  }

  private next(): void {
    const total = this.source()?.kind === "new" ? this.studio().length : this.strips().length;
    if (total < 2 || this.held || this.hovered || !this.visible || document.hidden) return;
    this.go((this.active() + 1) % total);
  }

  private go(index: number): void {
    if (index === this.active()) return;
    this.previous.set(this.active());
    this.active.set(index);
  }
}
