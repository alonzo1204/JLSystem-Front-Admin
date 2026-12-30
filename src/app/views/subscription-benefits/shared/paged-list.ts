import { DestroyRef, inject } from "@angular/core";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import {
  EMPTY,
  Observable,
  Subject,
  catchError,
  debounceTime,
  merge,
  switchMap,
  tap,
} from "rxjs";
import { apiErrorCode, apiErrorMessage } from "@core/helper/api-error";
import {
  BenefitFilters,
  BenefitPage,
} from "@/app/models/subscription-benefit.model";

export const FILTER_DEBOUNCE_MS = 400;

/** Tabla paginada en el servidor. Crear en un contexto de inyección. */
export class PagedList<Row> {
  rows: Row[] = [];
  count = 0;
  page = 1;
  readonly pageSize = 25;
  loading = false;
  error: string | null = null;
  errorCode: string | null = null;

  private readonly typed = new Subject<void>();
  private readonly now = new Subject<void>();

  constructor(
    fetch: (filters: BenefitFilters) => Observable<BenefitPage<Row>>,
    /** Se lee en cada consulta */
    private readonly filters: BenefitFilters
  ) {
    merge(
      this.typed.pipe(
        debounceTime(FILTER_DEBOUNCE_MS),
        tap(() => (this.page = 1))
      ),
      this.now
    )
      .pipe(
        // Una consulta nueva cancela la anterior: nunca llega tarde
        switchMap(() => {
          this.loading = true;
          return fetch({
            ...this.filters,
            limit: this.pageSize,
            offset: (this.page - 1) * this.pageSize,
          }).pipe(
            catchError((error: unknown) => {
              this.rows = [];
              this.count = 0;
              this.loading = false;
              this.errorCode = apiErrorCode(error);
              this.error = apiErrorMessage(error, "No se pudo cargar la lista.");
              return EMPTY;
            })
          );
        }),
        takeUntilDestroyed(inject(DestroyRef))
      )
      .subscribe((result) => {
        this.rows = result.rows;
        this.count = result.count;
        this.loading = false;
        this.error = null;
        this.errorCode = null;
      });
  }

  reload(): void {
    this.now.next();
  }

  filterChanged(): void {
    this.typed.next();
  }

  goTo(page: number): void {
    // ngb-pagination también avisa al ajustarse a un total nuevo
    if (page === this.page) return;
    this.page = page;
    this.reload();
  }

  clearFilters(): void {
    for (const key of Object.keys(this.filters)) this.filters[key] = null;
    this.page = 1;
    this.reload();
  }
}
