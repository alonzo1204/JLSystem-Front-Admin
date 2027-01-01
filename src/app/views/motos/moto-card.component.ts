import { Component, Input, inject } from "@angular/core";
import { RouterLink } from "@angular/router";
import { MOTO_PATH, Moto } from "./moto.model";
import { MotoStore } from "./moto.store";

@Component({
  selector: "app-moto-card",
  standalone: true,
  imports: [RouterLink],
  template: `
    <a class="mt-card" [class.is-new]="moto.kind === 'new'" [routerLink]="[path, moto.id]" (click)="open()">
      <span class="mt-card-photo" [style.view-transition-name]="key && store.morph() === key ? 'mt-photo' : null">
        @if (moto.photos[0] && !broken) {
          <img [src]="moto.photos[0]" [alt]="moto.title" loading="lazy" decoding="async" (error)="broken = true" />
          @if (peek && moto.photos[1]) {
            <img class="mt-card-second" [src]="moto.photos[1]" alt="" decoding="async" />
          }
        } @else {
          <img class="mt-card-none" src="assets/img-webp/logoJL.webp" alt="Sin foto" />
        }
      </span>
      @if (moto.recent) {
        <em class="mt-flag">Recién publicada</em>
      } @else if (moto.kind === "new" && moto.soat) {
        <em class="mt-flag">SOAT de regalo</em>
      }
      <span class="mt-card-body">
        <strong class="mt-card-name"><small>{{ moto.brand }}</small> {{ moto.model }}</strong>
        <span class="mt-card-facts">
          @if (moto.year) {<span>{{ moto.year }}</span>}
          @if (moto.kind === "new") {<span>0 km</span>}
          @else if (moto.km !== null) {<span>{{ moto.km.toLocaleString("en-US") }} km</span>}
          @if (moto.place && moto.kind === "used") {<span>{{ moto.place }}</span>}
        </span>
        <span class="mt-card-price">{{ moto.priceText }}</span>
      </span>
    </a>
  `,
  host: { "(pointerenter)": "onEnter($event)" },
})
export class MotoCardComponent {
  @Input({ required: true }) moto!: Moto;
  /** Desde el detalle no hay foto que transformar: ya hay una grande en pantalla */
  @Input() morph = true;

  readonly store = inject(MotoStore);
  broken = false;
  /** La segunda foto se descarga recién al pasar el mouse */
  peek = false;

  get path(): string {
    return MOTO_PATH[this.moto.kind];
  }

  get key(): string {
    return this.morph ? `card-${this.moto.id}` : "";
  }

  onEnter(event: PointerEvent): void {
    if (event.pointerType === "mouse") this.peek = true;
  }

  open(): void {
    this.store.morph.set(this.key);
  }
}
