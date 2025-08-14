import { Component, OnInit, TemplateRef, ViewChild } from '@angular/core';
import { NgIf } from '@angular/common';
import { NgbModal, NgbModalRef } from '@ng-bootstrap/ng-bootstrap';

import { SubscriptionService } from '@core/services/subscription.service';
import { Subscription } from '@/app/models/subscription.model';

import { ListSubscribedUsersComponent } from './components/list-subscribed-users/list-subscribed-users.component';
import { AddSubscribedUsersComponent } from './components/add-subscribed-users/add-subscribed-users.component';
import { EditSubscribedUsersComponent } from './components/edit-subscribed-users/edit-subscribed-users.component';

@Component({
  selector: 'app-subscribed-users',
  standalone: true,
  templateUrl: './subscribed-users.component.html',
  styleUrls: ['./subscribed-users.component.scss'],
  imports: [
    NgIf,
    ListSubscribedUsersComponent,
  ],
})
export class SubscribedUsersComponent implements OnInit {
  subscriptions: Subscription[] = [];
  canceledSubscriptions: Subscription[] = [];
  subscriptionToDelete: Subscription | null = null;
  errorMessage: string | null = null;
  totalCount: number = 0;

  @ViewChild('deleteConfirmModal') deleteConfirmModal!: TemplateRef<any>;
  private modalRef!: NgbModalRef;

  constructor(
    private subscriptionService: SubscriptionService,
    private modalService: NgbModal
  ) {}

  ngOnInit() {
    this.loadSubscriptions();
    this.loadCanceledSubscriptions();
  }

  loadSubscriptions() {
    this.subscriptionService.listClientsWithSubscriptions().subscribe({
      next: (res) => {
        this.subscriptions = res; // ya es un array plano
        this.totalCount = res.length; // contamos total de activas
      },
      error: (err) => {
        console.error('Error al listar suscripciones activas:', err);
      },
    });
  }

  loadCanceledSubscriptions() {
    this.subscriptionService.listCanceled().subscribe({
      next: (res) => {
        this.canceledSubscriptions = res;
      },
      error: (err) => {
        console.error('Error al listar suscripciones canceladas:', err);
      },
    });
  }

  openAdd() {
    const modalRef = this.modalService.open(AddSubscribedUsersComponent, { size: 'lg' });
    modalRef.componentInstance.created.subscribe(() => {
      this.loadSubscriptions();
      this.loadCanceledSubscriptions();
    });
    modalRef.componentInstance.close.subscribe(() => modalRef.close());
  }

  openEdit(subscription: Subscription) {
    const modalRef = this.modalService.open(EditSubscribedUsersComponent, { size: 'lg' });
    modalRef.componentInstance.subscription = subscription;
    modalRef.componentInstance.updated.subscribe(() => {
      this.loadSubscriptions();
      this.loadCanceledSubscriptions();
    });
  }

  openDelete(subscription: Subscription) {
    this.subscriptionToDelete = subscription;
    this.errorMessage = null;
    this.modalRef = this.modalService.open(this.deleteConfirmModal, { centered: true });
  }

  confirmDelete() {
    if (!this.subscriptionToDelete) return;

    this.subscriptionService.delete(this.subscriptionToDelete.id).subscribe({
      next: () => {
        this.modalRef.close();
        this.loadSubscriptions();
        this.loadCanceledSubscriptions();
      },
      error: (err) => {
        this.errorMessage = 'Error al eliminar la suscripción.';
        console.error('Delete error:', err);
      },
    });
  }

  cancelDelete() {
    this.subscriptionToDelete = null;
    this.errorMessage = null;
    this.modalRef.close();
  }
}
