import {Component, EventEmitter, Input, Output} from '@angular/core';
import { User } from '@/app/models/user.model';
import {NgForOf, NgIf} from '@angular/common';

@Component({
  selector: 'app-list-users',
  standalone: true,
  imports: [NgForOf, NgIf],
  templateUrl: './list-users.component.html'
})
export class ListUsersComponent {
  @Input() displayedUsers: User[] = [];

  @Output() edit = new EventEmitter<User>();
  @Output() remove = new EventEmitter<number>();
  @Output() toggleStatus = new EventEmitter<User>();

  openImage(url: string): void {
    window.open(url, '_blank');
  }

  onToggleStatus(user: User): void {
    const updatedUser = { ...user, status: !user.status };
    this.toggleStatus.emit(updatedUser);
  }
}
