import { NgTemplateOutlet } from "@angular/common";
import {
  Component,
  ContentChild,
  ElementRef,
  Input,
  OnChanges,
  TemplateRef,
  ViewChild,
  inject,
} from "@angular/core";

/**
 * Lista a la izquierda y detalle a la derecha; en celular, uno a la vez.
 * Recibe las plantillas #row, #detail y #actions, y admite contenido en
 * [tools] (sobre la lista) y [foot] (debajo).
 */
@Component({
  selector: "app-master-detail",
  standalone: true,
  imports: [NgTemplateOutlet],
  templateUrl: "./master-detail.component.html",
  host: { class: "md", "[class.is-open]": "open" },
})
export class MasterDetailComponent<T extends { id?: number }> implements OnChanges {
  @Input({ required: true }) items: T[] = [];
  @Input() empty = "No hay registros.";
  /** En celular, al salir un registro de la lista muestra el siguiente */
  @Input() advance = false;

  @ContentChild("row") row!: TemplateRef<unknown>;
  @ContentChild("detail") detail!: TemplateRef<unknown>;
  @ContentChild("actions") actions?: TemplateRef<unknown>;

  @ViewChild("list") private list?: ElementRef<HTMLElement>;
  @ViewChild("panel") private panel?: ElementRef<HTMLElement>;

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  selected: T | null = null;
  open = false;
  private index = 0;

  ngOnChanges(): void {
    const at = this.selected
      ? this.items.findIndex((item) => item.id === this.selected!.id)
      : -1;

    if (at >= 0) {
      this.index = at;
      this.selected = this.items[at];
      return;
    }

    // Salió de la lista: ocupa su lugar el siguiente
    const wasSelected = !!this.selected;
    this.index = Math.max(0, Math.min(this.index, this.items.length - 1));
    this.selected = this.items[this.index] ?? null;
    if (wasSelected && !(this.advance && this.selected)) this.open = false;
  }

  select(item: T): void {
    this.show(item);
    this.open = true;
    // En celular la lista se oculta: el foco pasa al detalle
    setTimeout(() => {
      if (!this.list?.nativeElement.offsetParent) {
        this.panel?.nativeElement.focus({ preventScroll: true });
      }
    });
  }

  close(): void {
    this.open = false;
    setTimeout(() => this.focusCurrent());
  }

  /** Pasa al siguiente que cumpla la condición; si no hay, vuelve a la lista */
  next(matches: (item: T) => boolean): void {
    const from = this.index + 1;
    const next = [...this.items.slice(from), ...this.items.slice(0, from)].find(matches);
    if (next) {
      this.show(next);
      setTimeout(() => this.current()?.scrollIntoView({ block: "nearest" }));
    } else {
      this.open = false;
    }
  }

  move(event: Event, step: number): void {
    const item = this.items[this.index + step];
    if (!item) return;
    event.preventDefault();
    this.show(item);
    setTimeout(() => this.focusCurrent());
  }

  private show(item: T): void {
    this.selected = item;
    this.index = this.items.indexOf(item);
    if (this.panel) this.panel.nativeElement.scrollTop = 0;
  }

  private current(): HTMLElement | null {
    return this.host.nativeElement.querySelector<HTMLElement>(".md-item.is-active");
  }

  private focusCurrent(): void {
    this.current()?.focus();
  }
}
