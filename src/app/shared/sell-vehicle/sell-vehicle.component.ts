import { Component, DestroyRef, ElementRef, afterNextRender, inject, signal } from "@angular/core";
import { RouterLink } from "@angular/router";

/** Invitación a publicar una moto usada. Se anima al entrar en pantalla. */
@Component({
  selector: "app-sell-vehicle",
  standalone: true,
  imports: [RouterLink],
  templateUrl: "./sell-vehicle.component.html",
  styleUrl: "./sell-vehicle.component.scss",
})
export class SellVehicleComponent {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly destroyRef = inject(DestroyRef);

  /**
   * Entró en pantalla. Se reinicia al salir: mientras carga el home la sección
   * asoma un instante y la entrada se perdería sin que nadie la vea.
   */
  readonly shown = signal(false);
  /** Está a la vista: fuera de pantalla no se gasta batería animando */
  readonly running = signal(false);

  readonly tape = Array.from({ length: 10 });
  readonly lines = [12, 27, 41, 58, 73, 88];

  constructor() {
    afterNextRender(() => {
      const observer = new IntersectionObserver(
        ([entry]) => {
          this.running.set(entry.isIntersecting);
          if (!entry.isIntersecting) this.shown.set(false);
          else if (entry.intersectionRatio >= 0.2) this.shown.set(true);
        },
        { threshold: [0, 0.2] }
      );
      observer.observe(this.host.nativeElement);
      this.destroyRef.onDestroy(() => observer.disconnect());
    });
  }
}
