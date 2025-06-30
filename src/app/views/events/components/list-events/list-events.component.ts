import {Component, EventEmitter, Input, Output, TemplateRef, ViewChild} from '@angular/core';
import { Event } from '@/app/models/event.model';
import {NgForOf, NgIf} from '@angular/common';

@Component({
  selector: 'app-list-events',
  imports: [
    NgForOf,
    NgIf
  ],
  templateUrl: './list-events.component.html'
})
export class ListEventsComponent {
  @Input() displayedEvents: Event[] = [];
  @Input() remove!: (id: number) => void;

  @Output() openPhoto = new EventEmitter<string>();
  @Output() openDescription = new EventEmitter<string>();
  @Output() edit = new EventEmitter<Event>();

  @ViewChild('editModal', { static: true }) editModal!: TemplateRef<any>;

  showDescription(desc: string) {
    this.openDescription.emit(desc);
  }
}
