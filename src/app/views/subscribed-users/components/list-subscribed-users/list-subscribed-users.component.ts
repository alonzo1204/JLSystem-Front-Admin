import { Component, EventEmitter, Input, Output } from '@angular/core';
import {NgFor, DatePipe, CurrencyPipe, NgClass, UpperCasePipe} from '@angular/common';
import { Subscription } from '@/app/models/subscription.model';

@Component({
  selector: 'app-list-subscribed-users',
  standalone: true,
  templateUrl: './list-subscribed-users.component.html',
  styleUrls: ['./list-subscribed-users.component.scss'],
  imports: [NgFor, DatePipe, CurrencyPipe, NgClass, UpperCasePipe]
})
export class ListSubscribedUsersComponent {
  @Input() subscriptions: Subscription[] = [];
  @Output() edit = new EventEmitter<Subscription>();
  @Output() delete = new EventEmitter<Subscription>();

  onEdit(sub: Subscription) {
    this.edit.emit(sub);
  }

  onDelete(sub: Subscription) {
    this.delete.emit(sub);
  }
}
