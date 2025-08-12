import { Component, Input, Output, EventEmitter } from '@angular/core';
import { ClientWithUsersAndEvents } from '@/app/models/client.model';
import {NgClass, NgForOf, NgIf} from '@angular/common';

@Component({
  selector: 'app-list-registered-users',
  templateUrl: './list-registered-users.component.html',
  imports: [
    NgForOf,
    NgIf,
    NgClass
  ],
  styleUrls: ['./list-registered-users.component.scss']
})
export class ListRegisteredUsersComponent {
  @Input() clients: ClientWithUsersAndEvents[] = [];
  @Output() edit = new EventEmitter<ClientWithUsersAndEvents>();
  @Output() delete = new EventEmitter<ClientWithUsersAndEvents>();


}
