import { Component, Input } from "@angular/core";
import { NgbPagination } from "@ng-bootstrap/ng-bootstrap";
import { PagedList } from "./paged-list";

/** Carga, error, lista vacía y paginación de una PagedList. */
@Component({
  selector: "app-list-state",
  standalone: true,
  imports: [NgbPagination],
  template: `
    <div aria-live="polite">
      @if (list.loading) {
        <div class="text-center text-muted py-3">
          <span class="spinner-border spinner-border-sm me-2"></span>Cargando…
        </div>
      } @else if (list.errorCode === "NO_EVENT_SELECTED") {
        <div class="text-center text-muted py-4">
          No hay un evento seleccionado. Elígelo en la pestaña «Evento actual».
        </div>
      } @else if (list.error) {
        <div class="alert alert-danger d-flex justify-content-between align-items-center">
          <span>{{ list.error }}</span>
          <button type="button" class="btn btn-sm btn-light" (click)="list.reload()">
            Reintentar
          </button>
        </div>
      } @else if (!list.rows.length) {
        <div class="text-center text-muted py-4">{{ empty }}</div>
      }
    </div>
    @if (list.count > list.pageSize) {
      <ngb-pagination
        class="d-flex justify-content-end mt-3"
        [collectionSize]="list.count"
        [pageSize]="list.pageSize"
        [page]="list.page"
        (pageChange)="list.goTo($event)"
        [boundaryLinks]="true"
        [maxSize]="5"
        size="sm"
      />
    }
  `,
})
export class ListStateComponent {
  @Input({ required: true }) list!: PagedList<unknown>;
  @Input() empty = "No hay resultados.";
}
