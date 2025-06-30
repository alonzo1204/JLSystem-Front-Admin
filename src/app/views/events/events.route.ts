import { Route } from '@angular/router';
import { EventsComponent } from './events.component';

export const EVENTS_ROUTES: Route[] = [
  {
    path: '',
    component: EventsComponent,
    data: { title: 'Events' },
  }
];
