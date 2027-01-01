import {
  Component, DestroyRef, ElementRef, NgZone, afterNextRender, computed, effect, inject, input, signal, viewChild,
} from "@angular/core";
import { RouterLink } from "@angular/router";
import { Confetti } from "./confetti";

/** Tiempo de cada ganador; la barra del SCSS usa el mismo valor (--time) */
const AUTO_MS = 5200;

/**
 * Ganadores en un escenario 3D. Después de la última foto viene un marco
 * vacío para quien mira. Las fotos se editan en el panel: Contenido del home.
 */
@Component({
  selector: "app-winners",
  standalone: true,
  imports: [RouterLink],
  templateUrl: "./winners.component.html",
  styleUrl: "./winners.component.scss",
})
export class WinnersComponent {
  readonly images = input.required<string[]>();

  /** Fotos y, al final, el marco vacío (null) */
  readonly cards = computed<(string | null)[]>(() => [...this.images(), null]);
  readonly index = signal(0);
  /** Se abre al verse por primera vez: las fotos salen de un solo mazo */
  readonly open = signal(false);
  readonly playing = signal(false);
  readonly dragging = signal(false);
  /** Cuánto se arrastró, en tarjetas */
  readonly drag = signal(0);
  readonly timeMs = AUTO_MS;

  private readonly canvas = viewChild.required<ElementRef<HTMLCanvasElement>>("confetti");
  private readonly zoom = viewChild.required<ElementRef<HTMLDialogElement>>("zoom");
  private readonly zone = inject(NgZone);
  private readonly calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  private party?: Confetti;
  private landing = 0;
  private startX = 0;
  private startY = 0;
  private pointer: number | null = null;
  private moved = false;
  readonly visible = signal(false);

  constructor() {
    const host = inject<ElementRef<HTMLElement>>(ElementRef);

    // Si el panel cambia las fotos, no se queda en una que ya no existe
    effect(() => {
      if (this.index() >= this.cards().length) this.index.set(0);
    });

    afterNextRender(() => {
      this.party = new Confetti(this.canvas().nativeElement);
      const observer = new IntersectionObserver(
        ([entry]) => {
          this.visible.set(entry.isIntersecting);
          if (!entry.isIntersecting || this.open()) return;
          this.open.set(true);
          this.playing.set(!this.calm);
          this.celebrate(170);
        },
        { threshold: 0.4 }
      );
      observer.observe(host.nativeElement);
      this.destroy.onDestroy(() => observer.disconnect());
    });

    this.destroy.onDestroy(() => {
      clearTimeout(this.landing);
      this.party?.stop();
    });
  }

  private readonly destroy = inject(DestroyRef);

  /** Distancia al centro por el camino más corto: -1 izquierda, 0 centro, 1 derecha */
  offset(i: number): number {
    const total = this.cards().length;
    const half = Math.floor(total / 2);
    return ((((i - this.index() + half) % total) + total) % total) - half;
  }

  /** La barra de tiempo terminó de llenarse */
  timeUp(): void {
    if (this.playing()) this.show(this.index() + 1);
  }

  move(step: number): void {
    this.playing.set(false);
    this.show(this.index() + step);
  }

  press(i: number): void {
    if (this.moved) return;
    if (i !== this.index()) {
      this.playing.set(false);
      this.show(i);
    } else if (this.cards()[i]) {
      this.playing.set(false);
      this.zoom().nativeElement.showModal();
    }
  }

  onKey(event: KeyboardEvent): void {
    if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
    event.preventDefault();
    this.move(event.key === "ArrowRight" ? 1 : -1);
  }

  grab(event: PointerEvent): void {
    this.moved = false;
    if (event.button !== 0) return;
    this.pointer = event.pointerId;
    this.startX = event.clientX;
    this.startY = event.clientY;
  }

  pull(event: PointerEvent, stage: HTMLElement): void {
    if (event.pointerId !== this.pointer) return;
    const dx = event.clientX - this.startX;
    if (!this.dragging()) {
      if (Math.abs(dx) < 8 || Math.abs(dx) < Math.abs(event.clientY - this.startY)) return;
      stage.setPointerCapture(event.pointerId);
      this.moved = true;
      this.dragging.set(true);
      this.playing.set(false);
    }
    const card = stage.querySelector<HTMLElement>(".card")?.offsetWidth || 300;
    this.drag.set(Math.max(-1, Math.min(1, dx / (card * 0.85))));
  }

  release(event: PointerEvent): void {
    if (event.pointerId !== this.pointer) return;
    this.pointer = null;
    if (!this.dragging()) return;
    const drag = this.drag();
    this.dragging.set(false);
    this.drag.set(0);
    if (event.type === "pointerup" && Math.abs(drag) > 0.18) this.show(this.index() + (drag < 0 ? 1 : -1));
  }

  private show(index: number): void {
    const total = this.cards().length;
    this.index.set(((index % total) + total) % total);
    // El marco vacío no se celebra: todavía falta su ganador
    if (this.cards()[this.index()]) this.celebrate(80);
  }

  private celebrate(amount: number): void {
    if (this.calm) return;
    clearTimeout(this.landing);
    this.zone.runOutsideAngular(() => {
      this.landing = window.setTimeout(() => this.party?.burst(amount), 380);
    });
  }
}
