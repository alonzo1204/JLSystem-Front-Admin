import {
  Component,
  OnInit,
  TemplateRef,
  ViewChild,
} from "@angular/core";

import { NgIf } from "@angular/common";
import { FormsModule } from "@angular/forms";

import {
  NgbModal,
  NgbModalRef,
  NgbPagination,
} from "@ng-bootstrap/ng-bootstrap";

import { finalize } from "rxjs";

import { apiErrorMessage } from "@core/helper/api-error";
import { SubscriptionService } from "@core/services/subscription.service";
import { Subscription } from "@/app/models/subscription.model";

import { ListSubscribedUsersComponent } from "./components/list-subscribed-users/list-subscribed-users.component";
import { AddSubscribedUsersComponent } from "./components/add-subscribed-users/add-subscribed-users.component";
import { EditSubscribedUsersComponent } from "./components/edit-subscribed-users/edit-subscribed-users.component";

@Component({
  selector: "app-subscribed-users",
  standalone: true,
  templateUrl: "./subscribed-users.component.html",
  styleUrls: ["./subscribed-users.component.scss"],
  imports: [
    NgIf,
    FormsModule,
    ListSubscribedUsersComponent,
    NgbPagination,
  ],
})
export class SubscribedUsersComponent implements OnInit {
  // =====================================================
  // LISTAS ORIGINALES
  // =====================================================

  subscriptions: Subscription[] = [];
  pendingSubscriptions: Subscription[] = [];
  canceledSubscriptions: Subscription[] = [];

  // =====================================================
  // LISTAS FILTRADAS
  // =====================================================

  subscriptionsFiltered: Subscription[] = [];
  pendingSubscriptionsFiltered: Subscription[] = [];
  canceledSubscriptionsFiltered: Subscription[] = [];

  // =====================================================
  // LISTAS PAGINADAS
  // =====================================================

  subscriptionsPaginated: Subscription[] = [];
  pendingSubscriptionsPaginated: Subscription[] = [];
  canceledSubscriptionsPaginated: Subscription[] = [];

  // =====================================================
  // FILTROS
  // =====================================================

  filterPending = "";
  filterActive = "";
  filterCanceled = "";

  // =====================================================
  // PAGINACIÓN
  // =====================================================

  itemsPerPage = 10;

  currentPagePending = 1;
  currentPageActive = 1;
  currentPageCanceled = 1;

  // =====================================================
  // ESTADOS GENERALES
  // =====================================================

  totalCount = 0;
  processing = new Set<number>();

  errorMessage: string | null = null;
  /** Fuera de los modales, por ejemplo al validar un pago */
  actionError: string | null = null;
  selectedReceiptUrl: string | null = null;

  subscriptionToDelete: Subscription | null = null;

  // =====================================================
  // MODALES
  // =====================================================

  @ViewChild("receiptModal")
  receiptModal!: TemplateRef<unknown>;

  @ViewChild("deleteConfirmModal")
  deleteConfirmModal!: TemplateRef<unknown>;

  private modalRef: NgbModalRef | null = null;

  constructor(
    private subscriptionService: SubscriptionService,
    private modalService: NgbModal
  ) { }

  ngOnInit(): void {
    this.loadAll();
  }

  // =====================================================
  // CARGA GENERAL
  // =====================================================

  private loadAll(): void {
    this.loadSubscriptions();
    this.loadPendingSubscriptions();
    this.loadCanceledSubscriptions();
  }

  // =====================================================
  // CARGAR ACTIVAS
  // =====================================================

  loadSubscriptions(): void {
    this.subscriptionService
      .listClientsWithSubscriptions()
      .subscribe({
        next: (res: Subscription[]) => {
          this.subscriptions = Array.isArray(res)
            ? res
            : [];

          console.log(
            "Total suscripciones activas:",
            this.subscriptions.length
          );

          this.currentPageActive = 1;
          this.applyActiveFilter();
        },

        error: (err) => {
          console.error(
            "Error al listar suscripciones activas:",
            err
          );

          this.subscriptions = [];
          this.subscriptionsFiltered = [];
          this.subscriptionsPaginated = [];
        },
      });
  }

  // =====================================================
  // CARGAR PENDIENTES
  // =====================================================

  loadPendingSubscriptions(): void {
    this.subscriptionService
      .listClientsWithPendingSubscriptions()
      .subscribe({
        next: (res: Subscription[]) => {
          this.pendingSubscriptions = Array.isArray(res)
            ? res
            : [];

          console.log(
            "Total suscripciones pendientes:",
            this.pendingSubscriptions.length
          );

          this.currentPagePending = 1;
          this.applyPendingFilter();
        },

        error: (err) => {
          console.error(
            "Error al listar suscripciones pendientes:",
            err
          );

          this.pendingSubscriptions = [];
          this.pendingSubscriptionsFiltered = [];
          this.pendingSubscriptionsPaginated = [];
        },
      });
  }

  // =====================================================
  // CARGAR CANCELADAS
  // =====================================================

  loadCanceledSubscriptions(): void {
    this.subscriptionService
      .listCanceled()
      .subscribe({
        next: (res: Subscription[]) => {
          this.canceledSubscriptions = Array.isArray(res)
            ? res
            : [];

          console.log(
            "Total suscripciones canceladas:",
            this.canceledSubscriptions.length
          );

          this.currentPageCanceled = 1;
          this.applyCanceledFilter();
        },

        error: (err) => {
          console.error(
            "Error al listar suscripciones canceladas:",
            err
          );

          this.canceledSubscriptions = [];
          this.canceledSubscriptionsFiltered = [];
          this.canceledSubscriptionsPaginated = [];
        },
      });
  }

  // =====================================================
  // CREAR SUSCRIPCIÓN
  // =====================================================

  openAdd(): void {
    const modalRef = this.modalService.open(
      AddSubscribedUsersComponent,
      {
        size: "lg",
      }
    );

    modalRef.componentInstance.created.subscribe(() => {
      modalRef.close();
      this.loadAll();
    });

    modalRef.componentInstance.close.subscribe(() => {
      modalRef.close();
    });
  }

  // =====================================================
  // EDITAR SUSCRIPCIÓN
  // =====================================================

  openEdit(subscription: Subscription): void {
    const modalRef = this.modalService.open(
      EditSubscribedUsersComponent,
      {
        size: "lg",
      }
    );

    modalRef.componentInstance.subscription =
      subscription;

    modalRef.componentInstance.updated.subscribe(() => {
      modalRef.close();
      this.loadAll();
    });
  }

  // =====================================================
  // ELIMINAR SUSCRIPCIÓN
  // =====================================================

  openDelete(subscription: Subscription): void {
    this.subscriptionToDelete = subscription;
    this.errorMessage = null;

    this.modalRef = this.modalService.open(
      this.deleteConfirmModal,
      {
        centered: true,
      }
    );
  }

  confirmDelete(): void {
    const subscription = this.subscriptionToDelete;

    if (!subscription) {
      return;
    }

    if (this.processing.has(subscription.id)) {
      return;
    }

    this.processing.add(subscription.id);
    this.errorMessage = null;

    this.subscriptionService
      .delete(subscription.id)
      .pipe(
        finalize(() => {
          this.processing.delete(subscription.id);
        })
      )
      .subscribe({
        next: () => {
          this.modalRef?.close();

          this.modalRef = null;
          this.subscriptionToDelete = null;

          this.loadAll();
        },

        error: (err) => {
          console.error("Delete error:", err);

          this.errorMessage = apiErrorMessage(
            err,
            "Error al eliminar la suscripción."
          );
        },
      });
  }

  cancelDelete(): void {
    this.subscriptionToDelete = null;
    this.errorMessage = null;

    this.modalRef?.close();
    this.modalRef = null;
  }

  // =====================================================
  // VALIDAR PAGO
  // =====================================================

  onTogglePayment(sub: Subscription): void {
    if (this.processing.has(sub.id)) {
      return;
    }

    this.processing.add(sub.id);
    this.actionError = null;

    this.subscriptionService
      .validatePayment(sub.id)
      .pipe(
        finalize(() => {
          this.processing.delete(sub.id);
        })
      )
      .subscribe({
        next: () => {
          /*
           * Recargamos las tres listas porque el backend puede:
           *
           * 1. Mover la suscripción de pendiente a activa.
           * 2. Modificar estados relacionados.
           */
          this.loadAll();
        },

        error: (err) => {
          console.error(
            "validatePayment failed:",
            err
          );

          this.actionError = `Suscripción #${sub.id}: ${apiErrorMessage(
            err,
            "No se pudo validar el pago."
          )}`;

          /*
           * Recarga para garantizar que la interfaz refleje
           * el estado real de la base de datos.
           */
          this.loadAll();
        },
      });
  }

  // =====================================================
  // VER COMPROBANTE
  // =====================================================

  openReceipt(sub: Subscription): void {
    this.selectedReceiptUrl =
      sub.receiptImageUrl?.trim() || null;

    this.modalService.open(
      this.receiptModal,
      {
        size: "lg",
        centered: true,
      }
    );
  }

  // =====================================================
  // BÚSQUEDA
  // =====================================================

  onSearchChange(
    type: "pending" | "active" | "canceled"
  ): void {
    switch (type) {
      case "pending":
        this.currentPagePending = 1;
        this.applyPendingFilter();
        break;

      case "active":
        this.currentPageActive = 1;
        this.applyActiveFilter();
        break;

      case "canceled":
        this.currentPageCanceled = 1;
        this.applyCanceledFilter();
        break;
    }
  }

  private applyPendingFilter(): void {
    const filterValue = this.normalizeText(
      this.filterPending
    );

    this.pendingSubscriptionsFiltered =
      this.pendingSubscriptions.filter(
        (subscription) =>
          this.matchesFilter(
            subscription,
            filterValue
          )
      );

    this.validatePendingPage();
    this.updatePendingPaginated();
  }

  private applyActiveFilter(): void {
    const filterValue = this.normalizeText(
      this.filterActive
    );

    this.subscriptionsFiltered =
      this.subscriptions.filter(
        (subscription) =>
          this.matchesFilter(
            subscription,
            filterValue
          )
      );

    this.validateActivePage();
    this.updateActivePaginated();
  }

  private applyCanceledFilter(): void {
    const filterValue = this.normalizeText(
      this.filterCanceled
    );

    this.canceledSubscriptionsFiltered =
      this.canceledSubscriptions.filter(
        (subscription) =>
          this.matchesFilter(
            subscription,
            filterValue
          )
      );

    this.validateCanceledPage();
    this.updateCanceledPaginated();
  }

  private matchesFilter(
    subscription: Subscription,
    filterValue: string
  ): boolean {
    if (!filterValue) {
      return true;
    }

    const client = subscription.client;
    const plan = subscription.plan;

    const searchableValues = [
      client?.firstName,
      client?.lastName,
      client?.dni,
      client?.phone,
      client?.email,
      plan?.name,
      plan?.code,
      subscription.status,
    ];

    return searchableValues.some((value) =>
      this.normalizeText(value).includes(filterValue)
    );
  }

  private normalizeText(value: unknown): string {
    return String(value ?? "")
      .trim()
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "");
  }

  // =====================================================
  // PAGINACIÓN DE PENDIENTES
  // =====================================================

  onPageChangePending(page: number): void {
    this.currentPagePending = page;
    this.updatePendingPaginated();
  }

  updatePendingPaginated(): void {
    const start =
      (this.currentPagePending - 1) *
      this.itemsPerPage;

    this.pendingSubscriptionsPaginated =
      this.pendingSubscriptionsFiltered.slice(
        start,
        start + this.itemsPerPage
      );
  }

  private validatePendingPage(): void {
    const totalPages = Math.max(
      1,
      Math.ceil(
        this.pendingSubscriptionsFiltered.length /
        this.itemsPerPage
      )
    );

    if (this.currentPagePending > totalPages) {
      this.currentPagePending = totalPages;
    }
  }

  // =====================================================
  // PAGINACIÓN DE ACTIVAS
  // =====================================================

  onPageChangeActive(page: number): void {
    this.currentPageActive = page;
    this.updateActivePaginated();
  }

  updateActivePaginated(): void {
    const start =
      (this.currentPageActive - 1) *
      this.itemsPerPage;

    this.subscriptionsPaginated =
      this.subscriptionsFiltered.slice(
        start,
        start + this.itemsPerPage
      );
  }

  private validateActivePage(): void {
    const totalPages = Math.max(
      1,
      Math.ceil(
        this.subscriptionsFiltered.length /
        this.itemsPerPage
      )
    );

    if (this.currentPageActive > totalPages) {
      this.currentPageActive = totalPages;
    }
  }

  // =====================================================
  // PAGINACIÓN DE CANCELADAS
  // =====================================================

  onPageChangeCanceled(page: number): void {
    this.currentPageCanceled = page;
    this.updateCanceledPaginated();
  }

  updateCanceledPaginated(): void {
    const start =
      (this.currentPageCanceled - 1) *
      this.itemsPerPage;

    this.canceledSubscriptionsPaginated =
      this.canceledSubscriptionsFiltered.slice(
        start,
        start + this.itemsPerPage
      );
  }

  private validateCanceledPage(): void {
    const totalPages = Math.max(
      1,
      Math.ceil(
        this.canceledSubscriptionsFiltered.length /
        this.itemsPerPage
      )
    );

    if (this.currentPageCanceled > totalPages) {
      this.currentPageCanceled = totalPages;
    }
  }
}