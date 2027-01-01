import { Component, DestroyRef, ElementRef, Input, afterNextRender, inject, signal } from "@angular/core";

/** Número que gira como el cuentakilómetros de la moto al entrar en pantalla */
@Component({
  selector: "app-odometer",
  standalone: true,
  template: `
    <span class="visually-hidden">{{ text }}</span>
    <span class="mt-odo" [class.is-in]="shown()" aria-hidden="true">
      @for (char of chars; track $index) {
        @if (char >= "0" && char <= "9") {
          <span class="mt-odo-slot"><span class="mt-odo-reel" [style.--d]="char" [style.--n]="$index">
            @for (digit of digits; track digit) {<b>{{ digit }}</b>}
          </span></span>
        } @else {
          <span class="mt-odo-mark">{{ char }}</span>
        }
      }
    </span>
  `,
})
export class OdometerComponent {
  @Input({ required: true }) set value(value: number) {
    this.text = value.toLocaleString("en-US");
    this.chars = this.text.split("");
  }

  text = "";
  chars: string[] = [];
  readonly digits = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
  readonly shown = signal(false);

  constructor() {
    const host = inject<ElementRef<HTMLElement>>(ElementRef);
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      const observer = new IntersectionObserver(
        ([entry]) => {
          if (!entry.isIntersecting) return;
          this.shown.set(true);
          observer.disconnect();
        },
        { threshold: 0.6 }
      );
      observer.observe(host.nativeElement);
      destroyRef.onDestroy(() => observer.disconnect());
    });
  }
}
