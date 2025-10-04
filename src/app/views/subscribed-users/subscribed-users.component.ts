import { Component, OnInit, TemplateRef, ViewChild } from "@angular/core";
import { NgIf } from "@angular/common";
import {
  NgbModal,
  NgbModalRef,
  NgbPagination,
} from "@ng-bootstrap/ng-bootstrap";

import { SubscriptionService } from "@core/services/subscription.service";
import { Subscription } from "@/app/models/subscription.model";

import { ListSubscribedUsersComponent } from "./components/list-subscribed-users/list-subscribed-users.component";
import { AddSubscribedUsersComponent } from "./components/add-subscribed-users/add-subscribed-users.component";
import { EditSubscribedUsersComponent } from "./components/edit-subscribed-users/edit-subscribed-users.component";
import { FormsModule } from "@angular/forms";

@Component({
  selector: "app-subscribed-users",
  standalone: true,
  templateUrl: "./subscribed-users.component.html",
  styleUrls: ["./subscribed-users.component.scss"],
  imports: [NgIf, ListSubscribedUsersComponent, NgbPagination, FormsModule],
})
export class SubscribedUsersComponent implements OnInit {
  subscriptions: Subscription[] = []; // activas (y/o canceled_grace si así lo devuelve tu endpoint)
  pendingSubscriptions: Subscription[] = []; // pending_validation
  canceledSubscriptions: Subscription[] = []; // canceled_expired (y si quieres también past_due)
  subscriptionToDelete: Subscription | null = null;
  errorMessage: string | null = null;
  totalCount = 0;
  processing = new Set<number>();
  @ViewChild("receiptModal") receiptModal!: TemplateRef<any>;
  selectedReceiptUrl: string | null = null;
  @ViewChild("deleteConfirmModal") deleteConfirmModal!: TemplateRef<any>;
  private modalRef!: NgbModalRef;

  // filtros
  filterPending: string = "";
  filterActive: string = "";
  filterCanceled: string = "";

  // listas filtradas
  subscriptionsFiltered: Subscription[] = [];
  pendingSubscriptionsFiltered: Subscription[] = [];
  canceledSubscriptionsFiltered: Subscription[] = [];

  // paginadas
  subscriptionsPaginated: Subscription[] = [];
  pendingSubscriptionsPaginated: Subscription[] = [];
  canceledSubscriptionsPaginated: Subscription[] = [];

  itemsPerPage = 10;
  currentPagePending = 1;
  currentPageActive = 1;
  currentPageCanceled = 1;

  constructor(
    private subscriptionService: SubscriptionService,
    private modalService: NgbModal
  ) {}

  ngOnInit() {
    this.loadAll();
  }

  // ------- Loads -------
  private loadAll() {
    this.loadSubscriptions();
    this.loadPendingSubscriptions();
    this.loadCanceledSubscriptions();
  }

  loadSubscriptions() {
    this.subscriptionService.listClientsWithSubscriptions().subscribe({
      next: (res) => {

        this.subscriptions = res;
        this.subscriptionsFiltered = [...res];
        this.updateActivePaginated();
      },
      error: (err) =>
        console.error("Error al listar suscripciones activas:", err),
    });
  }

  loadPendingSubscriptions() {
    this.subscriptionService.listClientsWithPendingSubscriptions().subscribe({
      next: (res) => {
                console.log("log", res)
        this.pendingSubscriptions = res;
        this.pendingSubscriptionsFiltered = [...res];
        this.updatePendingPaginated();
      },
      error: (err) =>
        console.error("Error al listar suscripciones pendientes:", err),
    });
  }

  loadCanceledSubscriptions() {
    this.subscriptionService.listCanceled().subscribe({
      next: (res) => {
        this.canceledSubscriptions = res;
        this.canceledSubscriptionsFiltered = [...res];
        this.updateCanceledPaginated();
      },
      error: (err) =>
        console.error("Error al listar suscripciones canceladas:", err),
    });
  }

  // ------- Modals -------
  openAdd() {
    const modalRef = this.modalService.open(AddSubscribedUsersComponent, {
      size: "lg",
    });
    modalRef.componentInstance.created.subscribe(() => this.loadAll());
    modalRef.componentInstance.close.subscribe(() => modalRef.close());
  }

  openEdit(subscription: Subscription) {
    const modalRef = this.modalService.open(EditSubscribedUsersComponent, {
      size: "lg",
    });
    modalRef.componentInstance.subscription = subscription;
    modalRef.componentInstance.updated.subscribe(() => this.loadAll());
  }

  // ------- Delete -------
  openDelete(subscription: Subscription) {
    this.subscriptionToDelete = subscription;
    this.errorMessage = null;
    this.modalRef = this.modalService.open(this.deleteConfirmModal, {
      centered: true,
    });
  }

  confirmDelete() {
    if (!this.subscriptionToDelete) return;
    this.subscriptionService.delete(this.subscriptionToDelete.id).subscribe({
      next: () => {
        this.modalRef.close();
        this.loadAll();
      },
      error: (err) => {
        this.errorMessage = "Error al eliminar la suscripción.";
        console.error("Delete error:", err);
      },
    });
  }

  cancelDelete() {
    this.subscriptionToDelete = null;
    this.errorMessage = null;
    this.modalRef.close();
  }

  // ------- Toggle payment (desde la tabla 'pending') -------
  onTogglePayment(sub: Subscription) {
    if (this.processing.has(sub.id)) return;
    this.processing.add(sub.id);

    this.subscriptionService.validatePayment(sub.id).subscribe({
      next: (res) => {
        const updated = res?.subscription ?? res;

        // mover de pendientes -> activas
        this.pendingSubscriptions = this.pendingSubscriptions.filter(
          (s) => s.id !== updated.id
        );
        this.subscriptions = [updated, ...this.subscriptions];

        this.processing.delete(sub.id);
      },
      error: (err) => {
        console.error("validatePayment failed", err);
        // revert UI si fuera necesario
        const idx = this.pendingSubscriptions.findIndex((s) => s.id === sub.id);
        if (idx > -1) {
          this.pendingSubscriptions[idx] = {
            ...this.pendingSubscriptions[idx],
            paymentValidated: false,
          };
        }
        this.processing.delete(sub.id);
      },
    });
  }

  openReceipt(sub: Subscription) {
    // 👈 NUEVO
    this.selectedReceiptUrl = sub.receiptImageUrl || null;
    this.modalService.open(this.receiptModal, { size: "lg", centered: true });
  }

  // Paginación de pendientes
  onPageChangePending(page: number) {
    this.currentPagePending = page;
    this.updatePendingPaginated();
  }
  updatePendingPaginated() {
    const start = (this.currentPagePending - 1) * this.itemsPerPage;
    this.pendingSubscriptionsPaginated =
      this.pendingSubscriptionsFiltered.slice(start, start + this.itemsPerPage);
  }

  // Paginación de activas
  onPageChangeActive(page: number) {
    this.currentPageActive = page;
    this.updateActivePaginated();
  }
  updateActivePaginated() {
    const start = (this.currentPageActive - 1) * this.itemsPerPage;
    this.subscriptionsPaginated = this.subscriptionsFiltered.slice(
      start,
      start + this.itemsPerPage
    );
  }

  // Paginación de canceladas
  onPageChangeCanceled(page: number) {
    this.currentPageCanceled = page;
    this.updateCanceledPaginated();
  }
  updateCanceledPaginated() {
    const start = (this.currentPageCanceled - 1) * this.itemsPerPage;
    this.canceledSubscriptionsPaginated =
      this.canceledSubscriptionsFiltered.slice(
        start,
        start + this.itemsPerPage
      );
  }

  onSearchChange(type: "pending" | "active" | "canceled"): void {
    let filterValue = "";
    if (type === "pending") {
      filterValue = this.filterPending.toLowerCase();
      this.pendingSubscriptionsFiltered = this.pendingSubscriptions.filter(
        (u) =>
          u.Client?.firstName?.toLowerCase().includes(filterValue) ||
          u.Client?.lastName?.toLowerCase().includes(filterValue) ||
          u.Client?.dni?.toLowerCase().includes(filterValue)
      );
      this.onPageChangePending(1);
    }

    if (type === "active") {
      filterValue = this.filterActive.toLowerCase();
      this.subscriptionsFiltered = this.subscriptions.filter(
        (u) =>
          u.Client?.firstName?.toLowerCase().includes(filterValue) ||
          u.Client?.lastName?.toLowerCase().includes(filterValue) ||
          u.Client?.dni?.toLowerCase().includes(filterValue)
      );
      this.onPageChangeActive(1);
    }

    if (type === "canceled") {
      filterValue = this.filterCanceled.toLowerCase();
      this.canceledSubscriptionsFiltered = this.canceledSubscriptions.filter(
        (u) =>
          u.Client?.firstName?.toLowerCase().includes(filterValue) ||
          u.Client?.lastName?.toLowerCase().includes(filterValue) ||
          u.Client?.dni?.toLowerCase().includes(filterValue)
      );
      this.onPageChangeCanceled(1);
    }
  }
}
