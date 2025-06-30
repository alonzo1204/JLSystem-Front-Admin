import type { Route } from '@angular/router'
import { HOME_ROUTES } from '@views/home/home.route';
import {EVENTS_ROUTES} from '@views/events/events.route';

export const VIEWS_ROUTES: Route[] = [
  {
    path: 'home',
    children: HOME_ROUTES,
  },
  {
    path: 'events',
    children: EVENTS_ROUTES,
  },
];
