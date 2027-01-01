import { Component, DestroyRef, ElementRef, computed, effect, inject, signal, viewChild } from "@angular/core";
import { DatePipe } from "@angular/common";
import { Title } from "@angular/platform-browser";
import { toSignal } from "@angular/core/rxjs-interop";
import { ActivatedRoute, RouterLink } from "@angular/router";
import { map } from "rxjs";
import { MotoCardComponent } from "./moto-card.component";
import { kindOf } from "./moto-list.component";
import { MOTO_PATH } from "./moto.model";
import { MotoStore } from "./moto.store";
import { MotoNoticeComponent } from "./moto-notice.component";
import { OdometerComponent } from "./odometer.component";

const WHATSAPP = "https://wa.me/51920582911?text=";

@Component({
  selector: "app-moto-detail",
  standalone: true,
  imports: [DatePipe, MotoCardComponent, MotoNoticeComponent, OdometerComponent, RouterLink],
  templateUrl: "./moto-detail.component.html",
})
export class MotoDetailComponent {
  private readonly route = inject(ActivatedRoute);
  readonly kind = kindOf(this.route);
  readonly path = MOTO_PATH[this.kind];
  readonly list = inject(MotoStore).list(this.kind);

  private readonly id = toSignal(this.route.paramMap.pipe(map((params) => Number(params.get("id")))), { initialValue: 0 });
  readonly moto = computed(() => this.list.items().find(({ id }) => id === this.id()) ?? null);

  /** Misma marca primero y luego las de precio más cercano */
  readonly similar = computed(() => {
    const moto = this.moto();
    if (!moto) return [];
    const far = (other: typeof moto) =>
      Math.abs(other.price - moto.price) / (moto.price || 1) + (other.brand === moto.brand ? 0 : 1);
    return this.list
      .items()
      .filter((other) => other.id !== moto.id && other.photos.length)
      .sort((a, b) => far(a) - far(b))
      .slice(0, 4);
  });

  readonly whatsapp = computed(() => {
    const moto = this.moto();
    if (!moto) return WHATSAPP;
    const text =
      moto.kind === "used"
        ? `Hola, estoy interesado en esta moto usada: ${moto.title} de ${moto.seller} (anuncio ${moto.id})`
        : `Hola, estoy interesado en esta moto nueva: ${moto.title}`;
    return WHATSAPP + encodeURIComponent(`${text}\n${this.url()}`);
  });
  readonly report = computed(
    () => WHATSAPP + encodeURIComponent(`Hola JL, quiero reportar este anuncio de moto:\n${this.url()}\nMotivo: `)
  );
  private readonly url = computed(() => `${location.origin}${this.path}/${this.id()}`);

  readonly photo = signal(0);
  readonly copied = signal(false);
  private readonly track = viewChild<ElementRef<HTMLElement>>("track");
  private readonly zoom = viewChild<ElementRef<HTMLDialogElement>>("zoom");
  private readonly zoomTrack = viewChild<ElementRef<HTMLElement>>("zoomTrack");

  constructor() {
    const title = inject(Title);
    const before = title.getTitle();
    inject(DestroyRef).onDestroy(() => title.setTitle(before));
    effect(() => {
      const moto = this.moto();
      if (moto) title.setTitle(`${moto.title} · ${moto.priceText} | JL`);
    });
    effect(() => {
      this.id(); // otra moto: vuelve a la primera foto
      this.photo.set(0);
      this.track()?.nativeElement.scrollTo({ left: 0, behavior: "instant" });
    });
    this.list.load();
  }

  onScroll(track: HTMLElement): void {
    this.photo.set(Math.round(track.scrollLeft / track.clientWidth));
  }

  go(index: number, track = this.track()?.nativeElement): void {
    const total = this.moto()?.photos.length ?? 0;
    if (!track || index < 0 || index >= total) return;
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    track.scrollTo({ left: index * track.clientWidth, behavior: calm ? "instant" : "smooth" });
  }

  openZoom(): void {
    const index = this.photo();
    this.zoom()?.nativeElement.showModal();
    const track = this.zoomTrack()?.nativeElement;
    track?.scrollTo({ left: index * track.clientWidth, behavior: "instant" });
  }

  closeZoom(): void {
    const index = this.photo();
    this.zoom()?.nativeElement.close();
    const track = this.track()?.nativeElement;
    track?.scrollTo({ left: index * track.clientWidth, behavior: "instant" });
  }

  onKey(event: KeyboardEvent, track: HTMLElement): void {
    if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
    event.preventDefault();
    this.go(this.photo() + (event.key === "ArrowRight" ? 1 : -1), track);
  }

  async share(): Promise<void> {
    const title = this.moto()?.title;
    if (navigator.share && matchMedia("(pointer: coarse)").matches) {
      await navigator.share({ title, url: this.url() }).catch(() => {}); // la cerró sin compartir
      return;
    }
    await navigator.clipboard.writeText(this.url());
    this.copied.set(true);
    setTimeout(() => this.copied.set(false), 2500);
  }
}
