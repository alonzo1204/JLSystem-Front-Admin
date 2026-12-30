import { Component, OnInit } from "@angular/core";
import { CommonModule } from "@angular/common";
import { FormsModule } from "@angular/forms";
import { RouterLink } from "@angular/router";
import { concat, last, tap } from "rxjs";
import { EventService } from "@core/services/event.service";
import { FirebaseStorageService } from "@core/services/firebase-storage.service";
import { HomeContentService } from "@core/services/home-content.service";
import { Event as EventModel } from "@/app/models/event.model";
import { HomeContent } from "@/app/models/home.model";

type BannerField = "bannerDesktopUrl" | "bannerMobileUrl";

@Component({
  selector: "app-home-content",
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: "./home-content.component.html",
  styleUrls: ["./home-content.component.scss"],
})
export class HomeContentComponent implements OnInit {
  readonly maxImages = 20;
  readonly maxEvents = 10;

  readonly banners: { field: BannerField; label: string; hint: string }[] = [
    {
      field: "bannerDesktopUrl",
      label: "Escritorio",
      hint: "Horizontal, recomendado 1600 × 750 px",
    },
    {
      field: "bannerMobileUrl",
      label: "Móvil",
      hint: "Cuadrada, recomendado 1254 × 1254 px",
    },
  ];

  /** null hasta que carga: así nunca se guarda encima de algo que no se leyó */
  content: HomeContent | null = null;
  events: EventModel[] = [];
  eventToAdd: number | null = null;
  /** Flyers nuevos por id de evento, pendientes de guardar */
  pendingFlyers = new Map<number, string>();

  loadError = false;
  eventsError = false;
  isUploading = false;
  isSaving = false;
  hasChanges = false;
  errorMessage: string | null = null;
  successMessage: string | null = null;

  constructor(
    private homeContentService: HomeContentService,
    private eventService: EventService,
    private firebaseStorage: FirebaseStorageService
  ) {}

  ngOnInit(): void {
    this.loadContent();
    this.loadEvents();
  }

  loadContent(): void {
    this.loadError = false;
    this.homeContentService.getContent().subscribe({
      next: (content) => {
        this.content = content;
        this.hasChanges = false;
      },
      error: (err) => {
        console.error("Error al cargar el contenido del home:", err);
        this.loadError = true;
      },
    });
  }

  loadEvents(): void {
    this.eventsError = false;
    this.eventService.getEventList().subscribe({
      next: (events: EventModel[]) => (this.events = events),
      error: () => (this.eventsError = true),
    });
  }

  /* ====== Banner ====== */
  async onBannerSelected(event: Event, field: BannerField): Promise<void> {
    const [url] = await this.uploadFrom(event, 1);
    if (url && this.content) {
      this.content[field] = url;
      this.markChanged();
    }
  }

  /* ====== Carrusel de imágenes ====== */
  async onGallerySelected(event: Event): Promise<void> {
    if (!this.content) return;

    const free = this.maxImages - this.content.galleryImages.length;
    const urls = await this.uploadFrom(event, free);
    if (urls.length) {
      this.content.galleryImages.push(...urls);
      this.markChanged();
    }
  }

  async onReplaceImage(event: Event, index: number): Promise<void> {
    const [url] = await this.uploadFrom(event, 1);
    if (url && this.content) {
      this.content.galleryImages[index] = url;
      this.markChanged();
    }
  }

  /* ====== Eventos ====== */
  get availableEvents(): EventModel[] {
    return this.events.filter((e) => !this.content?.eventIds.includes(e.id!));
  }

  findEvent(id: number): EventModel | undefined {
    return this.events.find((e) => e.id === id);
  }

  addEvent(): void {
    if (this.eventToAdd == null || !this.content) return;
    this.content.eventIds.push(this.eventToAdd);
    this.eventToAdd = null;
    this.markChanged();
  }

  flyerOf(event: EventModel): string | undefined {
    return this.pendingFlyers.get(event.id!) ?? event.imageUrl;
  }

  async onFlyerSelected(event: Event, eventId: number): Promise<void> {
    const [url] = await this.uploadFrom(event, 1, "events");
    if (url) {
      this.pendingFlyers.set(eventId, url);
      this.markChanged();
    }
  }

  removeEvent(index: number): void {
    this.pendingFlyers.delete(this.content!.eventIds[index]);
    this.remove(this.content!.eventIds, index);
  }

  /* ====== Listas ====== */
  move<T>(list: T[], index: number, step: -1 | 1): void {
    const target = index + step;
    if (target < 0 || target >= list.length) return;
    [list[index], list[target]] = [list[target], list[index]];
    this.markChanged();
  }

  remove<T>(list: T[], index: number): void {
    list.splice(index, 1);
    this.markChanged();
  }

  /* ====== Guardar ====== */
  save(): void {
    if (!this.content || this.isSaving || this.isUploading) return;

    this.isSaving = true;
    this.errorMessage = null;
    this.successMessage = null;

    // Cada flyer guardado sale de pendientes: si algo falla, reintentar
    // solo repite lo que falta
    const flyers = [...this.pendingFlyers].map(([id, url]) =>
      this.eventService.updateEventImage(id, url).pipe(
        tap(() => {
          const event = this.findEvent(id);
          if (event) event.imageUrl = url;
          this.pendingFlyers.delete(id);
        })
      )
    );

    concat(
      ...flyers,
      this.homeContentService.updateContent(this.content)
    ).pipe(last()).subscribe({
      next: (saved: HomeContent) => {
        this.content = saved;
        this.isSaving = false;
        this.hasChanges = false;
        this.successMessage = "Los cambios ya se ven en el home.";
      },
      error: (err) => {
        console.error("Error al guardar el contenido del home:", err);
        this.isSaving = false;
        this.errorMessage =
          err?.error?.message || "No se pudieron guardar los cambios.";
      },
    });
  }

  private markChanged(): void {
    this.hasChanges = true;
    this.successMessage = null;
  }

  /** Sube los archivos elegidos y devuelve las URL de los que se subieron. */
  private async uploadFrom(
    event: Event,
    limit: number,
    folder = "home"
  ): Promise<string[]> {
    const input = event.target as HTMLInputElement;
    const files = Array.from(input.files ?? []);
    const urls: string[] = [];
    input.value = "";
    this.errorMessage = null;

    if (files.length > limit) {
      this.errorMessage = `Solo puedes agregar ${limit} imagen(es) más.`;
      return urls;
    }

    this.isUploading = true;
    try {
      for (const file of files) {
        urls.push(await this.firebaseStorage.uploadImage(file, folder));
      }
    } catch (err: any) {
      console.error("Error al subir imagen:", err);
      this.errorMessage = err?.message || "Error al subir la imagen.";
    } finally {
      this.isUploading = false;
    }
    return urls;
  }
}
